import { describe, expect, it } from "vitest";
import type { MoveTiming } from "./correction";
import { dropProblem, exchangeFor, sameSpot, snapMinute, touchesBreak, type DragColumn } from "./drag-move";

// R-95 : glisser-déposer d'un RDV. Ces fonctions annoncent l'endroit où le bloc tombe et s'il est libre ; le serveur
// décide (les refus du serveur sont testés avec `salonRescheduleAppointment`).

const ranges = [
  { from: 10 * 60, to: 12 * 60 },
  { from: 13 * 60, to: 19 * 60 },
];
const columns: DragColumn[] = [
  {
    staffId: "orhan",
    appointments: [
      { id: "a1", startMinute: 10 * 60, endMinute: 10 * 60 + 30 },
      { id: "a2", startMinute: 15 * 60, endMinute: 16 * 60 },
    ],
    absences: [{ startMinute: 17 * 60, endMinute: 18 * 60 }],
  },
  { staffId: "enes", appointments: [], absences: [] },
];
const ask = (
  staffId: string,
  startMinute: number,
  over: { duration?: number; movingId?: string; nowMinute?: number | null; timing?: MoveTiming } = {},
) =>
  dropProblem({
    columns,
    ranges,
    target: { staffId, startMinute },
    duration: over.duration ?? 30,
    movingId: over.movingId ?? "a1",
    nowMinute: over.nowMinute ?? null,
    ...(over.timing ? { timing: over.timing } : {}),
  });

describe("snapMinute : le bloc s'aligne sur la grille", () => {
  const bounds = { min: 600, max: 1140 };
  it("arrondit au créneau le plus proche", () => {
    expect(snapMinute(612, 30, bounds, 30)).toBe(600);
    expect(snapMinute(616, 30, bounds, 30)).toBe(630);
    expect(snapMinute(616, 15, bounds, 30)).toBe(615);
  });
  it("reste dans la journée affichée, le RDV entier compris", () => {
    expect(snapMinute(100, 30, bounds, 30)).toBe(600);
    expect(snapMinute(2000, 30, bounds, 45)).toBe(1095);
  });
});

describe("dropProblem : où le RDV peut tomber", () => {
  it("accepte un créneau libre, dans une autre colonne comme dans la sienne", () => {
    expect(ask("enes", 11 * 60)).toBeNull();
    expect(ask("orhan", 11 * 60 + 30)).toBeNull();
  });

  it("accepte de rester sur place : un RDV ne se gêne pas lui-même", () => {
    expect(ask("orhan", 10 * 60)).toBeNull();
    expect(ask("orhan", 10 * 60 + 15)).toBeNull();
  });

  it("refuse de chevaucher un autre RDV, mais pas de le toucher", () => {
    expect(ask("orhan", 15 * 60 + 30)).toBe("occupied");
    expect(ask("orhan", 14 * 60 + 45)).toBe("occupied");
    expect(ask("orhan", 14 * 60 + 30)).toBeNull(); // finit pile quand l'autre commence
    expect(ask("orhan", 16 * 60)).toBeNull(); // commence pile quand l'autre finit
  });

  it("refuse une absence", () => {
    expect(ask("orhan", 17 * 60 + 30)).toBe("absent");
    expect(ask("enes", 17 * 60 + 30)).toBeNull();
  });

  it("refuse avant l'ouverture et après la fermeture, accepte la pause (R-105)", () => {
    expect(ask("enes", 9 * 60 + 30)).toBe("closed");
    expect(ask("enes", 18 * 60 + 45)).toBe("closed");
    expect(ask("enes", 12 * 60)).toBeNull();
    expect(ask("enes", 11 * 60 + 45)).toBeNull();
    expect(touchesBreak(ranges, 12 * 60, 30)).toBe(true);
    expect(touchesBreak(ranges, 11 * 60 + 45, 30)).toBe(true);
    expect(touchesBreak(ranges, 11 * 60, 30)).toBe(false);
    expect(touchesBreak(ranges, 13 * 60, 30)).toBe(false);
    expect(ask("enes", 18 * 60 + 30)).toBeNull();
  });

  it("tient compte de la durée du RDV", () => {
    expect(ask("orhan", 14 * 60 + 30, { duration: 60 })).toBe("occupied");
    expect(ask("enes", 18 * 60 + 30, { duration: 60 })).toBe("closed");
  });

  it("refuse le passé sur le jour courant", () => {
    expect(ask("enes", 11 * 60, { nowMinute: 11 * 60 + 10 })).toBe("past");
    expect(ask("enes", 11 * 60 + 30, { nowMinute: 11 * 60 + 10 })).toBeNull();
  });

  it("refuse un coiffeur inconnu", () => {
    expect(ask("kaan", 11 * 60)).toBe("closed");
  });
});

