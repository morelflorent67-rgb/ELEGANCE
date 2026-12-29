// Images des emails (lot 38, D-143) : le logo vert sur papier ivoire et deux vraies photos du salon, dans public/email.
// Fond plein (pas de transparence) : une messagerie en mode sombre garde le logo lisible.
// Outil ponctuel, lancé depuis la racine du dépôt : node scripts/make-email-images.mjs
// `public/email/entete.png` et `logo.png` restent en place : des emails déjà envoyés les affichent.
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const sharp = require("../node_modules/.pnpm/sharp@0.35.5_@types+node@20.19.43/node_modules/sharp");

const PAPER = "#f5f2ea";
const INK = "#10261c";

const svg = (await readFile("public/logo/elegance-logo-noir.svg", "utf8")).replaceAll("#0b0a09", INK);
await sharp(Buffer.from(svg), { density: 600 })
  .resize({ width: 704, height: 144, fit: "contain", position: "left", background: PAPER })
  .flatten({ background: PAPER })
  .png({ compressionLevel: 9, palette: true })
  .toFile("public/email/logo-vert.png");

const photo = async (source, crop, out) => {
  await sharp(source)
    .extract(crop)
    .resize(1200, 560)
    .modulate({ saturation: 0.82 })
    .jpeg({ quality: 80, mozjpeg: true })
    .toFile(`public/email/${out}`);
  const { size } = await sharp(`public/email/${out}`).metadata();
  console.log(out, size ?? "");
};

const { width: w1 } = await sharp("assets/photos/originaux/salon-postes.png").metadata();
await photo(
  "assets/photos/originaux/salon-postes.png",
  { left: 0, top: Math.round(w1 * 0.03), width: w1, height: Math.round((w1 * 560) / 1200) },
  "salon.jpg",
);
const { width: w2, height: h2 } = await sharp("assets/photos/originaux/salon-fauteuil.png").metadata();
const cropWidth = Math.round(w2 * 0.72);
const cropHeight = Math.round((cropWidth * 560) / 1200);
await photo(
  "assets/photos/originaux/salon-fauteuil.png",
  { left: 0, top: h2 - cropHeight, width: cropWidth, height: cropHeight },
  "fauteuil.jpg",
);
