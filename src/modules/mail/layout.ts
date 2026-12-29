import { SALON, salonAddressLine, salonMapsUrl } from "@/lib/salon";

// Gabarit commun des emails (lot 38, D-143, remplace la charte vert et or de D-129) : la papeterie d'un salon. Papier
// ivoire, encre vert profond, une seule graisse forte, l'heure du rendez-vous en très grand, une seule action pleine, et
// les vraies photos du salon. Ni carte, ni dégradé, ni petites capitales espacées.
// Tableaux HTML (les messageries ignorent flex et grid), 600 px. Les polices sont celles de l'appareil : ce que nous
// voyons à l'essai est ce que le client reçoit. Les couleurs sont répétées en attribut bgcolor pour Outlook.

export const COLORS = {
  paper: "#f5f2ea",
  ink: "#10261c",
  text: "#33453c",
  muted: "#5d6b63",
  line: "#d5d2c5",
  /** Cuir des banquettes : l'échéance d'une place gardée, rien d'autre. */
  leather: "#9a4520",
} as const;

export const FONT = "'Helvetica Neue', Helvetica, Arial, sans-serif";

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export interface RenderedEmail {
  subject: string;
  preheader: string;
  html: string;
  text: string;
}

/**
 * Ce que l'email sait de son destinataire (D-78, D-81). Une fiche sans compte (créée au salon ou importée) n'a pas de
 * « Mes rendez-vous » : le bouton l'invite à créer son compte avec cette adresse, et les changements passent par le
 * salon. Le premier email reçu par une fiche importée dit d'où vient l'adresse.
 */
export interface Recipient {
  /** Faux pour une fiche sans compte. Absent : un compte (comportement d'origine). */
  hasAccount?: boolean;
  /** Page d'inscription, pour une fiche sans compte. */
  signupUrl?: string;
  /** Premier email d'une fiche importée du fichier du salon (D-78). */
  originNotice?: boolean;
}

export const ORIGIN_NOTICE = `Vos coordonnées viennent du fichier clients du salon ${SALON.name}, qui reprend ses rendez-vous sur son nouveau site. Elles servent aux emails de vos rendez-vous. Pour les faire corriger ou effacer, appelez le ${SALON.phoneDisplay}.`;

export const NO_ACCOUNT_TEXT =
  "Pour gérer vos rendez-vous en ligne, créez votre compte avec cette adresse email : vous les y retrouverez.";

export const withoutAccount = (recipient: Recipient) =>
  recipient.hasAccount === false && !!recipient.signupUrl;

export function manageLine(recipient: Recipient, manageUrl: string): string {
  return withoutAccount(recipient)
    ? `Créer mon compte : ${recipient.signupUrl}`
    : `Gérer mon rendez-vous : ${manageUrl}`;
}

/** Fin de la version texte : la mention d'origine, quand elle est due. */
export const noticeLines = (recipient: Recipient): string[] =>
  recipient.originNotice ? ["", ORIGIN_NOTICE] : [];

// ------------------------------------------------------------------------------------------------ briques

const TABLE = 'role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"';

export interface Link {
  label: string;
  href: string;
}

const anchor = (link: Link, color: string = COLORS.ink) =>
  `<a href="${escapeHtml(link.href)}" style="color:${color};text-decoration:underline;text-underline-offset:3px;">${escapeHtml(link.label)}</a>`;

/** Titre et phrase d'ouverture. */
export function opening(title: string, lead?: string): string {
  return `<h1 class="h1" style="margin:0;font-family:${FONT};font-size:44px;line-height:1.06;font-weight:700;letter-spacing:-0.035em;color:${COLORS.ink};">${escapeHtml(title)}</h1>${
    lead
      ? `<p style="margin:16px 0 0;font-size:18px;line-height:1.5;color:${COLORS.text};">${escapeHtml(lead)}</p>`
      : ""
  }`;
}

