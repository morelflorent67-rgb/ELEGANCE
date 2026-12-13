import { randomUUID } from "node:crypto";
import { and, asc, eq, inArray } from "drizzle-orm";
import { DateTime } from "luxon";
import type { Database } from "@/db/types";
import { appointment, appointmentItem, customer, loyaltyEntry, payment, staff } from "@/db/schema";
import { DomainError } from "@/lib/domain-error";
import { recordAudit } from "@/modules/audit/record";
import {
  bookableRangesOn,
  eligibleStaff,
  loadSnapshot,
  resolveServices,
  type ServiceRow,
  type Snapshot,
} from "@/modules/availability";
import { enqueueEmail } from "@/modules/mail/outbox";
import { assertActiveAuthor } from "@/modules/staff/team";
import { pgCode, type AppointmentRow } from "./change-appointment";

// R-106 (lot 35, D-136) : le salon change les prestations d'un RDV depuis sa fiche, sans le déplacer. Même heure de
// début, même coiffeur ; la durée, la fin et le prix suivent la carte. Un chevauchement avec un autre RDV du coiffeur
// est refusé (R-23, la base le refuserait de toute façon) ; un dépassement des horaires, une absence ou un coiffeur non
// habilité sont des avertissements que la tablette fait confirmer (« Êtes-vous sûr ? »).

const HOUR = 3_600_000;

/** Ce qui mérite un « Êtes-vous sûr ? » avant de changer les prestations. */
export type ServiceChangeWarning =
  /** Le coiffeur n'est pas habilité pour toutes les nouvelles prestations (R-13). */
  | { kind: "not_qualified"; staffFirstName: string }
  /** La nouvelle fin dépasse la fermeture, ou le jour est fermé (R-01 à R-05). */
  | { kind: "outside_hours" }
  /** Le coiffeur est absent sur une partie du nouveau créneau (R-41). */
  | { kind: "absence" };

/**
 * Pure : la nouvelle plage [début, fin) du RDV pour son coiffeur. Le snapshot exclut déjà le RDV lui-même.
 * `conflict` : un autre RDV du coiffeur la chevauche (refus) ; `warnings` : le reste, à confirmer.
 */
export function serviceChangeIssues(
  snapshot: Snapshot,
  input: { staffId: string; startsAt: Date; endsAt: Date },
): { conflict: boolean; outsideHours: boolean; absence: boolean } {
  const { staffId, startsAt, endsAt } = input;
  const touches = (b: { staffId: string; startsAt: Date; endsAt: Date }) =>
    b.staffId === staffId && b.startsAt < endsAt && b.endsAt > startsAt;
  const zone = snapshot.settings.timezone;
  const local = DateTime.fromJSDate(startsAt, { zone });
  const ranges = bookableRangesOn(snapshot, local.toISODate()!, "salon");
  const from = local.hour * 60 + local.minute;
  const to = from + Math.round((endsAt.getTime() - startsAt.getTime()) / 60_000);
  return {
    conflict: snapshot.appointments.some(touches),
    outsideHours: !ranges.some((r) => r.from <= from && to <= r.to),
    absence: snapshot.absences.some(touches),
  };
}

export interface ServiceChangePlan {
  items: { serviceId: string; name: string; priceCents: number; durationMin: number }[];
  durationMinutes: number;
  totalPriceCents: number;
  endsAt: Date;
  /** Les prestations demandées sont celles du RDV, dans le même ordre : rien à faire. */
  unchanged: boolean;
  /** Le montant corrigé à la main (R-53), qui sera remplacé par le prix de la carte. */
  previousAdjustedCents: number | null;
  warnings: ServiceChangeWarning[];
}

/**
 * Vérifie un changement de prestations sur le RDV (déjà verrouillé si on écrit ensuite). Refus : `not_modifiable`
 * (annulé, lapin), `already_paid`, `payment_pending`, `reward_in_use`, `no_services`, `unknown_service`,
 * `mixed_categories`, `overlaps_appointment` (chevauche un autre RDV du coiffeur).
 */
