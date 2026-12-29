import { DateTime } from "luxon";
import type { Database } from "@/db/types";
import { openRangesOn, slotsForDay } from "./engine";
import { loadSettings, loadSnapshot } from "./load";
import { eligibleStaff, resolveServices, type ServiceRow } from "./services";
import type { Audience, Slot } from "./types";

export interface DaySlots {
  date: string;
  slots: Slot[];
  /** Le salon est fermé ce jour-là (jour de repos ou fermeture, R-01, R-03) : « Fermé » et non « Complet ». */
  closed: boolean;
}

interface RangeInput {
  /** Premier jour, « AAAA-MM-JJ » (heure de Paris). */
  from: string;
  days: number;
  serviceIds: string[];
  staffId: string | "any";
  audience: Audience;
  now?: Date;
  /**
   * Déplacement d'un RDV existant : ses prestations et sa durée figées (R-16) remplacent celles de la carte,
   * et il ne bloque pas son propre nouveau créneau.
   */
  moving?: { appointmentId: string; services: ServiceRow[]; durationMinutes: number };
  /**
   * R-110 : correction d'un RDV en cours ou passé par le salon. `notBefore` : premier début permis (au lieu de
   * maintenant) ; `notAfter` : dernier début permis (un RDV terminé ne va que vers un créneau déjà commencé).
   */
  correction?: { notBefore: Date; notAfter: Date | null };
}

/** Créneaux de plusieurs jours d'affilée, avec une seule lecture de la base. Jours fermés ou complets : liste vide. */
export async function getSlotsForRange(db: Database, input: RangeInput): Promise<DaySlots[]> {
  const { from, days, serviceIds, staffId, audience, moving, correction } = input;
  const now = input.now ?? new Date();

  const services = moving
    ? { rows: moving.services, durationMinutes: moving.durationMinutes }
    : await resolveServices(db, serviceIds, audience);
  let candidates = await eligibleStaff(db, services.rows);
  if (staffId !== "any") candidates = candidates.filter((c) => c.id === staffId);
  const staffIds = candidates.map((c) => c.id);

  const { timezone } = await loadSettings(db);
  const first = DateTime.fromISO(from, { zone: timezone });
  const dates = Array.from({ length: days }, (_, i) => first.plus({ days: i }).toISODate()!);
  if (staffIds.length === 0) return dates.map((date) => ({ date, slots: [], closed: false }));

  const { snapshot } = await loadSnapshot(db, {
    from: first.startOf("day").toJSDate(),
    to: first
      .plus({ days: days - 1 })
      .endOf("day")
      .toJSDate(),
    staffIds,
    now,
    ...(moving ? { excludeAppointmentId: moving.appointmentId } : {}),
  });

  return dates.map((date) => ({
    date,
    slots: slotsForDay(snapshot, {
      date,
      durationMinutes: services.durationMinutes,
      staffIds,
      audience,
      now,
      ...(correction ? { notBefore: correction.notBefore } : {}),
    }).filter((slot) => !correction?.notAfter || slot.startsAt.getTime() <= correction.notAfter.getTime()),
    closed: openRangesOn(snapshot, date).length === 0,
  }));
}

/**
 * R-113 : quand le coiffeur choisi est complet, les prénoms des autres coiffeurs encore libres, jour par jour
 * (jours sans personne : absents). Même calcul que « Sans préférence », donc jamais une place qui n'existe pas.
 */
export async function otherStaffFreeByDay(
  db: Database,
  input: Omit<RangeInput, "correction">,
): Promise<Map<string, string[]>> {
  const range = await getSlotsForRange(db, { ...input, staffId: "any" });
  const services = input.moving
    ? input.moving.services
    : (await resolveServices(db, input.serviceIds, input.audience)).rows;
  const others = (await eligibleStaff(db, services)).filter((s) => s.id !== input.staffId);
  const free = new Map<string, string[]>();
  for (const day of range) {
    const ids = new Set(day.slots.flatMap((slot) => slot.staffIds));
    const names = others.filter((s) => ids.has(s.id)).map((s) => s.firstName);
    if (names.length > 0) free.set(day.date, names);
  }
  return free;
}

/** Premier jour qui a au moins un créneau, à partir de `from`, sur `searchDays` jours au plus ; sinon null. */
export async function getNextAvailableDay(
  db: Database,
  input: Omit<RangeInput, "days"> & { searchDays?: number },
): Promise<DaySlots | null> {
  const range = await getSlotsForRange(db, { ...input, days: input.searchDays ?? 60 });
  return range.find((day) => day.slots.length > 0) ?? null;
}
