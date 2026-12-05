import { ClientBackdrop } from "@/components/client/backdrop";
import { DesktopHeader } from "@/components/client/desktop-header";
import "./client.css";

// Gabarit de l'interface client (D-72, lot 12) : la page tient dans une colonne (jusqu'à 1023 px ; dès 1024 px, une page qui pose `data-wide` prend toute la largeur, lot 34, D-134) de la largeur d'un téléphone. Sur
// téléphone elle occupe tout l'écran ; sur tablette et ordinateur, elle est centrée. Derrière (lot 30, D-127) : le
// fond fixe vert et or. La colonne est transparente : les sections qui ont besoin d'un fond opaque le posent elles-mêmes.
export default function ClientLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="client min-h-dvh font-normal">
      <ClientBackdrop />
      <DesktopHeader />
      <div className="client-col relative mx-auto min-h-dvh w-full max-w-[430px] sm:border-x sm:border-line-subtle">
        {children}
      </div>
    </div>
  );
}
