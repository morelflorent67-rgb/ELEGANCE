import {
  CormorantGaramond_500Medium,
  CormorantGaramond_500Medium_Italic,
  CormorantGaramond_600SemiBold,
} from "@expo-google-fonts/cormorant-garamond";
import {
  Manrope_400Regular,
  Manrope_500Medium,
  Manrope_600SemiBold,
  Manrope_700Bold,
} from "@expo-google-fonts/manrope";
import { useFonts } from "expo-font";
import * as Notifications from "expo-notifications";
import { DarkTheme, Stack, ThemeProvider, usePathname } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { Image, Platform, StyleSheet, useWindowDimensions, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { BookingProvider } from "@/booking";
import { configureNotifications, openFromNotification } from "@/notifications";
import { SessionProvider, useSession } from "@/session";
import { colors } from "@/theme";

void SplashScreen.preventAutoHideAsync();
configureNotifications();

// Thème de navigation : sans lui, les écrans prennent le fond gris clair par défaut et cachent le fond.
const navigationTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: "transparent",
    card: colors.ink,
    border: colors.line,
    primary: colors.accent,
    text: colors.ivory,
  },
};

function Gate() {
  const { ready } = useSession();
  const [fontsLoaded] = useFonts({
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
    CormorantGaramond_500Medium,
    CormorantGaramond_500Medium_Italic,
    CormorantGaramond_600SemiBold,
  });
  const done = ready && fontsLoaded;
  // L'accueil montre le fond en pleine lumière (comme le site) ; les autres écrans le voilent un peu pour la lisibilité.
  const home = usePathname() === "/";
  // Taille explicite : l'image (1290 × 2809 px) se poserait sinon à sa taille propre au lieu de couvrir l'écran.
  const screen = useWindowDimensions();
  useEffect(() => {
    if (done) void SplashScreen.hideAsync();
  }, [done]);
  // Toucher une notification ouvre l'offre ou les rendez-vous : à chaud (app ouverte) et à froid (app fermée).
  useEffect(() => {
    if (!done || Platform.OS !== "ios") return;
    void Notifications.getLastNotificationResponseAsync().then(openFromNotification).catch(() => {});
    const subscription = Notifications.addNotificationResponseReceivedListener(openFromNotification);
    return () => subscription.remove();
  }, [done]);
  if (!done) return null;
  return (
    <ThemeProvider value={navigationTheme}>
    <View style={{ flex: 1, backgroundColor: colors.ink }}>
      {/* Fond du côté client du site (lot 30, D-127) : l'image fixe vert et or, sans aucun mouvement, voilée hors accueil. */}
      <Image
        source={require("../assets/fond.webp")}
        resizeMode="cover"
        style={{ position: "absolute", top: 0, left: 0, width: screen.width, height: screen.height }}
        accessibilityElementsHidden
      />
      {home ? null : <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.veil }]} />}
      {/* Lot 30 : plus de glissement entre écrans (il buguait sur certains iPhone) ; les fenêtres (connexion, mot de passe,
          offre d'attente) gardent leur présentation iPhone, qui monte du bas et se ferme en glissant (choix de Florent). */}
      <Stack screenOptions={{ headerShown: false, animation: "none", contentStyle: { backgroundColor: "transparent" } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="reserver" />
        <Stack.Screen name="connexion" options={{ presentation: "modal", animation: "default", contentStyle: { backgroundColor: colors.ink } }} />
        <Stack.Screen name="mot-de-passe" options={{ presentation: "modal", animation: "default", contentStyle: { backgroundColor: colors.ink } }} />
        <Stack.Screen name="attente/[id]" options={{ presentation: "modal", animation: "default", contentStyle: { backgroundColor: colors.ink } }} />
      </Stack>
    </View>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <SessionProvider>
        <BookingProvider>
          <StatusBar style="light" />
          <Gate />
        </BookingProvider>
      </SessionProvider>
    </SafeAreaProvider>
  );
}
