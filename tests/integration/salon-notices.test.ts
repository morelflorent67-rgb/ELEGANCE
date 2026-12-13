import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { DomainError } from "../../src/lib/domain-error";
import {
  cancelAppointment,
  createAppointment,
  rescheduleAppointment,
  salonCancelAppointment,
} from "../../src/modules/booking";
import { registerDevice } from "../../src/modules/push/devices";
import {
  pendingSalonNotices,
  processSalonNotices,
  salonNoticeMessage,
  salonNotificationStatus,
  shortCustomerName,
} from "../../src/modules/push/salon-notices";
import { setSalonNotifications } from "../../src/modules/push/salon-recipients";
import { createFakePush } from "../../src/modules/push/transport";
import { COUPE, ENES, NOW, ORHAN, connectTestDb, createCustomer, paris } from "./helpers";

// R-107 (lot 35, D-138) : le gérant reçoit dans l'app les RDV pris, déplacés ou annulés par les clients.

const t = connectTestDb();
const MANAGER_TOKEN = "c".repeat(64);
const CLIENT_TOKEN = "d".repeat(64);
const SATURDAY = "2026-11-07";

let customerId: string;
let managerId: string;

beforeEach(async () => {
  await t.reset();
  await t.sql`update salon_settings set change_cutoff_hours = 48, max_upcoming_per_customer = 50`;
  customerId = await createCustomer(t.sql, { name: "Florent" });
  await t.sql`update customer set last_name = 'Morel' where id = ${customerId}`;
  managerId = await createCustomer(t.sql, { name: "Gérant" });
  await setSalonNotifications(t.db, { customerId: managerId, enabled: true, actorId: null }, NOW);
  await registerDevice(t.db, managerId, MANAGER_TOKEN);
  await registerDevice(t.db, customerId, CLIENT_TOKEN);
});
afterAll(() => t.close());

const book = (time = "10:00", source: "online" | "salon" = "online", who = customerId) =>
  createAppointment(
    t.db,
    {
      customerId: who,
      serviceIds: [COUPE],
      staffId: ORHAN,
      startsAt: paris(SATURDAY, time),
      source,
    },
    NOW,
  );
const notices = () =>
  t.sql`select kind, starts_at, previous_starts_at from salon_notice order by created_at, kind`;

describe("R-107 : quelles actions sont annoncées au salon", () => {
  it("un RDV pris en ligne (site, app, place libérée) ; pas un RDV pris à la tablette", async () => {
    await book("10:00", "online");
    await book("11:00", "salon");
    expect(await notices()).toEqual([
      { kind: "booked", starts_at: paris(SATURDAY, "10:00"), previous_starts_at: null },
    ]);
  });

  it("un déplacement et une annulation par le client ; pas une annulation par le salon", async () => {
    const a = await book("10:00");
    const b = await book("11:00");
    await rescheduleAppointment(
      t.db,
      { customerId, appointmentId: a.id, staffId: ORHAN, startsAt: paris(SATURDAY, "14:00") },
      NOW,
    );
    await cancelAppointment(t.db, { customerId, appointmentId: b.id }, NOW);
    const c = await book("16:00");
    await salonCancelAppointment(t.db, { appointmentId: c.id }, NOW);

    const kinds = (await notices()).map((n) => n.kind);
    expect(kinds.filter((k) => k === "moved")).toHaveLength(1);
    expect(kinds.filter((k) => k === "cancelled")).toHaveLength(1);
    const [moved] = await t.sql`select * from salon_notice where kind = 'moved'`;
    expect(moved.previous_starts_at).toEqual(paris(SATURDAY, "10:00"));
    expect(moved.starts_at).toEqual(paris(SATURDAY, "14:00"));
  });

  it("rien pour le compte de démonstration d'Apple (R-103)", async () => {
    await t.sql`update customer set apple_review = true where id = ${customerId}`;
    await book();
    expect(await notices()).toHaveLength(0);
  });
});

