import { Stack } from "expo-router";

// Lot 30 : une étape s'affiche directement, sans glisser (le glissement buguait sur certains iPhone).
export default function BookingLayout() {
  return <Stack screenOptions={{ headerShown: false, animation: "none", contentStyle: { backgroundColor: "transparent" } }} />;
}
