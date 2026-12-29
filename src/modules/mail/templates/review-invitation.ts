import { capitalize, formatDay } from "@/lib/format";
import { SALON } from "@/lib/salon";
import {
  layout,
  links,
  noticeLines,
  opening,
  ticket,
  unsubscribe,
  type Recipient,
  type RenderedEmail,
} from "../layout";

export interface ReviewInvitationData extends Recipient {
  firstName: string | null;
  startsAt: Date;
  items: { name: string }[];
  staffFirstName: string;
  /** Page d'avis externe, renseignée dans les réglages du salon (R-64). */
  reviewUrl: string;
  /** « Reprendre le même RDV » (lot 3). */
  rebookUrl: string;
  /** « Prendre un nouveau RDV » : la page de réservation (D-67). */
  bookUrl: string;
  /** Lien signé pour ne plus recevoir ces invitations. */
  unsubscribeUrl: string;
  logoUrl: string;
}

/**
 * Invitation à laisser un avis (R-64), d'après la maquette « Email — avis ». La grille de notes de 1 à 5 de la
 * maquette est supprimée (décision de Florent, 20 octobre 2026) : une page d'avis externe ne reçoit pas la note
 * choisie depuis un email, donc un seul bouton y mène. D-67 : sous l'avis, deux façons de revenir, le même RDV ou un
 * nouveau.
 */
export function renderReviewInvitationEmail(data: ReviewInvitationData): RenderedEmail {
  const subject = data.firstName
    ? `Merci de votre visite, ${data.firstName}`
    : "Merci de votre visite";
  const question = `Comment s'est passé votre rendez-vous avec ${data.staffFirstName} ?`;
  const preheader = `${question} 30 secondes suffisent.`;
  const services = data.items.map((i) => i.name).join(" + ");
  const lead = `${capitalize(formatDay(data.startsAt))} · ${services}. Trente secondes suffisent, et votre avis aide les prochains clients à nous choisir.`;

  const bodyHtml = [
    opening(question, lead),
    ticket({
      title: "Racontez-nous.",
      lines: ["Votre avis s'écrit sur notre page Google."],
      action: { label: "Laisser un avis", href: data.reviewUrl },
    }),
    `<p style="margin:32px 0 0;font-size:16px;line-height:1.5;">Déjà envie de revenir ?</p>`,
    links([
      { label: "Reprendre le même RDV", href: data.rebookUrl },
      { label: "Prendre un nouveau RDV", href: data.bookUrl },
    ]).replace("margin:18px", "margin:4px"),
    unsubscribe({ label: "Ne plus recevoir ces invitations", href: data.unsubscribeUrl }),
  ].join("\n");

  const html = layout({
    title: subject,
    preheader,
    logoUrl: data.logoUrl,
    bodyHtml,
    originNotice: data.originNotice,
    footerNote: `Vous recevez cet email après votre rendez-vous chez ${SALON.name}.`,
  });

  const text = [
    question,
    "",
    lead,
    "",
    `Laisser un avis : ${data.reviewUrl}`,
    "",
    `Déjà envie de revenir ? Reprendre le même RDV : ${data.rebookUrl}`,
    `Autre envie ? Prendre un nouveau RDV : ${data.bookUrl}`,
    "",
    `Ne plus recevoir ces invitations : ${data.unsubscribeUrl}`,
    "",
    `${SALON.name} · ${SALON.tagline}`,
    ...noticeLines(data),
  ].join("\n");

  return { subject, preheader, html, text };
}
