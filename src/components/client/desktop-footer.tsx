import { SALON, salonAddressLine } from "@/lib/salon";
import { LegalLinks } from "./legal-links";

/**
 * Pied de page de la version ordinateur (lot 34, D-134) : visible dès 1024 px seulement. Les liens légaux sont ceux
 * du pied de téléphone ; l'adresse et le téléphone viennent de SALON.
 */
export function DesktopFooter() {
  return (
    <footer className="relative hidden border-t border-[rgb(var(--accent-rgb)_/_0.45)] bg-[#011109] lg:block">
      <div className="mx-auto grid max-w-[1200px] grid-cols-3 gap-12 px-12 py-14">
        <div className="flex flex-col gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element -- logo SVG, affiché tel quel */}
          <img
            src="/logo/elegance-logo-ivoire.svg"
            alt={SALON.name}
            width={170}
            height={32}
            className="h-auto w-[170px]"
          />
          <p className="font-display text-[22px] italic leading-snug text-ivory-soft">
            {SALON.tagline}
          </p>
        </div>
        <div className="flex flex-col gap-3 text-[14px] leading-relaxed text-ivory-soft">
          <span className="text-[11px] font-semibold uppercase tracking-[0.28em] text-gold">
            Contact
          </span>
          <span>{salonAddressLine}</span>
          <a href={SALON.phoneHref} className="text-ivory no-underline hover:underline">
            {SALON.phoneDisplay}
          </a>
        </div>
        <div className="flex flex-col gap-1">
          <span className="mb-2 text-[11px] font-semibold uppercase tracking-[0.28em] text-gold">
            Informations
          </span>
          <LegalLinks />
        </div>
      </div>
      <p className="border-t border-[rgb(239_233_221_/_0.08)] py-5 text-center text-[12px] text-stone-dark">
        © {SALON.name}
      </p>
    </footer>
  );
}
