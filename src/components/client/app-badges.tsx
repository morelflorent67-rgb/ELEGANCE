import { APP_LINKS } from "@/lib/app-links";

/**
 * Les deux boutons officiels des magasins (images d'Apple et de Google, à ne pas retoucher). L'image de Google a une
 * marge transparente d'origine : elle est donc posée plus grande et rognée par des marges négatives pour que les deux
 * boutons aient la même hauteur visible (44 px).
 */
export function AppBadges() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-3">
      <a href={APP_LINKS.appStore} className="flex min-h-11 items-center">
        {/* eslint-disable-next-line @next/next/no-img-element -- badge officiel, affiché tel quel */}
        <img src="/badges/app-store.svg" alt="Télécharger dans l’App Store" width={139} height={44} className="h-11 w-auto" />
      </a>
      <a href={APP_LINKS.googlePlay} className="flex min-h-11 items-center">
        {/* eslint-disable-next-line @next/next/no-img-element -- badge officiel, affiché tel quel */}
        <img src="/badges/google-play.png" alt="Disponible sur Google Play" width={147} height={57} className="-m-[6px] h-[57px] w-auto" />
      </a>
    </div>
  );
}

/** Bloc « L'application » de l'accueil, téléphone et ordinateur. */
export function AppSection() {
  return (
    <section
      id="application"
      aria-labelledby="application-titre"
      className="mx-auto flex max-w-[1200px] flex-col items-center gap-5 px-6 py-12 text-center lg:pb-24 lg:pt-0"
    >
      <h2 id="application-titre" className="font-display text-[30px] italic leading-tight lg:text-[44px]">
        L’application <span className="t-gold">Elegance</span>
      </h2>
      <p className="text-[13px] leading-normal text-ivory-soft lg:text-[16px]">
        Réservez et retrouvez vos rendez-vous depuis votre téléphone.
      </p>
      <AppBadges />
    </section>
  );
}
