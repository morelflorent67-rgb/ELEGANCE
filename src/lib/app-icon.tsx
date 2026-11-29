import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// D-127 (lot 30) : l'icône du site est celle de l'app iPhone, le « E » ivoire sur facettes noires, vertes et dorées
// (`public/icone-app.png`, 512 × 512, fabriquée par `mobile/scripts/make-icons.mjs`), redimensionnée à la demande.
const SOURCE = join(process.cwd(), "public", "icone-app.png");

export async function appIcon(size: number) {
  const data = `data:image/png;base64,${(await readFile(SOURCE)).toString("base64")}`;
  return new ImageResponse(
    // eslint-disable-next-line @next/next/no-img-element -- rendu d'image côté serveur (next/og), pas une page
    <img src={data} width={size} height={size} alt="" />,
    { width: size, height: size },
  );
}
