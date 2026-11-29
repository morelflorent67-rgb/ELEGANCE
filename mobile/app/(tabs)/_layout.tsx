import { Tabs } from "expo-router";
import { InTabs, TabBar } from "@/tab-bar";

// Barre d'onglets flottante (lot 30) : dessinée par TabBar, posée sur le fond ; les écrans réservent sa place en bas
// (Screen `tabs`).
export default function TabsLayout() {
  return (
    <InTabs.Provider value>
      <Tabs
        tabBar={(props) => <TabBar {...props} />}
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: "transparent" },
        }}
      >
        <Tabs.Screen name="index" options={{ title: "Accueil" }} />
        <Tabs.Screen name="rendez-vous" options={{ title: "Mes RDV" }} />
        <Tabs.Screen name="fidelite" options={{ title: "Fidélité" }} />
        <Tabs.Screen name="compte" options={{ title: "Compte" }} />
      </Tabs>
    </InTabs.Provider>
  );
}
