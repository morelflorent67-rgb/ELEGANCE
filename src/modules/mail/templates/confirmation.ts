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

export interface ConfirmationData extends Recipient {
  /** « Pour qui ? » (D-80). */
  forName?: string | null;
  firstName: string | null;
  startsAt: Date;
  endsAt: Date;
  items: { name: string; durationMin: number; priceCents: number }[];
  totalPriceCents: number;
  durationMinutes: number;
  staffFirstName: string;
  /** Dernier instant pour modifier ou annuler en ligne (R-30). */
  changeDeadline: Date;
  /** Faux si le RDV a été pris dans le délai de modification : il ne se modifie pas en ligne (R-32). */
  changeableOnline: boolean;
  manageUrl: string;
  calendarUrl: string;
  logoUrl: string;
}

const weekday = (date: Date) => formatDay(date).split(" ")[0];

/** Email de confirmation (R-60), d'après la maquette « Email — confirmation ». */
export function renderConfirmationEmail(data: ConfirmationData): RenderedEmail {
  const day = capitalize(formatDayWithYear(data.startsAt));
  const time = formatTime(data.startsAt);
  const serviceNames = data.items.map((i) => i.name).join(" + ");
  const subject = `Votre rendez-vous du ${formatDay(data.startsAt)} est confirmé`;
  const preheader = `${time} · ${serviceNames} avec ${data.staffFirstName}`;
  const greeting = data.firstName
    ? `À ${weekday(data.startsAt)}, ${data.firstName}.`
    : `À ${weekday(data.startsAt)}.`;

  const changeText = withoutAccount(data)
    ? `Pour tout changement, appelez le salon : ${SALON.phoneDisplay}. ${NO_ACCOUNT_TEXT}`
    : data.changeableOnline
      ? `Modifiable ou annulable en ligne jusqu'au ${formatDay(data.changeDeadline)}, ${formatTime(data.changeDeadline)}. Ensuite : ${SALON.phoneDisplay}.`
      : `Pour tout changement, appelez le salon : ${SALON.phoneDisplay}.`;

  const bodyHtml = [
    opening(greeting, "C'est réservé. On s'occupe du reste."),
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
    links([{ label: "Ajouter à l'agenda", href: data.calendarUrl }]),
    note(changeText),
  ].join("\n");

  const html = layout({
    title: subject,
    preheader,
    logoUrl: data.logoUrl,
    bodyHtml,
    photo: { name: "salon", at: "bottom" },
    originNotice: data.originNotice,
    footerNote: `Vous recevez cet email suite à votre réservation chez ${SALON.name}.`,
  });

  const text = [
    `${greeting}`,
    "",
    "Votre rendez-vous est confirmé.",
    "",
    `${day} à ${time}`,
    ...data.items.map(
      (i) => `- ${i.name} · ${formatDuration(i.durationMin)} · ${formatPrice(i.priceCents)}`,
    ),
    `Total : ${formatPrice(data.totalPriceCents)} · ${formatDuration(data.durationMinutes)}`,
    `Avec ${data.staffFirstName}. Paiement sur place.`,
    "",
    manageLine(data, data.manageUrl),
    `Ajouter à l'agenda : ${data.calendarUrl}`,
    "",
    `${SALON.name}, ${salonAddressLine}`,
    `Itinéraire : ${salonMapsUrl}`,
    changeText,
    "",
    `${SALON.name} · ${SALON.tagline}`,
    ...noticeLines(data),
  ].join("\n");

  return { subject, preheader, html, text };
}
