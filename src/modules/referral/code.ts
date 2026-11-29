import { randomInt } from "node:crypto";

// Code de parrainage (R-104, D-128) : 6 caractères tirés au hasard (générateur cryptographique), sans les caractères qui
// se confondent à l'oral ou à l'écrit (I, O, 0, 1) : 32 signes, soit plus d'un milliard de codes. L'unicité est garantie
// par la base (index unique) : un tirage déjà pris est simplement retiré.

export const REFERRAL_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const REFERRAL_CODE_LENGTH = 6;
const PATTERN = /^[A-HJ-NP-Z2-9]{6}$/;

export function generateReferralCode(random: (max: number) => number = randomInt): string {
  let code = "";
  for (let i = 0; i < REFERRAL_CODE_LENGTH; i++) code += REFERRAL_ALPHABET[random(REFERRAL_ALPHABET.length)];
  return code;
}

/** Ce que le client a tapé, remis en forme (majuscules, sans espaces ni tirets) ; null si ce ne peut pas être un code. */
export function normalizeReferralCode(raw: string): string | null {
  const code = raw.toUpperCase().replace(/[\s-]/g, "");
  return PATTERN.test(code) ? code : null;
}