async function plan(
  tx: Database,
  row: AppointmentRow,
  serviceIds: string[],
  now: Date,
): Promise<ServiceChangePlan> {
  // Un RDV à venir, en cours ou terminé se corrige (le client a pris une barbe en plus) ; jamais un annulé ni un lapin.
  if (row.status !== "confirmed") throw new DomainError("not_modifiable");

  const payments = await tx
    .select({ status: payment.status })
    .from(payment)
    .where(eq(payment.appointmentId, row.id));
  if (payments.some((p) => p.status === "successful")) throw new DomainError("already_paid");
  if (payments.some((p) => p.status === "pending")) throw new DomainError("payment_pending");

  const redeems = await tx
    .select({ kind: loyaltyEntry.kind })
    .from(loyaltyEntry)
    .where(
      and(
        eq(loyaltyEntry.appointmentId, row.id),
        inArray(loyaltyEntry.kind, ["redeem", "redeem_cancel"]),
      ),
    );
  const used =
    redeems.filter((r) => r.kind === "redeem").length -
    redeems.filter((r) => r.kind === "redeem_cancel").length;
  if (used > 0) throw new DomainError("reward_in_use");

  // R-17 : le salon peut mettre une prestation non réservable en ligne ; R-18 : pas de mélange de catégories.
  const resolved = await resolveServices(tx, serviceIds, "salon");
  const endsAt = new Date(row.startsAt.getTime() + resolved.durationMinutes * 60_000);

  const current = await tx
    .select({ serviceId: appointmentItem.serviceId })
    .from(appointmentItem)
    .where(eq(appointmentItem.appointmentId, row.id))
    .orderBy(asc(appointmentItem.position));
  const unchanged =
    current.length === serviceIds.length && current.every((c, i) => c.serviceId === serviceIds[i]);

  const { snapshot } = await loadSnapshot(tx, {
    from: new Date(row.startsAt.getTime() - 36 * HOUR),
    to: new Date(row.startsAt.getTime() + 36 * HOUR),
    staffIds: [row.staffId],
    excludeAppointmentId: row.id,
    now,
  });
  const issues = serviceChangeIssues(snapshot, {
    staffId: row.staffId,
    startsAt: row.startsAt,
    endsAt,
  });
  if (issues.conflict) throw new DomainError("overlaps_appointment");

  const warnings: ServiceChangeWarning[] = [];
  const qualified = await eligibleStaff(tx, resolved.rows as ServiceRow[]);
  if (!qualified.some((m) => m.id === row.staffId)) {
    const [member] = await tx
      .select({ firstName: staff.firstName })
      .from(staff)
      .where(eq(staff.id, row.staffId));
    warnings.push({ kind: "not_qualified", staffFirstName: member?.firstName ?? "" });
  }
  if (issues.outsideHours) warnings.push({ kind: "outside_hours" });
  if (issues.absence) warnings.push({ kind: "absence" });

  return {
    items: resolved.rows.map((s) => ({
      serviceId: s.id,
      name: s.name,
      priceCents: s.priceCents,
      durationMin: s.durationMin,
    })),
    durationMinutes: resolved.durationMinutes,
    totalPriceCents: resolved.totalPriceCents,
    endsAt,
    unchanged,
    previousAdjustedCents: row.adjustedAmountCents,
    warnings,
  };
}

/** Aperçu, sans rien écrire : ce que deviendrait le RDV et les avertissements à confirmer. */
export async function previewServiceChange(
  db: Database,
  input: { appointmentId: string; serviceIds: string[] },
  now: Date = new Date(),
): Promise<ServiceChangePlan> {
  const [row] = await db.select().from(appointment).where(eq(appointment.id, input.appointmentId));
  if (!row) throw new DomainError("appointment_not_found");
  return plan(db, row, input.serviceIds, now);
}

export interface ChangeServicesInput {
  appointmentId: string;
  serviceIds: string[];
  /** Vide = « Équipe » (D-135). */
  authorStaffId?: string | null;
  /** La tablette a montré les avertissements et l'équipe a répondu « Oui » (R-106). */
  confirmWarnings?: boolean;
}

export interface ServicesChanged {
  changed: boolean;
  endsAt: Date;
  totalPriceCents: number;
  /** Un email de modification part au client (RDV pas encore commencé, email sur la fiche). */
  emailed: boolean;
  /** Le RDV raccourcit : une place peut s'être libérée pour la liste d'attente. */
  shortened: boolean;
}

