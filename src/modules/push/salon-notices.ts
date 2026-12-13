import { and, asc, eq, inArray, isNull, sql } from "drizzle-orm";
import type { Database } from "@/db/types";
import { appointment, customer, pushDevice, salonNotice, staff } from "@/db/schema";
import { formatDay, formatTime } from "@/lib/format";
import type { PushDevice, PushMessage, PushTransport } from "./transport";

// R-107 (lot 35, D-138) : le gérant reçoit dans l'app, sur son compte client marqué par lui, une notification à chaque
// RDV pris, déplacé ou annulé par un client (site, app, place libérée). Ce que l'équipe fait à la tablette ne déclenche
// rien. L'avis s'écrit dans la transaction de l'action ; l'envoi se fait juste après, ou au passage suivant du cron.

export type SalonNoticeKind = "booked" | "moved" | "cancelled";
/** R-109 : d'où vient l'action du client. */
export type SalonNoticeChannel = "site" | "app" | "waitlist";

/** Au-delà, un avis resté en attente (panne, clés absentes) n'est plus envoyé : il ne dirait plus rien d'utile. */
const MAX_AGE_MS = 2 * 3_600_000;

/** Écrit l'avis, dans la transaction de l'action du client. Rien pour le compte de démonstration d'Apple (R-103). */
export async function recordSalonNotice(
  tx: Database,
  input: {
    kind: SalonNoticeKind;
    appointmentId: string;
    customerId: string;
    startsAt: Date;
    previousStartsAt?: Date;
    channel?: SalonNoticeChannel;
    now: Date;
  },
): Promise<void> {
  const [who] = await tx
    .select({ appleReview: customer.appleReview })
    .from(customer)
    .where(eq(customer.id, input.customerId));
  if (!who || who.appleReview) return;
  await tx.insert(salonNotice).values({
    kind: input.kind,
    appointmentId: input.appointmentId,
    startsAt: input.startsAt,
    previousStartsAt: input.previousStartsAt ?? null,
    channel: input.channel ?? "site",
    createdAt: input.now,
  });
}

/** « Florent M. » : le prénom et l'initiale du nom, rien de plus sur un écran verrouillé. */
export function shortCustomerName(firstName: string | null, lastName: string | null): string {
  const first = firstName?.trim();
  if (!first) return "Un client";
  const initial = lastName?.trim().charAt(0).toUpperCase();
  return initial ? `${first} ${initial}.` : first;
}

const at = (date: Date) => `${formatDay(date)} à ${formatTime(date)}`;

/** Le texte de la notification (pur). */
export function salonNoticeMessage(input: {
  kind: SalonNoticeKind;
  customerName: string;
  staffFirstName: string | null;
  startsAt: Date;
  previousStartsAt: Date | null;
}): PushMessage {
  const withStaff = input.staffFirstName ? ` avec ${input.staffFirstName}` : "";
  const data = { kind: "salon" } as const;
  if (input.kind === "booked") {
    return {
      title: "Nouveau rendez-vous",
      body: `${input.customerName} a pris RDV le ${at(input.startsAt)}${withStaff}.`,
      data,
    };
  }
  if (input.kind === "moved") {
    return {
      title: "Rendez-vous déplacé",
      body: input.previousStartsAt
        ? `${input.customerName} a déplacé son RDV du ${at(input.previousStartsAt)} au ${at(input.startsAt)}${withStaff}.`
        : `${input.customerName} a déplacé son RDV au ${at(input.startsAt)}${withStaff}.`,
      data,
    };
  }
  return {
    title: "Rendez-vous annulé",
    body: `${input.customerName} a annulé son RDV du ${at(input.startsAt)}${withStaff}.`,
    data,
  };
}

