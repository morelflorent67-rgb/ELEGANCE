import * as Calendar from "expo-calendar/legacy";
import { Platform } from "react-native";

// « Ajouter au calendrier » (lot 27) : l'événement est écrit dans le calendrier de l'iPhone, avec une alerte une heure avant.
// L'accès au calendrier n'est demandé qu'au toucher du bouton. Android (lot 32) : l'agenda du téléphone s'ouvre sur
// l'événement déjà rempli et le client l'enregistre lui-même (aucune autorisation demandée).

export type CalendarResult = "added" | "cancelled" | "denied" | "error";

export async function addToCalendar(event: {
  title: string;
  startsAt: string;
  endsAt: string;
  location: string;
  notes?: string;
}): Promise<CalendarResult> {
  const details = {
    title: event.title,
    startDate: new Date(event.startsAt),
    endDate: new Date(event.endsAt),
    location: event.location,
    notes: event.notes,
    timeZone: "Europe/Paris",
  };
  try {
    if (Platform.OS === "android") {
      const result = await Calendar.createEventInCalendarAsync(details);
      // Android ne dit pas si l'événement a été enregistré (« done » dans tous les cas) : le bouton reste tel quel.
      return result.action === "saved" ? "added" : "cancelled";
    }
    if (Platform.OS !== "ios") return "error";
    const permission = await Calendar.requestCalendarPermissionsAsync();
    if (!permission.granted) return "denied";
    const calendar = await Calendar.getDefaultCalendarAsync();
    await Calendar.createEventAsync(calendar.id, { ...details, alarms: [{ relativeOffset: -60 }] });
    return "added";
  } catch {
    return "error";
  }
}

export const calendarMessage = (result: CalendarResult): string =>
  result === "added"
    ? "Le rendez-vous est dans votre calendrier."
    : result === "denied"
      ? "L'accès au calendrier est refusé. Vous pouvez l'autoriser dans les réglages du téléphone."
      : "Impossible d'ajouter le rendez-vous au calendrier.";
