// Logo des emails (lot 38, D-143) : le logo ivoire sur le vert de l'app, 176 × 36 affiché, net sur écran Retina.
// Fond plein (pas de transparence) : lisible aussi quand une messagerie change les couleurs.
// Outil ponctuel, lancé depuis la racine du dépôt : node scripts/make-email-logo.mjs
// `public/email/entete.png` et `logo.png` restent en place : des emails déjà envoyés les affichent.
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const sharp = require("../node_modules/.pnpm/sharp@0.35.5_@types+node@20.19.43/node_modules/sharp");

const GROUND = "#01180f";
await sharp("public/logo/elegance-logo-ivoire.svg", { density: 600 })
  .resize({ width: 704, height: 144, fit: "contain", position: "left", background: GROUND })
  .flatten({ background: GROUND })
  .png({ compressionLevel: 9, palette: true })
  .toFile("public/email/logo-ivoire.png");
