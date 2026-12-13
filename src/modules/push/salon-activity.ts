import { and, asc, desc, eq, gte, inArray, isNull, lt, sql } from "drizzle-orm";
import type { Database } from "@/db/types";
import { appointment, appointmentItem, customer, salonNotice, staff } from "@/db/schema";
import { capitalize, formatDay, formatTime, parisDate } from "@/lib/format";
import type { SalonNoticeChannel, SalonNoticeKind } from "./salon-notices";

// R-109 (lot 36, D-139) : l'onglet « Activité » de la tablette relit les avis du salon (R-107) : chaque RDV pris, déplacé
// ou annulé par un client (site, app, liste d'attente), jamais les actions de l'équipe. Gardés 60 jours ; ceux que
// personne n'a encore regardés sont comptés dans la pastille de l'onglet.

/** Durée de conservation de l'historique, en jours. */
export const ACTIVITY_DAYS = 60;

const cutoffOf = (now: Date) => new Date(now.getTime() - ACTIVITY_DAYS * 86_400_000);

export interface SalonActivityEntry {
  id: string;
  kind: SalonNoticeKind;
  channel: SalonNoticeChannel;
  createdAt: Date;
  /** Le créneau au moment de l'action (déplacement : le nouveau). */
  startsAt: Date;
  previousStartsAt: Date | null;
  customerName: string;
  staffFirstName: string | null;
  services: string[];
  appointmentId: string;
  /** Jour actuel du RDV (« AAAA-MM-JJ », Paris) : le lien ouvre le planning de ce jour. */
  appointmentDay: string;
  /** Le RDV est encore au planning (ni annulé, ni passé ailleurs) : le lien peut l'ouvrir. */
  appointmentActive: boolean;
  seen: boolean;
}

/** « Florent Morel » : la tablette montre déjà les noms complets au planning. */
export function fullCustomerName(firstName: string | null, lastName: string | null): string {
  const name = [firstName?.trim(), lastName?.trim()].filter(Boolean).join(" ");
  return name || "Un client";
}

const at = (date: Date) => `${formatDay(date)} à ${formatTime(date)}`;

/** La phrase d'une ligne de l'historique, sans le nom du client (pur). */
export function activitySentence(input: {
  kind: SalonNoticeKind;
  staffFirstName: string | null;
  startsAt: Date;
  previousStartsAt: Date | null;
}): string {
  const withStaff = input.staffFirstName ? ` avec ${input.staffFirstName}` : "";
  if (input.kind === "booked") return `a pris RDV le ${at(input.startsAt)}${withStaff}`;
  if (input.kind === "moved") {
    return input.previousStartsAt
      ? `a déplacé son RDV du ${at(input.previousStartsAt)} au ${at(input.startsAt)}${withStaff}`
      : `a déplacé son RDV au ${at(input.startsAt)}${withStaff}`;
  }
  return `a annulé son RDV du ${at(input.startsAt)}${withStaff}`;
}

export const CHANNEL_LABELS: Record<SalonNoticeChannel, string> = {
  site: "Site",
  app: "App",
  waitlist: "Liste d'attente",
};

/** Titre d'un jour de l'historique : « Aujourd'hui », « Hier », « Lundi 7 décembre » (pur). */
export function activityDayTitle(day: string, now: Date): string {
  const today = parisDate(now);
  if (day === today) return "Aujourd'hui";
  if (day === parisDate(new Date(now.getTime() - 86_400_000))) return "Hier";
  return capitalize(formatDay(new Date(`${day}T12:00:00Z`)));
}

/** L'historique des 60 derniers jours, du plus récent au plus ancien. */
export async function listSalonActivity(
  db: Database,
  now: Date = new Date(),
  limit = 300,
): Promise<SalonActivityEntry[]> {
  const rows = await db
    .select({
      id: salonNotice.id,
      kind: salonNotice.kind,
      channel: salonNotice.channel,
      createdAt: salonNotice.createdAt,
      startsAt: salonNotice.startsAt,
      previousStartsAt: salonNotice.previousStartsAt,
      seenAt: salonNotice.seenAt,
      appointmentId: appointment.id,
      appointmentStartsAt: appointment.startsAt,
      status: appointment.status,
      firstName: customer.firstName,
      lastName: customer.lastName,
      staffFirstName: staff.firstName,
    })
    .from(salonNotice)
    .innerJoin(appointment, eq(appointment.id, salonNotice.appointmentId))
    .innerJoin(customer, eq(customer.id, appointment.customerId))
    .leftJoin(staff, eq(staff.id, appointment.staffId))
    .where(gte(salonNotice.createdAt, cutoffOf(now)))
    .orderBy(desc(salonNotice.createdAt), desc(salonNotice.id))
    .limit(limit);
  if (rows.length === 0) return [];

  const items = await db
    .select({ appointmentId: appointmentItem.appointmentId, name: appointmentItem.nameSnapshot })
    .from(appointmentItem)
    .where(inArray(appointmentItem.appointmentId, [...new Set(rows.map((r) => r.appointmentId))]))
    .orderBy(asc(appointmentItem.position));
  const servicesOf = new Map<string, string[]>();
  for (const item of items) {
    servicesOf.set(item.appointmentId, [...(servicesOf.get(item.appointmentId) ?? []), item.name]);
  }

  return rows.map((r) => ({
    id: r.id,
    kind: r.kind,
    channel: r.channel,
    createdAt: r.createdAt,
    startsAt: r.startsAt,
    previousStartsAt: r.previousStartsAt,
    customerName: fullCustomerName(r.firstName, r.lastName),
    staffFirstName: r.staffFirstName ?? null,
    services: servicesOf.get(r.appointmentId) ?? [],
    appointmentId: r.appointmentId,
    appointmentDay: parisDate(r.appointmentStartsAt),
    appointmentActive: r.status === "confirmed" || r.status === "honored",
    seen: r.seenAt !== null,
  }));
}

/** Nombre d'avis pas encore vus à la tablette (pastille de l'onglet « Activité »). */
export async function countUnseenSalonActivity(
  db: Database,
  now: Date = new Date(),
): Promise<number> {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(salonNotice)
    .where(and(isNull(salonNotice.seenAt), gte(salonNotice.createdAt, cutoffOf(now))));
  return row?.n ?? 0;
}

/**
 * Marque vus les avis écrits jusqu'à `upTo` (le plus récent affiché) : un avis arrivé pendant la lecture reste nouveau.
 * Renvoie le nombre d'avis marqués.
 */
export async function markSalonActivitySeen(
  db: Database,
  upTo: Date,
  now: Date = new Date(),
): Promise<number> {
  const marked = await db
    .update(salonNotice)
    .set({ seenAt: now })
    // Une milliseconde de marge : la base garde les microsecondes, le navigateur les arrondit.
    .where(and(isNull(salonNotice.seenAt), lt(salonNotice.createdAt, new Date(upTo.getTime() + 1))))
    .returning({ id: salonNotice.id });
  return marked.length;
}

/** Efface les avis de plus de 60 jours (cron, une fois par jour). Renvoie le nombre d'avis effacés. */
export async function purgeSalonActivity(db: Database, now: Date = new Date()): Promise<number> {
  const removed = await db
    .delete(salonNotice)
    .where(lt(salonNotice.createdAt, cutoffOf(now)))
    .returning({ id: salonNotice.id });
  return removed.length;
}
