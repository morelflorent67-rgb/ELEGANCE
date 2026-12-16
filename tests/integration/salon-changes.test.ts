import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { DomainError, type DomainErrorCode } from "../../src/lib/domain-error";
import { getSlotsForRange } from "../../src/modules/availability";
import { loadDayPlanning } from "../../src/modules/planning";
import {
  cancelAppointment,
  createAppointment,
  loadSalonMovable,
  markNoShow,
  rescheduleAppointment,
  salonCancelAppointment,
  salonRescheduleAppointment,
  undoNoShow,
} from "../../src/modules/booking";
import {
  COUPE,
  ENES,
  NOW,
  ORHAN,
  TAHA,
  connectTestDb,
  createCustomer,
  insertAppointment,
  paris,
} from "./helpers";

const t = connectTestDb();
let customerId: string;

beforeEach(async () => {
  await t.reset();
  customerId = await createCustomer(t.sql);
  // Scénarios écrits avec les délais d'origine (48 h, 72 h) : ils vérifient que le délai vient du réglage. Les valeurs
  // actuelles (1 h et 24 h, D-63 et D-64) ont leurs propres tests.
  await t.sql`update salon_settings set change_cutoff_hours = 48, reminder_hours = 72`;
});
afterAll(() => t.close());

// « Maintenant » : lundi 2 novembre 2026, 8 h. Mardi 3, 10 h est dans 26 h : trop tard pour le client (48 h), pas pour le salon.
const TUESDAY = "2026-11-03";

async function expectRefused(promise: Promise<unknown>, code: DomainErrorCode) {
  const error = await promise.then(
    () => null,
    (e: unknown) => e,
  );
  expect(error, `une erreur « ${code} » était attendue`).toBeInstanceOf(DomainError);
  expect((error as DomainError).code).toBe(code);
}

const book = (overrides: Partial<Parameters<typeof createAppointment>[1]> = {}, now = NOW) =>
  createAppointment(
    t.db,
    {
      customerId,
      serviceIds: [COUPE],
      staffId: ORHAN,
      startsAt: paris(TUESDAY, "10:00"),
      source: "online",
      ...overrides,
    },
    now,
  );

const status = async (id: string) =>
  (await t.sql`select status from appointment where id = ${id}`)[0].status as string;
const outbox = (type: string) => t.sql`select * from email_outbox where type = ${type}`;
const audit = (action: string) => t.sql`select * from audit_log where action = ${action}`;

