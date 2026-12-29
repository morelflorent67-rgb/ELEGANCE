import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { DomainError, type DomainErrorCode } from "../../src/lib/domain-error";
import {
  createAppointment,
  exchangeAppointments,
  markNoShow,
  type ExchangeInput,
} from "../../src/modules/booking";
import {
  COUPE,
  ENES,
  NOW,
  ORHAN,
  connectTestDb,
  createCustomer,
  insertAppointment,
  paris,
} from "./helpers";

// R-111 : échanger des RDV déjà commencés entre deux coiffeurs, sans rien envoyer aux clients.

const t = connectTestDb();
const TUESDAY = "2026-11-03";
const EVENING = paris(TUESDAY, "18:00");
let thomas: string;
let karim: string;

beforeEach(async () => {
  await t.reset();
  thomas = await createCustomer(t.sql, { name: "Thomas" });
  karim = await createCustomer(t.sql, { name: "Karim" });
});
afterAll(() => t.close());

const book = async (customerId: string, staffId: string, time: string) =>
  (
    await createAppointment(
      t.db,
      {
        customerId,
        serviceIds: [COUPE],
        staffId,
        startsAt: paris(TUESDAY, time),
        source: "salon",
      },
      NOW,
    )
  ).id;

const at = async (id: string) => {
  const [row] = await t.sql`select staff_id, starts_at, status from appointment where id = ${id}`;
  return { staff: row.staff_id, start: new Date(row.starts_at).toISOString(), status: row.status };
};
const spot = (staff: string, time: string, status = "confirmed") => ({
  staff,
  start: paris(TUESDAY, time).toISOString(),
  status,
});
const exchange = (
  appointmentId: string,
  other: string,
  over: Partial<ExchangeInput> = {},
  now = EVENING,
) =>
  exchangeAppointments(
    t.db,
    { appointmentId, withIds: [other], toStaffId: ENES, mode: "staff", ...over },
    now,
  );
async function expectRefused(promise: Promise<unknown>, code: DomainErrorCode) {
  const error = await promise.then(
    () => null,
    (e: unknown) => e,
  );
  expect(error).toBeInstanceOf(DomainError);
  expect((error as DomainError).code).toBe(code);
}

describe("R-111 : échanger des RDV déjà commencés", () => {
  it("échange les coiffeurs à la même heure, sans email ni avis, avec une ligne au journal par RDV", async () => {
    const a = await book(thomas, ORHAN, "10:00");
    const b = await book(karim, ENES, "10:00");
    const count = async () => [
      (await t.sql`select count(*)::int as n from email_outbox`)[0].n,
      (await t.sql`select count(*)::int as n from salon_notice`)[0].n,
    ];
    const before = await count();
    await exchange(a, b);
    expect(await at(a)).toEqual(spot(ENES, "10:00"));
    expect(await at(b)).toEqual(spot(ORHAN, "10:00"));
    expect(await count()).toEqual(before);
    const log = await t.sql`select entity_id from audit_log where action = 'appointment.rescheduled'`;
    expect(log.map((l) => l.entity_id).sort()).toEqual([a, b].sort());
  });

  it("échange coiffeur et heure en mode « place »", async () => {
    const a = await book(thomas, ORHAN, "10:00");
    const b = await book(karim, ENES, "11:00");
    await exchange(a, b, { mode: "place" });
    expect(await at(a)).toEqual(spot(ENES, "11:00"));
    expect(await at(b)).toEqual(spot(ORHAN, "10:00"));
  });

  it("un lapin peut être le RDV d'en face et reste un lapin, mais ne se glisse pas", async () => {
    const a = await book(thomas, ORHAN, "10:00");
    const b = await book(karim, ENES, "10:00");
    await markNoShow(t.db, { appointmentId: b }, EVENING);
    await expectRefused(exchange(b, a, { toStaffId: ORHAN }), "not_modifiable");
    await exchange(a, b);
    expect(await at(b)).toEqual(spot(ORHAN, "10:00", "no_show"));
  });

  it("refuse un RDV à venir, et un RDV de plus de 7 jours (R-110)", async () => {
    const a = await book(thomas, ORHAN, "10:00");
    const b = await book(karim, ENES, "16:00");
    await expectRefused(exchange(a, b, { mode: "place" }, paris(TUESDAY, "12:00")), "not_started");
    await expectRefused(
      exchange(a, b, { mode: "place" }, paris("2026-11-12", "12:00")),
      "correction_too_old",
    );
  });

  it("refuse une absence ou un autre RDV sur la place d'arrivée, et ne change rien du tout", async () => {
    const a = await book(thomas, ORHAN, "10:00");
    const b = await book(karim, ENES, "10:00");
    await t.sql`insert into absence (staff_id, starts_at, ends_at)
                values (${ORHAN}, ${paris(TUESDAY, "10:15")}, ${paris(TUESDAY, "12:00")})`;
    await expectRefused(exchange(a, b), "slot_unavailable");
    await t.sql`delete from absence`;

    const [long] = await t.sql`update appointment set ends_at = ${paris(TUESDAY, "11:00")} where id = ${b} returning id`;
    expect(long.id).toBe(b);
    await insertAppointment(t.sql, {
      customerId: karim,
      staffId: ORHAN,
      startsAt: paris(TUESDAY, "10:30"),
      endsAt: paris(TUESDAY, "11:00"),
    });
    await expectRefused(exchange(a, b), "slot_unavailable");
    expect(await at(a)).toEqual(spot(ORHAN, "10:00"));
    expect(await at(b)).toEqual(spot(ENES, "10:00"));
  });

  it("refuse un coiffeur non habilité (R-13)", async () => {
    const a = await book(thomas, ORHAN, "10:00");
    const b = await book(karim, ENES, "10:00");
    await t.sql`delete from service_staff where staff_id = ${ENES} and service_id = ${COUPE}`;
    await expectRefused(exchange(a, b), "staff_not_eligible");
  });

  it("un échange rejoué ne défait pas le premier", async () => {
    const a = await book(thomas, ORHAN, "10:00");
    const b = await book(karim, ENES, "10:00");
    await exchange(a, b);
    await expectRefused(exchange(a, b), "slot_unavailable");
    expect(await at(a)).toEqual(spot(ENES, "10:00"));
  });
});
