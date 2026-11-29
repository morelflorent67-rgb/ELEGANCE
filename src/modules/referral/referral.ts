import { and, asc, eq, gte, inArray, isNull, lt, sql } from "drizzle-orm";
import { DateTime } from "luxon";
import type { Database } from "@/db/types";
import { appointment, customer, loyaltyEntry, salonSettings } from "@/db/schema";
import { DomainError } from "@/lib/domain-error";
import { recordAudit } from "@/modules/audit/record";
import { isHonored } from "@/modules/appointments/status";
import { generateReferralCode, normalizeReferralCode } from "./code";

// Parrainage (R-104, D-128). Chaque client a un code unique. Un nouveau client donne le code de son parrain à
// l'inscription (site ou app), ou le gérant le pose sur sa fiche. À la première visite honorée du filleul (R-51), le
// parrain et le filleul reçoivent chacun `salon_settings.referral_points` points sur leur carte de fidélité. Comme les
// gains de passage (D-114), ces points se calculent à la demande (`settleReferralsInTransaction`, appelée par
// `settleLoyalty`) : si cette visite devient un lapin, ils sont retirés, puis rendus à la visite honorée suivante.

const ATTEMPTS = 8;

const isUniqueViolation = (error: unknown) => {
  const e = error as { code?: string; cause?: { code?: string } };
  return (e.code ?? e.cause?.code) === "23505";
};

/** Le code du client, tiré au hasard la première fois qu'on le lit (une fiche n'en change jamais). */
export async function ensureReferralCode(db: Database, customerId: string): Promise<string> {
  for (let i = 0; i < ATTEMPTS; i++) {
    const [row] = await db
      .select({ code: customer.referralCode })
      .from(customer)
      .where(eq(customer.id, customerId));
    if (!row) throw new DomainError("unknown_customer");
    if (row.code) return row.code;
    try {
      // Savepoint : un tirage déjà pris ne doit pas annuler la transaction de l'appelant.
      const [set] = await db.transaction((tx) =>
        tx
          .update(customer)
          .set({ referralCode: generateReferralCode() })
          .where(and(eq(customer.id, customerId), isNull(customer.referralCode)))
          .returning({ code: customer.referralCode }),
      );
      if (set?.code) return set.code;
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
    }
  }
  throw new Error("Impossible de tirer un code de parrainage libre");
}

/** Le parrain qui a ce code (fiche active), ou null. */
export async function findReferrerByCode(
  db: Database,
  raw: string,
): Promise<{ id: string; firstName: string | null } | null> {
  const code = normalizeReferralCode(raw);
  if (!code) return null;
  const [row] = await db
    .select({ id: customer.id, firstName: customer.firstName })
    .from(customer)
    .where(and(eq(customer.referralCode, code), isNull(customer.anonymizedAt)));
  return row ?? null;
}

async function settingsOf(db: Database) {
  const [row] = await db
    .select({
      timezone: salonSettings.timezone,
      points: salonSettings.referralPoints,
      loyaltyEnabled: salonSettings.loyaltyEnabled,
    })
    .from(salonSettings);
  return row ?? { timezone: "Europe/Paris", points: 0, loyaltyEnabled: false };
}

const startOfDay = (now: Date, zone: string) => DateTime.fromJSDate(now, { zone }).startOf("day").toJSDate();

/**
 * « Nouveau client » (R-104) : aucune visite honorée avant aujourd'hui et aucun passage repris de l'ancien fichier. Le
 * jour même compte encore : le gérant peut poser le parrain pendant la première visite.
 */
export async function isNewCustomer(db: Database, customerId: string, now: Date): Promise<boolean> {
  const { timezone } = await settingsOf(db);
  const [row] = await db
    .select({ legacyVisits: customer.legacyVisits })
    .from(customer)
    .where(eq(customer.id, customerId));
  if (!row) throw new DomainError("unknown_customer");
  if ((row.legacyVisits ?? 0) > 0) return false;
  const before = await db
    .select({ status: appointment.status, startsAt: appointment.startsAt, endsAt: appointment.endsAt })
    .from(appointment)
    .where(and(eq(appointment.customerId, customerId), lt(appointment.startsAt, startOfDay(now, timezone))));
  return !before.some((a) => isHonored(a, now));
}

/**
 * Pose le parrain d'un client, dans la transaction de l'appelant (fiche du client déjà verrouillée ou tout juste créée).
 * Refus : `referral_code_unknown`, `referral_self`, `referral_already_set`, `referral_not_new_customer`.
 */
