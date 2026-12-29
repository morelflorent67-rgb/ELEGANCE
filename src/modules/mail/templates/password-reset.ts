import { SALON } from "@/lib/salon";
import { button, layout, note, opening, type RenderedEmail } from "../layout";

export interface PasswordResetData {
  /** Lien complet, avec le code : c'est un secret, il ne passe pas par la file d'envoi (D-117). */
  link: string;
  logoUrl: string;
}

/** Email « mot de passe oublié » : envoyé par l'app via Brevo, hors de la file (D-117). */
export function renderPasswordResetEmail(data: PasswordResetData): RenderedEmail {
  const subject = "Réinitialisez votre mot de passe";
  const preheader = "Ce lien est valable 1 heure et ne sert qu'une fois.";

  const bodyHtml = [
    opening(
      "Un nouveau mot de passe.",
      "Vous avez demandé à changer de mot de passe. Le lien ci-dessous est valable 1 heure et ne sert qu'une fois.",
    ),
    button({ label: "Choisir un nouveau mot de passe", href: data.link }),
    note(
      "Vous n'êtes pas à l'origine de cette demande ? Vous pouvez simplement ignorer cet email : votre mot de passe actuel reste valable.",
    ),
  ].join("\n");

  const html = layout({
    title: subject,
    preheader,
    logoUrl: data.logoUrl,
    bodyHtml,
    footerNote: `Vous recevez cet email car une réinitialisation de mot de passe a été demandée sur ${SALON.name}.`,
  });

  const text = [
    "Un nouveau mot de passe.",
    "",
    "Vous avez demandé à changer de mot de passe. Le lien ci-dessous est valable 1 heure et ne sert qu'une fois :",
    data.link,
    "",
    "Vous n'êtes pas à l'origine de cette demande ? Vous pouvez simplement ignorer cet email.",
    "",
    `${SALON.name} · ${SALON.tagline}`,
  ].join("\n");

  return { subject, preheader, html, text };
}
