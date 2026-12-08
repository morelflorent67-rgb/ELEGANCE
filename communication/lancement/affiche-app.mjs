// Affiche A4 « Téléchargez l'application » pour le salon : QR code vers https://elegance-strasbourg.fr/app, qui envoie
// chaque téléphone vers son magasin. Usage, depuis ce dossier : node affiche-app.mjs
// Sorties : export/elegance-affiche-application-A4.pdf et .png. Rien n'est lu sur Internet (polices et images locales).
import { mkdir, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const here = fileURLToPath(new URL(".", import.meta.url));
const root = join(here, "../..");
const { chromium } = createRequire(join(root, "package.json"))("@playwright/test");
const QRCode = createRequire(join(here, "package.json"))("qrcode");

const TARGET = "https://elegance-strasbourg.fr/app";
const data = async (path, type) => `data:${type};base64,${(await readFile(join(root, path))).toString("base64")}`;
const font = (family, folder, file) => data(`mobile/node_modules/@expo-google-fonts/${family}/${folder}/${file}`, "font/ttf");

const background = await data("public/fond/fond-portrait.webp", "image/webp");
const logo = await data("public/logo/elegance-logo-ivoire.svg", "image/svg+xml");
const apple = await data("public/badges/app-store.svg", "image/svg+xml");
const google = await data("public/badges/google-play.png", "image/png");
const italic = await font("cormorant-garamond", "500Medium_Italic", "CormorantGaramond_500Medium_Italic.ttf");
const regular = await font("manrope", "500Medium", "Manrope_500Medium.ttf");
const bold = await font("manrope", "700Bold", "Manrope_700Bold.ttf");
const qr = await QRCode.toString(TARGET, {
  type: "svg",
  margin: 0,
  errorCorrectionLevel: "Q",
  color: { dark: "#011109", light: "#00000000" },
});

const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><style>
@font-face { font-family: Cormorant; font-style: italic; src: url(${italic}); }
@font-face { font-family: Manrope; font-weight: 500; src: url(${regular}); }
@font-face { font-family: Manrope; font-weight: 700; src: url(${bold}); }
@page { size: 210mm 297mm; margin: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
#page { position: relative; width: 794px; height: 1123px; overflow: hidden; color: #efe9dd; text-align: center;
  font-family: Manrope; font-weight: 500; background: #011109 url(${background}) center / cover; }
#veil { position: absolute; inset: 0; background: rgba(1, 17, 9, .42); }
#content { position: relative; height: 100%; display: flex; flex-direction: column; align-items: center; padding: 70px 60px 54px; }
.logo { width: 300px; }
.beam { width: 360px; height: 1px; margin-top: 26px; background: linear-gradient(90deg, transparent, #fee3a6 50%, transparent);
  box-shadow: 0 0 10px 1px rgba(227, 178, 92, .55); }
h1 { margin-top: 48px; font-family: Cormorant; font-style: italic; font-weight: 500; font-size: 78px; line-height: 1.02; }
h1 span { display: block; color: #e9c27a; }
.sub { margin-top: 24px; font-size: 19px; line-height: 1.6; color: #d8d2c6; }
.card { margin-top: 44px; padding: 26px; border-radius: 22px; background: #f4efe4; box-shadow: 0 0 36px rgba(227, 178, 92, .35); }
.card svg { display: block; width: 300px; height: 300px; }
.scan { margin-top: 28px; font-weight: 700; font-size: 15px; letter-spacing: .3em; text-transform: uppercase; color: #e9c27a; }
.badges { margin-top: auto; display: flex; align-items: center; gap: 22px; }
.badges .a { height: 54px; }
.badges .g { height: 70px; margin: -8px; }
.url { margin-top: 20px; padding: 5px 16px; border-radius: 99px; background: rgba(1, 17, 9, .82); font-size: 14px; color: #d8d2c6; letter-spacing: .04em; }
</style></head><body><div id="page"><div id="veil"></div><div id="content">
<img class="logo" src="${logo}" alt="">
<div class="beam"></div>
<h1>Réservez depuis<span>votre téléphone.</span></h1>
<p class="sub">L’application Elegance : vos rendez-vous,<br>vos rappels et votre carte de fidélité.</p>
<div class="card">${qr}</div>
<p class="scan">Scannez pour télécharger</p>
<div class="badges"><img class="a" src="${apple}" alt=""><img class="g" src="${google}" alt=""></div>
<p class="url">elegance-strasbourg.fr/app</p>
</div></div></body></html>`;

await mkdir(join(here, "export"), { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 3 });
await page.setContent(html, { waitUntil: "load" });
await page.evaluate(() => document.fonts.ready);
await page.pdf({ path: join(here, "export/elegance-affiche-application-A4.pdf"), width: "210mm", height: "297mm", printBackground: true, pageRanges: "1" });
await page.screenshot({ path: join(here, "export/elegance-affiche-application-A4.png") });
await browser.close();
console.log(`QR code : ${TARGET}`);
