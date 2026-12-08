import type { Metadata } from "next";
import Link from "next/link";
import { Access } from "@/components/client/access";
import { AppSection } from "@/components/client/app-badges";
import { ReviewsBadge } from "@/components/client/reviews-badge";
import { HoursLive } from "@/components/client/hours-live";
import { BookingBarWatcher, OpeningController } from "@/components/client/in-view";
import { AgendaIcon, ArrowRight, Mark, PhoneIcon } from "@/components/client/ui";
import { DesktopFooter } from "@/components/client/desktop-footer";
import { LegalLinks } from "@/components/client/legal-links";
import { siteUrl } from "@/lib/env";
import { skipOpeningIfPlayed } from "@/lib/motion";
import { SALON } from "@/lib/salon";
import { getVitrine } from "@/modules/vitrine/cache";
import { jsonLdScript, salonJsonLd } from "@/modules/vitrine/seo";

export const metadata: Metadata = {
  title: { absolute: "Elegance Strasbourg · Barbier sur rendez-vous à Schiltigheim" },
  description:
    "Salon de coiffure homme et barbe à Schiltigheim, près de Strasbourg : coupe, taille de barbe, soin du visage. Sur rendez-vous, réservation en ligne.",
  alternates: { canonical: "/" },
};

const beam =
  "o-beam h-px w-[300px] bg-[linear-gradient(90deg,rgb(227_178_92_/_0),#fee3a6_50%,rgb(227_178_92_/_0))] shadow-[0_0_10px_1px_rgb(var(--accent-rgb)_/_0.55)]";

// La page client (D-72, D-94) : l'arrivée, les horaires et l'accès, puis les liens légaux. Tout ce qui cite les
// horaires et les fermetures vient de la base (getVitrine, en cache).
export default async function HomePage() {
  const data = await getVitrine();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(salonJsonLd(data, siteUrl())) }}
      />
      <main data-wide data-home>
        <Arrival />
        <div className="home-rest">
          <div className="mx-auto lg:grid lg:max-w-[1200px] lg:grid-cols-2 lg:gap-12 lg:px-12 lg:pt-20">
            <div className="lg-card lg:flex lg:items-center lg:justify-center">
              <ReviewsBadge count={data.reviewCount} />
            </div>
            {data.loyaltyPitch ? (
              <p
                data-testid="loyalty-pitch"
                className="px-6 pb-2 pt-7 text-center text-[11px] font-semibold uppercase tracking-[0.24em] text-ivory-soft lg-card lg:flex lg:items-center lg:justify-center lg:p-8 lg:text-[12px] lg:tracking-[0.26em]"
              >
                Carte de fidélité · {data.loyaltyPitch}
              </p>
            ) : null}
          </div>
          <div className="mx-auto lg:grid lg:max-w-[1200px] lg:grid-cols-12 lg:items-start lg:gap-12 lg:px-12 lg:py-24">
            <div id="horaires" className="lg-card lg:col-span-5">
              <HoursLive week={data.week} closures={data.closures} />
            </div>
            <div id="acces" className="lg:col-span-7">
              <Access />
            </div>
          </div>
          <AppSection />
        </div>
      </main>
      <footer className="flex bg-ink flex-wrap lg:hidden justify-center gap-x-[18px] border-t border-[rgb(239_233_221_/_0.08)] px-6 pb-[120px] pt-6">
        <LegalLinks />
      </footer>
      <DesktopFooter />
      <BookingBar />
    </>
  );
}

/**
 * L'arrivée : le logo s'allume comme un néon entre deux faisceaux, puis le titre et les boutons montent.
 * Téléphone : positions calées sur 844 px de haut. Dès 1024 px (lot 34, D-134) : deux colonnes en flux normal,
 * texte à gauche, logo néon à droite ; les classes `o-*` (l'ouverture) sont les mêmes.
 */
