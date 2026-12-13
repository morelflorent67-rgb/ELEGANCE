import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { db } from "@/db/client";
import { formatTime, parisDate } from "@/lib/format";
import {
  ACTIVITY_DAYS,
  CHANNEL_LABELS,
  activityDayTitle,
  activitySentence,
  listSalonActivity,
  type SalonActivityEntry,
} from "@/modules/push/salon-activity";
import { requireStaff } from "../../_lib/session";
import { ActivityWatcher } from "./activity-watcher";

export const metadata: Metadata = { title: "Activité" };

export default function ActivityPage() {
  return (
    <Suspense
      fallback={
        <p role="status" className="px-6 py-10 text-body-sm text-stone">
          Chargement…
        </p>
      }
    >
      <Activity />
    </Suspense>
  );
}

const KIND_LABELS: Record<SalonActivityEntry["kind"], { label: string; tone: string }> = {
  booked: { label: "Nouveau RDV", tone: "text-sage" },
  moved: { label: "Déplacé", tone: "text-gold" },
  cancelled: { label: "Annulé", tone: "text-brick" },
};

// R-109 : l'historique des RDV pris, déplacés et annulés par les clients (site, app, liste d'attente). Les actions de
// l'équipe n'y sont pas : elles noieraient celles des clients. Relu à chaque affichage, rien en cache.
async function Activity() {
  await connection();
  await requireStaff();
  const now = new Date();
  const entries = await listSalonActivity(db(), now);

  const days: { day: string; entries: SalonActivityEntry[] }[] = [];
  for (const entry of entries) {
    const day = parisDate(entry.createdAt);
    const last = days.at(-1);
    if (last?.day === day) last.entries.push(entry);
    else days.push({ day, entries: [entry] });
  }
  const fresh = entries.filter((e) => !e.seen).length;

  return (
    <main className="min-h-0 flex-1 overflow-y-auto px-5 py-7 md:px-7">
      <ActivityWatcher upTo={entries[0]?.createdAt.toISOString() ?? null} hasUnseen={fresh > 0} />
      <div className="mx-auto flex max-w-[820px] flex-col gap-7">
        <div className="flex flex-col gap-1.5">
          <span className="text-label uppercase tracking-[0.3em] text-stone">Activité</span>
          <h1 className="text-[30px] font-light leading-tight">Ce que les clients ont fait</h1>
          <p className="text-body-sm text-stone">
            Rendez-vous pris, déplacés ou annulés par les clients sur le site, dans l&apos;app ou
            par la liste d&apos;attente. Gardés {ACTIVITY_DAYS} jours.
          </p>
        </div>

        {days.length === 0 ? (
          <p className="border border-line-subtle px-5 py-8 text-center text-body-sm text-stone">
            Aucune activité des clients depuis {ACTIVITY_DAYS} jours.
          </p>
        ) : (
          days.map(({ day, entries: list }) => (
            <section
              key={day}
              aria-label={activityDayTitle(day, now)}
              className="flex flex-col gap-2"
            >
              <h2 className="text-label uppercase tracking-[0.24em] text-stone">
                {activityDayTitle(day, now)}
              </h2>
              <ul className="flex flex-col border-t border-line-subtle">
                {list.map((entry) => (
                  <ActivityRow key={entry.id} entry={entry} />
                ))}
              </ul>
            </section>
          ))
        )}
      </div>
    </main>
  );
}

function ActivityRow({ entry }: { entry: SalonActivityEntry }) {
  const kind = KIND_LABELS[entry.kind];
  const href = entry.appointmentActive
    ? `/equipe?jour=${entry.appointmentDay}&rdv=${entry.appointmentId}`
    : `/equipe?jour=${entry.appointmentDay}`;
  return (
    <li className="border-b border-line-subtle">
      <Link
        href={href}
        className={`flex min-h-[64px] items-start gap-4 px-3 py-3.5 no-underline hover:bg-graphite-light ${
          entry.seen ? "" : "bg-graphite"
        }`}
      >
        <span className="w-12 shrink-0 pt-0.5 text-[15px] tabular-nums text-stone">
          {formatTime(entry.createdAt)}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className={`text-label uppercase tracking-[0.2em] ${kind.tone}`}>
              {kind.label}
            </span>
            <span className="text-[12px] text-stone">{CHANNEL_LABELS[entry.channel]}</span>
            {entry.seen ? null : (
              <span className="bg-brick px-1.5 py-0.5 text-[11px] font-medium leading-none text-ink">
                Nouveau
              </span>
            )}
          </span>
          <span className="text-[15px] leading-snug text-ivory">
            <strong className="font-medium">{entry.customerName}</strong> {activitySentence(entry)}
          </span>
          {entry.services.length > 0 ? (
            <span className="text-[13px] text-stone">{entry.services.join(" + ")}</span>
          ) : null}
        </span>
      </Link>
    </li>
  );
}