describe("R-33 : le salon annule à tout moment, et le client en est prévenu", () => {
  it("annule un RDV que le client ne peut plus annuler (moins de 48 h)", async () => {
    const created = await book();
    await expectRefused(
      cancelAppointment(t.db, { customerId, appointmentId: created.id }, NOW),
      "change_too_late",
    );

    const result = await salonCancelAppointment(
      t.db,
      { appointmentId: created.id, authorStaffId: ENES },
      NOW,
    );
    expect(result).toEqual({ alreadyCancelled: false });
    expect(await status(created.id)).toBe("cancelled_by_salon");
  });

  it("met l'email d'annulation en file, marqué « décidé par le salon »", async () => {
    const created = await book();
    await salonCancelAppointment(t.db, { appointmentId: created.id, authorStaffId: ENES }, NOW);
    const mails = await outbox("cancellation");
    expect(mails).toHaveLength(1);
    expect(mails[0]).toMatchObject({
      status: "pending",
      appointment_id: created.id,
      dedupe_key: `cancellation:${created.id}`,
      payload: { by: "salon" },
    });
  });

  it("libère le créneau", async () => {
    const created = await book();
    await salonCancelAppointment(t.db, { appointmentId: created.id, authorStaffId: ENES }, NOW);
    const other = await createCustomer(t.sql);
    await book({ customerId: other });
  });

  it("annule aussi un RDV en cours, mais pas un RDV terminé", async () => {
    const inProgress = paris(TUESDAY, "10:00");
    const created = await book();
    const during = new Date(inProgress.getTime() + 10 * 60_000);
    await salonCancelAppointment(t.db, { appointmentId: created.id, authorStaffId: ENES }, during);
    expect(await status(created.id)).toBe("cancelled_by_salon");

    const other = await createCustomer(t.sql);
    const finished = await book({ customerId: other });
    const after = new Date(inProgress.getTime() + 30 * 60_000); // 10 h 30 : fini
    await expectRefused(
      salonCancelAppointment(t.db, { appointmentId: finished.id, authorStaffId: ENES }, after),
      "appointment_over",
    );
    expect(await status(finished.id)).toBe("confirmed");
  });

  it("rejouer l'annulation ne renvoie pas un second email", async () => {
    const created = await book();
    await salonCancelAppointment(t.db, { appointmentId: created.id, authorStaffId: ENES }, NOW);
    const again = await salonCancelAppointment(
      t.db,
      { appointmentId: created.id, authorStaffId: ENES },
      NOW,
    );
    expect(again).toEqual({ alreadyCancelled: true });
    expect(await outbox("cancellation")).toHaveLength(1);
    expect(await audit("appointment.cancelled")).toHaveLength(1);
  });

  it("refuse un RDV déjà annulé par le client", async () => {
    const early = paris("2026-11-10", "10:00"); // à plus de 48 h : le client peut annuler
    const created = await book({ startsAt: early });
    await cancelAppointment(t.db, { customerId, appointmentId: created.id }, NOW);
    await expectRefused(
      salonCancelAppointment(t.db, { appointmentId: created.id, authorStaffId: ENES }, NOW),
      "not_modifiable",
    );
  });

  it("refuse un RDV inconnu", async () => {
    await expectRefused(
      salonCancelAppointment(
        t.db,
        { appointmentId: "00000000-0000-4000-8000-0000000000ff", authorStaffId: ENES },
        NOW,
      ),
      "appointment_not_found",
    );
  });
});

describe("R-74 : l'auteur est choisi sur la tablette et inscrit au journal", () => {
  it("inscrit l'annulation au journal avec l'auteur, l'ancien et le nouvel état", async () => {
    const created = await book();
    await salonCancelAppointment(t.db, { appointmentId: created.id, authorStaffId: ENES }, NOW);
    const [entry] = await audit("appointment.cancelled");
    expect(entry).toMatchObject({
      actor_type: "staff",
      actor_id: ENES,
      entity: "appointment",
      entity_id: created.id,
      after: { status: "cancelled_by_salon" },
    });
    expect(entry.before).toMatchObject({ status: "confirmed", staffId: ORHAN });
  });

  it("refuse un auteur inconnu ou désactivé", async () => {
    const created = await book();
    await expectRefused(
      salonCancelAppointment(
        t.db,
        { appointmentId: created.id, authorStaffId: "00000000-0000-4000-8000-0000000000ff" },
        NOW,
      ),
      "unknown_author",
    );
    await t.sql`update staff set active = false where id = ${TAHA}`;
    await expectRefused(
      salonCancelAppointment(t.db, { appointmentId: created.id, authorStaffId: TAHA }, NOW),
      "unknown_author",
    );
    expect(await status(created.id)).toBe("confirmed");
    expect(await audit("appointment.cancelled")).toHaveLength(0);
  });

  it("sans nom choisi, l'action du salon passe et le journal la signe « Équipe » (R-74, D-135)", async () => {
    const created = await book();
    await salonCancelAppointment(t.db, { appointmentId: created.id }, NOW);
    expect(await status(created.id)).toBe("cancelled_by_salon");
    const [entry] = await audit("appointment.cancelled");
    expect(entry).toMatchObject({ actor_type: "staff", actor_id: null });
  });

  it("une réservation au salon sans nom est inscrite au journal, signée « Équipe » (D-135)", async () => {
    const anonymous = await book({ source: "salon" });
    const [entry] = await audit("appointment.created");
    expect(entry).toMatchObject({ actor_type: "staff", actor_id: null, entity_id: anonymous.id });
  });

  it("une réservation au salon inscrit son auteur au journal", async () => {
    const created = await book({ source: "salon", createdByStaffId: ENES });
    const [row] =
      await t.sql`select source, created_by_staff_id from appointment where id = ${created.id}`;
    expect(row).toMatchObject({ source: "salon", created_by_staff_id: ENES });
    const [entry] = await audit("appointment.created");
    expect(entry).toMatchObject({
      actor_type: "staff",
      actor_id: ENES,
      entity_id: created.id,
    });
  });

  it("une réservation en ligne n'écrit pas d'entrée au nom du salon", async () => {
    await book();
    expect(await audit("appointment.created")).toHaveLength(0);
  });
});

