import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { DomainError } from "../../src/lib/domain-error";
import { createMemoryDriver, resetMemoryAuth } from "../../src/modules/auth/memory-driver";
import { createAppointment, markNoShow } from "../../src/modules/booking";
import { registerCustomer } from "../../src/modules/customers/accounts";
import { mergeCustomers } from "../../src/modules/customers/salon-customers";
import { adjustBalance, getLoyaltyCard } from "../../src/modules/loyalty";
import { loyaltyEntryLabel } from "../../src/modules/loyalty/labels";
import {
  ensureReferralCode,
  referralViewFor,
  removeReferrerByManager,
  setReferrerByManager,
} from "../../src/modules/referral/referral";
import { COUPE, ENES, NOW, ORHAN, connectTestDb, createCustomer, paris } from "./helpers";

// R-104, D-128 : le parrainage. Chaque client a un code unique ; un nouveau client le donne à l'inscription (ou le
// gérant le pose) ; à sa première visite honorée, le parrain et lui reçoivent chacun `referral_points` points.

const t = connectTestDb();
/** Dimanche 15 novembre 2026, 20 h : tous les RDV de la semaine du 7 novembre sont terminés. */
const LATER = paris("2026-11-15", "20:00");
const MANAGER = "compte-equipe";
let referrerId: string;
let day = 0;

function newBrowser() {
  let session: string | undefined;
  return createMemoryDriver({
    get: () => session,
    set: (id) => {
      session = id;
    },
    clear: () => {
      session = undefined;
    },
  });
}

beforeEach(async () => {
  await t.reset();
  resetMemoryAuth();
  day = 0;
  referrerId = await createCustomer(t.sql, { name: "Karim" });
  await t.sql`update salon_settings set max_upcoming_per_customer = 50, loyalty_started_at = '2026-01-01'`;
});
afterAll(() => t.close());

/** Un RDV d'un jour ouvré différent à chaque appel. */
async function book(who: string) {
  const dates = ["2026-11-03", "2026-11-04", "2026-11-05", "2026-11-06", "2026-11-07", "2026-11-10", "2026-11-11"];
  const date = dates[day++ % dates.length];
  const created = await createAppointment(
    t.db,
    { customerId: who, serviceIds: [COUPE], staffId: ORHAN, startsAt: paris(date, "14:00"), source: "salon", createdByStaffId: ENES },
    NOW,
  );
  return created.id;
}

const signUp = (email: string, referralCode?: string | null) =>
  registerCustomer(
    t.db,
    newBrowser(),
    { firstName: "Thomas", lastName: "Durand", email, password: "motdepasse", acceptTerms: true, referralCode },
    { ip: "1.2.3.4", now: NOW },
  );

async function signUpReferred(email = "thomas@exemple.fr"): Promise<string> {
  const code = await ensureReferralCode(t.db, referrerId);
  const result = await signUp(email, code.toLowerCase());
  if (!result.ok) throw new Error(JSON.stringify(result));
  return result.customer.id;
}

/** Points de parrainage seulement (le passage lui-même rapporte aussi les points de la coupe). */
const referralPoints = async (customerId: string, now = LATER) => {
  await getLoyaltyCard(t.db, customerId, now);
  const [row] = await t.sql`select coalesce(sum(points), 0)::int as total from loyalty_entry
                            where customer_id = ${customerId} and kind in ('referral', 'referral_reversal')`;
  return row.total as number;
};

const refusal = async (promise: Promise<unknown>) => {
  try {
    await promise;
  } catch (error) {
    return error instanceof DomainError ? error.code : error;
  }
  return null;
};

