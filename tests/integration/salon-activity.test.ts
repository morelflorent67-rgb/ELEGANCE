import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import {
  cancelAppointment,
  createAppointment,
  rescheduleAppointment,
  salonCancelAppointment,
} from "../../src/modules/booking";
import {
  activityDayTitle,
  activitySentence,
  countUnseenSalonActivity,
  fullCustomerName,
  listSalonActivity,
  markSalonActivitySeen,
  purgeSalonActivity,
} from "../../src/modules/push/salon-activity";
import { COUPE, NOW, ORHAN, connectTestDb, createCustomer, paris } from "./helpers";

// R-109 (lot 36, D-139) : l'onglet « Activité » de la tablette : historique des actions des clients, 60 jours.

const t = connectTestDb();
const SATURDAY = "2026-11-07";
const DAY = 86_400_000;

let customerId: string;

beforeEach(async () => {
  await t.reset();
  await t.sql`update salon_settings set change_cutoff_hours = 48, max_upcoming_per_customer = 50`;
  customerId = await createCustomer(t.sql, { name: "Florent" });
  await t.sql`update customer set last_name = 'Morel' where id = ${customerId}`;
});
afterAll(() => t.close());

const book = (
  time: string,
  extra: { source?: "online" | "salon"; channel?: "site" | "app"; holdOfferId?: string } = {},
  now = NOW,
) =>
  createAppointment(
    t.db,
    {
      customerId,
      serviceIds: [COUPE],
      staffId: ORHAN,
      startsAt: paris(SATURDAY, time),
      source: extra.source ?? "online",
      ...(extra.channel ? { channel: extra.channel } : {}),
      ...(extra.holdOfferId ? { holdOfferId: extra.holdOfferId } : {}),
    },
    now,
  );

describe("R-109 : l'historique", () => {
  it("liste les actions des clients, du plus récent au plus ancien, avec leur origine ; rien de la tablette", async () => {
    const a = await book("10:00", { channel: "site" }, NOW);
    await rescheduleAppointment(
      t.db,
      {
        customerId,
        appointmentId: a.id,
        staffId: ORHAN,
        startsAt: paris(SATURDAY, "14:00"),
        channel: "app",
      },
      new Date(NOW.getTime() + 60_000),
    );
    const b = await book("11:00", { channel: "app" }, new Date(NOW.getTime() + 120_000));
    await cancelAppointment(
      t.db,
      { customerId, appointmentId: b.id, channel: "app" },
      new Date(NOW.getTime() + 180_000),
    );
    const c = await book("16:00", { source: "salon" }, new Date(NOW.getTime() + 240_000));
    await salonCancelAppointment(t.db, { appointmentId: c.id }, new Date(NOW.getTime() + 300_000));

    const list = await listSalonActivity(t.db, new Date(NOW.getTime() + 400_000));
    expect(list.map((e) => [e.kind, e.channel])).toEqual([
      ["cancelled", "app"],
      ["booked", "app"],
      ["moved", "app"],
      ["booked", "site"],
    ]);
    const [cancelled, , moved] = list;
    expect(cancelled.customerName).toBe("Florent Morel");
    expect(cancelled.services).toEqual(["Coupe homme"]);
    expect(cancelled.appointmentActive).toBe(false);
    expect(moved.appointmentActive).toBe(true);
    expect(moved.appointmentDay).toBe(SATURDAY);
    expect(moved.previousStartsAt).toEqual(paris(SATURDAY, "10:00"));
  });

  it("une place prise par la liste d'attente est marquée comme telle", async () => {
    await book("10:00", { holdOfferId: randomUUID() });
    const [entry] = await listSalonActivity(t.db, NOW);
    expect(entry.channel).toBe("waitlist");
  });

  it("au-delà de 60 jours : plus affiché, plus compté, puis effacé par le cron", async () => {
    await book("10:00");
    const later = new Date(NOW.getTime() + 61 * DAY);
    expect(await countUnseenSalonActivity(t.db, NOW)).toBe(1);
    expect(await listSalonActivity(t.db, later)).toHaveLength(0);
    expect(await countUnseenSalonActivity(t.db, later)).toBe(0);
    expect(await purgeSalonActivity(t.db, new Date(NOW.getTime() + 59 * DAY))).toBe(0);
    expect(await purgeSalonActivity(t.db, later)).toBe(1);
    expect(await t.sql`select 1 from salon_notice`).toHaveLength(0);
  });
});

describe("R-109 : la pastille", () => {
  it("compte les nouveautés ; ouvrir l'onglet marque vu jusqu'à la plus récente affichée", async () => {
    await book("10:00", {}, NOW);
    await book("11:00", {}, new Date(NOW.getTime() + 60_000));
    expect(await countUnseenSalonActivity(t.db, NOW)).toBe(2);

    const [newest] = await listSalonActivity(t.db, NOW);
    expect(newest.seen).toBe(false);
    // Une réservation arrive pendant la lecture : elle reste nouvelle.
    await book("15:00", {}, new Date(NOW.getTime() + 120_000));
    expect(await markSalonActivitySeen(t.db, newest.createdAt, NOW)).toBe(2);
    expect(await countUnseenSalonActivity(t.db, NOW)).toBe(1);
    const list = await listSalonActivity(t.db, NOW);
    expect(list.map((e) => e.seen)).toEqual([false, true, true]);
  });
});

describe("R-109 : textes", () => {
  it("nom complet, phrase de l'action, titres des jours", () => {
    expect(fullCustomerName("Florent", "Morel")).toBe("Florent Morel");
    expect(fullCustomerName(null, null)).toBe("Un client");
    expect(
      activitySentence({
        kind: "moved",
        staffFirstName: "Orhan",
        startsAt: paris("2027-01-14", "11:00"),
        previousStartsAt: paris("2027-01-12", "10:00"),
      }),
    ).toBe("a déplacé son RDV du mardi 12 janvier à 10:00 au jeudi 14 janvier à 11:00 avec Orhan");
    expect(
      activitySentence({
        kind: "booked",
        staffFirstName: "Orhan",
        startsAt: paris(SATURDAY, "10:00"),
        previousStartsAt: null,
      }),
    ).toBe("a pris RDV le samedi 7 novembre à 10:00 avec Orhan");
    const now = paris("2026-12-13", "15:00");
    expect(activityDayTitle("2026-12-13", now)).toBe("Aujourd'hui");
    expect(activityDayTitle("2026-12-12", now)).toBe("Hier");
    expect(activityDayTitle("2026-12-07", now)).toBe("Lundi 7 décembre");
  });
});
