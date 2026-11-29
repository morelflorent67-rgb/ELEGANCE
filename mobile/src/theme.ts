// Charte du côté client (lot 30, D-127 : vert et or, remplace le bleu du lot 18) : fond vert profond, accent or,
// Manrope et Cormorant Garamond. Valeurs reprises de src/app/(client)/client.css (jamais le doré de la tablette).

export const colors = {
  ink: "#01180f",
  charcoal: "#022417",
  graphite: "#053021",
  graphiteLight: "#0a3b2a",
  disabled: "#0e3326",
  ivory: "#efe9dd",
  ivorySoft: "#c9c3b7",
  stone: "#a8a297",
  accent: "#e3b25c",
  accentShine: "#fee3a6",
  goldEdge: "#c4aa67",
  goldSoft: "#b5af9d",
  brick: "#d9745f",
  sage: "#9bb58c",
  line: "rgba(239,233,221,0.16)",
  lineSubtle: "rgba(239,233,221,0.12)",
  lineStrong: "rgba(239,233,221,0.28)",
  /** Voile vert posé sur le fond hors accueil, et barres fixées en bas. */
  veil: "rgba(0,20,13,0.35)",
  bar: "rgba(1,24,15,0.94)",
  /** Fond des cartes : vert sombre translucide. */
  card: "rgba(1,37,22,0.72)",
} as const;

/** Dégradé des boutons principaux, de haut en bas (maquettes). */
export const goldGrad = ["#fee3a6", "#eecc87", "#cc7e2b"] as const;

/** Or en `r,g,b` pour les transparences (`rgba(${gold},0.4)`). */
export const gold = "227,178,92";

export const fonts = {
  sans: "Manrope_400Regular",
  sansMedium: "Manrope_500Medium",
  sansSemi: "Manrope_600SemiBold",
  sansBold: "Manrope_700Bold",
  display: "CormorantGaramond_500Medium",
  displayItalic: "CormorantGaramond_500Medium_Italic",
  displaySemi: "CormorantGaramond_600SemiBold",
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
