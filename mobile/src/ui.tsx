import * as Haptics from "expo-haptics";
import { type ReactNode, useContext, useId, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { InTabs, TAB_BAR_GAP, TAB_BAR_HEIGHT } from "@/tab-bar";
import { colors, fonts, goldGrad, spacing } from "@/theme";

// Éléments communs de l'app, repris de ceux du site (src/components/client/ui.tsx), direction vert et or (lot 30,
// D-127) : bouton principal en dégradé or, cartes au liseré or et reflets lumineux, filets de 1 px, capitales espacées
// pour les étiquettes et les boutons, Cormorant Garamond (italique pour les titres) et Manrope pour le texte.

/**
 * Taille mesurée d'un calque : sur iPhone, un dessin SVG en pourcentages ne remplit pas toujours son parent (le bouton
 * Réserver paraissait plus petit que Contacter dans TestFlight), alors on le dessine aux dimensions exactes.
 */
function useBox() {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setBox((b) => (b.w === width && b.h === height ? b : { w: width, h: height }));
  };
  return { box, onLayout };
}

/** Dégradé or vertical qui remplit son parent (bouton principal), coins arrondis à `radius`. */
function GoldFill({ radius }: { radius: number }) {
  const id = useId().replace(/:/g, "");
  const { box, onLayout } = useBox();
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} onLayout={onLayout}>
      {box.w > 0 ? (
        <Svg width={box.w} height={box.h}>
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={goldGrad[0]} />
              <Stop offset="0.5" stopColor={goldGrad[1]} />
              <Stop offset="1" stopColor={goldGrad[2]} />
            </LinearGradient>
          </Defs>
          <Rect x={0} y={0} width={box.w} height={box.h} rx={radius} ry={radius} fill={`url(#${id})`} />
        </Svg>
      ) : null}
    </View>
  );
}

/** Trait horizontal en dégradé (reflet d'une carte, règle sous un titre). */
function GradientLine({ from, to, mid, style }: { from: number; to: number; mid?: number; style: StyleProp<ViewStyle> }) {
  const id = useId().replace(/:/g, "");
  const color = mid === undefined ? colors.accent : colors.accentShine;
  const { box, onLayout } = useBox();
  return (
    <View pointerEvents="none" style={style} onLayout={onLayout}>
      {box.w > 0 ? (
        <Svg width={box.w} height={box.h}>
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor={color} stopOpacity={from} />
              <Stop offset="0.5" stopColor={color} stopOpacity={mid ?? (from + to) / 2} />
              <Stop offset="1" stopColor={color} stopOpacity={to} />
            </LinearGradient>
          </Defs>
          <Rect x={0} y={0} width={box.w} height={box.h} fill={`url(#${id})`} />
        </Svg>
      ) : null}
    </View>
  );
}

/** Reflet lumineux d'un bord de carte : un trait d'or clair qui s'éteint aux deux bouts. */
function Glint({ style }: { style: StyleProp<ViewStyle> }) {
  return <GradientLine from={0} mid={1} to={0} style={[{ position: "absolute", height: 1.5 }, style]} />;
}

/** Chiffres alignés, comme sur le site (Cormorant Garamond a des chiffres anciens par défaut). */
const LINING: TextStyle["fontVariant"] = ["lining-nums", "tabular-nums"];
const TABULAR: TextStyle["fontVariant"] = ["tabular-nums"];

export function Screen({
  children,
  footer,
  padTop = true,
  gap = spacing.lg,
  scrollY,
}: {
  children: ReactNode;
  /** Barre d'action fixée en bas (Continuer, Confirmer…). */
  footer?: ReactNode;
  padTop?: boolean;
  gap?: number;
  /** Position de défilement partagée (blocs de l'accueil qui s'animent à leur entrée à l'écran). */
  scrollY?: Animated.Value;
}) {
  const insets = useSafeAreaInsets();
  // Dans les onglets, la barre flottante couvre le bas : le contenu s'arrête au-dessus d'elle.
  const tabs = useContext(InTabs);
  const bottom = tabs ? TAB_BAR_HEIGHT + Math.max(insets.bottom - 8, TAB_BAR_GAP) + spacing.lg : spacing.xxl;
  return (
    <View style={styles.screen}>
      <Animated.ScrollView
        scrollEventThrottle={16}
        onScroll={
          scrollY ? Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true }) : undefined
        }
        contentContainerStyle={{
          paddingTop: padTop ? insets.top + spacing.lg : spacing.lg,
          paddingHorizontal: spacing.xl,
          paddingBottom: bottom,
          gap,
        }}
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
      >
        {children}
      </Animated.ScrollView>
      {footer ? (
        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>{footer}</View>
      ) : null}
    </View>
  );
}

