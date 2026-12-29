"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { logoutStaffAction, unseenActivityCountAction } from "../../actions";
import { TabletLogo } from "@/components/ui";
import { ThemeToggle } from "./theme-toggle";

const icon = (children: ReactNode) => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.4"
    aria-hidden="true"
  >
    {children}
  </svg>
);

const ITEMS = [
  {
    href: "/equipe",
    label: "Planning",
    match: (p: string) => p === "/equipe" || p.startsWith("/equipe/clients"),
    icon: icon(
      <>
        <rect x="3" y="5" width="18" height="16" />
        <path d="M3 10h18M8 3v4M16 3v4" />
      </>,
    ),
  },
  {
    href: "/equipe/activite",
    label: "Activité",
    match: (p: string) => p.startsWith("/equipe/activite"),
    icon: icon(
      <>
        <path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z" />
        <path d="M10 21h4" />
      </>,
    ),
  },
  {
    href: "/equipe/reserver",
    label: "Réserver",
    match: (p: string) => p.startsWith("/equipe/reserver"),
    icon: icon(<path d="M12 5v14M5 12h14" />),
  },
  {
    href: "/equipe/absences",
    label: "Absences",
    match: (p: string) => p.startsWith("/equipe/absences"),
    icon: icon(
      <>
        <circle cx="10" cy="8" r="4" />
        <path d="M3 21c1-4 4-6 7-6s4.5 1 5.5 2M16 19h6" />
      </>,
    ),
  },
  {
    href: "/equipe/gerant/bilan",
    label: "Bilan",
    match: (p: string) => p.startsWith("/equipe/gerant/bilan"),
    icon: icon(<path d="M5 20V11M12 20V4M19 20v-7" />),
  },
  {
    href: "/equipe/gerant",
    label: "Gérant",
    match: (p: string) => p.startsWith("/equipe/gerant") && !p.startsWith("/equipe/gerant/bilan"),
    icon: icon(
      <>
        <rect x="5" y="11" width="14" height="10" />
        <path d="M8 11V8a4 4 0 0 1 8 0v3" />
      </>,
    ),
  },
] as const;

/** Heure de Paris, à la minute. Affichée seulement une fois montée : le serveur ne connaît pas l'heure du navigateur. */
function Clock() {
  const [time, setTime] = useState("");
  useEffect(() => {
    const format = () =>
      new Intl.DateTimeFormat("fr-FR", {
        timeZone: "Europe/Paris",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      }).format(new Date());
    const update = () => setTime(format());
    update();
    const timer = setInterval(update, 15_000);
    return () => clearInterval(timer);
  }, []);
  return (
    <span className="text-[15px] tabular-nums" aria-label="Heure">
      {time}
    </span>
  );
}

const tab =
  "flex h-[72px] w-14 shrink-0 flex-col md:w-[76px] items-center justify-center gap-1.5 text-[11px] no-underline";

/** Événement envoyé par l'onglet « Activité » une fois lu : la pastille s'efface sans attendre. */
export const ACTIVITY_SEEN_EVENT = "elegance:activity-seen";

/** Relecture de la pastille « Activité » : une réservation d'un client y apparaît dans la minute (R-109). */
const ACTIVITY_POLL_MS = 60_000;

function useUnseenActivity(initial: number, onActivityPage: boolean): number {
  const [count, setCount] = useState(initial);
  // Le serveur a relu le compte (navigation, rafraîchissement) : il fait foi.
  const [lastInitial, setLastInitial] = useState(initial);
  if (initial !== lastInitial) {
    setLastInitial(initial);
    setCount(initial);
  }
  useEffect(() => {
    let alive = true;
    const refresh = async () => {
      if (document.visibilityState !== "visible") return;
      const result = await unseenActivityCountAction().catch(() => null);
      if (alive && result?.ok) setCount(result.count);
    };
    const timer = setInterval(refresh, ACTIVITY_POLL_MS);
    const seen = () => setCount(0);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener(ACTIVITY_SEEN_EVENT, seen);
    return () => {
      alive = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener(ACTIVITY_SEEN_EVENT, seen);
    };
  }, []);
  return onActivityPage ? 0 : count;
}

function Badge({ count, label }: { count: number; label: string }) {
  return (
    <span
      role="status"
      aria-label={label}
      className="absolute -right-2.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center bg-brick px-1 text-[11px] font-medium leading-none text-ink"
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

/**
 * `toHandle` : rendez-vous à traiter (absence, fermeture…), affiché en pastille sur « Absences » (R-42).
 * `unseen` : actions des clients pas encore vues, en pastille sur « Activité » (R-109).
 */
export function TeamNav({ toHandle = 0, unseen = 0 }: { toHandle?: number; unseen?: number }) {
  const pathname = usePathname();
  const unseenActivity = useUnseenActivity(unseen, pathname.startsWith("/equipe/activite"));
  return (
    <nav
      aria-label="Navigation du salon"
      className="flex shrink-0 items-center gap-1 overflow-x-auto border-b border-line-subtle bg-charcoal px-2 py-1 md:w-[88px] md:flex-col md:border-b-0 md:border-r md:px-0 md:overflow-visible md:py-4"
    >
      <span className="hidden md:mb-4 md:block">
        <TabletLogo size={56} />
      </span>
      {ITEMS.map((item) => {
        const current = item.match(pathname);
        return (
          <Link
            key={item.label}
            href={item.href}
            aria-current={current ? "page" : undefined}
            className={`${tab} ${current ? "bg-graphite-light text-ivory" : "text-stone hover:text-ivory"}`}
          >
            <span className="relative flex">
              {item.icon}
              {item.label === "Absences" && toHandle > 0 ? (
                <Badge count={toHandle} label={`${toHandle} rendez-vous à traiter`} />
              ) : null}
              {item.label === "Activité" && unseenActivity > 0 ? (
                <Badge
                  count={unseenActivity}
                  label={`${unseenActivity} nouvelle${unseenActivity > 1 ? "s" : ""} activité${unseenActivity > 1 ? "s" : ""}`}
                />
              ) : null}
            </span>
            {item.label}
          </Link>
        );
      })}
      <div className="ml-auto flex items-center gap-3 md:ml-0 md:mt-auto md:flex-col md:gap-4">
        <ThemeToggle />
        <form action={logoutStaffAction}>
          <button
            type="submit"
            className="flex min-h-11 items-center px-2 text-[11px] text-stone underline underline-offset-4 hover:text-ivory"
          >
            Déconnexion
          </button>
        </form>
        <span className="hidden md:block">
          <Clock />
        </span>
      </div>
    </nav>
  );
}
