import type { MoveTiming } from "./correction";

// Glisser-déposer d'un RDV dans le planning (D-110, R-95, R-110). Fonctions pures : elles disent où tombe le bloc et si cet
// endroit est libre, pour que la tablette l'annonce avant le dépôt. Le serveur reste seul juge (R-23, R-13, horaires).

export interface DragColumn {
  staffId: string;
  /** `started` : déjà commencé et encore corrigeable, il peut être échangé (R-111). */
  appointments: { id: string; startMinute: number; endMinute: number; started?: boolean }[];
  absences: { startMinute: number; endMinute: number }[];
}

export type DropProblem = "occupied" | "absent" | "closed" | "past" | "future";

/** Le bloc s'aligne sur la grille des créneaux du salon (heure pile, demie…) et reste dans la journée affichée. */
export function snapMinute(
  rawMinute: number,
  step: number,
  bounds: { min: number; max: number },
  duration: number,
): number {
  const snapped = Math.round(rawMinute / step) * step;
  return Math.min(Math.max(snapped, bounds.min), Math.max(bounds.min, bounds.max - duration));
}

const overlaps = (aStart: number, aEnd: number, bStart: number, bEnd: number) =>
  aStart < bEnd && bStart < aEnd;

/**
 * Pourquoi le RDV ne peut pas tomber là, ou null si l'endroit paraît libre : un RDV à venir dans le passé, un RDV
 * terminé à une heure pas encore commencée (R-110 : il se corrige seulement vers le passé ; un RDV en cours va
 * partout), hors des horaires ou à cheval sur la pause, sur une absence, sur un autre RDV du coiffeur. Un RDV voisin
 * qui touche sans chevaucher ne gêne pas.
 */
export function dropProblem(input: {
  columns: DragColumn[];
  ranges: { from: number; to: number }[];
  target: { staffId: string; startMinute: number };
  duration: number;
  movingId: string;
  /** Minute actuelle du jour affiché (jour courant seulement ; null pour un autre jour). */
  nowMinute: number | null;
  /** D'où part le RDV (R-110) ; « à venir » par défaut. */
  timing?: MoveTiming;
}): DropProblem | null {
  const { columns, ranges, target, duration, movingId, nowMinute, timing = "upcoming" } = input;
  const start = target.startMinute;
  const end = start + duration;
  if (timing === "upcoming" && nowMinute !== null && start < nowMinute) return "past";
  if (timing === "over" && nowMinute !== null && start > nowMinute) return "future";
  // R-105 : la pause (trou entre deux plages d'ouverture) se réserve à la tablette ; avant l'ouverture et après la
  // fermeture, c'est fermé.
  if (ranges.length === 0 || start < ranges[0].from || end > Math.max(...ranges.map((r) => r.to))) {
    return "closed";
  }
  const column = columns.find((c) => c.staffId === target.staffId);
  if (!column) return "closed";
  if (column.absences.some((a) => overlaps(start, end, a.startMinute, a.endMinute))) return "absent";
  if (
    column.appointments.some(
      (a) => a.id !== movingId && overlaps(start, end, a.startMinute, a.endMinute),
    )
  ) {
    return "occupied";
  }
  return null;
}

/** Échange de RDV commencés (R-111) : « staff », chacun garde son heure ; « place », coiffeur et heure s'échangent. */
export interface Exchange {
  mode: "staff" | "place";
  withIds: string[];
}

/**
 * L'échange proposé quand un RDV commencé tombe sur un endroit pris, ou null. Lâché à sa propre heure chez un autre
 * coiffeur, il échange de coiffeur avec les RDV d'en face ; ailleurs, il échange sa place avec le seul RDV touché.
 * Refusé si un RDV n'est pas commencé, ou si le résultat chevauche un autre RDV ou une absence.
 */
export function exchangeFor(input: {
  columns: DragColumn[];
  target: { staffId: string; startMinute: number };
  duration: number;
  movingId: string;
  timing: MoveTiming;
}): Exchange | null {
  const { columns, target, duration, movingId, timing } = input;
  if (timing === "upcoming") return null;
  const origin = columns.find((c) => c.appointments.some((a) => a.id === movingId));
  const moving = origin?.appointments.find((a) => a.id === movingId);
  const facing = columns.find((c) => c.staffId === target.staffId);
  if (!origin || !moving || !facing) return null;
  const others = facing.appointments.filter(
    (a) =>
      a.id !== movingId &&
      overlaps(target.startMinute, target.startMinute + duration, a.startMinute, a.endMinute),
  );
  if (others.length === 0 || others.some((a) => !a.started)) return null;

  const sameStaff = facing.staffId === origin.staffId;
  const keepsTime =
    !sameStaff &&
    (target.startMinute === moving.startMinute ||
      (others.length === 1 && others[0].startMinute === moving.startMinute));
  if (!keepsTime && others.length > 1) return null;

  const place = (staffId: string, start: number, length: number) => ({
    staffId,
    start,
    end: start + length,
  });
  const placed = keepsTime
    ? [
        place(facing.staffId, moving.startMinute, duration),
        ...others.map((a) => place(origin.staffId, a.startMinute, a.endMinute - a.startMinute)),
      ]
    : [
        place(facing.staffId, others[0].startMinute, duration),
        place(origin.staffId, moving.startMinute, others[0].endMinute - others[0].startMinute),
      ];
  const moved = new Set([movingId, ...others.map((a) => a.id)]);
  const clash = placed.some((p, i) => {
    const column = columns.find((c) => c.staffId === p.staffId)!;
    return (
      column.absences.some((a) => overlaps(p.start, p.end, a.startMinute, a.endMinute)) ||
      column.appointments.some(
        (a) => !moved.has(a.id) && overlaps(p.start, p.end, a.startMinute, a.endMinute),
      ) ||
      placed.some(
        (q, j) => j > i && q.staffId === p.staffId && overlaps(p.start, p.end, q.start, q.end),
      )
    );
  });
  if (clash) return null;
  return { mode: keepsTime ? "staff" : "place", withIds: others.map((a) => a.id) };
}

/** Vrai si l'endroit touche la pause (R-105) : le plan l'annonce « Pause », le serveur l'accepte pour le salon. */
export function touchesBreak(
  ranges: { from: number; to: number }[],
  startMinute: number,
  duration: number,
): boolean {
  const end = startMinute + duration;
  return ranges.some((r, i) => i > 0 && startMinute < r.from && end > ranges[i - 1].to);
}

export const DROP_PROBLEM_LABEL: Record<DropProblem, string> = {
  occupied: "Déjà pris",
  absent: "Absent",
  closed: "Fermé",
  past: "Passé",
  future: "Pas encore",
};

/** Vrai quand la position ne change rien (même coiffeur, même heure). */
export const sameSpot = (
  from: { staffId: string; startMinute: number },
  to: { staffId: string; startMinute: number },
) => from.staffId === to.staffId && from.startMinute === to.startMinute;

/**
 * Choix de l'appui : au toucher, un appui long (pour ne pas gêner le défilement) ; à la souris, un déplacement de
 * quelques pixels. Un doigt qui bouge avant la fin de l'appui long fait défiler la page : pas de glisser.
 */
export const LONG_PRESS_MS = 250;
export const TOUCH_SLOP_PX = 8;
export const MOUSE_SLOP_PX = 5;