export async function attachReferrer(
  tx: Database,
  input: { customerId: string; code: string },
  now: Date,
): Promise<{ referrerId: string }> {
  const referrer = await findReferrerByCode(tx, input.code);
  if (!referrer) throw new DomainError("referral_code_unknown");
  if (referrer.id === input.customerId) throw new DomainError("referral_self");
  const [row] = await tx
    .select({ referredBy: customer.referredByCustomerId })
    .from(customer)
    .where(eq(customer.id, input.customerId));
  if (!row) throw new DomainError("unknown_customer");
  if (row.referredBy) throw new DomainError("referral_already_set");
  // Deux clients ne se parrainent pas l'un l'autre.
  const [back] = await tx
    .select({ id: customer.id })
    .from(customer)
    .where(and(eq(customer.id, referrer.id), eq(customer.referredByCustomerId, input.customerId)));
  if (back) throw new DomainError("referral_self");
  if (!(await isNewCustomer(tx, input.customerId, now))) throw new DomainError("referral_not_new_customer");
  await tx
    .update(customer)
    .set({ referredByCustomerId: referrer.id, referredAt: now })
    .where(eq(customer.id, input.customerId));
  return { referrerId: referrer.id };
}

const lock = (tx: Database, customerId: string) =>
  tx.select({ id: customer.id }).from(customer).where(eq(customer.id, customerId)).for("update");

/** Le gérant pose le parrain d'un client (code donné par le parrain). Journal d'audit. */
export async function setReferrerByManager(
  db: Database,
  input: { customerId: string; code: string; managerActorId: string },
  now: Date = new Date(),
): Promise<void> {
  await db.transaction(async (tx) => {
    const [row] = await lock(tx, input.customerId);
    if (!row) throw new DomainError("unknown_customer");
    const { referrerId } = await attachReferrer(tx, input, now);
    await recordAudit(
      tx,
      {
        actorType: "manager",
        actorId: input.managerActorId,
        action: "referral.set",
        entity: "customer",
        entityId: input.customerId,
        after: { referrerId },
      },
      now,
    );
  });
}

async function rewardedNet(tx: Database, refereeId: string): Promise<number> {
  const [row] = await tx
    .select({ total: sql<number>`coalesce(sum(${loyaltyEntry.points}), 0)::int` })
    .from(loyaltyEntry)
    .where(and(eq(loyaltyEntry.referralCustomerId, refereeId), eq(loyaltyEntry.customerId, refereeId)));
  return row?.total ?? 0;
}

/** Le gérant retire un parrain posé par erreur, tant que les points du parrainage n'ont pas été donnés. */
export async function removeReferrerByManager(
  db: Database,
  input: { customerId: string; managerActorId: string },
  now: Date = new Date(),
): Promise<void> {
  await db.transaction(async (tx) => {
    const [row] = await tx
      .select({ referredBy: customer.referredByCustomerId })
      .from(customer)
      .where(eq(customer.id, input.customerId))
      .for("update");
    if (!row) throw new DomainError("unknown_customer");
    if (!row.referredBy) throw new DomainError("referral_not_set");
    if ((await rewardedNet(tx, input.customerId)) > 0 || (await qualifyingVisit(tx, input.customerId, now))) {
      throw new DomainError("referral_already_rewarded");
    }
    await tx
      .update(customer)
      .set({ referredByCustomerId: null, referredAt: null })
      .where(eq(customer.id, input.customerId));
    await recordAudit(
      tx,
      {
        actorType: "manager",
        actorId: input.managerActorId,
        action: "referral.removed",
        entity: "customer",
        entityId: input.customerId,
        before: { referrerId: row.referredBy },
      },
      now,
    );
  });
}

/** La première visite honorée du filleul depuis le jour du parrainage : celle qui donne les points (null : pas encore). */
async function qualifyingVisit(tx: Database, refereeId: string, now: Date): Promise<string | null> {
  const [row] = await tx
    .select({ referredAt: customer.referredAt, appleReview: customer.appleReview })
    .from(customer)
    .where(eq(customer.id, refereeId));
  if (!row?.referredAt || row.appleReview) return null;
  const { timezone } = await settingsOf(tx);
  const from = startOfDay(row.referredAt, timezone);
  const visits = await tx
    .select({ id: appointment.id, status: appointment.status, startsAt: appointment.startsAt, endsAt: appointment.endsAt })
    .from(appointment)
    .where(and(eq(appointment.customerId, refereeId), gte(appointment.startsAt, from)))
    .orderBy(asc(appointment.startsAt));
  return visits.find((a) => isHonored(a, now))?.id ?? null;
}

