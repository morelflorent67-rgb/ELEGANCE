// Images de l'app et du site (lot 30, D-127 : direction artistique vert et or).
// L'icône est le logo fourni par le client (lot 31) : docs/logo-app/icone.svg, version carrée à fond perdu de
// docs/logo-app/elegance-logo-client.svg, rendue en 1024 × 1024 SANS canal alpha (Apple refuse la transparence) ; le lancement montre le « E » du logo (trois barres ivoire) sur le vert du fond.
// Les fonds viennent de docs/refonte-essai/fond-*.png (scripts de fabrication : docs/refonte-essai/scripts/).
// Outil ponctuel, lancé depuis la racine du dépôt (utilise sharp, déjà installé pour Next) :
//   node mobile/scripts/make-icons.mjs
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";

const require = createRequire(import.meta.url);
const sharp = require("../../node_modules/.pnpm/sharp@0.35.5_@types+node@20.19.43/node_modules/sharp");

const GREEN = "#012317";
const IVORY = "#f4f8fa";
const TRIAL = "docs/refonte-essai";
const ICON = () => sharp("docs/logo-app/icone.svg", { density: 300 });

/** Le E sur un carré `size`, la lettre occupant `ratio` de la largeur. */
function svg(size, ratio) {
  const width = Math.round(size * ratio);
  const bar = width / 5;
  const x = (size - width) / 2;
  const y = (size - width) / 2;
  const bars = [0, 2, 4]
    .map((i) => `<rect x="${x}" y="${y + i * bar}" width="${width}" height="${bar}" rx="${bar * 0.05}" fill="${IVORY}"/>`)
    .join("");
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" fill="${GREEN}"/>${bars}</svg>`,
  );
}

mkdirSync("mobile/assets", { recursive: true });
// Icône : jamais de canal alpha (removeAlpha), fond plein.
await ICON().resize(1024, 1024).flatten({ background: "#000000" }).removeAlpha().png().toFile("mobile/assets/icon.png");
// Lancement : le E seul, sur le vert du fond.
await sharp(svg(1024, 0.3)).flatten({ background: GREEN }).removeAlpha().png().toFile("mobile/assets/splash-icon.png");
// Logo ivoire de l'accueil (le SVG du site, en PNG transparent : l'app n'embarque pas de lecteur SVG).
await sharp("public/logo/elegance-logo-ivoire.svg", { density: 600 }).resize({ width: 900 }).png().toFile("mobile/assets/logo-ivoire.png");
// Fond de l'app : le portrait de l'essai.
await sharp(`${TRIAL}/fond-portrait.png`).webp({ quality: 85 }).toFile("mobile/assets/fond.webp");
// Fonds du site : portrait réduit (colonne de 430 px, écrans hauts), paysage (écrans larges).
await sharp(`${TRIAL}/fond-portrait.png`).resize({ width: 1080 }).webp({ quality: 85 }).toFile("public/fond/fond-portrait.webp");
await sharp(`${TRIAL}/fond-paysage.png`).webp({ quality: 85 }).toFile("public/fond/fond-paysage.webp");
// Android (lot 32) : petite icône des notifications, le E seul en blanc sur transparent (Android n'en garde que la forme).
const E_WHITE = (size, ratio) => {
  const width = Math.round(size * ratio);
  const bar = width / 5;
  const x = (size - width) / 2;
  const bars = [0, 2, 4].map((i) => `<rect x="${x}" y="${x + i * bar}" width="${width}" height="${bar}" fill="#ffffff"/>`).join("");
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">${bars}</svg>`);
};
await sharp(E_WHITE(96, 0.62)).png().toFile("mobile/assets/notification-icon.png");
// Fiche Google Play : icône 512 × 512 et bannière 1024 × 500 (le fond paysage du site, le logo ivoire au centre).
mkdirSync("docs/google-play", { recursive: true });
await ICON().resize(512, 512).removeAlpha().png().toFile("docs/google-play/icone-512.png");
const logo = await sharp("public/logo/elegance-logo-ivoire.svg", { density: 600 }).resize({ width: 520 }).png().toBuffer();
await sharp(`${TRIAL}/fond-paysage.png`)
  .resize(1024, 500, { fit: "cover" })
  .composite([
    { input: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="500"><rect width="1024" height="500" fill="#012317" fill-opacity="0.45"/></svg>') },
    { input: logo, gravity: "center" },
  ])
  .removeAlpha()
  .png()
  .toFile("docs/google-play/banniere-1024x500.png");
// Icône du site (manifeste, écran d'accueil) : la même que l'app.
await ICON().resize(512, 512).removeAlpha().png().toFile("public/icone-app.png");
for (const file of ["mobile/assets/icon.png", "mobile/assets/fond.webp", "public/fond/fond-portrait.webp", "public/fond/fond-paysage.webp", "public/icone-app.png"]) {
  const meta = await sharp(file).metadata();
  console.log(file, meta.width, "×", meta.height, meta.hasAlpha ? "ALPHA" : "sans alpha");
}
