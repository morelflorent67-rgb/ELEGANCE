import type { Metadata } from "next";
import Link from "next/link";
import { AppBadges } from "@/components/client/app-badges";
import { storeRedirectScript } from "@/lib/app-links";
import { SALON } from "@/lib/salon";

export const metadata: Metadata = {
  title: "L’application",
  description: "Téléchargez l’application Elegance Strasbourg sur l’App Store ou Google Play.",
  alternates: { canonical: "/app" },
};

// La page du QR code du salon : le téléphone part vers son magasin ; ailleurs, les deux boutons.
export default function AppPage() {
  return (
    <main
      data-wide
      className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col items-center justify-center gap-6 px-6 py-12 text-center lg-card lg:mt-[120px] lg:min-h-0 lg:px-12"
    >
      <script dangerouslySetInnerHTML={{ __html: storeRedirectScript }} />
      {/* eslint-disable-next-line @next/next/no-img-element -- logo SVG */}
      <img src="/logo/elegance-logo-ivoire.svg" alt={SALON.name} width={200} height={38} className="w-[200px]" />
      <h1 className="font-display text-[34px] italic leading-tight">L’application</h1>
      <p className="text-[14px] leading-normal text-ivory-soft">Choisissez votre téléphone.</p>
      <AppBadges />
      <Link href="/" className="flex min-h-11 items-center text-[13px] text-ivory-soft underline underline-offset-4">
        Retour à l’accueil
      </Link>
    </main>
  );
}
