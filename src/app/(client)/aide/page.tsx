import type { Metadata } from "next";
import { ClientHeader, LegalLinks } from "@/components/client/legal-links";
import { DesktopFooter } from "@/components/client/desktop-footer";
import { getVitrine } from "@/modules/vitrine/cache";
import { helpSections } from "@/modules/vitrine/help";

export const metadata: Metadata = {
  title: "Aide et assistance",
  description:
    "Réserver, modifier, annuler, notifications, suppression du compte : l'aide d'Elegance Strasbourg.",
  alternates: { canonical: "/aide" },
};

export default async function Page() {
  const { rules } = await getVitrine();
  const sections = helpSections(rules);
  return (
    <>
      <ClientHeader title="Aide" />
      <main
        data-wide
        className="w-full lg:mx-auto lg:grid lg:max-w-[1040px] lg:grid-cols-[240px_minmax(0,720px)] lg:gap-x-16 lg:px-12 lg:pb-24 lg:pt-[120px]"
      >
        <section className="flex flex-col gap-3 px-6 pb-6 pt-4 lg:col-span-2 lg:px-0 lg:pb-10">
          <h1 className="font-display text-[40px] leading-[1.05] lg:text-[60px]">
            Aide et assistance
          </h1>
          <div className="led-line is-visible opacity-60" aria-hidden="true" />
        </section>
        <nav
          aria-label="Sommaire"
          className="hidden flex-col border-y border-line-subtle py-[18px] lg:sticky lg:top-28 lg:flex lg:self-start"
        >
          <span className="pb-1.5 text-[10px] font-semibold uppercase tracking-[0.28em] text-stone">
            Sommaire
          </span>
          {sections.map((section) => (
            <a
              key={section.id}
              href={`#${section.id}`}
              className="flex min-h-11 items-center text-[15px] hover:text-ivory-soft"
            >
              {section.title}
            </a>
          ))}
        </nav>
        <article className="flex flex-col gap-9 px-6 pb-12 pt-2 lg:px-0 lg:pt-0">
          {sections.map((section) => (
            <section key={section.id} id={section.id} className="flex scroll-mt-4 flex-col gap-3">
              <h2 className="font-display text-[26px] leading-tight lg:text-[34px]">
                {section.title}
              </h2>
              <p className="whitespace-pre-line text-[15px] leading-[1.7] text-ivory-soft">
                {section.body}
              </p>
            </section>
          ))}
        </article>
      </main>
      <footer className="flex flex-wrap justify-center gap-x-[18px] border-t border-[rgb(239_233_221_/_0.08)] px-6 pb-10 pt-6 lg:hidden">
        <LegalLinks />
      </footer>
      <DesktopFooter />
    </>
  );
}
