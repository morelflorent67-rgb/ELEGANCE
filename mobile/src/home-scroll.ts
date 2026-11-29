import { Animated } from "react-native";

// Défilement de l'accueil : les blocs qui s'animent à leur entrée à l'écran (plan d'accès, « Ouvert / Fermé » écrit
// lettre à lettre) l'écoutent. Le fond, lui, ne bouge plus (lot 30).
export const homeScroll = new Animated.Value(0);