describe("R-110 : un RDV commencé se corrige vers le passé", () => {
  const nowMinute = 14 * 60;

  it("un RDV à venir ne va toujours pas dans le passé", () => {
    expect(ask("enes", 11 * 60, { nowMinute, timing: "upcoming" })).toBe("past");
  });

  it("un RDV en cours va dans le passé comme dans l'avenir", () => {
    expect(ask("enes", 11 * 60, { nowMinute, timing: "in_progress" })).toBeNull();
    expect(ask("enes", 16 * 60, { nowMinute, timing: "in_progress" })).toBeNull();
  });

  it("un RDV terminé ne va que vers une heure déjà commencée", () => {
    expect(ask("enes", 11 * 60, { nowMinute, timing: "over" })).toBeNull();
    expect(ask("enes", 14 * 60, { nowMinute, timing: "over" })).toBeNull();
    expect(ask("enes", 14 * 60 + 30, { nowMinute, timing: "over" })).toBe("future");
  });

  it("un autre jour (passé), tout endroit libre convient ; les autres contrôles restent", () => {
    expect(ask("enes", 11 * 60, { timing: "over" })).toBeNull();
    expect(ask("orhan", 15 * 60, { timing: "over" })).toBe("occupied");
    expect(ask("orhan", 17 * 60, { timing: "over" })).toBe("absent");
    expect(ask("enes", 9 * 60, { timing: "over" })).toBe("closed");
  });
});

describe("sameSpot", () => {
  it("reconnaît une position inchangée", () => {
    expect(sameSpot({ staffId: "a", startMinute: 600 }, { staffId: "a", startMinute: 600 })).toBe(true);
    expect(sameSpot({ staffId: "a", startMinute: 600 }, { staffId: "b", startMinute: 600 })).toBe(false);
    expect(sameSpot({ staffId: "a", startMinute: 600 }, { staffId: "a", startMinute: 630 })).toBe(false);
  });
});

describe("exchangeFor : échanger des RDV commencés (R-111)", () => {
  const appt = (id: string, startMinute: number, minutes = 30, started = true) => ({
    id,
    startMinute,
    endMinute: startMinute + minutes,
    started,
  });
  const col = (staffId: string, ...appointments: ReturnType<typeof appt>[]): DragColumn => ({
    staffId,
    appointments,
    absences: [],
  });
  const swap = (
    cols: DragColumn[],
    startMinute: number,
    over: { staffId?: string; duration?: number; timing?: MoveTiming } = {},
  ) =>
    exchangeFor({
      columns: cols,
      target: { staffId: over.staffId ?? "enes", startMinute },
      duration: over.duration ?? 30,
      movingId: "a",
      timing: over.timing ?? "over",
    });

  it("à la même heure, seuls les coiffeurs changent", () => {
    const cols = [col("orhan", appt("a", 600)), col("enes", appt("b", 600))];
    expect(swap(cols, 600)).toEqual({ mode: "staff", withIds: ["b"] });
  });
  it("un RDV long échange avec plusieurs RDV courts à la même heure", () => {
    const cols = [col("orhan", appt("a", 600, 60)), col("enes", appt("b", 600), appt("c", 630))];
    expect(swap(cols, 600, { duration: 60 })).toEqual({ mode: "staff", withIds: ["b", "c"] });
  });
  it("à une autre heure, les deux RDV échangent leur place", () => {
    const cols = [col("orhan", appt("a", 600)), col("enes", appt("b", 660))];
    expect(swap(cols, 660)).toEqual({ mode: "place", withIds: ["b"] });
  });
  it("jamais avec un RDV pas commencé, ni depuis un RDV à venir", () => {
    const cols = [col("orhan", appt("a", 600)), col("enes", appt("b", 600, 30, false))];
    expect(swap(cols, 600)).toBeNull();
    expect(
      swap([col("orhan", appt("a", 600)), col("enes", appt("b", 600))], 600, { timing: "upcoming" }),
    ).toBeNull();
  });
  it("jamais si le résultat chevauche un autre RDV ou une absence", () => {
    const busy = [col("orhan", appt("a", 600), appt("d", 630)), col("enes", appt("b", 600, 60))];
    expect(swap(busy, 600)).toBeNull();
    const away = [
      { ...col("orhan", appt("a", 600)), absences: [{ startMinute: 615, endMinute: 700 }] },
      col("enes", appt("b", 600)),
    ];
    expect(swap(away, 600)).toBeNull();
  });
});
