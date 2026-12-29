// Thème de la tablette (R-112) : clair ou sombre, gardé sur l'appareil (rien en base), sombre au départ. Les couleurs
// claires sont dans `src/app/equipe/tablet.css`, sous `html[data-tablet-theme="light"]`.

export type TabletTheme = "dark" | "light";

export const TABLET_THEME_KEY = "tablet-theme";

/** Couleur de la barre du navigateur, celle du fond de chaque thème. */
export const TABLET_THEME_COLOR: Record<TabletTheme, string> = { dark: "#0b0a09", light: "#f5f3ec" };

/** Joué avant l'affichage : une tablette en mode clair ne clignote pas en sombre au chargement. */
export const applyTabletThemeScript = `try{if(localStorage.getItem("${TABLET_THEME_KEY}")==="light")document.documentElement.dataset.tabletTheme="light"}catch(e){}`;
