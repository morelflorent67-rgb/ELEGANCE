import { capitalize, formatDay, formatPrice } from "@/lib/format";
import { SALON } from "@/lib/salon";
import {
  button,
  details,
  layout,
  links,
  opening,
  rows,
  unsubscribe,
  type RenderedEmail,
} from "../layout";

export interface WinbackData {
  firstName: string | null;
  /** Début du dernier RDV honoré. */
  lastVisit: Date;
  items: { name: string }[];
  totalPriceCents: number;
  staffFirstName: string;
  /** « Réserver à nouveau » : la page de réservation. */
  bookUrl: string;
  /** « Reprendre le même RDV ». */
  rebookUrl: string;
  /** Lien signé pour ne plus recevoir ces messages (D-74). */
  unsubscribeUrl: string;
  logoUrl: string;
}

/**
 * Email « Nous serions ravis de vous revoir » (D-74), d'après la maquette « Email — revoir ». Un seul bouton ; les
 * trois horaires de la maquette sont écartés (décision de Florent, 22 octobre 2026) : ils seraient périmés dès la
 * lecture, et le client choisit son horaire sur la page de réservation.
 */
export function renderWinbackEmail(data: WinbackData): RenderedEmail {
  const subject = data.firstName
    ? `Nous serions ravis de vous revoir, ${data.firstName}`
    : "Nous serions ravis de vous revoir";
  const lastDay = formatDay(data.lastVisit);
  const preheader = `Votre dernier passage remonte au ${lastDay}. Reprenez le même rendez-vous en quelques secondes.`;
  const greeting = data.firstName ? `Bonjour ${data.firstName}, votre` : "Votre";
  const lead = `${greeting} dernière visite remonte au ${lastDay}. Reprenez le même rendez-vous en quelques secondes.`;
  const services = data.items.map((i) => i.name).join(" + ");

  const bodyHtml = [
    opening("Nous serions ravis de vous revoir.", lead),
    `<div style="height:32px;line-height:32px;font-size:1px;">&nbsp;</div>`,
    rows([{ left: services, right: formatPrice(data.totalPriceCents) }]),
    details([`${capitalize(lastDay)} · avec ${data.staffFirstName}`]),
    button({ label: "Réserver à nouveau", href: data.bookUrl }),
    links([{ label: "Reprendre le même RDV", href: data.rebookUrl }]),
    unsubscribe({ label: "Ne plus recevoir ces messages", href: data.unsubscribeUrl }),
  ].join("\n");

  const html = layout({
    title: subject,
    preheader,
    logoUrl: data.logoUrl,
    bodyHtml,
    photo: { name: "salon", at: "top" },
    footerNote: `Vous recevez cet email car vous avez un compte client chez ${SALON.name}.`,
  });

  const text = [
    "Nous serions ravis de vous revoir.",
    "",
    lead,
    "",
    `Votre dernier rendez-vous : ${services}, avec ${data.staffFirstName} · ${formatPrice(data.totalPriceCents)}`,
    "",
    `Réserver à nouveau : ${data.bookUrl}`,
    `Reprendre le même RDV : ${data.rebookUrl}`,
    "",
    `Ne plus recevoir ces messages : ${data.unsubscribeUrl}`,
    "",
    `${SALON.name} · ${SALON.tagline}`,
  ].join("\n");

  return { subject, preheader, html, text };
}
