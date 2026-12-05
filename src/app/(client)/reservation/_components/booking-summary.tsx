"use client";

import { useSyncExternalStore } from "react";
import { formatDuration, formatPrice } from "@/lib/format";
import type { PickedSlot } from "./date-step";

const QUERY = "(min-width: 1024px)";
const subscribeDesktop = (onChange: () => void) => {
  const list = window.matchMedia(QUERY);
  list.addEventListener("change", onChange);
  return () => list.removeEventListener("change", onChange);
};
const isDesktop = () => window.matchMedia(QUERY).matches;

/**
 * Récapitulatif « Votre rendez-vous » de la version ordinateur (lot 34, D-134) : il ne fait que montrer ce que
 * BookingFlow sait déjà (prestations et prix de la carte chargée, coiffeur, créneau). Aucun calcul nouveau.
 */
export function BookingSummary({
  services,
  priceCents,
  durationMin,
  staffLabel,
  staffChosen,
  slot,
}: {
  services: { id: string; name: string; priceCents: number }[];
  priceCents: number;
  durationMin: number;
  staffLabel: string;
  /** Vrai dès que l'étape « Coiffeur » a été passée. */
  staffChosen: boolean;
  slot: PickedSlot | null;
}) {
  // Rendu seulement dès 1024 px : sur téléphone, le récapitulatif n'existe pas dans la page (ni pour les tests).
  const desktop = useSyncExternalStore(subscribeDesktop, isDesktop, () => false);
  if (!desktop) return null;
  const label = "text-[10px] font-semibold uppercase tracking-[0.24em] text-stone";
  return (
    <aside
      aria-label="Votre rendez-vous"
      className="lg-card sticky top-0 hidden w-[300px] shrink-0 self-start p-6 xl:w-[340px] xl:p-7 lg:block"
    >
      <h2 className="font-display text-[28px] italic leading-none">Votre rendez-vous</h2>
      <dl className="mt-6 flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <dt className={label}>Prestation</dt>
          <dd>
            {services.length ? (
              <div className="flex flex-col gap-1.5 text-[14px] text-ivory">
                {services.map((s) => (
                  <div key={s.id} className="flex justify-between gap-3">
                    <span>{s.name}</span>
                    <span className="tabular-nums text-ivory-soft">
                      {formatPrice(s.priceCents)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <span className="text-[14px] text-stone-dark">À choisir</span>
            )}
          </dd>
        </div>
        <div className="flex flex-col gap-2">
          <dt className={label}>Coiffeur</dt>
          <dd className={`text-[14px] ${staffChosen ? "text-ivory" : "text-stone-dark"}`}>
            {staffChosen ? staffLabel : "À choisir"}
          </dd>
        </div>
        <div className="flex flex-col gap-2">
          <dt className={label}>Date et heure</dt>
          <dd className={`text-[14px] ${slot ? "text-ivory" : "text-stone-dark"}`}>
            {slot ? `${slot.dayLabel} · ${slot.time}` : "À choisir"}
          </dd>
        </div>
      </dl>
      {services.length ? (
        <div className="mt-6 flex items-baseline justify-between border-t border-[rgb(239_233_221_/_0.14)] pt-5">
          <span className="text-[12px] tabular-nums text-stone">{formatDuration(durationMin)}</span>
          <span className="font-display text-[30px] leading-none tabular-nums">
            {formatPrice(priceCents)}
          </span>
        </div>
      ) : null}
    </aside>
  );
}