/** Espace insécable avant « ? », « ! », « : » : la ponctuation ne passe jamais seule à la ligne (typographie française). */
const tight = (children: ReactNode) =>
  typeof children === "string" ? children.replace(/ ([?!:;])/g, " $1") : children;

/** Titre de page : Cormorant italique, petite règle or dessous (`rule={false}` pour l'enlever). */
export function Title({
  children,
  style,
  rule = true,
}: {
  children: ReactNode;
  style?: StyleProp<TextStyle>;
  rule?: boolean;
}) {
  const text = (
    <Text accessibilityRole="header" style={[styles.title, style]}>
      {tight(children)}
    </Text>
  );
  if (!rule) return text;
  return (
    <View>
      {text}
      <GradientLine from={1} to={0} style={{ width: 64, height: 1, marginTop: 14 }} />
    </View>
  );
}

/**
 * Titre de section (« Horaires », « Accès ») : Cormorant, grand. `accent` : fin du titre en or italique
 * (« Déjà » + accent « venus ») ; `gold` : tout le titre en or italique (« Mes informations »).
 */
export function Heading({
  children,
  style,
  accent,
  gold,
}: {
  children: ReactNode;
  style?: StyleProp<TextStyle>;
  accent?: string;
  gold?: boolean;
}) {
  return (
    <Text accessibilityRole="header" style={[styles.heading, gold && styles.goldText, style]}>
      {children}
      {accent ? <Text style={styles.goldText}>{` ${accent}`}</Text> : null}
    </Text>
  );
}

export function Body({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[styles.body, style]}>{children}</Text>;
}

export function Muted({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[styles.muted, style]}>{children}</Text>;
}

/** Étiquette en capitales espacées (« FIDÉLITÉ », nom d'un champ). */
export function LabelCaps({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[styles.labelCaps, style]}>{children}</Text>;
}

/** Le repère rond or devant une étiquette (D-97 : la forme ronde est gardée). */
export function Mark({ size = 9 }: { size?: number }) {
  return (
    <View
      accessibilityElementsHidden
      style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 1, borderColor: colors.accent }}
    />
  );
}

/** Étiquette de section : repère or + capitales espacées, et une note à droite si besoin. */
export function Eyebrow({ children, aside }: { children: ReactNode; aside?: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
      <Mark />
      <Text accessibilityRole="header" style={styles.eyebrow}>
        {children}
      </Text>
      {aside ? <Text style={[styles.muted, { marginLeft: "auto" }]}>{aside}</Text> : null}
    </View>
  );
}

/** L'hexagone du compteur de rendez-vous (Hexagon du site) : plein quand le rendez-vous compte. */
export function Hexagon({ filled }: { filled: boolean }) {
  return (
    <Svg width={16} height={14} viewBox="0 0 16 14" fill="none">
      <Path d="M4.25 0.5H11.75L15.5 7L11.75 13.5H4.25L0.5 7Z" fill={colors.accent} fillOpacity={filled ? 1 : 0} />
      <Path d="M4.25 0.5H11.75L15.5 7L11.75 13.5H4.25L0.5 7Z" stroke={colors.accent} />
    </Svg>
  );
}

/** Filet fin entre deux lignes. */
export function Rule({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[{ height: StyleSheet.hairlineWidth, backgroundColor: "rgba(239,233,221,0.22)" }, style]} />;
}

/** Carte : vert sombre translucide, liseré or, reflets en haut et en bas ; `accent` : reflets plus longs (fidélité, offre). */
export function Card({
  children,
  style,
  accent,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  accent?: boolean;
}) {
  return (
    <View style={[styles.card, accent && styles.cardAccent, style]}>
      <Glint style={{ top: -1, left: "12%", width: accent ? "60%" : "46%" }} />
      <Glint style={{ bottom: -1, right: "10%", width: accent ? "48%" : "34%" }} />
      {children}
    </View>
  );
}

