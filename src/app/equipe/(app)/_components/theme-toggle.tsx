"use client";

import { useEffect, useSyncExternalStore } from "react";
import { TABLET_THEME_COLOR, TABLET_THEME_KEY, type TabletTheme } from "@/lib/tablet-theme";

// Le thème vit sur <html> (posé avant l'affichage par le script du gabarit) : le bouton le lit et le change.
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const read = (): TabletTheme =>
  document.documentElement.dataset.tabletTheme === "light" ? "light" : "dark";

function write(theme: TabletTheme) {
  if (theme === "light") document.documentElement.dataset.tabletTheme = "light";
  else delete document.documentElement.dataset.tabletTheme;
  try {
    window.localStorage.setItem(TABLET_THEME_KEY, theme);
  } catch {
    // Stockage indisponible : le choix vaut jusqu'au prochain chargement.
  }
  listeners.forEach((listener) => listener());
}

/** Mode clair ou sombre de la tablette (R-112), gardé sur l'appareil. */
export function ThemeToggle() {
  const theme = useSyncExternalStore<TabletTheme>(subscribe, read, () => "dark");
  useEffect(() => {
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", TABLET_THEME_COLOR[theme]);
  }, [theme]);
  const next = theme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      onClick={() => write(next)}
      aria-label={next === "light" ? "Passer en mode clair" : "Passer en mode sombre"}
      className="flex min-h-14 w-14 flex-col items-center justify-center gap-1.5 text-[11px] text-stone hover:text-ivory md:w-[76px]"
    >
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        aria-hidden="true"
      >
        {next === "light" ? (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8" />
          </>
        ) : (
          <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />
        )}
      </svg>
      {next === "light" ? "Clair" : "Sombre"}
    </button>
  );
}
