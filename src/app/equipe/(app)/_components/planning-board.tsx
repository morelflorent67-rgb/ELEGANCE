"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type MouseEvent } from "react";
import type { DayPlanning, PlanningAppointment } from "@/modules/planning";
import { formatTime } from "@/lib/format";
import { AppointmentPanel } from "./appointment-panel";
import type { CatalogService } from "@/modules/catalog";
import { MoveConfirm, type PendingMove } from "./move-confirm";
import { QuickAddPanel, type QuickDraft } from "./quick-add-panel";
import { useAppointmentDrag } from "./use-appointment-drag";
import {
  DROP_PROBLEM_LABEL,
  dropProblem,
  exchangeFor,
  touchesBreak,
  type DragColumn,
  type Exchange,
} from "@/lib/drag-move";

// Le planning du jour (R-72) : une colonne par coiffeur, 96 px par heure. Tout est calculé côté serveur ; ici on
// place les blocs et on ouvre la fiche. L'écran se met à jour seul toutes les 30 secondes (D-54).

const PX_PER_MINUTE = 1.6;
const REFRESH_MS = 30_000;

const hhmm = (minute: number) =>
  `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;

/** « Karim Dupont » → « Karim D. » */
const shortName = (name: string) => {
  const [first, ...rest] = name.split(" ");
  const last = rest.join(" ");
  return last ? `${first} ${last.charAt(0)}.` : first;
};

const countLabel = (n: number) =>
  n === 0 ? "Aucun rendez-vous" : n === 1 ? "1 rendez-vous" : `${n} rendez-vous`;

function HexBadge({ initial }: { initial: string }) {
  return (
    <span className="relative flex h-[22px] w-6 items-center justify-center" aria-hidden="true">
      <svg width="24" height="22" viewBox="0 0 24 22" fill="none" className="absolute left-0 top-0">
        <path d="M6.5 0.5H17.5L23.5 11L17.5 21.5H6.5L0.5 11Z" stroke="var(--color-led)" strokeWidth="1" />
      </svg>
      <span className="relative text-[10px]">{initial}</span>
    </span>
  );
}

const STATUS_TAG: Partial<
  Record<PlanningAppointment["status"], { word: string; className: string }>
> = {
  in_progress: { word: "En cours", className: "border-ink bg-ink text-ivory" },
  no_show: { word: "Lapin", className: "border-brick text-brick" },
  honored: { word: "Honoré", className: "border-on-past-line text-on-past-muted" },
};

const blockTag = (appt: PlanningAppointment) => STATUS_TAG[appt.status] ?? null;

// D-68 : chaque RDV est rempli de la couleur de son origine, or en ligne, ivoire au salon (légende dans l'en-tête).
// Passé et honoré, il garde sa couleur, en plus sombre dans le mode sombre, telle quelle dans le mode clair (D-145) ; un lapin redevient sombre, contour brique et nom barré.
const SOURCE_FILL: Record<PlanningAppointment["source"], string> = {
  online: "border-online-line bg-online text-on-source",
  salon: "border-salon-line bg-salon text-on-source",
};
const SOURCE_FILL_HONORED: Record<PlanningAppointment["source"], string> = {
  online: "border-online-past-line bg-online-past text-on-past",
  salon: "border-salon-past-line bg-salon-past text-on-past",
};

function blockTone(appt: PlanningAppointment): { block: string; muted: string } {
  if (appt.status === "no_show") {
    return { block: "border-brick bg-charcoal text-ivory", muted: "text-stone" };
  }
  if (appt.status === "honored") {
    return { block: SOURCE_FILL_HONORED[appt.source], muted: "text-on-past-muted" };
  }
  return { block: SOURCE_FILL[appt.source], muted: "text-on-source-muted" };
}
const SOURCE_WORD: Record<PlanningAppointment["source"], string> = {
  online: "Pris en ligne",
  salon: "Pris au salon",
};

// D-68 : le résumé du jour, à droite, se replie. Le choix est gardé sur la tablette (rien en base).
const SUMMARY_KEY = "planning-summary-collapsed";
const summaryListeners = new Set<() => void>();
function readSummaryCollapsed() {
  try {
    return window.localStorage.getItem(SUMMARY_KEY) === "1";
  } catch {
    return false;
  }
}
function writeSummaryCollapsed(value: boolean) {
  try {
    window.localStorage.setItem(SUMMARY_KEY, value ? "1" : "0");
  } catch {
    // Stockage indisponible : le choix vaut jusqu'au prochain chargement.
    fallbackCollapsed = value;
  }
  summaryListeners.forEach((listener) => listener());
}
let fallbackCollapsed = false;
function subscribeSummary(listener: () => void) {
  summaryListeners.add(listener);
  return () => summaryListeners.delete(listener);
}

export function PlanningBoard({
  day,
  today,
  isToday,
  prevDate,
  nextDate,
  catalog,
  initialSelectedId,
}: {
  day: DayPlanning;
  today: string;
  isToday: boolean;
  prevDate: string;
  nextDate: string;
  /** La carte : changer la prestation d'un RDV, ajout rapide (R-106, D-137). */
  catalog: CatalogService[];
  initialSelectedId: string | null;
}) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState<string | null>(initialSelectedId);
  const [toast, setToast] = useState<string | null>(null);
  const busy = useRef(false);
  const dragBusy = useRef(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [move, setMove] = useState<PendingMove | null>(null);
  // Ajout rapide (D-137) : la case vide touchée, en attendant « Réserver ».
  const [draft, setDraft] = useState<QuickDraft | null>(null);
  const summaryCollapsed = useSyncExternalStore(
    subscribeSummary,
    () => readSummaryCollapsed() || fallbackCollapsed,
    () => false,
  );

  // Rafraîchissement automatique : jamais pendant une action en cours, jamais écran caché.
  useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden && !busy.current && !dragBusy.current) router.refresh();
    }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [router]);

  const [nowMinute, setNowMinute] = useState<number | null>(null);
  useEffect(() => {
    const update = () => {
      const parts = new Intl.DateTimeFormat("fr-FR", {
        timeZone: "Europe/Paris",
        hour: "numeric",
        minute: "numeric",
        hourCycle: "h23",
      }).formatToParts(new Date());
      const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
      setNowMinute(get("hour") * 60 + get("minute"));
    };
    update();
    const timer = setInterval(update, 30_000);
    return () => clearInterval(timer);
  }, []);

  const all = useMemo(() => day.columns.flatMap((c) => c.appointments), [day]);
  const selected = all.find((a) => a.id === selectedId) ?? null;

  // La grille couvre les horaires d'ouverture, élargis si un RDV ou une absence en sort.
  const { gridStart, gridEnd } = useMemo(() => {
    const starts = [
      ...day.ranges.map((r) => r.from),
      ...all.map((a) => a.startMinute),
      ...day.columns.flatMap((c) => c.absences.map((a) => a.startMinute)),
    ];
    const ends = [
      ...day.ranges.map((r) => r.to),
      ...all.map((a) => a.endMinute),
      ...day.columns.flatMap((c) => c.absences.map((a) => a.endMinute)),
    ];
    return {
      gridStart: Math.floor((starts.length ? Math.min(...starts) : 10 * 60) / 60) * 60,
      gridEnd: Math.ceil((ends.length ? Math.max(...ends) : 19 * 60) / 60) * 60,
    };
  }, [day, all]);

  // Glisser-déposer (D-110, R-95) : les colonnes telles que le planning les montre, pour annoncer où le RDV tomberait.
  const dragColumns: DragColumn[] = day.columns.map((c) => ({
    staffId: c.staff.id,
    appointments: c.appointments.map((a) => ({
      id: a.id,
      startMinute: a.startMinute,
      endMinute: a.endMinute,
      // R-111 : un RDV commencé s'échange ; un lapin peut être celui d'en face.
      started:
        a.status === "no_show" || (a.moveTiming !== null && a.moveTiming !== "upcoming"),
    })),
    absences: c.absences,
  }));

  /** Ouvre la confirmation d'un déplacement ou d'un échange : rien ne bouge avant elle. */
  const askMove = (
    id: string,
    staffId: string,
    startMinute: number,
    exchange: Exchange | null,
  ) => {
    const appt = all.find((a) => a.id === id);
    const target = day.columns.find((c) => c.staff.id === staffId);
    if (!appt || !target) return;
    const others = exchange ? all.filter((a) => exchange.withIds.includes(a.id)) : [];
    const keepsTime = exchange?.mode === "staff";
    const line = (a: PlanningAppointment, toName: string, toMinute: number) => ({
      id: a.id,
      name: a.forName ?? a.customerName,
      from: `${hhmm(a.startMinute)} avec ${a.staffFirstName}`,
      to: `${hhmm(toMinute)} avec ${toName}`,
    });
    setMove({
      appointmentId: appt.id,
      customerFirstName: (appt.forName ?? appt.customerName).split(" ")[0],
      hasEmail: appt.hasEmail,
      fromStaffName: appt.staffFirstName,
      fromTime: formatTime(appt.startsAt),
      toStaffId: staffId,
      toStaffName: target.staff.firstName,
      toTime: hhmm(startMinute),
      date: day.date,
      startMinute,
      inBreak: touchesBreak(day.ranges, startMinute, appt.endMinute - appt.startMinute),
      // R-110 : un RDV commencé qu'on corrige, et une nouvelle heure déjà commencée (aucun email).
      correction: appt.moveTiming !== null && appt.moveTiming !== "upcoming",
      pastTime: day.date < today || (isToday && nowMinute !== null && startMinute <= nowMinute),
      ...(exchange
        ? {
            exchange: {
              ...exchange,
              lines: [
                line(
                  appt,
                  target.staff.firstName,
                  keepsTime ? appt.startMinute : others[0].startMinute,
                ),
                ...others.map((o) =>
                  line(o, appt.staffFirstName, keepsTime ? o.startMinute : appt.startMinute),
                ),
              ],
            },
          }
        : {}),
    });
  };

  // « Changer de coiffeur » (R-111) : ce que donnerait la même heure chez chacun des autres.
  const staffOptions =
    selected?.moveTiming && selected.moveTiming !== "upcoming"
      ? dragColumns
          .filter((c) => c.staffId !== selected.staffId)
          .map((c) => {
            const spot = {
              columns: dragColumns,
              target: { staffId: c.staffId, startMinute: selected.startMinute },
              duration: selected.endMinute - selected.startMinute,
              movingId: selected.id,
              timing: selected.moveTiming!,
            };
            const problem = dropProblem({ ...spot, ranges: day.ranges, nowMinute: null });
            const exchange = problem === "occupied" ? exchangeFor(spot) : null;
            const facing = exchange ? all.filter((a) => exchange.withIds.includes(a.id)) : [];
            return {
              staffId: c.staffId,
              firstName: day.columns.find((d) => d.staff.id === c.staffId)!.staff.firstName,
              detail: exchange
                ? `Échange avec ${facing.map((a) => shortName(a.forName ?? a.customerName)).join(", ")}`
                : problem
                  ? DROP_PROBLEM_LABEL[problem]
                  : `Libre à ${hhmm(selected.startMinute)}`,
              disabled: problem !== null && !exchange,
              choose: () => askMove(selected.id, c.staffId, selected.startMinute, exchange),
            };
          })
      : [];

  const { drag, columnRef, blockProps, consumeClick } = useAppointmentDrag({
    columns: dragColumns,
    ranges: day.ranges,
    gridStart,
    gridEnd,
    step: day.slotStepMinutes,
    nowMinute: isToday ? nowMinute : null,
    pxPerMinute: PX_PER_MINUTE,
    topOffset: 8,
    scrollRef,
    onDrop: ({ id, staffId, startMinute, exchange }) =>
      askMove(id, staffId, startMinute, exchange),
  });
  useEffect(() => {
    dragBusy.current = drag !== null || move !== null || draft !== null;
  }, [drag, move, draft]);

  /**
   * Une touche sur le fond d'une colonne (pas sur un RDV ni une absence) ouvre l'ajout rapide à l'heure touchée,
   * arrondie au pas de la grille. Faire défiler le planning ne déclenche pas de clic ; une touche par erreur n'ouvre
   * qu'un panneau, rien n'est réservé.
   */
  const openDraft = (
    event: MouseEvent<HTMLDivElement>,
    staffId: string,
    staffFirstName: string,
  ) => {
    if (event.target !== event.currentTarget) return;
    if (consumeClick()) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const raw = gridStart + (event.clientY - rect.top - 8) / PX_PER_MINUTE;
    const step = day.slotStepMinutes;
    const minute = Math.min(gridEnd - step, Math.max(gridStart, Math.floor(raw / step) * step));
    setSelectedId(null);
    setDraft({ staffId, staffFirstName, date: day.date, dayLabel: day.label, minute });
  };

  const top = (minute: number) => (minute - gridStart) * PX_PER_MINUTE;
  const hours: number[] = [];
  for (let m = gridStart; m <= gridEnd; m += 60) hours.push(m);
  const pauses = day.ranges.slice(1).map((r, i) => ({ from: day.ranges[i].to, to: r.from }));
  const columnsTemplate = `56px repeat(${Math.max(day.columns.length, 1)}, minmax(0, 1fr))`;

  return (
    <div className="relative flex min-h-0 flex-1 flex-col lg:flex-row">
      <section
        aria-label={`Planning du ${day.label}`}
        className="flex min-h-0 min-w-0 flex-1 flex-col"
      >
        <header className="flex min-h-[72px] shrink-0 flex-wrap items-center gap-3 border-b border-line-subtle px-5 py-2">
          <Link
            href={`/equipe?jour=${prevDate}`}
            aria-label="Jour précédent"
            className="flex h-12 w-12 items-center justify-center border border-line-strong"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              aria-hidden="true"
            >
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </Link>
          <div className="flex min-w-[170px] flex-col gap-0.5 px-2">
            <span className="text-label uppercase tracking-[0.26em] text-gold">
              {isToday ? "Aujourd’hui" : " "}
            </span>
            <h1 className="text-[20px] font-light">{day.label}</h1>
          </div>
          <Link
            href={`/equipe?jour=${nextDate}`}
            aria-label="Jour suivant"
            className="flex h-12 w-12 items-center justify-center border border-line-strong"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              aria-hidden="true"
            >
              <path d="M9 5l7 7-7 7" />
            </svg>
          </Link>
          {!isToday ? (
            <Link
              href="/equipe"
              className="flex h-12 items-center border border-line-strong px-4 text-[11px] uppercase tracking-[0.2em]"
            >
              Aujourd’hui
            </Link>
          ) : null}
          <form action="/equipe" method="get" className="flex items-center gap-2">
            <label htmlFor="planning-date" className="sr-only">
              Aller à une date
            </label>
            <input
              id="planning-date"
              type="date"
              name="jour"
              defaultValue={day.date}
              className="h-12 w-[160px] border border-line-strong bg-ink px-3 text-[15px] text-ivory"
            />
            <button
              type="submit"
              className="h-12 border border-line-strong px-4 text-[11px] uppercase tracking-[0.2em]"
            >
              Aller
            </button>
          </form>
          <span className="ml-auto flex items-center gap-4 text-[13px] text-stone">
            <span className="flex items-center gap-3 text-[12px]" aria-hidden="true">
              <span className="flex items-center gap-1.5">
                <span className="h-3.5 w-3.5 border border-online-line bg-online" />
                En ligne
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-3.5 w-3.5 border border-salon-line bg-salon" />
                Salon
              </span>
            </span>
            {countLabel(day.count)}
          </span>
          <Link
            href="/equipe/encaisser"
            className="flex h-12 items-center gap-2.5 border border-line-strong px-5 text-[12px] uppercase tracking-[0.22em] text-ivory hover:bg-graphite-light"
          >
            Encaisser
          </Link>
          <Link
            href="/equipe/reserver"
            className="flex h-12 items-center gap-2.5 bg-ivory px-5 text-[12px] font-medium uppercase tracking-[0.22em] text-ink"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <path d="M12 5v14M5 12h14" />
            </svg>
            Nouveau RDV
          </Link>
        </header>

        {!day.open ? (
          <p
            role="status"
            className="border-b border-line-subtle px-5 py-3 text-body-sm text-ivory-soft"
          >
            Le salon est fermé ce jour-là.
          </p>
        ) : null}

        <div ref={scrollRef} className="min-h-0 flex-1 overflow-auto">
          <div className="min-w-[640px]">
            <div
              className="sticky top-0 z-10 grid border-b border-line bg-ink"
              style={{ gridTemplateColumns: columnsTemplate }}
            >
              <span />
              {day.columns.map((col) => (
                <div
                  key={col.staff.id}
                  className="flex h-[52px] items-center gap-2.5 border-l border-line-subtle px-3"
                >
                  <HexBadge initial={col.staff.firstName.charAt(0)} />
                  <span className="text-[15px]">{col.staff.firstName}</span>
                  <span className="ml-auto text-[12px] text-stone">
                    {col.appointments.length === 0 ? "Libre" : `${col.appointments.length} RDV`}
                  </span>
                </div>
              ))}
            </div>

            <div
              className="relative grid"
              style={{ gridTemplateColumns: columnsTemplate, height: top(gridEnd) + 8 }}
            >
              <div className="relative text-[12px] tabular-nums text-stone" aria-hidden="true">
                {hours.map((m) => (
                  <span
                    key={m}
                    className="absolute right-2.5 -translate-y-1/2"
                    style={{ top: top(m) + 8 }}
                  >
                    {hhmm(m)}
                  </span>
                ))}
              </div>

              {day.columns.map((col) => (
                <div
                  key={col.staff.id}
                  ref={columnRef(col.staff.id)}
                  role="group"
                  aria-label={`Rendez-vous de ${col.staff.firstName}`}
                  onClick={(event) => openDraft(event, col.staff.id, col.staff.firstName)}
                  className="relative cursor-cell border-l border-line-subtle"
                  style={{
                    backgroundImage:
                      "repeating-linear-gradient(180deg, transparent 0, transparent 47px, rgb(var(--tone) / 0.06) 47px, rgb(var(--tone) / 0.06) 48px)",
                    backgroundPosition: "0 8px",
                  }}
                >
                  {col.absences.map((a, i) => (
                    <div
                      key={i}
                      className="absolute inset-x-1 flex flex-col gap-1 border border-line p-2.5"
                      style={{
                        top: top(a.startMinute) + 8,
                        height: (a.endMinute - a.startMinute) * PX_PER_MINUTE,
                        backgroundImage:
                          "repeating-linear-gradient(135deg, rgb(var(--tone) / 0.07) 0, rgb(var(--tone) / 0.07) 1px, transparent 1px, transparent 9px)",
                      }}
                    >
                      <span className="text-[11px] uppercase tracking-[0.2em] text-ivory-soft">
                        Absent
                      </span>
                      {a.reason ? <span className="text-[13px] text-stone">{a.reason}</span> : null}
                    </div>
                  ))}
                  {col.appointments.map((appt) => {
                    const tag = blockTag(appt);
                    const height = Math.max(
                      24,
                      (appt.endMinute - appt.startMinute) * PX_PER_MINUTE - 2,
                    );
                    const tall = height >= 70;
                    const on = appt.id === selectedId;
                    const tone = blockTone(appt);
                    // R-95, R-110 : seuls les RDV que le salon peut encore déplacer se glissent (terminés : 7 jours).
                    const timing = appt.moveTiming;
                    const movable = timing !== null;
                    const dragging = drag?.id === appt.id;
                    return (
                      <button
                        key={appt.id}
                        type="button"
                        onClick={() => {
                          if (consumeClick()) return;
                          setDraft(null);
                          setSelectedId(on ? null : appt.id);
                        }}
                        {...(timing
                          ? blockProps({
                              id: appt.id,
                              staffId: col.staff.id,
                              startMinute: appt.startMinute,
                              endMinute: appt.endMinute,
                              timing,
                            })
                          : {})}
                        aria-pressed={on}
                        aria-label={`${formatTime(appt.startsAt)}, ${appt.forName ? `${appt.forName}, au nom de ` : ""}${appt.customerName}, ${appt.summary}, avec ${col.staff.firstName}, ${SOURCE_WORD[appt.source].toLowerCase()}${appt.seriesId ? ", RDV répété" : ""}${appt.appleReview ? ", test Apple, ne pas tenir compte" : ""}${tag ? `, ${tag.word}` : ""}`}
                        data-source={appt.source}
                        className={`absolute inset-x-1 z-10 flex flex-col justify-center gap-0.5 overflow-hidden border px-2.5 text-left [-webkit-touch-callout:none] ${tone.block} ${
                          on ? "outline outline-2 outline-offset-2 outline-ivory" : ""
                        } ${movable ? "cursor-grab select-none" : ""} ${dragging ? "opacity-40" : ""}`}
                        style={{ top: top(appt.startMinute) + 8, height }}
                      >
                        <span className="flex items-center gap-2 whitespace-nowrap text-[13px]">
                          <span className="min-w-0 flex-1 truncate">
                            {/* D-92 : un RDV répété porte le ↻, comme sur Planity. */}
                            {appt.seriesId ? (
                              <span
                                data-repeated
                                aria-hidden="true"
                                className={`mr-1 ${tone.muted}`}
                              >
                                ↻
                              </span>
                            ) : null}
                            <span className={`tabular-nums ${tone.muted}`}>
                              {formatTime(appt.startsAt)}
                            </span>{" "}
                            <span
                              className={`font-medium ${appt.status === "no_show" ? "line-through" : ""}`}
                            >
                              {appt.forName ?? appt.customerName}
                            </span>
                            {/* D-80 : le proche en premier, le titulaire du RDV en petit. */}
                            {appt.forName ? (
                              <span className={`text-[12px] ${tone.muted}`}>
                                {" "}
                                · {shortName(appt.customerName)}
                              </span>
                            ) : null}
                          </span>
                          {/* R-103 : le compte de démonstration d'Apple, à ne pas tenir compte. */}
                          {appt.appleReview ? (
                            <span
                              data-apple-review
                              className={`border px-1.5 py-px text-[10px] uppercase tracking-[0.14em] ${tone.muted}`}
                            >
                              Test Apple
                            </span>
                          ) : null}
                          {tag ? (
                            <span
                              className={`border px-1.5 py-px text-[10px] uppercase tracking-[0.14em] ${tag.className}`}
                            >
                              {tag.word}
                            </span>
                          ) : null}
                        </span>
                        {tall ? (
                          <span className={`truncate whitespace-nowrap text-[12px] ${tone.muted}`}>
                            {appt.summary}
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                  {draft?.staffId === col.staff.id ? (
                    <div
                      data-quick-draft
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-1 z-20 flex items-start border-2 border-dashed border-gold bg-gold/15 px-2.5 py-1 text-[12px] text-ivory"
                      style={{
                        top: top(draft.minute) + 8,
                        height: Math.max(24, day.slotStepMinutes * PX_PER_MINUTE - 2),
                      }}
                    >
                      <span className="tabular-nums">{hhmm(draft.minute)} · Nouveau RDV</span>
                    </div>
                  ) : null}
                  {drag?.target?.staffId === col.staff.id ? (
                    <div
                      data-drop-ghost
                      data-problem={drag.problem ?? undefined}
                      data-exchange={drag.exchange ? "true" : undefined}
                      data-pause={
                        !drag.problem &&
                        touchesBreak(day.ranges, drag.target.startMinute, drag.duration)
                          ? "true"
                          : undefined
                      }
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-x-1 z-20 flex items-start justify-between gap-2 border-2 border-dashed px-2.5 py-1 text-[12px] ${
                        drag.problem
                          ? "border-brick bg-brick/20 text-brick"
                          : "border-gold bg-gold/20 text-ivory"
                      }`}
                      style={{
                        top: top(drag.target.startMinute) + 8,
                        height: Math.max(24, drag.duration * PX_PER_MINUTE - 2),
                      }}
                    >
                      <span className="tabular-nums">
                        {hhmm(drag.target.startMinute)} –{" "}
                        {hhmm(drag.target.startMinute + drag.duration)}
                      </span>
                      {drag.exchange ? (
                        <span>Échanger</span>
                      ) : drag.problem ? (
                        <span>{DROP_PROBLEM_LABEL[drag.problem]}</span>
                      ) : touchesBreak(day.ranges, drag.target.startMinute, drag.duration) ? (
                        <span>Pause</span>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ))}

              {pauses.map((p) => (
                <div
                  key={p.from}
                  aria-label={`Pause de ${hhmm(p.from)} à ${hhmm(p.to)}`}
                  className="pointer-events-none absolute flex items-center justify-center border-y border-line"
                  style={{
                    left: 56,
                    right: 0,
                    top: top(p.from) + 8,
                    height: (p.to - p.from) * PX_PER_MINUTE,
                    backgroundImage:
                      "repeating-linear-gradient(180deg, rgb(var(--ground) / 0.92) 0, rgb(var(--ground) / 0.92) 7px, rgb(var(--tone) / 0.08) 7px, rgb(var(--tone) / 0.08) 8px)",
                  }}
                >
                  <span className="text-[11px] uppercase tracking-[0.32em] text-stone">
                    Pause · {hhmm(p.from)} – {hhmm(p.to)}
                  </span>
                </div>
              ))}

              {isToday && nowMinute !== null && nowMinute >= gridStart && nowMinute <= gridEnd ? (
                <>
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute h-px bg-led"
                    style={{
                      left: 48,
                      right: 0,
                      top: top(nowMinute) + 8,
                      boxShadow: "var(--led-glow)",
                    }}
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute h-[9px] w-[9px] bg-gold"
                    style={{ left: 44, top: top(nowMinute) + 4 }}
                  />
                </>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      {move ? (
        <MoveConfirm
          key={`${move.appointmentId}:${move.toStaffId}:${move.startMinute}`}
          move={move}
          onClose={() => setMove(null)}
          onDone={(message) => {
            setMove(null);
            setToast(message);
            router.refresh();
          }}
        />
      ) : null}

      {draft ? (
        <QuickAddPanel
          key={`${draft.staffId}:${draft.date}`}
          draft={draft}
          step={day.slotStepMinutes}
          catalog={catalog}
          onMinuteChange={(minute) => setDraft({ ...draft, minute })}
          onClose={() => setDraft(null)}
          onCreated={(id, message) => {
            setDraft(null);
            setToast(message);
            setSelectedId(id);
            router.refresh();
          }}
        />
      ) : (
        <AppointmentPanel
          key={selected?.id ?? "none"}
          day={day}
          today={today}
          isToday={isToday}
          appointment={selected}
          catalog={catalog}
          staffOptions={staffOptions}
          toast={toast}
          onToast={setToast}
          onSelect={setSelectedId}
          summaryCollapsed={summaryCollapsed}
          onSummaryCollapsedChange={writeSummaryCollapsed}
          onBusy={(value) => {
            busy.current = value;
          }}
        />
      )}
    </div>
  );
}
