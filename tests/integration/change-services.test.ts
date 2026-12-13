import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { DomainError, type DomainErrorCode } from "../../src/lib/domain-error";
import {
  changeAppointmentServices,
  createAppointment,
  previewServiceChange,
} from "../../src/modules/booking";
import {
  COUPE,
  COUPE_BARBE,
  COUPE_FORMATION,
  ENES,
  NOW,
  ORHAN,
  SOIN_VISAGE,
  TAILLAGE_BARBE,
  connectTestDb,
  createCustomer,
  insertAppointment,
  paris,
} from "./helpers";

// R-106 (lot 35, D-136) : le salon change les prestations d'un RDV depuis sa fiche, sans le déplacer.

const t = connectTestDb();
let customerId: string;

beforeEach(async () => {
  await t.reset();
  customerId = await createCustomer(t.sql);
  await t.sql`update salon_settings set max_upcoming_per_customer = 50`;
});
afterAll(() => t.close());

// « Maintenant » : lundi 2 novembre 2026, 8 h. Mardi 3 : ouvert de 10 h à 12 h et de 13 h à 19 h.
const TUESDAY = "2026-11-03";

async function expectRefused(promise: Promise<unknown>, code: DomainErrorCode) {
  const error = await promise.then(
    () => null,
    (e: unknown) => e,
  );
  expect(error, `une erreur « ${code} » était attendue`).toBeInstanceOf(DomainError);
  expect((error as DomainError).code).toBe(code);
}

const book = (time = "10:00", serviceIds = [COUPE], staffId = ORHAN) =>
  createAppointment(
    t.db,
    {
      customerId,
      serviceIds,
      staffId,
      startsAt: paris(TUESDAY, time),
      source: "salon",
    },
    NOW,
  );

const items = async (id: string) =>
  t.sql`select service_id, name_snapshot, price_cents, duration_min, position
        from appointment_item where appointment_id = ${id} order by position`;
const row = async (id: string) =>
  (await t.sql`select ends_at, adjusted_amount_cents from appointment where id = ${id}`)[0];
const modifications = (id: string) =>
  t.sql`select payload from email_outbox where type = 'modification' and appointment_id = ${id}`;