/** Le créneau, en très grand : l'heure à gauche, « Samedi / 24 octobre 2026 » à droite, sous un trait plein. */
export function slot(time: string, day: string): string {
  const [weekday, ...date] = day.split(" ");
  return `<table ${TABLE} style="margin-top:40px;border-top:3px solid ${COLORS.ink};"><tr>
<td valign="bottom" class="time" style="padding:22px 0 20px;font-family:${FONT};font-size:92px;line-height:0.86;font-weight:700;letter-spacing:-0.055em;color:${COLORS.ink};white-space:nowrap;">${escapeHtml(time)}</td>
<td valign="bottom" align="right" class="day" style="padding:22px 0 20px 12px;font-family:${FONT};font-size:20px;line-height:1.25;color:${COLORS.ink};"><strong>${escapeHtml(weekday)}</strong><br>${escapeHtml(date.join(" "))}</td>
</tr></table>`;
}

/** Lignes à deux colonnes séparées par un filet : prestations et prix, dates d'une série. */
export function rows(lines: { left: string; right: string; strong?: boolean }[]): string {
  const cell = `padding:15px 0;border-top:1px solid ${COLORS.line};font-family:${FONT};font-size:17px;line-height:1.35;color:${COLORS.ink};`;
  return `<table ${TABLE}>${lines
    .map((line) => {
      const weight = line.strong ? "font-weight:700;" : "";
      return `<tr><td valign="top" style="${cell}${weight}">${escapeHtml(line.left)}</td><td valign="top" align="right" style="${cell}${weight}padding-left:16px;white-space:nowrap;">${escapeHtml(line.right)}</td></tr>`;
    })
    .join("")}</table>`;
}

/** Précisions sous les lignes : « Pour Lina », « avec Orhan », « Paiement sur place ». */
export function details(lines: (string | null | undefined | false)[]): string {
  const kept = lines
    .filter((line): line is string => !!line)
    .map((line, index) => (index === 0 ? line.charAt(0).toUpperCase() + line.slice(1) : line));
  return `<p style="margin:0;padding:15px 0 0;border-top:1px solid ${COLORS.line};font-size:16px;line-height:1.55;color:${COLORS.muted};">${kept.map(escapeHtml).join("<br>")}</p>`;
}

/** L'action de l'email : une seule par message. */
export function button(link: Link): string {
  return `<table ${TABLE} style="margin-top:32px;"><tr><td align="center" bgcolor="${COLORS.ink}" style="background:${COLORS.ink};border-radius:3px;"><a href="${escapeHtml(link.href)}" style="display:block;padding:20px 16px;font-family:${FONT};font-size:17px;line-height:1.2;font-weight:700;text-decoration:none;color:${COLORS.paper};">${escapeHtml(link.label)}</a></td></tr></table>`;
}

/** Les actions secondaires, en liens sous le bouton, un par ligne. */
export function links(list: Link[]): string {
  return `<p style="margin:18px 0 0;font-size:16px;line-height:2;color:${COLORS.muted};">${list
    .map((link) => anchor(link))
    .join("<br>")}</p>`;
}

/** Le numéro du salon ne se coupe jamais en fin de ligne. */
const keepPhone = (html: string) =>
  html.replaceAll(
    SALON.phoneDisplay,
    `<span style="white-space:nowrap;">${SALON.phoneDisplay}</span>`,
  );

/** Paragraphe courant. */
export function note(text: string): string {
  return `<p style="margin:28px 0 0;font-size:16px;line-height:1.6;color:${COLORS.text};">${keepPhone(escapeHtml(text))}</p>`;
}

/** Lien discret de désinscription. */
export function unsubscribe(link: Link): string {
  return `<p style="margin:32px 0 0;font-size:14px;line-height:1.5;">${anchor(link, COLORS.muted)}</p>`;
}

/** « Gérer mon rendez-vous », ou « Créer mon compte » pour une fiche sans compte (D-81). */
export function manageButton(recipient: Recipient, manageUrl: string): string {
  return withoutAccount(recipient)
    ? button({ label: "Créer mon compte", href: recipient.signupUrl! })
    : button({ label: "Gérer mon rendez-vous", href: manageUrl });
}

