import { capitalize, formatDay, formatPrice, formatTime } from "@/lib/format";
import { SALON } from "@/lib/salon";
import {
  COLORS,
  escapeHtml,
  layout,
  links,
  note,
  opening,
  rows,
  ticket,
  type RenderedEmail,
} from "../layout";

export interface WaitlistOfferData {
  firstName: string | null;
  startsAt: Date;
  endsAt: Date;
  /** Fin de la garde : au-delà, la place passe à la personne suivante (D-100). */
  expiresAt: Date;
  holdMinutes: number;
  items: { name: string }[];
  totalPriceCents: number;
  staffFirstName: string;
  /** Page de l'offre : « Prendre cette place », « Pas cette fois », « Quitter la liste ». */
  offerUrl: string;
  cutoffHours: number;
  maxUpcoming: number;
  logoUrl: string;
}

/**
 * Email « Une place s'est libérée » (D-99, D-100), d'après la maquette « Email — place libérée » : une seule
 * personne reçoit la place, gardée `holdMinutes` minutes.
 */
export function renderWaitlistOfferEmail(data: WaitlistOfferData): RenderedEmail {
  const day = capitalize(formatDay(data.startsAt));
  const time = formatTime(data.startsAt);
  const until = formatTime(data.expiresAt);
  const subject = `Une place s'est libérée, ${formatDay(data.startsAt)} à ${time}`;
  const preheader = `Gardée pour vous ${data.holdMinutes} minutes, jusqu'à ${until}. Confirmez en un geste.`;
  const greeting = data.firstName ? `Bonjour ${data.firstName}, une` : "Une";
  const lead = `${greeting} place vient de se libérer avec ${data.staffFirstName}, un jour que vous aviez demandé.`;
  const services = data.items.map((i) => i.name).join(" + ");
  const holdHead = `Gardée pour vous jusqu'à ${until}`;
  const holdTail = ` (${data.holdMinutes} minutes). Passé ce délai, la place est proposée à la personne suivante sur la liste.`;
  const hold = holdHead + holdTail;
  const rules = `Modification ou annulation en ligne jusqu'à ${data.cutoffHours} h avant. Vous pouvez avoir ${data.maxUpcoming} rendez-vous à venir au maximum : si vous les avez atteints, annulez-en un avant de prendre cette place.`;

  const bodyHtml = [
    opening("Une place s'est libérée.", lead),
    ticket({
      head: day,
      time,
      lines: [`avec ${data.staffFirstName}, jusqu'à ${formatTime(data.endsAt)}`],
      action: { label: "Prendre cette place", href: data.offerUrl },
    }),
    `<p style="margin:24px 0 0;font-size:17px;line-height:1.55;color:${COLORS.text};"><strong style="color:${COLORS.gold};">${escapeHtml(holdHead)}</strong>${escapeHtml(holdTail)}</p>`,
    rows([{ left: services, right: formatPrice(data.totalPriceCents) }]),
    links([
      { label: "Pas cette fois, je reste sur la liste", href: data.offerUrl },
      { label: "Quitter la liste d'attente", href: data.offerUrl },
    ]),
    note(rules),
  ].join("\n");

  const html = layout({
    title: subject,
    preheader,
    logoUrl: data.logoUrl,
    bodyHtml,
    footerNote: "Vous recevez cet email car vous êtes sur la liste d'attente.",
  });

  const text = [
    "Une place s'est libérée.",
    "",
    lead,
    "",
    `${day} · ${time} – ${formatTime(data.endsAt)}`,
    `${services} · avec ${data.staffFirstName} · ${formatPrice(data.totalPriceCents)}`,
    "",
    hold,
    "",
    `Prendre cette place : ${data.offerUrl}`,
    `Pas cette fois, ou quitter la liste d'attente : ${data.offerUrl}`,
    "",
    rules,
    "",
    `${SALON.name} · ${SALON.tagline}`,
  ].join("\n");

  return { subject, preheader, html, text };
}
