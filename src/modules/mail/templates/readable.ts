/** Aide des tests : le texte d'un email HTML tel que le client le lit (balises retirées, un saut de ligne = une espace). */
export const readable = (html: string): string =>
  html
    .replace(/<(style|title)[\s\S]*?<\/\1>/g, "")
    .replace(/<br>|<\/(td|p|h1|div|tr)>/g, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ");
