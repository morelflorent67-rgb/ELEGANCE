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
  COLORS,
  NO_ACCOUNT_TEXT,
  details,
  escapeHtml,
  layout,
  links,
  manageAction,
  manageLine,
  note,
  noticeLines,
  opening,
  rows,
  ticket,
  withoutAccount,
  type Recipient,
  type RenderedEmail,
} from "../layout";

export interface ModificationData extends Recipient {
  /** « Pour qui ? » (D-80). */
  forName?: string | null;
  firstName: string | null;
  /** Nouveau créneau. */
  startsAt: Date;
  items: { name: string; durationMin: number; priceCents: number }[];
  totalPriceCents: number;
  durationMinutes: number;
  staffFirstName: string;
  /** Ancien créneau, libéré. */
  previousStartsAt: Date;
  /** Renseigné seulement si le coiffeur a changé. */
  previousStaffFirstName: string | null;
  /** Dernier instant pour modifier en ligne (R-30). */
  changeDeadline: Date;
  /** Faux si le nouveau créneau est à moins de 48 h : il ne se modifie plus en ligne (R-30, R-32). */
  changeableOnline: boolean;
  manageUrl: string;
  calendarUrl: string;
  logoUrl: string;
  /** Qui a déplacé : le client lui-même (défaut), ou le salon, qui a appelé le client avant (R-63, D-52). */
  changedBy?: "customer" | "salon";
  /** R-106 : le salon a changé les prestations (même créneau) ; celles d'avant, affichées barrées. */
  previousServices?: string[] | null;
}

/**
 * Email de modification, d'après la maquette « Email — modification ». Prévient le client d'un déplacement qu'il a fait,
 * ou confirme celui que le salon a décidé avec lui par téléphone (R-33, R-63, D-52).
 */
export function renderModificationEmail(data: ModificationData): RenderedEmail {
  const day = capitalize(formatDayWithYear(data.startsAt));
  const time = formatTime(data.startsAt);
  const servicesChanged = !!data.previousServices && data.previousServices.length > 0;
  const subject = servicesChanged
    ? `Votre rendez-vous du ${formatDay(data.startsAt)} est modifié`
    : `Votre rendez-vous est déplacé au ${formatDay(data.startsAt)}`;
  const preheader = servicesChanged
    ? `Même créneau, prestations modifiées : ${data.items.map((i) => i.name).join(", ")}`
    : `Nouveau créneau : ${time} avec ${data.staffFirstName}`;
  const bySalon = data.changedBy === "salon";
  const noted = bySalon ? "Bonjour" : "C'est noté";
  const greeting = data.firstName ? `${noted}, ${data.firstName}.` : `${noted}.`;
  const lead = servicesChanged
    ? "Suite à notre échange, nous avons modifié les prestations de votre rendez-vous. Le jour et l'heure ne changent pas."
    : bySalon
      ? "Suite à notre échange, nous avons déplacé votre rendez-vous. Le précédent créneau est libéré."
      : "Votre rendez-vous a été déplacé. Le précédent créneau est libéré.";

  const previous = servicesChanged
    ? data.previousServices!.join(", ")
    : `${capitalize(formatDay(data.previousStartsAt))} · ${formatTime(data.previousStartsAt)}${
        data.previousStaffFirstName ? ` · avec ${data.previousStaffFirstName}` : ""
      }`;

  const changeText = withoutAccount(data)
    ? `Pour tout changement, appelez le salon : ${SALON.phoneDisplay}. ${NO_ACCOUNT_TEXT}`
    : data.changeableOnline
      ? `Ce créneau ne vous convient plus ? Modifiez-le en ligne jusqu'au ${formatDay(data.changeDeadline)}, ${formatTime(data.changeDeadline)}, ou appelez le ${SALON.phoneDisplay}.`
      : `Pour tout nouveau changement, appelez le salon : ${SALON.phoneDisplay}.`;

  const bodyHtml = [
    opening(greeting, lead),
    `<p style="margin:28px 0 0;font-size:16px;line-height:1.5;color:${COLORS.muted};">Avant : <s>${escapeHtml(previous)}</s></p>`,
    ticket({
      head: day,
      time,
      lines: [data.forName && `Pour ${data.forName}`, `avec ${data.staffFirstName}`],
      action: manageAction(data, data.manageUrl),
    }),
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
    details("Paiement sur place"),
    links([{ label: "Mettre à jour l'agenda", href: data.calendarUrl }]),
    note(changeText),
  ].join("\n");

  const html = layout({
    title: subject,
    preheader,
    logoUrl: data.logoUrl,
    bodyHtml,
    originNotice: data.originNotice,
    footerNote: `Vous recevez cet email car vous avez un rendez-vous chez ${SALON.name}.`,
  });

  const text = [
    greeting,
    "",
    lead,
    "",
    `Avant : ${previous}`,
    `Maintenant : ${day} à ${time}`,
    ...data.items.map(
      (i) => `- ${i.name} · ${formatDuration(i.durationMin)} · ${formatPrice(i.priceCents)}`,
    ),
    `Total : ${formatPrice(data.totalPriceCents)} · ${formatDuration(data.durationMinutes)}`,
    `Avec ${data.staffFirstName}. Paiement sur place.`,
    "",
    manageLine(data, data.manageUrl),
    `Mettre à jour l'agenda : ${data.calendarUrl}`,
    "",
    changeText,
    `${SALON.name}, ${salonAddressLine}`,
    `Itinéraire : ${salonMapsUrl}`,
    "",
    `${SALON.name} · ${SALON.tagline}`,
    ...noticeLines(data),
  ].join("\n");

  return { subject, preheader, html, text };
}