describe("R-107 : l'envoi", () => {
  it("part une seule fois, aux seuls comptes marqués, avec le prénom et l'initiale du nom", async () => {
    await book("10:00");
    const push = createFakePush();
    expect(await processSalonNotices(t.db, push, NOW)).toBe(1);
    expect(push.sent).toHaveLength(1);
    expect(push.sent[0].token).toBe(MANAGER_TOKEN);
    expect(push.sent[0].message).toEqual({
      title: "Nouveau rendez-vous",
      body: "Florent M. a pris RDV le samedi 7 novembre à 10:00 avec Orhan.",
      data: { kind: "salon" },
    });
    expect(await processSalonNotices(t.db, push, NOW)).toBe(0);
    expect(push.sent).toHaveLength(1);
  });

  it("plusieurs comptes peuvent la recevoir ; un compte décoché ne reçoit plus rien", async () => {
    const other = await createCustomer(t.sql, { name: "Associé" });
    await setSalonNotifications(t.db, { customerId: other, enabled: true, actorId: null }, NOW);
    await registerDevice(t.db, other, "e".repeat(64));
    await book("10:00");
    const push = createFakePush();
    await processSalonNotices(t.db, push, NOW);
    expect(push.sent.map((s) => s.token).sort()).toEqual([MANAGER_TOKEN, "e".repeat(64)]);

    await setSalonNotifications(t.db, { customerId: other, enabled: false, actorId: null }, NOW);
    await book("11:00");
    const again = createFakePush();
    await processSalonNotices(t.db, again, NOW);
    expect(again.sent.map((s) => s.token)).toEqual([MANAGER_TOKEN]);
  });

  it("sans clés sur le serveur, rien n'est pris : l'avis attend", async () => {
    await book("10:00");
    expect(await processSalonNotices(t.db, undefined, NOW)).toBe(0);
    expect(await pendingSalonNotices(t.db)).toBe(1);
  });

  it("un avis de plus de 2 heures n'est plus envoyé, mais il est retiré de la file", async () => {
    await book("10:00");
    const push = createFakePush();
    const later = new Date(NOW.getTime() + 3 * 3_600_000);
    expect(await processSalonNotices(t.db, push, later)).toBe(0);
    expect(push.sent).toHaveLength(0);
    expect(await pendingSalonNotices(t.db)).toBe(0);
  });

  it("oublie un appareil qu'Apple ne connaît plus", async () => {
    await book("10:00");
    const push = createFakePush(() => "invalid_token");
    await processSalonNotices(t.db, push, NOW);
    expect(await t.sql`select 1 from push_device where token = ${MANAGER_TOKEN}`).toHaveLength(0);
  });
});

describe("R-107 : textes", () => {
  it("prénom et initiale ; « Un client » sans prénom (fiche supprimée)", () => {
    expect(shortCustomerName("Florent", "Morel")).toBe("Florent M.");
    expect(shortCustomerName("Florent", null)).toBe("Florent");
    expect(shortCustomerName(null, null)).toBe("Un client");
  });

  it("déplacement et annulation disent l'action et les heures", () => {
    const base = { customerName: "Florent M.", staffFirstName: "Orhan" };
    expect(
      salonNoticeMessage({
        ...base,
        kind: "moved",
        startsAt: paris("2027-01-14", "11:00"),
        previousStartsAt: paris("2027-01-12", "10:00"),
      }).body,
    ).toBe(
      "Florent M. a déplacé son RDV du mardi 12 janvier à 10:00 au jeudi 14 janvier à 11:00 avec Orhan.",
    );
    const cancelled = salonNoticeMessage({
      ...base,
      kind: "cancelled",
      startsAt: paris("2027-01-12", "10:00"),
      previousStartsAt: null,
    });
    expect(cancelled.title).toBe("Rendez-vous annulé");
    expect(cancelled.body).toBe(
      "Florent M. a annulé son RDV du mardi 12 janvier à 10:00 avec Orhan.",
    );
  });
});

describe("R-107 : le gérant coche le compte", () => {
  it("seulement une fiche qui a un compte ; inscrit au journal ; l'état se relit", async () => {
    const walkIn = await createCustomer(t.sql, { withoutAccount: true });
    const error = await setSalonNotifications(
      t.db,
      { customerId: walkIn, enabled: true, actorId: null },
      NOW,
    ).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(DomainError);
    expect((error as DomainError).code).toBe("no_app_account");

    expect(await salonNotificationStatus(t.db, managerId)).toEqual({ enabled: true, devices: 1 });
    const [entry] =
      await t.sql`select actor_type, entity_id from audit_log where action = 'customer.salon_notifications_on'`;
    expect(entry).toEqual({ actor_type: "manager", entity_id: managerId });
    expect(ENES).toBeTruthy();
  });
});
