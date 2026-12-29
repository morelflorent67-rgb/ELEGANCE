import { capitalize, formatDay, formatDuration, formatPrice, formatTime } from "@/lib/format";
import { SALON, salonAddressLine, salonMapsUrl } from "@/lib/salon";
import {
  COLORS,
  NO_ACCOUNT_TEXT,
  details,
  escapeHtml,
  layout,
  links,
  manageButton,
  manageLine,
  note,
  noticeLines,
  opening,
  rows,
  withoutAccount,
  type Recipient,
  type RenderedEmail,
} from "../layout";

export interface SeriesConfirmationData extends Recipient {
  /** « Pour qui ? » (D-80). */
  forName?: string | null;
  firstName: string | null;
  /** « Toutes les 2 semaines » */
  ruleLabel: string;
  /** Les RDV posés, dans l'ordre (D-91) : ni les dates sautées, ni les RDV annulés depuis. */
  dates: { startsAt: Date; staffFirstName: string }[];
  items: { name: string; durationMin: number; priceCents: number }[];
  totalPriceCents: number;
  durationMinutes: number;
  /** Délai de modification en ligne, en heures (R-30). */
  cutoffHours: number;
  /** Vrai pour une prolongation (D-90) : l'email annonce les nouvelles dates. */
  extended: boolean;
  manageUrl: string;
  calendarUrl: string;
  logoUrl: string;
}

/**
 * Email unique d'une série de RDV (D-71, D-91) : la règle, les prestations et la liste des dates. Pas de maquette dédiée :
 * il reprend la carte de l'email de confirmation, avec une ligne par date.
 */
export function renderSeriesConfirmationEmail(data: SeriesConfirmationData): RenderedEmail {
  const n = data.dates.length;
  const serviceNames = data.items.map((i) => i.name).join(" + ");
  const subject = !data.extended
    ? `Vos ${n} rendez-vous sont confirmés`
    : n === 1
      ? "Votre prochain rendez-vous est réservé"
      : `Vos ${n} prochains rendez-vous sont réservés`;
  const preheader = `${data.ruleLabel} · ${serviceNames}`;
  const greeting = data.firstName ? `C'est noté, ${data.firstName}.` : "C'est noté.";
  const intro = data.extended
    ? `Votre série de rendez-vous continue : ${n === 1 ? "voici la nouvelle date" : `voici les ${n} nouvelles dates`}.`
    : `Vos rendez-vous sont enregistrés, ${data.ruleLabel.toLowerCase()}. Voici les dates.`;

  const hours = data.cutoffHours === 1 ? "une heure" : `${data.cutoffHours} h`;
  const changeText = withoutAccount(data)
    ? `Pour tout changement, appelez le salon : ${SALON.phoneDisplay}. ${NO_ACCOUNT_TEXT}`
    : `Chaque rendez-vous se modifie ou s'annule en ligne jusqu'à ${hours} avant. Ensuite : ${SALON.phoneDisplay}.`;

  const line = (d: SeriesConfirmationData["dates"][number]) =>
    `${capitalize(formatDay(d.startsAt))} · ${formatTime(d.startsAt)} · avec ${d.staffFirstName}`;
  const services = `${serviceNames} · ${formatDuration(data.durationMinutes)} · ${formatPrice(data.totalPriceCents)}`;

  const bodyHtml = [
    opening(greeting, intro),
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:40px;border-top:3px solid ${COLORS.ink};"><tr><td style="padding:20px 0;font-size:24px;line-height:1.3;font-weight:700;letter-spacing:-0.02em;color:${COLORS.ink};">${escapeHtml(data.ruleLabel)}<div style="padding-top:6px;font-size:16px;line-height:1.5;font-weight:400;letter-spacing:0;color:${COLORS.muted};">${escapeHtml(services)}</div></td></tr></table>`,
    rows(
      data.dates.map((d) => ({
        left: `${capitalize(formatDay(d.startsAt))} · ${formatTime(d.startsAt)}`,
        right: `avec ${d.staffFirstName}`,
      })),
    ),
    details([data.forName && `Pour ${data.forName}`, "Paiement sur place, à chaque rendez-vous"]),
    manageButton(data, data.manageUrl),
    links([{ label: "Ajouter à l'agenda", href: data.calendarUrl }]),
    note(`${changeText} Un rappel vous est envoyé avant chaque rendez-vous.`),
  ].join("\n");

  const html = layout({
    title: subject,
    preheader,
    logoUrl: data.logoUrl,
    bodyHtml,
    originNotice: data.originNotice,
    footerNote: `Vous recevez cet email suite à votre réservation chez ${SALON.name}.`,
  });

  const text = [
    greeting,
    "",
    intro,
    "",
    data.ruleLabel,
    services,
    ...(data.forName ? [`Pour ${data.forName}`] : []),
    ...data.dates.map((d) => `- ${line(d)}`),
    "Paiement sur place, à chaque rendez-vous.",
    "",
    manageLine(data, data.manageUrl),
    `Ajouter à l'agenda : ${data.calendarUrl}`,
    "",
    `${SALON.name}, ${salonAddressLine}`,
    `Itinéraire : ${salonMapsUrl}`,
    changeText,
    "Un rappel vous est envoyé avant chaque rendez-vous.",
    "",
    `${SALON.name} · ${SALON.tagline}`,
    ...noticeLines(data),
  ].join("\n");

  return { subject, preheader, html, text };
}
