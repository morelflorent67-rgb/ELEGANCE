import { SALON, salonAddressLine, salonMapsUrl } from "@/lib/salon";

// Gabarit commun des emails (lot 38, D-143) : les couleurs de l'app (vert profond, or, ivoire) en aplats francs. L'or ne
// sert qu'à une chose par email, le « ticket » : le rendez-vous et son bouton. Pas de photo, de feuillage, de dégradé,
// de cadre fin ni de petites capitales espacées (demande du client).
// Tableaux HTML (les messageries ignorent flex et grid), 600 px. Les polices sont celles de l'appareil. Les couleurs sont
// répétées en attribut bgcolor pour Outlook.

export const COLORS = {
  /** Fond, le vert le plus profond de l'app (`ink`). */
  ground: "#01180f",
  /** Vert relevé de l'app (`graphite`) : le ticket éteint d'un rendez-vous annulé. */
  raised: "#053021",
  gold: "#e3b25c",
  /** Texte sur l'or. */
  onGold: "#01180f",
  onGoldSoft: "#3b3312",
  ivory: "#efe9dd",
  text: "#c9c3b7",
  muted: "#a8a297",
  line: "#1f3a2d",
} as const;

export const FONT =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Helvetica, Arial, sans-serif";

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

const anchor = (link: Link, color: string = COLORS.ivory) =>
  `<a href="${escapeHtml(link.href)}" style="color:${color};text-decoration:underline;text-decoration-color:${COLORS.gold};text-underline-offset:4px;">${escapeHtml(link.label)}</a>`;

/** Titre et phrase d'ouverture. */
export function opening(title: string, lead?: string): string {
  return `<h1 class="h1" style="margin:0;font-family:${FONT};font-size:40px;line-height:1.1;font-weight:700;letter-spacing:-0.03em;color:${COLORS.ivory};">${tidy(escapeHtml(title))}</h1>${
    lead
      ? `<p style="margin:14px 0 0;font-size:18px;line-height:1.5;color:${COLORS.text};">${tidy(escapeHtml(lead))}</p>`
      : ""
  }`;
}

/**
 * Le ticket : l'aplat or qui porte l'essentiel et l'action. `time` pour un créneau (l'heure en très grand), `title`
 * sinon. `off` : ticket éteint, texte barré, sans action (rendez-vous annulé).
 */
export function ticket(input: {
  head?: string;
  time?: string;
  title?: string;
  lines?: (string | null | undefined | false)[];
  /** Dates d'une série, dans le ticket. */
  rows?: { left: string; right: string }[];
  action?: Link;
  off?: boolean;
}): string {
  const { head, time, title, action, off } = input;
  const ground = off ? COLORS.raised : COLORS.gold;
  const strong = off ? COLORS.muted : COLORS.onGold;
  const soft = off ? COLORS.muted : COLORS.onGoldSoft;
  const mark = (html: string) => (off ? `<s>${html}</s>` : html);
  const parts = [
    head &&
      `<div style="font-size:20px;line-height:1.3;font-weight:700;color:${strong};">${mark(escapeHtml(head))}</div>`,
    time &&
      `<div class="time" style="margin:${head ? "14px" : "0"} 0 18px -5px;font-size:104px;line-height:0.86;font-weight:700;letter-spacing:-0.04em;color:${strong};">${mark(escapeHtml(time))}</div>`,
    title &&
      `<div style="font-size:28px;line-height:1.2;font-weight:700;letter-spacing:-0.02em;color:${strong};">${mark(escapeHtml(title))}</div>`,
    ...keptLines(input.lines ?? []).map(
      (line) =>
        `<div style="padding-top:4px;font-size:17px;line-height:1.45;color:${soft};">${mark(escapeHtml(line))}</div>`,
    ),
    input.rows &&
      `<div style="height:18px;line-height:18px;font-size:1px;">&nbsp;</div>${twoColumns(input.rows, off ? COLORS.line : "#c5974a", strong)}`,
    action &&
      `<table ${TABLE} style="margin-top:26px;"><tr><td align="center" bgcolor="${COLORS.onGold}" style="background:${COLORS.onGold};border-radius:10px;"><a href="${escapeHtml(action.href)}" style="display:block;padding:19px 12px;font-family:${FONT};font-size:17px;line-height:1.2;font-weight:700;text-decoration:none;color:${COLORS.ivory};">${escapeHtml(action.label)}</a></td></tr></table>`,
  ];
  return `<table ${TABLE} style="margin-top:32px;"><tr><td class="ticket" bgcolor="${ground}" style="background:${ground};border-radius:16px;padding:30px 32px 32px;font-family:${FONT};">${parts.filter(Boolean).join("\n")}</td></tr></table>`;
}

const keptLines = (lines: (string | null | undefined | false)[]) =>
  lines
    .filter((line): line is string => !!line)
    .map((line, index) => (index === 0 ? line.charAt(0).toUpperCase() + line.slice(1) : line));

/** Lignes à deux colonnes séparées par un filet : prestations et prix, dates d'une série. */
function twoColumns(
  lines: { left: string; right: string; strong?: boolean }[],
  rule: string,
  color: string,
): string {
  return `<table ${TABLE}>${lines
    .map((line, index) => {
      const cell = `padding:14px 0;${index === 0 ? "" : `border-top:1px solid ${rule};`}font-family:${FONT};font-size:17px;line-height:1.35;color:${color};${line.strong ? "font-weight:700;" : ""}`;
      return `<tr><td valign="top" style="${cell}">${escapeHtml(line.left)}</td><td valign="top" align="right" style="${cell}padding-left:16px;white-space:nowrap;">${escapeHtml(line.right)}</td></tr>`;
    })
    .join("")}</table>`;
}