describe("R-33 : le salon modifie à tout moment (jour, heure, coiffeur : D-51)", () => {
  it("déplace un RDV à moins de 48 h, que le client ne pouvait plus déplacer", async () => {
    const created = await book();
    await expectRefused(
      rescheduleAppointment(
        t.db,
        {
          customerId,
          appointmentId: created.id,
          staffId: ORHAN,
          startsAt: paris(TUESDAY, "11:00"),
        },
        NOW,
      ),
      "change_too_late",
    );

    const result = await salonRescheduleAppointment(
      t.db,
      {
        appointmentId: created.id,
        staffId: ENES,
        startsAt: paris(TUESDAY, "11:00"),
        authorStaffId: ORHAN,
      },
      NOW,
    );
    expect(result).toMatchObject({ changed: true, staffId: ENES });
    const [row] =
      await t.sql`select staff_id, starts_at, status from appointment where id = ${created.id}`;
    expect(row.staff_id).toBe(ENES);
    expect(new Date(row.starts_at).toISOString()).toBe(paris(TUESDAY, "11:00").toISOString());
    expect(row.status).toBe("confirmed");
  });

  it("garde les prestations et le prix figés, et le même identifiant", async () => {
    const created = await book();
    await t.sql`update service set price_cents = 9900 where id = ${COUPE}`;
    await salonRescheduleAppointment(
      t.db,
      {
        appointmentId: created.id,
        staffId: ORHAN,
        startsAt: paris(TUESDAY, "14:00"),
        authorStaffId: ENES,
      },
      NOW,
    );
    const items =
      await t.sql`select price_cents from appointment_item where appointment_id = ${created.id}`;
    expect(items).toHaveLength(1);
    expect(items[0].price_cents).toBe(1800);
  });

  it("met l'email de modification en file, marqué « décidé par le salon », et écrit au journal", async () => {
    const created = await book();
    await salonRescheduleAppointment(
      t.db,
      {
        appointmentId: created.id,
        staffId: ORHAN,
        startsAt: paris(TUESDAY, "14:00"),
        authorStaffId: ENES,
      },
      NOW,
    );
    const mails = await outbox("modification");
    expect(mails).toHaveLength(1);
    expect(mails[0].payload).toMatchObject({
      by: "salon",
      previousStartsAt: paris(TUESDAY, "10:00").toISOString(),
      startsAt: paris(TUESDAY, "14:00").toISOString(),
    });
    const [entry] = await audit("appointment.rescheduled");
    expect(entry).toMatchObject({ actor_type: "staff", actor_id: ENES, entity_id: created.id });
  });

  it("applique les mêmes contrôles de créneau : coiffeur occupé, jour fermé, hors horaires", async () => {
    const created = await book();
    const other = await createCustomer(t.sql);
    await book({ customerId: other, staffId: ENES, startsAt: paris(TUESDAY, "11:00") });

    const move = (staffId: string, startsAt: Date) =>
      salonRescheduleAppointment(
        t.db,
        { appointmentId: created.id, staffId, startsAt, authorStaffId: ORHAN },
        NOW,
      );
    await expectRefused(move(ENES, paris(TUESDAY, "11:00")), "slot_unavailable");
    await expectRefused(move(ORHAN, paris("2026-11-09", "10:00")), "closed"); // lundi
    await expectRefused(move(ORHAN, paris(TUESDAY, "19:00")), "outside_hours");
    expect(await status(created.id)).toBe("confirmed");
    expect(await outbox("modification")).toHaveLength(0);
  });

  it("R-105 : le salon peut déplacer un RDV dans la pause, le client non", async () => {
    const created = await book({ startsAt: paris("2026-11-10", "10:00") });
    await expectRefused(
      rescheduleAppointment(
        t.db,
        { customerId, appointmentId: created.id, staffId: ORHAN, startsAt: paris("2026-11-10", "12:30") },
        NOW,
      ),
      "outside_hours",
    );
    await salonRescheduleAppointment(
      t.db,
      { appointmentId: created.id, staffId: ORHAN, startsAt: paris("2026-11-10", "12:30"), authorStaffId: ENES },
      NOW,
    );
    const [row] = await t.sql`select starts_at from appointment where id = ${created.id}`;
    expect(new Date(row.starts_at).getTime()).toBe(paris("2026-11-10", "12:30").getTime());
  });

  it("n'applique pas les délais de R-06, mais refuse le passé (R-27)", async () => {
    const created = await book();
    const now = paris(TUESDAY, "09:55");
    // Dans 35 minutes : en ligne, R-06 l'interdirait.
    const result = await salonRescheduleAppointment(
      t.db,
      {
        appointmentId: created.id,
        staffId: ORHAN,
        startsAt: paris(TUESDAY, "10:30"),
        authorStaffId: ENES,
      },
      now,
    );
    expect(result.changed).toBe(true);
    await expectRefused(
      salonRescheduleAppointment(
        t.db,
        {
          appointmentId: created.id,
          staffId: ORHAN,
          startsAt: paris(TUESDAY, "09:45"),
          authorStaffId: ENES,
        },
        now,
      ),
      "in_past",
    );
  });

  it("D-65 : le salon déplace aussi à l'heure pile ou à la demie, jamais à 15 ni à 45", async () => {
    const created = await book();
    for (const time of ["10:15", "10:45"]) {
      await expectRefused(
        salonRescheduleAppointment(
          t.db,
          {
            appointmentId: created.id,
            staffId: ORHAN,
            startsAt: paris(TUESDAY, time),
            authorStaffId: ENES,
          },
          paris(TUESDAY, "09:00"),
        ),
        "off_grid",
      );
    }
  });

  it("ne change rien et n'envoie rien quand le RDV reste au même créneau", async () => {
    const created = await book();
    const result = await salonRescheduleAppointment(
      t.db,
      {
        appointmentId: created.id,
        staffId: ORHAN,
        startsAt: paris(TUESDAY, "10:00"),
        authorStaffId: ENES,
      },
      NOW,
    );
    expect(result.changed).toBe(false);
    expect(await outbox("modification")).toHaveLength(0);
    expect(await audit("appointment.rescheduled")).toHaveLength(0);
  });

  it("refuse un RDV terminé envoyé vers l'avenir (R-110), annulé, ou sans auteur", async () => {
    const created = await book();
    const input = {
      appointmentId: created.id,
      staffId: ORHAN,
      startsAt: paris(TUESDAY, "14:00"),
      authorStaffId: ENES,
    };
    await expectRefused(
      salonRescheduleAppointment(
        t.db,
        { ...input, authorStaffId: "00000000-0000-4000-8000-0000000000ff" },
        NOW,
      ),
      "unknown_author",
    );
    const finished = new Date(paris(TUESDAY, "10:30").getTime() + 1);
    await expectRefused(
      salonRescheduleAppointment(
        t.db,
        { ...input, startsAt: paris("2026-11-04", "10:00") },
        finished,
      ),
      "correction_not_past",
    );
    await salonCancelAppointment(t.db, { appointmentId: created.id, authorStaffId: ENES }, NOW);
    await expectRefused(salonRescheduleAppointment(t.db, input, NOW), "not_modifiable");
  });
});

