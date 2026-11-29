"use client";

import { Suspense } from "react";
import { usePathname } from "next/navigation";

/**
 * Fond du côté client (lot 30, D-127) : l'image fixe vert et or, la même sur toutes les pages, sans aucun mouvement
 * (version paysage sur écran large, voir client.css). Hors accueil, un voile léger garde la lecture nette.
 * Décoratif : `aria-hidden`, derrière tout, sans effet sur le contenu.
 */
export function ClientBackdrop() {
  return (
    <Suspense fallback={<Backdrop veil={false} />}>
      <BackdropByPath />
    </Suspense>
  );
}

function BackdropByPath() {
  return <Backdrop veil={usePathname() !== "/"} />;
}

function Backdrop({ veil }: { veil: boolean }) {
  return (
    <div
      aria-hidden="true"
      data-veil={veil}
      className="client-backdrop pointer-events-none fixed inset-0 -z-0"
    />
  );
}