function Arrival() {
  return (
    <section
      aria-label={SALON.name}
      className="relative h-[844px] overflow-hidden lg:flex lg:h-auto lg:min-h-dvh lg:items-center lg:pb-20 lg:pt-[76px]"
    >
      <script dangerouslySetInnerHTML={{ __html: skipOpeningIfPlayed }} />
      <OpeningController />
      <header className="o-head absolute left-6 right-3.5 top-[18px] flex h-11 items-center justify-between lg:hidden">
        <span className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.3em] text-ivory-soft">
          <Mark />
          Elegance
        </span>
        <Link
          href="/compte/rendez-vous"
          aria-label="Mes rendez-vous"
          className="flex h-11 w-11 items-center justify-end"
        >
          <AgendaIcon />
        </Link>
      </header>

      <div className="contents lg:mx-auto lg:grid lg:w-full lg:max-w-[1200px] lg:grid-cols-12 lg:items-center lg:gap-x-12 lg:px-12">
        {/* Le logo néon (colonne de droite dès 1024 px, agrandi) */}
        <div className="contents lg:relative lg:order-2 lg:col-span-5 lg:block lg:h-[170px] lg:scale-[1.4]">
          <div
            aria-hidden="true"
            className="o-glow absolute left-1/2 top-[118px] h-[120px] w-[320px] -ml-[160px] lg:top-[10px]"
            style={{
              background:
                "radial-gradient(ellipse 160px 60px at center, rgb(239 233 221 / 0.16), rgb(239 233 221 / 0) 100%)",
            }}
          />
          <div className="o-mask absolute left-1/2 top-[140px] -ml-[135px] flex h-[76px] w-[270px] items-center justify-center lg:top-[32px]">
            {/* eslint-disable-next-line @next/next/no-img-element -- logo SVG, affiché tel quel */}
            <img
              src="/logo/elegance-logo-ivoire.svg"
              alt={SALON.name}
              width={252}
              height={48}
              className="o-neon block h-auto w-[252px] drop-shadow-[0_0_10px_rgb(239_233_221_/_0.35)]"
            />
          </div>
          <div
            aria-hidden="true"
            className="o-rule-top absolute left-1/2 top-[144px] -ml-[150px] h-px w-[300px] lg:top-[36px]"
          >
            <div className={beam} />
          </div>
          <div
            aria-hidden="true"
            className="o-rule-bottom absolute left-1/2 top-[212px] -ml-[150px] h-px w-[300px] lg:top-[104px]"
          >
            <div className={beam} />
          </div>
        </div>

        {/* Le texte, les boutons et les mentions (colonne de gauche dès 1024 px) */}
        <div className="contents lg:order-1 lg:col-span-7 lg:flex lg:flex-col lg:items-start lg:gap-10">
          <div className="absolute inset-x-6 top-[278px] flex flex-col items-center gap-4 text-center lg:static lg:flex-col-reverse lg:items-start lg:gap-7 lg:text-left">
            <h1 className="no-rule flex flex-col items-center font-display text-[46px] leading-[1.04] tracking-[-0.01em] lg:items-start lg:text-[72px] lg:leading-[1] xl:text-[92px]">
              <span className="block overflow-hidden pb-1">
                <span className="o-l1 block">L&rsquo;art de sublimer</span>
              </span>
              <span className="block overflow-hidden pb-1">
                <span className="o-l2 t-gold block">votre style.</span>
              </span>
            </h1>
            <p className="o-sub text-[13px] leading-normal text-ivory-soft lg:text-[12px] lg:font-medium lg:uppercase lg:tracking-[0.3em]">
              Coiffure homme et barbe · {SALON.city}
            </p>
          </div>

          <div className="absolute inset-x-6 top-[452px] flex flex-col gap-3 lg:static lg:flex-row lg:gap-4">
            <Link
              id="arrivee-reserver"
              href="/reservation"
              className="o-b1 flex h-[58px] items-center justify-center gap-4 rounded-[10px] bg-[image:var(--gold-grad)] pl-[0.3em] text-[13px] font-bold uppercase tracking-[0.3em] text-[#0b0a09] shadow-[0_0_22px_rgb(var(--accent-rgb)_/_0.4),inset_0_1px_0_rgb(255_255_255_/_0.45)] lg:px-12"
            >
              Réserver
              <ArrowRight color="#0b0a09" />
            </Link>
            <a
              href={SALON.phoneHref}
              className="o-b2 flex h-[54px] items-center justify-center gap-3 rounded-[10px] border border-[var(--gold-edge)] bg-[rgb(1_24_15_/_0.55)] text-[12px] font-medium uppercase tracking-[0.28em] lg:h-[58px] lg:px-10"
            >
              <PhoneIcon />
              Contacter
            </a>
          </div>

          <div className="absolute inset-x-6 top-[730px] grid grid-cols-3 gap-2 text-center text-[10px] font-medium uppercase leading-[1.7] tracking-[0.22em] text-ivory-soft lg:static lg:flex lg:gap-0 lg:text-left lg:text-[11px] lg:tracking-[0.24em] lg:[&>span]:border-l lg:[&>span]:border-[rgb(var(--accent-rgb)_/_0.45)] lg:[&>span]:px-6 lg:[&>span:first-child]:border-l-0 lg:[&>span:first-child]:pl-0">
            {[
              ["Coupe", "homme"],
              ["Taille", "de barbe"],
              ["Sur", "rendez-vous"],
            ].map(([a, b], i) => (
              <span key={a} className="o-f" style={{ animationDelay: `${1000 + i * 60}ms` }}>
                {a} <br className="lg:hidden" />
                {b}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div
        aria-hidden="true"
        className="o-cue absolute left-1/2 top-[610px] h-[52px] w-px overflow-hidden bg-[rgb(239_233_221_/_0.14)] lg:bottom-6 lg:top-auto"
      >
        <div className="o-cue-dot h-3.5 w-px bg-led" />
      </div>
    </section>
  );
}

/** « Réserver + Appeler », fixée en bas une fois le bouton de l'arrivée sorti de l'écran. */
function BookingBar() {
  return (
    <>
      <div
        id="barre-reserver"
        data-show="false"
        className="c-bar fixed lg:hidden bottom-0 left-1/2 z-20 flex w-full max-w-[430px] -translate-x-1/2 gap-2.5 border-t border-[rgb(239_233_221_/_0.1)] bg-bar px-6 pb-[18px] pt-3"
      >
        <Link
          href="/reservation"
          tabIndex={-1}
          className="flex h-14 flex-1 items-center justify-center gap-3.5 rounded-[10px] bg-[image:var(--gold-grad)] text-[13px] font-bold uppercase tracking-[0.28em] text-[#0b0a09] shadow-[0_0_18px_rgb(var(--accent-rgb)_/_0.35)]"
        >
          Réserver
          <ArrowRight color="#0b0a09" />
        </Link>
        <a
          href={SALON.phoneHref}
          tabIndex={-1}
          aria-label="Contacter le salon"
          className="flex h-14 w-14 items-center justify-center rounded-[10px] border border-[var(--gold-edge)] bg-[rgb(1_24_15_/_0.55)]"
        >
          <PhoneIcon size={18} />
        </a>
      </div>
      <BookingBarWatcher targetId="arrivee-reserver" barId="barre-reserver" />
    </>
  );
}
