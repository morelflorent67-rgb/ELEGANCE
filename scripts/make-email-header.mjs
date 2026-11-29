// En-tête des emails (lot 31, D-129 : emails vert et or, comme le site et l'app). Une bande du fond du site
// (`public/fond/fond-paysage.webp`), voilée pour la lecture, avec le logo ivoire (« ELEGANCE STRASBOURG »), puis un filet
// or en bas. 1200 × 240 (affichée en 600 × 120, nette sur écran Retina), PNG sans transparence (Outlook).
// Outil ponctuel, lancé depuis la racine du dépôt : node scripts/make-email-header.mjs
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const sharp = require("../node_modules/.pnpm/sharp@0.35.5_@types+node@20.19.43/node_modules/sharp");

const W = 1200;
const H = 240;

// Bande du fond : le tiers bas du paysage, où passent les reflets or et vert.
const band = await sharp("public/fond/fond-paysage.webp")
  .extract({ left: 0, top: 860, width: 2560, height: 512 })
  .resize(W, H)
  .toBuffer();

const logo = await sharp("public/logo/elegance-logo-ivoire.svg", { density: 900 }).resize({ width: 470 }).png().toBuffer();
const logoMeta = await sharp(logo).metadata();
const logoTop = Math.round((H - logoMeta.height) / 2);

const overlay = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs>
    <radialGradient id="veil" cx="50%" cy="50%" r="60%">
      <stop offset="0" stop-color="#01180f" stop-opacity="0.78"/>
      <stop offset="1" stop-color="#01180f" stop-opacity="0.45"/>
    </radialGradient>
    <linearGradient id="rule" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="#e3b25c" stop-opacity="0"/>
      <stop offset="0.5" stop-color="#fee3a6"/>
      <stop offset="1" stop-color="#e3b25c" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#veil)"/>
  <rect x="0" y="${H - 3}" width="${W}" height="3" fill="url(#rule)"/>
</svg>`);

await sharp(band)
  .composite([
    { input: overlay, top: 0, left: 0 },
    { input: logo, top: logoTop, left: Math.round((W - logoMeta.width) / 2) },
  ])
  .flatten({ background: "#01180f" })
  .removeAlpha()
  .png({ compressionLevel: 9 })
  .toFile("public/email/entete.png");

const meta = await sharp("public/email/entete.png").metadata();
console.log("public/email/entete.png", meta.width, "×", meta.height, meta.hasAlpha ? "ALPHA" : "sans alpha");
