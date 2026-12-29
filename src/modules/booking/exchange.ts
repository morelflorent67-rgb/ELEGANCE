import { asc, eq, inArray } from "drizzle-orm";
import type { Database } from "@/db/types";
import { appointment, staff } from "@/db/schema";
import { DomainError } from "@/lib/domain-error";
import { recordAudit } from "@/modules/audit/record";
import { checkSlot, eligibleStaff, loadSettings, loadSnapshot } from "@/modules/availability";
import { assertActiveAuthor } from "@/modules/staff/team";
import { loadItems, pgCode, type AppointmentRow } from "./change-appointment";
import { salonMoveWindow } from "./salon-changes";

// Échange de RDV déjà commencés (R-111, D-141) : le planning a été corrigé trop tard, chaque coiffeur a pris le client
// de l'autre. Le planning, le Bilan et la fidélité suivent ; le client ne reçoit rien, puisque c'est passé.

const HOUR = 3_600_000;

export interface ExchangeInput {
  /** Le RDV glissé. */
  appointmentId: string;
  /** Les RDV d'en face : un seul en mode « place ». */
  withIds: string[];
  /** Le coiffeur d'en face, tel que la tablette l'affichait : un échange rejoué ne défait pas le premier. */
  toStaffId: string;
  /** « staff » : chacun garde son heure. « place » : coiffeur et heure s'échangent. */
  mode: "staff" | "place";
  authorStaffId?: string | null;
}

interface Placement {
  row: AppointmentRow;
  staffId: string;
  startsAt: Date;
  endsAt: Date;
}

const overlaps = (a: { startsAt: Date; endsAt: Date }, b: { startsAt: Date; endsAt: Date }) =>
  a.startsAt < b.endsAt && a.endsAt > b.startsAt;

/** En cours ou terminé dans les 7 jours (R-110). Un lapin peut être le RDV d'en face, jamais celui qu'on glisse. */
function assertExchangeable(row: AppointmentRow, dragged: boolean, now: Date, zone: string): void {
  const status = !dragged && row.status === "no_show" ? "confirmed" : row.status;
  if (salonMoveWindow({ ...row, status }, now, zone).timing === "upcoming") {
    throw new DomainError("not_started");
  }
}

/**
 * Échange des RDV déjà commencés, tout ou rien. Refus : `appointment_not_found`, `not_modifiable`, `not_started`,
 * `correction_too_old`, `staff_not_eligible`, `slot_unavailable` (absence, autre RDV, ou planning changé entre-temps),
 * `outside_hours` et `closed` quand l'heure change.
 */
export async function exchangeAppointments(
  db: Database,
  input: ExchangeInput,
  now: Date = new Date(),
): Promise<void> {
  const ids = [...new Set([input.appointmentId, ...input.withIds])];
  if (ids.length !== input.withIds.length + 1 || ids.length < 2) {
    throw new DomainError("appointment_not_found");
  }
  if (input.mode === "place" && ids.length !== 2) throw new DomainError("slot_unavailable");

  try {
    await db.transaction(async (tx) => {
      const authorId = await assertActiveAuthor(tx, input.authorStaffId);
      // Verrous dans l'ordre des identifiants : deux échanges croisés ne se bloquent pas.
      const rows = await tx
        .select()
        .from(appointment)
        .where(inArray(appointment.id, ids))
        .orderBy(asc(appointment.id))
        .for("update");
      if (rows.length !== ids.length) throw new DomainError("appointment_not_found");
      const { timezone } = await loadSettings(tx);
      for (const row of rows) {
        assertExchangeable(row, row.id === input.appointmentId, now, timezone);
      }

      const dragged = rows.find((r) => r.id === input.appointmentId)!;
      const others = rows.filter((r) => r.id !== input.appointmentId);
      if (
        others.some((o) => o.staffId !== input.toStaffId) ||
        (input.mode === "staff" && dragged.staffId === input.toStaffId)
      ) {
        throw new DomainError("slot_unavailable");
      }

      const placed = (row: AppointmentRow, staffId: string, startsAt: Date): Placement => ({
        row,
        staffId,
        startsAt,
        endsAt: new Date(startsAt.getTime() + row.endsAt.getTime() - row.startsAt.getTime()),
      });
      const keepsTime = input.mode === "staff";
      const placements = [
        placed(dragged, input.toStaffId, keepsTime ? dragged.startsAt : others[0].startsAt),
        ...others.map((o) =>
          placed(o, dragged.staffId, keepsTime ? o.startsAt : dragged.startsAt),
        ),
      ];

      const staffIds = [...new Set(placements.map((p) => p.staffId))];
      await tx
        .select({ id: staff.id })
        .from(staff)
        .where(inArray(staff.id, staffIds))
        .orderBy(staff.id)
        .for("update");
      const { snapshot } = await loadSnapshot(tx, {
        from: new Date(Math.min(...placements.map((p) => p.startsAt.getTime())) - 36 * HOUR),
        to: new Date(Math.max(...placements.map((p) => p.endsAt.getTime())) + 36 * HOUR),
        staffIds,
        excludeAppointmentId: ids,
        now,
      });

      for (const p of placements) {
        if (p.staffId !== p.row.staffId) {
          const { services } = await loadItems(tx, p.row);
          const eligible = services.length > 0 ? await eligibleStaff(tx, services) : [];
          if (!eligible.some((s) => s.id === p.staffId)) throw new DomainError("staff_not_eligible");
        }
        const busy = [...snapshot.appointments, ...snapshot.absences].some(
          (b) => b.staffId === p.staffId && overlaps(b, p),
        );
        if (busy) throw new DomainError("slot_unavailable");
        // L'heure ne change qu'en mode « place » : un RDV plus long pourrait alors dépasser la fermeture.
        if (!keepsTime) {
          const check = checkSlot(snapshot, {
            staffId: p.staffId,
            startsAt: p.startsAt,
            durationMinutes: (p.endsAt.getTime() - p.startsAt.getTime()) / 60_000,
            audience: "salon",
            now,
            notBefore: p.startsAt,
          });
          if (!check.ok && (check.reason === "closed" || check.reason === "outside_hours")) {
            throw new DomainError(check.reason);
          }
        }
      }

      // La base refuse tout chevauchement ligne par ligne (R-23) : les RDV libèrent d'abord leur place, puis prennent
      // la nouvelle avec leur statut d'origine. Rien n'est visible avant la fin de la transaction.
      await tx
        .update(appointment)
        .set({ status: "cancelled_by_salon" })
        .where(inArray(appointment.id, ids));
      for (const p of placements) {
        await tx
          .update(appointment)
          .set({
            staffId: p.staffId,
            startsAt: p.startsAt,
            endsAt: p.endsAt,
            status: p.row.status,
          })
          .where(eq(appointment.id, p.row.id));
        await recordAudit(
          tx,
          {
            actorType: "staff",
            actorId: authorId,
            action: "appointment.rescheduled",
            entity: "appointment",
            entityId: p.row.id,
            before: { startsAt: p.row.startsAt.toISOString(), staffId: p.row.staffId },
            after: {
              startsAt: p.startsAt.toISOString(),
              staffId: p.staffId,
              exchangedWith: ids.filter((id) => id !== p.row.id),
            },
          },
          now,
        );
      }
    });
  } catch (error) {
    if (pgCode(error) === "23P01") throw new DomainError("slot_unavailable");
    throw error;
  }
}
