// Correction de l'heure d'un RDV en cours ou passé (R-110, D-140) : ce que la tablette et le serveur partagent.
// Fichier pur, sans dépendance : il est lu par les composants de la tablette.

/**
 * Jusqu'où le salon corrige dans le passé : à partir de minuit (heure de Paris), il y a 7 jours. Limite technique non
 * réglable (D-140, comme D-101) : au-delà, le Bilan a été lu.
 */
export const CORRECTION_DAYS = 7;

/** Moment d'un RDV qu'on déplace, vu par la tablette : il décide où il peut aller (R-95, R-110). */
export type MoveTiming = "upcoming" | "in_progress" | "over";
