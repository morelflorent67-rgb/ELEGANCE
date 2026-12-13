"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { markActivitySeenAction } from "../../actions";
import { ACTIVITY_SEEN_EVENT } from "../_components/team-nav";

/** Relecture de la page ouverte : une nouvelle action d'un client s'y affiche dans la minute. */
const REFRESH_MS = 60_000;

/**
 * R-109 : l'onglet ouvert, les actions affichées sont marquées vues (elles gardent l'étiquette « Nouveau » jusqu'au
 * prochain affichage) et la pastille s'efface. La page se relit chaque minute tant qu'elle est à l'écran.
 */
export function ActivityWatcher({ upTo, hasUnseen }: { upTo: string | null; hasUnseen: boolean }) {
  const router = useRouter();

  useEffect(() => {
    window.dispatchEvent(new Event(ACTIVITY_SEEN_EVENT));
    if (!upTo || !hasUnseen) return;
    void markActivitySeenAction({ upTo });
  }, [upTo, hasUnseen]);

  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [router]);

  return null;
}
