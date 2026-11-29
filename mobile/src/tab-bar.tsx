import * as Haptics from "expo-haptics";
import type { Tabs } from "expo-router";
import { createContext, type ComponentProps } from "react";
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { colors, fonts } from "@/theme";

// Barre d'onglets flottante (lot 30, maquettes docs/refonte-essai/maquettes/) : posée au-dessus du fond, coins très
// arrondis, liseré or, une icône au-dessus de chaque libellé ; l'onglet actif est en or, souligné d'un trait or.

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>["tabBar"]>>[0];
export type TabIconName = "home" | "calendar" | "star" | "user";

/** Hauteur de la barre et marge sous elle : les écrans des onglets réservent cet espace en bas (Screen `tabs`). */
export const TAB_BAR_HEIGHT = 74;
export const TAB_BAR_GAP = 10;

/** Vrai dans les écrans des onglets : Screen y réserve la place de la barre en bas. */
export const InTabs = createContext(false);

const ICONS: Record<string, TabIconName> = {
  index: "home",
  "rendez-vous": "calendar",
  fidelite: "star",
  compte: "user",
};

export function TabIcon({ name, color }: { name: TabIconName; color: string }) {
  const stroke = {
    stroke: color,
    strokeWidth: 1.6,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    fill: "none",
  };
  return (
    <Svg width={26} height={26} viewBox="0 0 24 24">
      {name === "home" ? (
        <>
          <Path d="M3.5 11 12 4l8.5 7" {...stroke} />
          <Path d="M5.5 9.5V20h13V9.5" {...stroke} />
          <Path d="M10 20v-5.5h4V20" {...stroke} />
        </>
      ) : null}
      {name === "calendar" ? (
        <>
          <Rect x={3.5} y={5} width={17} height={15.5} rx={2.5} {...stroke} />
          <Path d="M3.5 9.5h17M8 3v4M16 3v4" {...stroke} />
          {[8, 12, 16].map((x) => (
            <Circle key={`a${x}`} cx={x} cy={13.5} r={0.9} fill={color} />
          ))}
          {[8, 12].map((x) => (
            <Circle key={`b${x}`} cx={x} cy={17} r={0.9} fill={color} />
          ))}
        </>
      ) : null}
      {name === "star" ? (
        <Path
          d="M12 3.6l2.55 5.2 5.75.84-4.16 4.05.98 5.72L12 16.7l-5.12 2.7.98-5.72L3.7 9.64l5.75-.84z"
          {...stroke}
        />
      ) : null}
      {name === "user" ? (
        <>
          <Circle cx={12} cy={8} r={4} {...stroke} />
          <Path d="M4.5 20.5c0-4.1 3.4-6.6 7.5-6.6s7.5 2.5 7.5 6.6" {...stroke} />
        </>
      ) : null}
    </Svg>
  );
}

export function TabBar({ state, descriptors, emitter, navigateToTab }: TabBarProps) {
  const insets = useSafeAreaInsets();
  // Tailles en points (pas en pourcentages : un dessin SVG en pourcentages ne remplit pas toujours sa place sur iPhone).
  const glintW = (useWindowDimensions().width - 24) * 0.6;
  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrap, { bottom: Math.max(insets.bottom - 8, TAB_BAR_GAP) }]}
    >
      <View style={styles.bar}>
        {/* Reflet or du bord haut. */}
        <View pointerEvents="none" style={[styles.glint, { left: glintW / 3, width: glintW }]}>
          <Svg width={glintW} height={1}>
            <Defs>
              <LinearGradient id="tab-glint" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor={colors.accentShine} stopOpacity={0} />
                <Stop offset="0.5" stopColor={colors.accentShine} stopOpacity={0.9} />
                <Stop offset="1" stopColor={colors.accentShine} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Rect x={0} y={0} width={glintW} height={1} fill="url(#tab-glint)" />
          </Svg>
        </View>
        {state.routes.map((route, index) => {
          const selected = state.index === index;
          const label = descriptors[route.key].options.title ?? route.name;
          const color = selected ? colors.accent : colors.ivory;
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              accessibilityLabel={label}
              style={styles.item}
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                const event = emitter.emit({
                  type: "tabPress",
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!selected && !event.defaultPrevented) navigateToTab(route.key);
              }}
            >
              <TabIcon name={ICONS[route.name] ?? "home"} color={color} />
              <Text style={[styles.label, { color }]}>{label}</Text>
              <View style={[styles.underline, { opacity: selected ? 1 : 0 }]} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "absolute", left: 12, right: 12 },
  bar: {
    height: TAB_BAR_HEIGHT,
    flexDirection: "row",
    borderRadius: 28,
    borderWidth: 1,
    borderColor: "rgba(196,170,103,0.4)",
    backgroundColor: "rgba(1,30,20,0.9)",
    shadowColor: "#000",
    shadowOpacity: 0.45,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
  },
  glint: { position: "absolute", top: -1, height: 1 },
  item: { flex: 1, alignItems: "center", justifyContent: "center", gap: 5, paddingTop: 4 },
  label: {
    fontFamily: fonts.sansMedium,
    fontSize: 10.5,
    letterSpacing: 1.6,
    textTransform: "uppercase",
  },
  underline: {
    width: 36,
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.accent,
    marginTop: 2,
  },
});