/** Les prestations et leurs prix, sous le ticket. */
export const rows = (lines: { left: string; right: string; strong?: boolean }[]): string =>
  `<div style="height:18px;line-height:18px;font-size:1px;">&nbsp;</div>${twoColumns(lines, COLORS.line, COLORS.ivory)}`;

/** Précision sous les lignes : « Paiement sur place ». */
export function details(text: string): string {
  return `<p style="margin:0;padding:14px 0 0;border-top:1px solid ${COLORS.line};font-size:16px;line-height:1.55;color:${COLORS.muted};">${escapeHtml(text)}</p>`;
}

/** Bouton or, seul sur le fond vert : pour un email sans ticket or (annulation, mot de passe). */
export function button(link: Link): string {
  return `<table ${TABLE} style="margin-top:28px;"><tr><td align="center" bgcolor="${COLORS.gold}" style="background:${COLORS.gold};border-radius:10px;"><a href="${escapeHtml(link.href)}" style="display:block;padding:20px 12px;font-family:${FONT};font-size:17px;line-height:1.2;font-weight:700;text-decoration:none;color:${COLORS.onGold};">${escapeHtml(link.label)}</a></td></tr></table>`;
}

/** Les actions secondaires, en liens sous le bouton, un par ligne. */
export function links(list: Link[]): string {
  return `<p style="margin:18px 0 0;font-size:16px;line-height:2;color:${COLORS.muted};">${list
    .map((link) => anchor(link))
    .join("<br>")}</p>`;
}

/** Typographie : ni le numéro du salon, ni « : », « ? » ou « ! » ne se retrouvent coupés en début de ligne. */
const tidy = (html: string) =>
  html
    .replace(/ ([:?!])/g, "&nbsp;$1")
    .replaceAll(
      SALON.phoneDisplay,
      `<span style="white-space:nowrap;">${SALON.phoneDisplay}</span>`,
    );

/** Paragraphe courant. */
export function note(text: string): string {
  return `<p style="margin:28px 0 0;font-size:16px;line-height:1.6;color:${COLORS.text};">${tidy(escapeHtml(text))}</p>`;
}

/** Lien discret de désinscription. */
export function unsubscribe(link: Link): string {
  return `<p style="margin:32px 0 0;font-size:14px;line-height:1.5;">${anchor(link, COLORS.muted)}</p>`;
}

/** « Gérer mon rendez-vous », ou « Créer mon compte » pour une fiche sans compte (D-81). */
export function manageAction(recipient: Recipient, manageUrl: string): Link {
  return withoutAccount(recipient)
    ? { label: "Créer mon compte", href: recipient.signupUrl! }
    : { label: "Gérer mon rendez-vous", href: manageUrl };
}

// ------------------------------------------------------------------------------------------------ gabarit

export function layout(input: {
  title: string;
  preheader: string;
  logoUrl: string;
  bodyHtml: string;
  footerNote: string;
  /** D-78 : la mention d'origine de l'adresse, en pied d'email. */
  originNotice?: boolean;
}): string {
  const { title, preheader, logoUrl, bodyHtml, footerNote, originNotice } = input;
  const small = `font-size:14px;line-height:1.55;color:${COLORS.muted};`;
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark only">
<meta name="supported-color-schemes" content="dark only">
<title>${escapeHtml(title)}</title>
<style>
:root { color-scheme: dark only; supported-color-schemes: dark only; }
@media (max-width: 480px) {
  .pad { padding-left: 24px !important; padding-right: 24px !important; }
  .h1 { font-size: 34px !important; }
  .time { font-size: 88px !important; }
  .ticket { padding: 26px 24px 24px !important; }
}
</style>
</head>
<body style="margin:0;padding:0;background:${COLORS.ground};-webkit-text-size-adjust:100%;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${COLORS.ground};">${escapeHtml(preheader)}${"&#847;&zwnj;&nbsp;".repeat(60)}</div>
<table ${TABLE} bgcolor="${COLORS.ground}" style="background:${COLORS.ground};">
<tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" bgcolor="${COLORS.ground}" style="width:100%;max-width:600px;background:${COLORS.ground};text-align:left;">
<tr><td class="pad" style="padding:40px 40px 36px;line-height:0;"><img src="${escapeHtml(logoUrl)}" width="176" height="36" alt="${escapeHtml(SALON.name)}" style="display:block;width:176px;height:36px;border:0;font-family:${FONT};font-size:18px;font-weight:700;line-height:36px;color:${COLORS.ivory};"></td></tr>
<tr><td class="pad" style="padding:12px 40px 48px;font-family:${FONT};color:${COLORS.text};">
${bodyHtml}
</td></tr>
<tr><td class="pad" style="padding:0 40px 48px;font-family:${FONT};">
<p style="margin:0;padding-top:28px;border-top:1px solid ${COLORS.line};font-size:16px;line-height:1.65;color:${COLORS.text};"><strong style="color:${COLORS.ivory};">${escapeHtml(SALON.name)}</strong><br>${escapeHtml(salonAddressLine)}<br>${anchor({ label: "Itinéraire", href: salonMapsUrl })}<span style="color:#5d6b63;">&nbsp;&nbsp;·&nbsp; </span>${anchor({ label: SALON.phoneDisplay, href: SALON.phoneHref })}<span style="color:#5d6b63;">&nbsp;&nbsp;·&nbsp; </span>${anchor({ label: "Instagram", href: SALON.instagram })}</p>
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