describe("le code de parrainage", () => {
  it("est tiré une fois par client, sur 6 caractères lisibles, et ne change plus", async () => {
    const code = await ensureReferralCode(t.db, referrerId);
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
    expect(await ensureReferralCode(t.db, referrerId)).toBe(code);
    const card = await getLoyaltyCard(t.db, referrerId, NOW);
    expect(card.referral).toEqual({ code, points: 5 });
  });

  it("n'est jamais le même pour deux clients (la base refuse un doublon)", async () => {
    const ids = [referrerId];
    for (let i = 0; i < 30; i++) ids.push(await createCustomer(t.sql));
    const codes = await Promise.all(ids.map((id) => ensureReferralCode(t.db, id)));
    expect(new Set(codes).size).toBe(codes.length);
    const other = ids[1];
    await expect(t.sql`update customer set referral_code = ${codes[0]} where id = ${other}`).rejects.toThrow();
  });

  it("n'apparaît pas quand le parrainage est arrêté (0 point)", async () => {
    await t.sql`update salon_settings set referral_points = 0`;
    expect((await getLoyaltyCard(t.db, referrerId, NOW)).referral).toBeNull();
  });
});

describe("à l'inscription", () => {
  it("le code (majuscules ou non, espaces) relie le nouveau client à son parrain", async () => {
    const code = await ensureReferralCode(t.db, referrerId);
    const result = await signUp("thomas@exemple.fr", ` ${code.slice(0, 3).toLowerCase()} ${code.slice(3)} `);
    expect(result.ok).toBe(true);
    const [row] = await t.sql`select referred_by_customer_id, referred_at from customer where email = 'thomas@exemple.fr'`;
    expect(row.referred_by_customer_id).toBe(referrerId);
    expect(row.referred_at).toEqual(NOW);
  });

  it("sans code, rien ne change", async () => {
    const result = await signUp("thomas@exemple.fr", "");
    expect(result.ok).toBe(true);
    const [row] = await t.sql`select referred_by_customer_id from customer where email = 'thomas@exemple.fr'`;
    expect(row.referred_by_customer_id).toBeNull();
  });

  it("un code inconnu est refusé sur le champ, sans créer de compte", async () => {
    const result = await signUp("thomas@exemple.fr", "ZZZZ22");
    expect(result).toMatchObject({ ok: false, error: "invalid", fieldErrors: { referralCode: expect.any(String) } });
    const malformed = await signUp("thomas@exemple.fr", "abc");
    expect(malformed).toMatchObject({ ok: false, fieldErrors: { referralCode: expect.any(String) } });
    expect(await t.sql`select id from customer where email = 'thomas@exemple.fr'`).toHaveLength(0);
  });

  it("une fiche déjà venue au salon qui crée son compte ne peut pas être parrainée", async () => {
    const [fiche] = await t.sql`insert into customer (first_name, email, origin) values ('Thomas', 'thomas@exemple.fr', 'salon')
                                returning id`;
    await book(fiche.id);
    const code = await ensureReferralCode(t.db, referrerId);
    const result = await registerCustomer(
      t.db,
      newBrowser(),
      { firstName: "Thomas", lastName: "Durand", email: "thomas@exemple.fr", password: "motdepasse", acceptTerms: true, referralCode: code },
      { ip: "1.2.3.4", now: LATER },
    );
    expect(result).toMatchObject({ ok: false, fieldErrors: { referralCode: expect.stringContaining("nouveaux clients") } });
  });

  it("une fiche importée avec des passages (ancien fichier) non plus", async () => {
    await t.sql`insert into customer (first_name, email, origin, legacy_visits) values ('Thomas', 'thomas@exemple.fr', 'import', 4)`;
    const result = await signUp("thomas@exemple.fr", await ensureReferralCode(t.db, referrerId));
    expect(result).toMatchObject({ ok: false, fieldErrors: { referralCode: expect.any(String) } });
  });
});

