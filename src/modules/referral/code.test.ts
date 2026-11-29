import { describe, expect, it } from "vitest";
import { REFERRAL_ALPHABET, generateReferralCode, normalizeReferralCode } from "./code";

// R-104 : le code de parrainage.
describe("code de parrainage", () => {
  it("6 caractères de l'alphabet, sans I, O, 0 ni 1", () => {
    expect(REFERRAL_ALPHABET).toHaveLength(32);
    expect(REFERRAL_ALPHABET).not.toMatch(/[IO01]/);
    for (let i = 0; i < 200; i++) expect(generateReferralCode()).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
  });

  it("tire chaque caractère au hasard (générateur fourni)", () => {
    let n = 0;
    expect(generateReferralCode(() => n++)).toBe("ABCDEF");
  });

  it("remet en forme ce que tape le client, et refuse ce qui ne peut pas être un code", () => {
    expect(normalizeReferralCode(" ab3-k9z ")).toBe("AB3K9Z");
    expect(normalizeReferralCode("ab c2 34")).toBe("ABC234");
    expect(normalizeReferralCode("ABC")).toBeNull();
    expect(normalizeReferralCode("ABCDE0")).toBeNull();
    expect(normalizeReferralCode("ABCDEFG")).toBeNull();
  });
});