/**
 * R-106 : remplace les prestations du RDV, en une transaction. Les lignes du RDV reprennent le nom, le prix et la durée
 * de la carte (R-16 : un nouvel instantané), la fin suit la nouvelle durée, et un montant corrigé à la main revient au
 * prix de la carte (R-53). Avertissements non confirmés : `needs_confirmation`. Le client reçoit un email de
 * modification si le RDV n'a pas encore commencé (R-33) ; ses points de fidélité se recalculent seuls (R-97).
 */
export async function changeAppointmentServices(
  db: Database,
  input: ChangeServicesInput,
  now: Date = new Date(),
): Promise<ServicesChanged> {
  try {
    return await db.transaction(async (tx) => {
      const authorId = await assertActiveAuthor(tx, input.authorStaffId);
      const [row] = await tx
        .select()
        .from(appointment)
        .where(eq(appointment.id, input.appointmentId))
        .for("update");
      if (!row) throw new DomainError("appointment_not_found");
      // Le coiffeur aussi : deux changements simultanés sur ses RDV ne se croisent pas (R-23).
      await tx.select({ id: staff.id }).from(staff).where(eq(staff.id, row.staffId)).for("update");

      const next = await plan(tx, row, input.serviceIds, now);
      const result = {
        endsAt: next.endsAt,
        totalPriceCents: next.totalPriceCents,
        shortened: next.endsAt < row.endsAt,
      };
      if (next.unchanged) return { ...result, changed: false, emailed: false, shortened: false };
      if (next.warnings.length > 0 && !input.confirmWarnings) {
        throw new DomainError("needs_confirmation");
      }

      const before = await tx
        .select({ name: appointmentItem.nameSnapshot })
        .from(appointmentItem)
        .where(eq(appointmentItem.appointmentId, row.id))
        .orderBy(asc(appointmentItem.position));

      await tx.delete(appointmentItem).where(eq(appointmentItem.appointmentId, row.id));
      await tx.insert(appointmentItem).values(
        next.items.map((item, position) => ({
          appointmentId: row.id,
          serviceId: item.serviceId,
          nameSnapshot: item.name,
          priceCents: item.priceCents,
          durationMin: item.durationMin,
          position,
        })),
      );
      await tx
        .update(appointment)
        .set({ endsAt: next.endsAt, adjustedAmountCents: null })
        .where(eq(appointment.id, row.id));

      await recordAudit(
        tx,
        {
          actorType: "staff",
          actorId: authorId,
          action: "appointment.services_changed",
          entity: "appointment",
          entityId: row.id,
          before: {
            services: before.map((b) => b.name),
            endsAt: row.endsAt.toISOString(),
            adjustedAmountCents: row.adjustedAmountCents,
          },
          after: {
            services: next.items.map((i) => i.name),
            endsAt: next.endsAt.toISOString(),
            totalPriceCents: next.totalPriceCents,
            ...(next.warnings.length > 0 ? { confirmed: next.warnings.map((w) => w.kind) } : {}),
          },
        },
        now,
      );

      // Le client n'est prévenu que d'un RDV à venir : en cours ou terminé, il est au salon.
      let emailed = false;
      if (row.startsAt.getTime() > now.getTime()) {
        const [owner] = await tx
          .select({ email: customer.email })
          .from(customer)
          .where(eq(customer.id, row.customerId));
        const [member] = await tx
          .select({ firstName: staff.firstName })
          .from(staff)
          .where(eq(staff.id, row.staffId));
        if (owner?.email) {
          await enqueueEmail(tx, {
            type: "modification",
            toEmail: owner.email,
            appointmentId: row.id,
            dedupeKey: `modification:${row.id}:${randomUUID()}`,
            now,
            payload: {
              previousStartsAt: row.startsAt.toISOString(),
              previousStaffFirstName: member?.firstName ?? null,
              startsAt: row.startsAt.toISOString(),
              staffFirstName: member?.firstName ?? null,
              changedAt: now.toISOString(),
              by: "salon",
              previousServices: before.map((b) => b.name),
            },
          });
          emailed = true;
        }
      }
      return { ...result, changed: true, emailed };
    });
  } catch (error) {
    // R-23 : un autre RDV a pris la place entre la vérification et l'écriture.
    if (pgCode(error) === "23P01") throw new DomainError("overlaps_appointment");
    throw error;
  }
}