describe("R-110 : le salon corrige l'heure d'un RDV en cours ou passé (7 jours)", () => {
  const AFTERNOON = paris(TUESDAY, "15:00");
  const correct = (appointmentId: string, startsAt: Date, now: Date, staffId = ORHAN) =>
    salonRescheduleAppointment(t.db, { appointmentId, staffId, startsAt }, now);
  const mailsOf = (id: string) =>
    t.sql`select type from email_outbox where appointment_id = ${id} order by created_at`;

  it("corrige un RDV terminé vers un créneau passé, sans email ni rappel, et l'écrit au journal", async () => {
    const created = await book();
    const before = await mailsOf(created.id);
    const result = await correct(created.id, paris(TUESDAY, "11:00"), AFTERNOON, ENES);
    expect(result).toMatchObject({ changed: true, staffId: ENES });
    const [row] = await t.sql`select staff_id, starts_at, ends_at, status from appointment where id = ${created.id}`;
    expect(new Date(row.starts_at).toISOString()).toBe(paris(TUESDAY, "11:00").toISOString());
    expect(new Date(row.ends_at).toISOString()).toBe(paris(TUESDAY, "11:30").toISOString());
    expect(row.status).toBe("confirmed");
    expect(await mailsOf(created.id)).toEqual(before);
    const [entry] = await audit("appointment.rescheduled");
    expect(entry).toMatchObject({ actor_type: "staff", actor_id: null, entity_id: created.id });
  });

  it("accepte un créneau en cours (déjà commencé), refuse un créneau à venir pour un RDV terminé", async () => {
    const created = await book();
    await expectRefused(correct(created.id, paris(TUESDAY, "15:30"), AFTERNOON), "correction_not_past");
    const result = await correct(created.id, paris(TUESDAY, "15:00"), AFTERNOON);
    expect(result.changed).toBe(true);
  });

  it("un RDV en cours va vers le passé sans email, ou vers l'avenir avec l'email du salon", async () => {
    const created = await book({ startsAt: paris(TUESDAY, "14:30") });
    const now = paris(TUESDAY, "14:40");
    await correct(created.id, paris(TUESDAY, "13:30"), now);
    expect(await outbox("modification")).toHaveLength(0);
    await correct(created.id, paris(TUESDAY, "16:00"), paris(TUESDAY, "13:40"));
    const mails = await outbox("modification");
    expect(mails).toHaveLength(1);
    expect(mails[0].payload).toMatchObject({ by: "salon", startsAt: paris(TUESDAY, "16:00").toISOString() });
  });

  it("un RDV à venir ne va toujours pas dans le passé", async () => {
    const created = await book({ startsAt: paris(TUESDAY, "16:00") });
    await expectRefused(correct(created.id, paris(TUESDAY, "11:00"), AFTERNOON), "in_past");
  });

  it("garde les contrôles : coiffeur déjà pris dans le passé, salon fermé, hors horaires", async () => {
    const created = await book();
    const other = await createCustomer(t.sql);
    await book({ customerId: other, staffId: ENES, startsAt: paris(TUESDAY, "11:00") });
    await expectRefused(correct(created.id, paris(TUESDAY, "11:00"), AFTERNOON, ENES), "slot_unavailable");
    await expectRefused(correct(created.id, paris(TUESDAY, "09:00"), AFTERNOON), "outside_hours");
    await expectRefused(correct(created.id, paris("2026-11-02", "10:00"), AFTERNOON), "closed"); // lundi
  });

  it("jusqu'à 7 jours en arrière, à partir de minuit heure de Paris", async () => {
    const created = await book(); // mardi 3 novembre, 10 h
    // Mardi 10 novembre : la fenêtre part du mardi 3 à minuit.
    await correct(created.id, paris(TUESDAY, "11:00"), paris("2026-11-10", "15:00"));
    // Mercredi 11 novembre : la fenêtre part du mercredi 4 ; le RDV du 3 ne se corrige plus.
    await expectRefused(
      correct(created.id, paris("2026-11-04", "11:00"), paris("2026-11-11", "08:00")),
      "correction_too_old",
    );
    const later = await book({ startsAt: paris("2026-11-04", "10:00"), staffId: ENES });
    await expectRefused(
      correct(later.id, paris(TUESDAY, "14:00"), paris("2026-11-11", "08:00"), ENES),
      "in_past",
    );
  });

  it("un lapin ou un RDV annulé ne se corrige pas", async () => {
    const created = await book();
    await markNoShow(t.db, { appointmentId: created.id }, AFTERNOON);
    await expectRefused(correct(created.id, paris(TUESDAY, "11:00"), AFTERNOON), "not_modifiable");
  });

  it("« Déplacer » charge un RDV terminé pour la correction seulement, avec sa fenêtre", async () => {
    const created = await book();
    await expectRefused(loadSalonMovable(t.db, created.id, AFTERNOON), "appointment_over");
    const moving = await loadSalonMovable(t.db, created.id, AFTERNOON, { correction: true });
    expect(moving.window).toEqual({
      timing: "over",
      notBefore: paris("2026-10-27", "00:00"),
      notAfter: AFTERNOON,
    });
  });

  it("« Déplacer » propose les créneaux passés de la fenêtre, et rien après maintenant pour un RDV terminé", async () => {
    const created = await book();
    const moving = await loadSalonMovable(t.db, created.id, AFTERNOON, { correction: true });
    const [day] = await getSlotsForRange(t.db, {
      from: TUESDAY,
      days: 1,
      serviceIds: [],
      staffId: ENES,
      audience: "salon",
      now: AFTERNOON,
      moving: { appointmentId: created.id, services: moving.services, durationMinutes: moving.durationMinutes },
      correction: { notBefore: moving.window.notBefore, notAfter: moving.window.notAfter },
    });
    const times = day.slots.map((slot) => slot.startsAt.getTime());
    expect(times).toContain(paris(TUESDAY, "10:00").getTime());
    expect(times).toContain(paris(TUESDAY, "15:00").getTime());
    expect(times).not.toContain(paris(TUESDAY, "15:15").getTime());
  });

  it("le planning dit quels RDV se déplacent : à venir, en cours, terminés depuis 7 jours au plus", async () => {
    const done = await book();
    const running = await book({ startsAt: paris(TUESDAY, "15:00"), staffId: ENES });
    const next = await book({ startsAt: paris(TUESDAY, "16:00") });
    const other = await createCustomer(t.sql);
    const noShow = await book({ customerId: other, startsAt: paris(TUESDAY, "11:00") });
    await markNoShow(t.db, { appointmentId: noShow.id }, AFTERNOON);
    const timing = async (now: Date) => {
      const day = await loadDayPlanning(t.db, TUESDAY, now);
      const all = day.columns.flatMap((c) => c.appointments);
      return Object.fromEntries(all.map((a) => [a.id, a.moveTiming]));
    };
    expect(await timing(AFTERNOON)).toEqual({
      [done.id]: "over",
      [running.id]: "in_progress",
      [next.id]: "upcoming",
      [noShow.id]: null,
    });
    expect((await timing(paris("2026-11-11", "08:00")))[done.id]).toBeNull();
  });

  it("le site ne déplace jamais vers le passé", async () => {
    const created = await book({ startsAt: paris("2026-11-10", "10:00") });
    await expectRefused(
      rescheduleAppointment(
        t.db,
        { customerId, appointmentId: created.id, staffId: ORHAN, startsAt: paris(TUESDAY, "11:00") },
        AFTERNOON,
      ),
      "in_past",
    );
  });
});

