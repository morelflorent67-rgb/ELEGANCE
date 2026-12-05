"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Tiroir de la version ordinateur (lot 34, D-134) : Échap le ferme, comme le lien « Fermer » (retour à l'accueil),
 * et le focus entre dans le tiroir à l'ouverture.
 */
export function PanelKeys({ sheetId }: { sheetId: string }) {
  const router = useRouter();
  useEffect(() => {
    const sheet = document.getElementById(sheetId);
    if (sheet && window.matchMedia("(min-width: 1024px)").matches)
      sheet.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !document.querySelector("dialog[open]")) router.push("/");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router, sheetId]);
  return null;
}