describe("R-106 : changer les prestations d'un RDV", () => {
  it("remplace les prestations au prix de la carte, allonge la fin et prévient le client", async () => {
    const created = await book();
    await t.sql`update appointment set adjusted_amount_cents = 1500 where id = ${created.id}`;

    const result = await changeAppointmentServices(
      t.db,
      { appointmentId: created.id, serviceIds: [COUPE, TAILLAGE_BARBE] },
      NOW,
    );

    expect(result).toMatchObject({ changed: true, emailed: true, totalPriceCents: 3000 });
    expect(await items(created.id)).toEqual([
      {
        service_id: COUPE,
        name_snapshot: "Coupe homme",
        price_cents: 1800,
        duration_min: 30,
        position: 0,
      },
      {
        service_id: TAILLAGE_BARBE,
        name_snapshot: "Taillage barbe",
        price_cents: 1200,
        duration_min: 15,
        position: 1,
      },
    ]);
    const after = await row(created.id);
    expect(after.ends_at).toEqual(paris(TUESDAY, "10:45"));
    // Le prix suit la carte : un montant corrigé à la main ne tient plus.
    expect(after.adjusted_amount_cents).toBeNull();

    const [email] = await modifications(created.id);
    expect(email.payload).toMatchObject({ by: "salon", previousServices: ["Coupe homme"] });
    const [entry] =
      await t.sql`select * from audit_log where action = 'appointment.services_changed'`;
    expect(entry).toMatchObject({ actor_type: "staff", actor_id: null, entity_id: created.id });
    expect(entry.before).toMatchObject({ services: ["Coupe homme"], adjustedAmountCents: 1500 });
    expect(entry.after).toMatchObject({
      services: ["Coupe homme", "Taillage barbe"],
      totalPriceCents: 3000,
    });
  });

  it("raccourcit le RDV : la fin recule et la place se libère", async () => {
    const created = await book("10:00", [COUPE, TAILLAGE_BARBE]);
    const result = await changeAppointmentServices(
      t.db,
      { appointmentId: created.id, serviceIds: [TAILLAGE_BARBE] },
      NOW,
    );
    expect(result.shortened).toBe(true);
    expect((await row(created.id)).ends_at).toEqual(paris(TUESDAY, "10:15"));
    // La place libérée est aussitôt libre pour un autre RDV de ce coiffeur (R-23).
    await insertAppointment(t.sql, {
      customerId,
      staffId: ORHAN,
      startsAt: paris(TUESDAY, "10:15"),
      endsAt: paris(TUESDAY, "10:45"),
    });
  });

  it("les mêmes prestations dans le même ordre : rien ne change, rien ne part", async () => {
    const created = await book();
    const result = await changeAppointmentServices(
      t.db,
      { appointmentId: created.id, serviceIds: [COUPE] },
      NOW,
    );
    expect(result.changed).toBe(false);
    expect(await modifications(created.id)).toHaveLength(0);
    expect(
      await t.sql`select 1 from audit_log where action = 'appointment.services_changed'`,
    ).toHaveLength(0);
  });

  it("refuse une durée qui chevauche le RDV suivant du coiffeur (R-23)", async () => {
    const created = await book("10:00");
    await book("10:30");
    await expectRefused(
      changeAppointmentServices(
        t.db,
        { appointmentId: created.id, serviceIds: [COUPE, TAILLAGE_BARBE] },
        NOW,
      ),
      "overlaps_appointment",
    );
    expect(await items(created.id)).toHaveLength(1);
    // Le RDV d'un autre coiffeur ne gêne pas.
    await t.sql`update appointment set staff_id = ${ENES} where starts_at = ${paris(TUESDAY, "10:30")}`;
    await changeAppointmentServices(
      t.db,
      { appointmentId: created.id, serviceIds: [COUPE, TAILLAGE_BARBE] },
      NOW,
    );
  });

  it("dépasser la fermeture demande une confirmation, puis passe", async () => {
    const created = await book("18:30");
    const preview = await previewServiceChange(
      t.db,
      { appointmentId: created.id, serviceIds: [COUPE, SOIN_VISAGE] },
      NOW,
    );
    expect(preview.warnings).toEqual([{ kind: "outside_hours" }]);
    expect(preview.endsAt).toEqual(paris(TUESDAY, "19:30"));
    // L'aperçu n'écrit rien.
    expect(await items(created.id)).toHaveLength(1);

    const input = { appointmentId: created.id, serviceIds: [COUPE, SOIN_VISAGE] };
    await expectRefused(changeAppointmentServices(t.db, input, NOW), "needs_confirmation");
    await changeAppointmentServices(t.db, { ...input, confirmWarnings: true }, NOW);
    expect((await row(created.id)).ends_at).toEqual(paris(TUESDAY, "19:30"));
    const [entry] =
      await t.sql`select after from audit_log where action = 'appointment.services_changed'`;
    expect(entry.after.confirmed).toEqual(["outside_hours"]);
  });

  it("la pause n'est pas un dépassement au salon (R-105)", async () => {
    const created = await book("11:30");
    const preview = await previewServiceChange(
      t.db,
      { appointmentId: created.id, serviceIds: [COUPE, SOIN_VISAGE] },
      NOW,
    );
    expect(preview.warnings).toEqual([]);
  });

  it("un coiffeur non habilité ou absent : avertissements à confirmer (R-13, R-41)", async () => {
    const created = await book("14:00");
    await t.sql`delete from service_staff where service_id = ${SOIN_VISAGE} and staff_id = ${ORHAN}`;
    await t.sql`insert into absence (staff_id, starts_at, ends_at)
                values (${ORHAN}, ${paris(TUESDAY, "14:30")}, ${paris(TUESDAY, "15:00")})`;
    const preview = await previewServiceChange(
      t.db,
      { appointmentId: created.id, serviceIds: [COUPE, SOIN_VISAGE] },
      NOW,
    );
    expect(preview.warnings).toEqual([
      { kind: "not_qualified", staffFirstName: "Orhan" },
      { kind: "absence" },
    ]);
  });

  it("un RDV en cours ou terminé se change aussi, sans email au client", async () => {
    const created = await book("10:00");
    const during = paris(TUESDAY, "10:10");
    const result = await changeAppointmentServices(
      t.db,
      { appointmentId: created.id, serviceIds: [COUPE_BARBE] },
      during,
    );
    expect(result).toMatchObject({ changed: true, emailed: false, totalPriceCents: 2800 });
    expect(await modifications(created.id)).toHaveLength(0);

    const later = paris(TUESDAY, "17:00");
    await changeAppointmentServices(
      t.db,
      { appointmentId: created.id, serviceIds: [COUPE] },
      later,
    );
    expect((await items(created.id))[0].service_id).toBe(COUPE);
  });

  it("refuse un RDV annulé, encaissé, en cours d'encaissement ou avec une coupe offerte", async () => {
    const created = await book("10:00");
    const input = { appointmentId: created.id, serviceIds: [COUPE_BARBE] };

    await t.sql`update appointment set status = 'cancelled_by_salon' where id = ${created.id}`;
    await expectRefused(changeAppointmentServices(t.db, input, NOW), "not_modifiable");
    await t.sql`update appointment set status = 'confirmed' where id = ${created.id}`;

    await t.sql`insert into payment (appointment_id, amount_cents, status) values (${created.id}, 1800, 'pending')`;
    await expectRefused(changeAppointmentServices(t.db, input, NOW), "payment_pending");
    await t.sql`update payment set status = 'successful'`;
    await expectRefused(changeAppointmentServices(t.db, input, NOW), "already_paid");
    await t.sql`delete from payment`;

    await t.sql`insert into loyalty_entry (customer_id, kind, points, actor_type, reason)
                values (${customerId}, 'adjust', 100, 'manager', 'test')`;
    await t.sql`insert into loyalty_entry (customer_id, appointment_id, kind, points, actor_type)
                values (${customerId}, ${created.id}, 'redeem', -100, 'staff')`;
    await expectRefused(changeAppointmentServices(t.db, input, NOW), "reward_in_use");
    expect((await items(created.id))[0].service_id).toBe(COUPE);
  });

  it("refuse le mélange coiffeurs et apprentis (R-18) et une liste vide", async () => {
    const created = await book("10:00");
    await expectRefused(
      changeAppointmentServices(
        t.db,
        { appointmentId: created.id, serviceIds: [COUPE, COUPE_FORMATION] },
        NOW,
      ),
      "mixed_categories",
    );
    await expectRefused(
      changeAppointmentServices(t.db, { appointmentId: created.id, serviceIds: [] }, NOW),
      "no_services",
    );
  });

  it("garde la contrainte de la base : un RDV posé entre-temps l'emporte", async () => {
    const created = await book("10:00");
    await insertAppointment(t.sql, {
      customerId,
      staffId: ORHAN,
      startsAt: paris(TUESDAY, "10:30"),
      endsAt: paris(TUESDAY, "11:00"),
    });
    await expectRefused(
      changeAppointmentServices(
        t.db,
        { appointmentId: created.id, serviceIds: [COUPE, SOIN_VISAGE] },
        NOW,
      ),
      "overlaps_appointment",
    );
  });
});
