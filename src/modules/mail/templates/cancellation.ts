import {
  capitalize,
  formatDay,
  formatDayWithYear,
  formatDuration,
  formatPrice,
  formatTime,
} from "@/lib/format";
import { SALON } from "@/lib/salon";
import {
  COLORS,
  button,
  escapeHtml,
  layout,
  note,
  noticeLines,
  opening,
  type Recipient,
  type RenderedEmail,
} from "../layout";

export interface CancellationData extends Recipient {
  firstName: string | null;
  /** Créneau annulé. */
  startsAt: Date;
  items: { name: string; durationMin: number; priceCents: number }[];
  staffFirstName: string;
  /** Page pour reprendre rendez-vous. */
  bookUrl: string;
  /** Qui a annulé : le client lui-même (défaut), ou le salon, qui a appelé le client avant (R-63, D-52). */
  cancelledBy?: "customer" | "salon";
  /** Annulation groupée d'une série par le salon (D-88, D-91) : toutes les dates annulées, la première comprise. */
  dates?: { startsAt: Date; staffFirstName: string }[];
  logoUrl: string;
}

/**
 * Email d'annulation, d'après la maquette « Email — annulation ». Confirme au client l'annulation qu'il a faite, ou,
 * quand le salon annule (R-33, R-63), confirme l'échange téléphonique et présente des excuses (D-52).
 */
export function renderCancellationEmail(data: CancellationData): RenderedEmail {
  const group = data.dates && data.dates.length > 1 ? data.dates : null;
  const subject = group
    ? `Vos ${group.length} rendez-vous à partir du ${formatDay(group[0].startsAt)} sont annulés`
    : `Votre rendez-vous du ${formatDay(data.startsAt)} est annulé`;
  const preheader = "Envie d'un autre créneau ? Réservez en quelques secondes.";
  const when = `${capitalize(formatDayWithYear(data.startsAt))} · ${formatTime(data.startsAt)}`;
  const total = data.items.reduce((sum, i) => sum + i.priceCents, 0);
  const summary = `${data.items.map((i) => i.name).join(" + ")} · ${formatPrice(total)} · avec ${data.staffFirstName}`;
  const bySalon = data.cancelledBy === "salon";
  const them = group ? "vos rendez-vous" : "votre rendez-vous";
  const intro = bySalon
    ? `${data.firstName ? `${data.firstName}, s` : "S"}uite à notre échange, nous avons annulé ${them}. Toutes nos excuses pour la gêne occasionnée.`
    : data.firstName
      ? `Merci de nous avoir prévenus, ${data.firstName} : le créneau est libéré pour un autre client.`
      : "Merci de nous avoir prévenus : le créneau est libéré pour un autre client.";
  const notYou = bySalon
    ? `Une question sur cette annulation ? Appelez-nous au ${SALON.phoneDisplay}.`
    : `Vous n'êtes pas à l'origine de cette annulation ? Appelez-nous au ${SALON.phoneDisplay}.`;
  const duration = formatDuration(data.items.reduce((sum, i) => sum + i.durationMin, 0));
  const groupLine = (d: { startsAt: Date; staffFirstName: string }) =>
    `${capitalize(formatDay(d.startsAt))} · ${formatTime(d.startsAt)} · avec ${d.staffFirstName}`;
  const cancelled = (
    group
      ? [
          `${data.items.map((i) => i.name).join(" + ")} · ${formatPrice(total)}`,
          ...group.map(groupLine),
        ]
      : [when, summary]
  )
    .map((line, index) => (group && index === 0 ? escapeHtml(line) : `<s>${escapeHtml(line)}</s>`))
    .join("<br>");

  const bodyHtml = [
    opening(group ? "Vos rendez-vous sont annulés." : "Votre rendez-vous est annulé.", intro),
    `<div style="margin-top:36px;padding:18px 0;border-top:1px solid ${COLORS.line};border-bottom:1px solid ${COLORS.line};font-size:17px;line-height:1.7;color:${COLORS.muted};">${cancelled}</div>`,
    button({ label: "Reprendre rendez-vous", href: data.bookUrl }),
    note(notYou),
  ].join("\n");

  const html = layout({
    title: subject,
    preheader,
    logoUrl: data.logoUrl,
    bodyHtml,
    originNotice: data.originNotice,
    footerNote: `Vous recevez cet email car vous aviez un rendez-vous chez ${SALON.name}.`,
  });

  const text = [
    group ? "Vos rendez-vous sont annulés." : "Votre rendez-vous est annulé.",
    "",
    intro,
    "",
    ...(group
      ? [
          `${data.items.map((i) => i.name).join(" + ")} (${duration})`,
          ...group.map((d) => `- ${groupLine(d)}`),
        ]
      : [`${when}`, `${summary} (${duration})`]),
    "",
    `Reprendre rendez-vous : ${data.bookUrl}`,
    "",
    notYou,
    "",
    `${SALON.name} · ${SALON.tagline}`,
    ...noticeLines(data),
  ].join("\n");

  return { subject, preheader, html, text };
}
