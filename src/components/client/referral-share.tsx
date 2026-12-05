"use client";

import { useState } from "react";

/**
 * Parrainage (R-104) : le code du client et un bouton pour le partager (feuille de partage du téléphone, sinon copie
 * du lien). Le lien ouvre l'inscription avec le code déjà rempli.
 */
export function ReferralShare({ code, points }: { code: string; points: number }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = `${window.location.origin}/inscription?parrain=${code}`;
    const text = `Je te recommande Elegance Strasbourg. Crée ton compte avec mon code ${code} : on reçoit chacun ${points} points de fidélité à ta première visite.`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "Elegance Strasbourg", text, url });
        return;
      } catch {
        // Partage refusé ou fermé : on n'insiste pas.
        return;
      }
    }
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div
      className="flex flex-col gap-2.5 border-t border-[rgb(239_233_221_/_0.1)] pt-3.5"
      aria-label="Parrainage"
    >
      <span className="text-[10px] font-semibold uppercase tracking-[0.24em] text-stone">
        Parrainage
      </span>
      <p className="text-[14px] leading-normal text-ivory-soft">
        Offrez {points} points à un proche : il les reçoit, vous aussi, dès sa première visite.
      </p>
      <div className="flex items-center justify-between gap-3">
        <span
          className="font-display text-[26px] italic tracking-[0.18em] text-gold"
          aria-label={`Votre code : ${code.split("").join(" ")}`}
        >
          {code}
        </span>
        <button
          type="button"
          onClick={share}
          className="min-h-11 rounded-full border border-[rgb(var(--accent-rgb)_/_0.6)] px-4 text-[12px] font-semibold uppercase tracking-[0.16em] text-ivory"
        >
          {copied ? "Lien copié" : "Partager"}
        </button>
      </div>
    </div>
  );
}