/**
 * Écrit les points de parrainage dus au client `customerId` (comme filleul et comme parrain), à appeler sous le verrou
 * de sa fiche, dans `settleLoyalty`, programme de fidélité actif. Idempotent : on écrit la différence entre ce qui est
 * dû et ce qui est déjà écrit pour chaque filleul. Un retrait ne fait jamais passer le solde sous 0 (R-100) : il est
 * borné au solde, le reste sera retiré plus tard.
 */
export async function settleReferralsInTransaction(
  tx: Database,
  customerId: string,
  now: Date,
  balance: () => Promise<number>,
): Promise<void> {
  const settings = await settingsOf(tx);
  const [me] = await tx
    .select({ referredBy: customer.referredByCustomerId, appleReview: customer.appleReview })
    .from(customer)
    .where(eq(customer.id, customerId));
  if (!me || me.appleReview) return;
  const referees = (
    await tx.select({ id: customer.id }).from(customer).where(eq(customer.referredByCustomerId, customerId))
  ).map((r) => r.id);
  if (me.referredBy) referees.push(customerId);
  if (referees.length === 0) return;

  const written = await tx
    .select({
      referee: loyaltyEntry.referralCustomerId,
      kind: loyaltyEntry.kind,
      points: loyaltyEntry.points,
      createdAt: loyaltyEntry.createdAt,
    })
    .from(loyaltyEntry)
    .where(and(eq(loyaltyEntry.customerId, customerId), inArray(loyaltyEntry.referralCustomerId, referees)))
    .orderBy(asc(loyaltyEntry.createdAt));

  for (const referee of referees) {
    const mine = written.filter((w) => w.referee === referee);
    const net = mine.reduce((sum, w) => sum + w.points, 0);
    const visit = await qualifyingVisit(tx, referee, now);
    // Points rétablis après un retrait : les mêmes qu'au premier don, même si le réglage a changé entre-temps.
    const lastGift = [...mine].reverse().find((w) => w.kind === "referral");
    const wanted = visit ? (lastGift?.points ?? settings.points) : 0;
    let diff = wanted - net;
    if (diff < 0) diff = Math.max(diff, -(await balance()));
    if (diff === 0) continue;
    await tx.insert(loyaltyEntry).values({
      customerId,
      appointmentId: visit,
      referralCustomerId: referee,
      kind: diff > 0 ? "referral" : "referral_reversal",
      points: diff,
      actorType: "system",
      createdAt: now,
    });
  }
}

export interface ReferralView {
  /** Code à partager. */
  code: string;
  /** Points donnés à chacun (0 : parrainage arrêté). */
  points: number;
  /** Parrain du client, s'il en a un. */
  referredBy: { id: string; firstName: string } | null;
  /** Filleuls : prénom et points déjà donnés ou non. */
  referrals: { id: string; firstName: string; rewarded: boolean }[];
  /** Le gérant peut encore poser un parrain (nouveau client sans parrain). */
  canSetReferrer: boolean;
}

/** Le parrainage d'un client : son code, son parrain, ses filleuls. Lecture après `settleLoyalty`. */
export async function referralViewFor(db: Database, customerId: string, now: Date = new Date()): Promise<ReferralView> {
  const settings = await settingsOf(db);
  const code = await ensureReferralCode(db, customerId);
  const [me] = await db
    .select({ referredBy: customer.referredByCustomerId })
    .from(customer)
    .where(eq(customer.id, customerId));
  const [parent] = me?.referredBy
    ? await db
        .select({ id: customer.id, firstName: customer.firstName })
        .from(customer)
        .where(eq(customer.id, me.referredBy))
    : [];
  const children = await db
    .select({ id: customer.id, firstName: customer.firstName, referredAt: customer.referredAt })
    .from(customer)
    .where(eq(customer.referredByCustomerId, customerId))
    .orderBy(asc(customer.referredAt));
  const gifts = children.length
    ? await db
        .select({ referee: loyaltyEntry.referralCustomerId, points: loyaltyEntry.points })
        .from(loyaltyEntry)
        .where(
          and(
            eq(loyaltyEntry.customerId, customerId),
            inArray(
              loyaltyEntry.referralCustomerId,
              children.map((c) => c.id),
            ),
          ),
        )
    : [];
  return {
    code,
    points: settings.loyaltyEnabled ? settings.points : 0,
    referredBy: parent ? { id: parent.id, firstName: parent.firstName || "Client" } : null,
    referrals: children.map((c) => ({
      id: c.id,
      firstName: c.firstName || "Client",
      rewarded: gifts.filter((g) => g.referee === c.id).reduce((s, g) => s + g.points, 0) > 0,
    })),
    canSetReferrer: !parent && (await isNewCustomer(db, customerId, now)),
  };
}