type ButtonKind = "primary" | "secondary" | "danger";

/** Boutons en capitales espacées : dégradé or (principal), au filet or (secondaire), brique (suppression). */
export function Button({
  label,
  onPress,
  kind = "primary",
  disabled,
  loading,
  arrow,
  accessibilityHint,
}: {
  label: string;
  onPress: () => void;
  kind?: ButtonKind;
  disabled?: boolean;
  loading?: boolean;
  /** Flèche après le libellé (« RÉSERVER → »), comme le bouton principal du site. */
  arrow?: boolean;
  accessibilityHint?: string;
}) {
  const inactive = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      disabled={inactive}
      onPress={() => {
        void Haptics.selectionAsync().catch(() => {});
        onPress();
      }}
      style={({ pressed }) => [
        styles.button,
        kind === "primary" && styles.buttonPrimary,
        kind === "secondary" && styles.buttonSecondary,
        kind === "danger" && styles.buttonDanger,
        inactive && { opacity: 0.35 },
        pressed && { opacity: 0.8 },
      ]}
    >
      {kind === "primary" ? <GoldFill radius={10} /> : null}
      {loading ? (
        <ActivityIndicator color={kind === "primary" ? "#0b0a09" : colors.ivory} />
      ) : (
        <Text
          style={[
            kind === "primary" ? styles.labelPrimary : styles.labelSecondary,
            kind === "danger" && { color: colors.brick },
          ]}
        >
          {label}
          {arrow ? "   →" : ""}
        </Text>
      )}
    </Pressable>
  );
}

/** Champ souligné, comme ceux du site : nom en capitales au-dessus, simple filet dessous. */
export function Field({
  label,
  error,
  aside,
  hint,
  ...input
}: { label: string; error?: string; aside?: string; hint?: string } & TextInputProps) {
  return (
    <View style={{ gap: 2 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <Text style={styles.labelCaps}>{label}</Text>
        {aside ? <Text style={[styles.muted, { fontSize: 12 }]}>{aside}</Text> : null}
      </View>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor="#6f6a62"
        selectionColor={colors.accent}
        {...input}
        style={[styles.input, error ? { borderBottomColor: colors.brick } : null, input.style]}
      />
      {error ? (
        <Text style={[styles.error, { paddingTop: 6 }]}>{error}</Text>
      ) : hint ? (
        <Text style={[styles.muted, { paddingTop: 6, fontSize: 12, lineHeight: 18 }]}>{hint}</Text>
      ) : null}
    </View>
  );
}

/** Message d'erreur : filet brique et liseré à gauche, jamais d'aplat (Problem du site). */
export function ErrorText({ children }: { children?: string | null }) {
  if (!children) return null;
  return (
    <View
      accessibilityRole="alert"
      style={{
        borderWidth: 1,
        borderColor: "rgba(217,116,95,0.5)",
        paddingVertical: 14,
        paddingLeft: 20,
        paddingRight: 16,
      }}
    >
      <View style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 2, backgroundColor: colors.brick }} />
      <Text style={{ fontFamily: fonts.sans, fontSize: 14, lineHeight: 20, color: colors.ivory }}>{children}</Text>
    </View>
  );
}