describe("R-51 : un RDV passé est honoré par défaut ; l'équipe signale seulement les lapins", () => {
  const past = { startsAt: paris("2026-11-02", "09:00"), endsAt: paris("2026-11-02", "09:30") };
  const AFTER = paris("2026-11-02", "09:10"); // le RDV de 9 h a commencé

  it("signale un lapin dès l'heure de début, sans attendre la fin", async () => {
    await insertAppointment(t.sql, { customerId, staffId: ORHAN, ...past });
    const [{ id }] = await t.sql`select id from appointment`;
    const result = await markNoShow(t.db, { appointmentId: id, authorStaffId: ENES }, AFTER);
    expect(result).toMatchObject({ alreadyMarked: false, noShowCount: 1 });
    expect(await status(id)).toBe("no_show");
    const [entry] = await audit("appointment.no_show");
    expect(entry).toMatchObject({ actor_type: "staff", actor_id: ENES, entity_id: id });
  });

  it("refuse un lapin avant le début du RDV", async () => {
    await insertAppointment(t.sql, { customerId, staffId: ORHAN, ...past });
    const [{ id }] = await t.sql`select id from appointment`;
    await expectRefused(
      markNoShow(t.db, { appointmentId: id, authorStaffId: ENES }, paris("2026-11-02", "08:59")),
      "not_started",
    );
    expect(await status(id)).toBe("confirmed");
  });

  it("refuse un lapin d'un auteur inconnu, et sur un RDV annulé", async () => {
    await insertAppointment(t.sql, { customerId, staffId: ORHAN, ...past });
    const [{ id }] = await t.sql`select id from appointment`;
    await expectRefused(
      markNoShow(
        t.db,
        { appointmentId: id, authorStaffId: "00000000-0000-4000-8000-0000000000ff" },
        AFTER,
      ),
      "unknown_author",
    );
    await t.sql`update appointment set status = 'cancelled_by_salon' where id = ${id}`;
    await expectRefused(
      markNoShow(t.db, { appointmentId: id, authorStaffId: ENES }, AFTER),
      "not_modifiable",
    );
  });

  it("rejouer le signalement ne compte pas un lapin de plus", async () => {
    await insertAppointment(t.sql, { customerId, staffId: ORHAN, ...past });
    const [{ id }] = await t.sql`select id from appointment`;
    await markNoShow(t.db, { appointmentId: id, authorStaffId: ENES }, AFTER);
    const again = await markNoShow(t.db, { appointmentId: id, authorStaffId: ENES }, AFTER);
    expect(again).toMatchObject({ alreadyMarked: true, noShowCount: 1 });
    expect(await audit("appointment.no_show")).toHaveLength(1);
  });

  it("corrige une erreur : le lapin se retire, le RDV redevient confirmé", async () => {
    await insertAppointment(t.sql, { customerId, staffId: ORHAN, ...past });
    const [{ id }] = await t.sql`select id from appointment`;
    await markNoShow(t.db, { appointmentId: id, authorStaffId: ENES }, AFTER);
    const result = await undoNoShow(t.db, { appointmentId: id, authorStaffId: ORHAN }, AFTER);
    expect(result).toEqual({ noShowCount: 0 });
    expect(await status(id)).toBe("confirmed");
    const [entry] = await audit("appointment.no_show_undone");
    expect(entry).toMatchObject({ actor_type: "staff", actor_id: ORHAN });
    await expectRefused(
      undoNoShow(t.db, { appointmentId: id, authorStaffId: ORHAN }, AFTER),
      "not_no_show",
    );
  });

  it("le lapin garde le coiffeur occupé (R-23) : on ne peut pas reprendre le créneau", async () => {
    await insertAppointment(t.sql, {
      customerId,
      staffId: ORHAN,
      startsAt: paris(TUESDAY, "10:00"),
      endsAt: paris(TUESDAY, "10:30"),
      status: "no_show",
    });
    const other = await createCustomer(t.sql);
    await expectRefused(
      createAppointment(
        t.db,
        {
          customerId: other,
          serviceIds: [COUPE],
          staffId: ORHAN,
          startsAt: paris(TUESDAY, "10:00"),
          source: "salon",
          createdByStaffId: ENES,
        },
        paris(TUESDAY, "09:00"),
      ),
      "slot_unavailable",
    );
  });
});

describe("RDV que le salon peut encore déplacer", () => {
  it("rend les prestations figées et la durée, à moins de 48 h comme à plus", async () => {
    const created = await book();
    const movable = await loadSalonMovable(t.db, created.id, NOW);
    expect(movable).toMatchObject({ id: created.id, staffId: ORHAN, durationMinutes: 30 });
    expect(movable.services.map((s) => s.id)).toEqual([COUPE]);
  });

  it("refuse un RDV inconnu, annulé ou terminé", async () => {
    const created = await book();
    await expectRefused(
      loadSalonMovable(t.db, "00000000-0000-4000-8000-0000000000ff", NOW),
      "appointment_not_found",
    );
    await expectRefused(
      loadSalonMovable(t.db, created.id, paris(TUESDAY, "10:30")),
      "appointment_over",
    );
    await salonCancelAppointment(t.db, { appointmentId: created.id, authorStaffId: ENES }, NOW);
    await expectRefused(loadSalonMovable(t.db, created.id, NOW), "not_modifiable");
  });
});
