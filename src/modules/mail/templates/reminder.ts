import {
  capitalize,
  formatDay,
  formatDayWithYear,
  formatDuration,
  formatPrice,
  formatTime,
} from "@/lib/format";
import { SALON, salonAddressLine, salonMapsUrl } from "@/lib/salon";
import {
  NO_ACCOUNT_TEXT,
  details,
  layout,
  links,
  manageButton,
  manageLine,
  note,
  noticeLines,
  opening,
  rows,
  slot,
  withoutAccount,
  type Recipient,
  type RenderedEmail,
} from "../layout";

export interface ReminderData extends Recipient {
  /** « Pour qui ? » (D-80). */
  forName?: string | null;
  firstName: string | null;
  startsAt: Date;
  items: { name: string; durationMin: number; priceCents: number }[];
  totalPriceCents: number;
  durationMinutes: number;
  staffFirstName: string;
  /** Jours de Paris entre l'envoi et le RDV : 3 pour un rappel à 72 h, 0 si le RDV est aujourd'hui. */
  daysAway: number;
  /** Dernier instant pour modifier ou annuler en ligne (R-30, R-61). */
  changeDeadline: Date;
  /** Faux si cette date limite est déjà passée à l'envoi : le client doit appeler (R-30, R-32). */
  changeableOnline: boolean;
  manageUrl: string;
  logoUrl: string;
}

const weekday = (date: Date) => formatDay(date).split(" ")[0];

/** « Dans 3 jours », « C'est demain », « C'est aujourd'hui » : le délai réel, pas celui du réglage. */
const distance = (days: number) =>
  days <= 0 ? "C'est aujourd'hui" : days === 1 ? "C'est demain" : `Dans ${days} jours`;

/** Rappel avant le RDV (R-61), d'après la maquette « Email — rappel ». */
export function renderReminderEmail(data: ReminderData): RenderedEmail {
  const day = capitalize(formatDayWithYear(data.startsAt));
  const time = formatTime(data.startsAt);
  // Au-delà d'une semaine, le seul nom du jour prêterait à confusion.
  const when = data.daysAway >= 7 ? formatDay(data.startsAt) : weekday(data.startsAt);
  const subject = `Rappel : votre rendez-vous ${when} à ${time}`;
  const preheader =
    data.changeableOnline && !withoutAccount(data)
      ? `Modifiable en ligne jusqu'à ${weekday(data.changeDeadline)} ${formatTime(data.changeDeadline)}`
      : `On vous attend ${when} à ${time}`;
  const greeting = data.firstName
    ? `${distance(data.daysAway)}, ${data.firstName}.`
    : `${distance(data.daysAway)}.`;
  const lead =
    data.daysAway <= 0
      ? "On vous attend aujourd'hui au salon."
      : data.daysAway === 1
        ? "On vous attend demain au salon."
        : `On vous attend ${when} au salon.`;
  const address = salonAddressLine;
  const changeText = withoutAccount(data)
    ? `Pour tout changement, appelez le salon : ${SALON.phoneDisplay}. ${NO_ACCOUNT_TEXT}`
    : data.changeableOnline
      ? `Un empêchement ? Modifiez ou annulez en ligne jusqu'au ${formatDay(data.changeDeadline)}, ${formatTime(data.changeDeadline)}. Après, appelez le ${SALON.phoneDisplay} : le créneau pourra profiter à un autre client.`
      : `Un empêchement ? Pour tout changement, appelez le salon au ${SALON.phoneDisplay} : le créneau pourra profiter à un autre client.`;

  const bodyHtml = [
    opening(greeting, lead),
    slot(time, day),
    rows([
      ...data.items.map((item) => ({
        left: `${item.name} · ${formatDuration(item.durationMin)}`,
        right: formatPrice(item.priceCents),
      })),
      ...(data.items.length > 1
        ? [
            {
              left: `Total · ${formatDuration(data.durationMinutes)}`,
              right: formatPrice(data.totalPriceCents),
              strong: true,
            },
          ]
        : []),
    ]),
    details([
      data.forName && `Pour ${data.forName}`,
      `avec ${data.staffFirstName}`,
      "Paiement sur place",
    ]),
    manageButton(data, data.manageUrl),
    links([{ label: "Itinéraire", href: salonMapsUrl }]),
    note(changeText),
  ].join("\n");

  const html = layout({
    title: subject,
    preheader,
    logoUrl: data.logoUrl,
    bodyHtml,
    photo: { name: "salon", at: "bottom" },
    originNotice: data.originNotice,
    footerNote: `Vous recevez cet email car vous avez un rendez-vous chez ${SALON.name}.`,
  });

  const text = [
    greeting,
    "",
    lead,
    "",
    `${day} à ${time}`,
    ...data.items.map(
      (i) => `- ${i.name} · ${formatDuration(i.durationMin)} · ${formatPrice(i.priceCents)}`,
    ),
    `Total : ${formatPrice(data.totalPriceCents)} · ${formatDuration(data.durationMinutes)}`,
    `Avec ${data.staffFirstName}. ${SALON.name}, ${address}.`,
    "",
    changeText,
    "",
    manageLine(data, data.manageUrl),
    `Itinéraire : ${salonMapsUrl}`,
    "",
    `${SALON.name} · ${SALON.tagline}`,
    ...noticeLines(data),
  ].join("\n");

  return { subject, preheader, html, text };
}