/** Les appareils des comptes qui reçoivent les notifications du salon (R-107). */
async function salonDevices(db: Database): Promise<PushDevice[]> {
  const rows = await db
    .select({ token: pushDevice.token, platform: pushDevice.platform })
    .from(pushDevice)
    .innerJoin(customer, eq(customer.id, pushDevice.customerId))
    .where(and(eq(customer.salonNotifications, true), isNull(customer.anonymizedAt)));
  return rows.map((r) => ({
    token: r.token,
    platform: r.platform === "android" ? "android" : "ios",
  }));
}

/**
 * Envoie les avis en attente, chacun une seule fois : il est marqué pris avant l'envoi (deux passages simultanés ne
 * l'envoient pas deux fois ; une notification perdue vaut mieux qu'un doublon). Sans transport (clés absentes), rien
 * n'est pris. Ne lève jamais d'erreur. Renvoie le nombre de notifications envoyées.
 */
export async function processSalonNotices(
  db: Database,
  push: PushTransport | undefined,
  now: Date = new Date(),
): Promise<number> {
  if (!push) return 0;
  try {
    const claimed = await db.transaction(async (tx) => {
      const due = await tx
        .select({ id: salonNotice.id })
        .from(salonNotice)
        .where(isNull(salonNotice.sentAt))
        .orderBy(asc(salonNotice.createdAt))
        .limit(50)
        .for("update", { skipLocked: true });
      if (due.length === 0) return [];
      return tx
        .update(salonNotice)
        .set({ sentAt: now })
        .where(
          inArray(
            salonNotice.id,
            due.map((d) => d.id),
          ),
        )
        .returning();
    });
    const fresh = claimed
      .filter((n) => now.getTime() - n.createdAt.getTime() <= MAX_AGE_MS)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
    if (fresh.length === 0) return 0;
    const devices = await salonDevices(db);
    if (devices.length === 0) return 0;

    const details = await db
      .select({
        id: appointment.id,
        firstName: customer.firstName,
        lastName: customer.lastName,
        staffFirstName: staff.firstName,
      })
      .from(appointment)
      .innerJoin(customer, eq(customer.id, appointment.customerId))
      .innerJoin(staff, eq(staff.id, appointment.staffId))
      .where(
        inArray(
          appointment.id,
          fresh.map((n) => n.appointmentId),
        ),
      );

    let sent = 0;
    const forgotten = new Set<string>();
    for (const notice of fresh) {
      const d = details.find((x) => x.id === notice.appointmentId);
      const message = salonNoticeMessage({
        kind: notice.kind,
        customerName: shortCustomerName(d?.firstName ?? null, d?.lastName ?? null),
        staffFirstName: d?.staffFirstName ?? null,
        startsAt: notice.startsAt,
        previousStartsAt: notice.previousStartsAt,
      });
      for (const device of devices) {
        if (forgotten.has(device.token)) continue;
        const result = await push.send(device, message);
        if (result === "sent") sent++;
        if (result === "invalid_token") {
          forgotten.add(device.token);
          await db.delete(pushDevice).where(eq(pushDevice.token, device.token));
        }
      }
    }
    return sent;
  } catch (error) {
    console.error("Notifications du salon impossibles :", error);
    return 0;
  }
}

/** Nombre d'avis encore en attente (tests, diagnostic). */
export async function pendingSalonNotices(db: Database): Promise<number> {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(salonNotice)
    .where(isNull(salonNotice.sentAt));
  return row?.n ?? 0;
}

/** R-107 : ce compte reçoit-il les notifications du salon, et sur combien d'appareils (app installée, autorisée) ? */
export async function salonNotificationStatus(
  db: Database,
  customerId: string,
): Promise<{ enabled: boolean; devices: number }> {
  const [row] = await db
    .select({ enabled: customer.salonNotifications })
    .from(customer)
    .where(eq(customer.id, customerId));
  const [count] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(pushDevice)
    .where(eq(pushDevice.customerId, customerId));
  return { enabled: row?.enabled ?? false, devices: count?.n ?? 0 };
}
