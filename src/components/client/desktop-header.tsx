"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { AgendaIcon } from "./ui";

/**
 * En-tête de la version ordinateur (lot 34, D-134) : visible dès 1024 px seulement, jamais sur téléphone.
 * Transparent en haut de page, puis fond vert sombre translucide avec un liseré or fin une fois la page défilée.
 * Sur l'accueil, les liens d'ancre mènent aux sections ; ailleurs, ils reviennent à l'accueil.
 */
export function DesktopHeader() {
  return (
    <Suspense fallback={<HeaderView home={false} />}>
      <HeaderByPath />
    </Suspense>
  );
}

function HeaderByPath() {
  return <HeaderView home={usePathname() === "/"} />;
}

function HeaderView({ home }: { home: boolean }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const link =
    "flex min-h-11 items-center text-[11px] font-medium uppercase tracking-[0.28em] text-ivory-soft no-underline transition-colors hover:text-ivory";
  return (
    <header
      data-scrolled={scrolled}
      className="desktop-header fixed inset-x-0 top-0 z-30 hidden h-[76px] lg:block"
    >
      <div className="mx-auto flex h-full max-w-[1200px] items-center justify-between px-12">
        <Link
          href="/"
          aria-label="Elegance Strasbourg, accueil"
          className="flex min-h-11 items-center"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- logo SVG, affiché tel quel */}
          <img
            src="/logo/elegance-logo-ivoire.svg"
            alt=""
            width={150}
            height={29}
            className="h-auto w-[150px]"
          />
        </Link>
        <nav aria-label="Principale" className="flex items-center gap-10">
          <Link href={home ? "#horaires" : "/#horaires"} className={link}>
            Horaires
          </Link>
          <Link href={home ? "#acces" : "/#acces"} className={link}>
            Accès
          </Link>
        </nav>
        <div className="flex items-center gap-7">
          <Link href="/compte/rendez-vous" className={`${link} gap-3`}>
            <AgendaIcon />
            Mes rendez-vous
          </Link>
          <Link
            href="/reservation"
            data-testid="desktop-reserve"
            className="flex h-11 items-center rounded-[10px] bg-[image:var(--gold-grad)] px-7 pl-[calc(1.75rem+0.28em)] text-[12px] font-bold uppercase tracking-[0.28em] text-[#0b0a09] shadow-[0_0_18px_rgb(var(--accent-rgb)_/_0.35)]"
          >
            Réserver
          </Link>
        </div>
      </div>
    </header>
  );
}