/** Case à cocher carrée du site. */
export function Check({ checked }: { checked: boolean }) {
  return (
    <View
      accessibilityElementsHidden
      style={{
        width: 22,
        height: 22,
        borderWidth: 1,
        borderRadius: 3,
        borderColor: checked ? colors.accent : "rgba(196,170,103,0.7)",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {checked ? <Text style={{ color: colors.ivory, fontSize: 14, lineHeight: 16 }}>✓</Text> : null}
    </View>
  );
}

/** Chargement, erreur avec « Réessayer », ou le contenu : jamais d'écran blanc. */
export function LoadState({
  loading,
  error,
  hasData,
  reload,
  children,
}: {
  loading: boolean;
  error: string | null;
  hasData: boolean;
  reload: () => void;
  children: ReactNode;
}) {
  if (hasData) return <>{children}</>;
  if (loading) {
    return (
      <View style={{ paddingVertical: spacing.xxl }} accessibilityRole="progressbar">
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }
  return (
    <View style={{ gap: spacing.md }}>
      <ErrorText>{error ?? "Une erreur est survenue."}</ErrorText>
      <Button label="Réessayer" kind="secondary" onPress={reload} />
    </View>
  );
}

export function Row({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: "row", alignItems: "center", gap: spacing.md }, style]}>{children}</View>;
}

/** Créneau ou choix : carré au filet ; choisi, il passe à l'ivoire. */
export function Chip({
  label,
  selected,
  onPress,
  disabled,
  caption,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
  disabled?: boolean;
  caption?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected, disabled: !!disabled }}
      disabled={disabled}
      onPress={() => {
        void Haptics.selectionAsync().catch(() => {});
        onPress();
      }}
      style={[styles.chip, selected && styles.chipSelected, disabled && { opacity: 0.4 }]}
    >
      <Text style={[styles.chipLabel, selected && { color: colors.ink }]}>{label}</Text>
      {caption ? <Text style={[styles.chipCaption, selected && { color: colors.ink }]}>{caption}</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "transparent" },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    gap: spacing.sm,
    backgroundColor: colors.bar,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(239,233,221,0.22)",
  },
  title: { fontFamily: fonts.displayItalic, fontSize: 42, lineHeight: 46, color: colors.ivory, fontVariant: LINING },
  heading: { fontFamily: fonts.display, fontSize: 32, lineHeight: 36, color: colors.ivory, fontVariant: LINING },
  body: { fontFamily: fonts.sans, fontSize: 15, lineHeight: 22, color: colors.ivory, fontVariant: TABULAR },
  muted: { fontFamily: fonts.sans, fontSize: 13, lineHeight: 20, color: colors.stone, fontVariant: TABULAR },
  labelCaps: {
    fontFamily: fonts.sansSemi,
    fontSize: 10,
    letterSpacing: 2.2,
    textTransform: "uppercase",
    color: colors.stone,
  },
  eyebrow: {
    fontFamily: fonts.sansMedium,
    fontSize: 11,
    letterSpacing: 3.3,
    textTransform: "uppercase",
    color: colors.ivorySoft,
  },
  card: {
    borderWidth: 1,
    borderColor: "rgba(196,170,103,0.8)",
    borderRadius: 16,
    backgroundColor: colors.card,
    paddingVertical: 16,
    paddingHorizontal: 18,
    gap: 8,
    shadowColor: "#000",
    shadowOpacity: 0.35,
    shadowRadius: 15,
    shadowOffset: { width: 0, height: 10 },
  },
  cardAccent: { borderColor: colors.goldEdge },
  goldText: { fontFamily: fonts.displayItalic, color: colors.accent },
  button: { alignItems: "center", justifyContent: "center", paddingHorizontal: spacing.xl, borderRadius: 10 },
  buttonPrimary: {
    height: 58,
    shadowColor: colors.accent,
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
  },
  buttonSecondary: { height: 52, borderWidth: 1, borderColor: colors.goldEdge, backgroundColor: "rgba(1,24,15,0.55)" },
  buttonDanger: { height: 52, borderWidth: 1, borderColor: "rgba(217,116,95,0.6)" },
  labelPrimary: {
    fontFamily: fonts.sansBold,
    fontSize: 12,
    letterSpacing: 3.1,
    textTransform: "uppercase",
    color: "#0b0a09",
  },
  labelSecondary: {
    fontFamily: fonts.sansSemi,
    fontSize: 11,
    letterSpacing: 2.6,
    textTransform: "uppercase",
    color: colors.ivory,
  },
  input: {
    minHeight: 46,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(227,178,92,0.45)",
    fontFamily: fonts.sans,
    fontSize: 16,
    color: colors.ivory,
  },
  error: { fontFamily: fonts.sans, fontSize: 13, color: colors.brick },
  chip: {
    minHeight: 48,
    minWidth: 76,
    borderWidth: 1,
    borderColor: "rgba(227,178,92,0.6)",
    borderRadius: 8,
    paddingHorizontal: spacing.lg,
    justifyContent: "center",
    alignItems: "center",
  },
  chipSelected: { backgroundColor: colors.ivory, borderColor: colors.ivory },
  chipLabel: { fontFamily: fonts.sansSemi, fontSize: 14, color: colors.ivory, fontVariant: TABULAR },
  chipCaption: { fontFamily: fonts.sans, fontSize: 11, color: colors.stone },
});