/** Photos du salon, 1200 × 560, dans `public/email` (`scripts/make-email-images.mjs`). */
const PHOTOS = {
  salon: { file: "salon.jpg", alt: "Les fauteuils du salon sous le plafond lumineux" },
  fauteuil: { file: "fauteuil.jpg", alt: "Un fauteuil du salon devant le mur végétal" },
} as const;

// ------------------------------------------------------------------------------------------------ gabarit

export function layout(input: {
  title: string;
  preheader: string;
  /** Adresse du logo ; les photos sont dans le même dossier. */
  logoUrl: string;
  bodyHtml: string;
  footerNote: string;
  /** Photo pleine largeur : avant le texte (`top`) ou au-dessus de l'adresse (`bottom`). */
  photo?: { name: keyof typeof PHOTOS; at: "top" | "bottom" };
  /** D-78 : la mention d'origine de l'adresse, en pied d'email. */
  originNotice?: boolean;
}): string {
  const { title, preheader, logoUrl, bodyHtml, footerNote, originNotice, photo } = input;
  const picture = (at: "top" | "bottom") =>
    photo?.at === at
      ? `<tr><td style="line-height:0;font-size:0;"><img src="${escapeHtml(new URL(PHOTOS[photo.name].file, logoUrl).href)}" width="600" height="280" alt="${escapeHtml(PHOTOS[photo.name].alt)}" style="display:block;width:100%;max-width:600px;height:auto;border:0;"></td></tr>\n`
      : "";
  const small = `font-size:14px;line-height:1.55;color:${COLORS.muted};`;
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light only">
<title>${escapeHtml(title)}</title>
<style>
:root { color-scheme: light only; supported-color-schemes: light only; }
@media (max-width: 480px) {
  .pad { padding-left: 24px !important; padding-right: 24px !important; }
  .h1 { font-size: 36px !important; }
  .time { font-size: 68px !important; }
  .day { font-size: 17px !important; }
}
</style>
</head>
<body style="margin:0;padding:0;background:${COLORS.paper};-webkit-text-size-adjust:100%;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${COLORS.paper};">${escapeHtml(preheader)}${"&#847;&zwnj;&nbsp;".repeat(60)}</div>
<table ${TABLE} bgcolor="${COLORS.paper}" style="background:${COLORS.paper};">
<tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" bgcolor="${COLORS.paper}" style="width:100%;max-width:600px;background:${COLORS.paper};text-align:left;">
<tr><td class="pad" style="padding:40px 40px 36px;line-height:0;"><img src="${escapeHtml(logoUrl)}" width="176" height="36" alt="${escapeHtml(SALON.name)}" style="display:block;width:176px;height:36px;border:0;font-family:${FONT};font-size:18px;font-weight:700;line-height:36px;color:${COLORS.ink};"></td></tr>
${picture("top")}<tr><td class="pad" style="padding:${photo?.at === "top" ? "40px" : "20px"} 40px 52px;font-family:${FONT};color:${COLORS.text};">
${bodyHtml}
</td></tr>
${picture("bottom")}<tr><td class="pad" style="padding:32px 40px 48px;font-family:${FONT};${photo?.at === "bottom" ? "" : `border-top:1px solid ${COLORS.line};`}">
<p style="margin:0;font-size:16px;line-height:1.55;color:${COLORS.ink};"><strong>${escapeHtml(SALON.name)}</strong><br>${escapeHtml(salonAddressLine)}<br>${anchor({ label: "Itinéraire", href: salonMapsUrl })}<span style="color:#a9aea4;">&nbsp;&nbsp;·&nbsp; </span>${anchor({ label: SALON.phoneDisplay, href: SALON.phoneHref })}<span style="color:#a9aea4;">&nbsp;&nbsp;·&nbsp; </span>${anchor({ label: "Instagram", href: SALON.instagram })}</p>
<p style="margin:20px 0 0;${small}">${escapeHtml(footerNote)}</p>${
    originNotice ? `\n<p style="margin:12px 0 0;${small}">${escapeHtml(ORIGIN_NOTICE)}</p>` : ""
  }
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}