describe("les points (R-104)", () => {
  it("parrain et filleul reçoivent 5 points à la première visite honorée du filleul, pas avant, une seule fois", async () => {
    const thomas = await signUpReferred();
    await book(thomas);
    expect(await referralPoints(thomas, NOW)).toBe(0);
    expect(await referralPoints(referrerId, NOW)).toBe(0);

    expect(await referralPoints(thomas)).toBe(5);
    expect(await referralPoints(referrerId)).toBe(5);
    await book(thomas); // deuxième visite : rien de plus
    expect(await referralPoints(thomas)).toBe(5);
    expect(await referralPoints(referrerId)).toBe(5);
    // La coupe rapporte en plus ses propres points (5) au filleul ; le parrain, venu nulle part, n'a que le parrainage.
    expect((await getLoyaltyCard(t.db, referrerId, LATER)).balance).toBe(5);
  });

  it("sans plafond : chaque filleul rapporte au parrain", async () => {
    for (const email of ["a@exemple.fr", "b@exemple.fr", "c@exemple.fr"]) await book(await signUpReferred(email));
    expect(await referralPoints(referrerId)).toBe(15);
    const view = await referralViewFor(t.db, referrerId, LATER);
    expect(view.referrals).toHaveLength(3);
    expect(view.referrals.every((r) => r.rewarded)).toBe(true);
  });

  it("si la visite devient un lapin, les points sont retirés aux deux, puis rendus à la visite honorée suivante", async () => {
    const thomas = await signUpReferred();
    const first = await book(thomas);
    expect(await referralPoints(referrerId)).toBe(5);
    await markNoShow(t.db, { appointmentId: first, authorStaffId: ENES }, LATER);
    expect(await referralPoints(referrerId)).toBe(0);
    expect(await referralPoints(thomas)).toBe(0);
    await book(thomas);
    expect(await referralPoints(referrerId)).toBe(5);
    expect(await referralPoints(thomas)).toBe(5);
  });

  it("un retrait ne fait jamais passer le solde sous 0 (R-100)", async () => {
    const thomas = await signUpReferred();
    const first = await book(thomas);
    expect(await referralPoints(referrerId)).toBe(5);
    await adjustBalance(t.db, { customerId: referrerId, delta: -5, reason: "test", managerActorId: MANAGER }, LATER);
    await markNoShow(t.db, { appointmentId: first, authorStaffId: ENES }, LATER);
    const card = await getLoyaltyCard(t.db, referrerId, LATER);
    expect(card.balance).toBe(0);
  });

  it("suit le réglage du salon ; rien si la fidélité est arrêtée", async () => {
    await t.sql`update salon_settings set referral_points = 8`;
    const thomas = await signUpReferred();
    await book(thomas);
    expect(await referralPoints(referrerId)).toBe(8);

    const other = await signUpReferred("autre@exemple.fr");
    await book(other);
    await t.sql`update salon_settings set loyalty_enabled = false`;
    await getLoyaltyCard(t.db, other, LATER);
    const [row] = await t.sql`select count(*)::int as n from loyalty_entry where customer_id = ${other}`;
    expect(row.n).toBe(0);
  });

  it("le compte de démonstration Apple ne parraine rien et n'est jamais récompensé (R-103)", async () => {
    const thomas = await signUpReferred();
    await t.sql`update customer set apple_review = true where id = ${thomas}`;
    await book(thomas);
    expect(await referralPoints(referrerId)).toBe(0);
  });

  it("l'historique dit d'où viennent les points", async () => {
    const thomas = await signUpReferred();
    await book(thomas);
    const parrain = await getLoyaltyCard(t.db, referrerId, LATER);
    expect(parrain.history.map(loyaltyEntryLabel)).toEqual(["Parrainage de Thomas"]);
    const filleul = await getLoyaltyCard(t.db, thomas, LATER);
    expect(filleul.history.map(loyaltyEntryLabel)).toContain("Bienvenue : parrainage");
  });
});

describe("par le gérant, sur la fiche client", () => {
  it("pose le parrain d'un nouveau client avec le code du parrain (journal)", async () => {
    const thomas = await createCustomer(t.sql, { name: "Thomas", withoutAccount: true });
    const code = await ensureReferralCode(t.db, referrerId);
    await setReferrerByManager(t.db, { customerId: thomas, code, managerActorId: MANAGER }, NOW);
    const view = await referralViewFor(t.db, thomas, NOW);
    expect(view.referredBy).toEqual({ id: referrerId, firstName: "Karim" });
    const [audit] = await t.sql`select action from audit_log where entity_id = ${thomas} and action = 'referral.set'`;
    expect(audit).toBeDefined();
    await book(thomas);
    expect(await referralPoints(referrerId)).toBe(5);
  });

  it("le jour de la première visite compte encore, mais pas un client déjà venu avant", async () => {
    const thomas = await createCustomer(t.sql, { name: "Thomas", withoutAccount: true });
    await book(thomas); // mardi 3 novembre
    const code = await ensureReferralCode(t.db, referrerId);
    // Le soir même de sa visite : encore un nouveau client.
    await setReferrerByManager(t.db, { customerId: thomas, code, managerActorId: MANAGER }, paris("2026-11-03", "19:00"));
    expect(await referralPoints(referrerId)).toBe(5);

    const old = await createCustomer(t.sql, { name: "Paul" });
    await book(old);
    expect(await refusal(setReferrerByManager(t.db, { customerId: old, code, managerActorId: MANAGER }, LATER))).toBe(
      "referral_not_new_customer",
    );
  });

  it("refuse un code inconnu, le client lui-même, un deuxième parrain et deux clients qui se parrainent", async () => {
    const thomas = await createCustomer(t.sql, { name: "Thomas" });
    const karimCode = await ensureReferralCode(t.db, referrerId);
    const thomasCode = await ensureReferralCode(t.db, thomas);
    const set = (customerId: string, code: string) =>
      refusal(setReferrerByManager(t.db, { customerId, code, managerActorId: MANAGER }, NOW));
    expect(await set(thomas, "ZZZZ22")).toBe("referral_code_unknown");
    expect(await set(thomas, thomasCode)).toBe("referral_self");
    expect(await set(thomas, karimCode)).toBeNull();
    expect(await set(thomas, karimCode)).toBe("referral_already_set");
    expect(await set(referrerId, thomasCode)).toBe("referral_self");
  });

  it("retire un parrain posé par erreur, tant que les points ne sont pas donnés", async () => {
    const thomas = await signUpReferred();
    await removeReferrerByManager(t.db, { customerId: thomas, managerActorId: MANAGER }, NOW);
    expect((await referralViewFor(t.db, thomas, NOW)).referredBy).toBeNull();
    expect(await refusal(removeReferrerByManager(t.db, { customerId: thomas, managerActorId: MANAGER }, NOW))).toBe(
      "referral_not_set",
    );

    const paul = await signUpReferred("paul@exemple.fr");
    await book(paul);
    expect(await refusal(removeReferrerByManager(t.db, { customerId: paul, managerActorId: MANAGER }, LATER))).toBe(
      "referral_already_rewarded",
    );
  });
});

describe("fusion de deux fiches (D-79)", () => {
  it("les points et le parrainage suivent la fiche gardée", async () => {
    const account = await signUpReferred();
    await book(account);
    await getLoyaltyCard(t.db, account, LATER);
    await getLoyaltyCard(t.db, referrerId, LATER);
    const fiche = await createCustomer(t.sql, { name: "Thomas", withoutAccount: true });
    const { keptId } = await mergeCustomers(t.db, { keepId: fiche, mergeId: account, actorId: MANAGER }, LATER);
    expect(keptId).toBe(account);
    expect(await referralPoints(referrerId)).toBe(5);
    expect(await referralPoints(account)).toBe(5);

    // Le parrain fusionné avec une autre fiche : ses filleuls le suivent.
    const other = await createCustomer(t.sql, { name: "Karim", withoutAccount: true });
    const merged = await mergeCustomers(t.db, { keepId: other, mergeId: referrerId, actorId: MANAGER }, LATER);
    const [row] = await t.sql`select referred_by_customer_id from customer where id = ${account}`;
    expect(row.referred_by_customer_id).toBe(merged.keptId);
    expect(await referralPoints(merged.keptId)).toBe(5);
  });
});
