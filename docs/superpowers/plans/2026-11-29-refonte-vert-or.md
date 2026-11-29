# Refonte vert et or (lot 30) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Passer le site côté client et l'app iPhone du bleu nuit à l'identité « vert et or » des maquettes, avec un fond fixe, une nouvelle icône, et sans le glissement entre écrans ni le balayage de lumière.

**Architecture:** Les couleurs changent à leur source (`.client` dans `client.css`, `mobile/src/theme.ts`), puis les composants partagés (`components/client/ui.tsx`, `mobile/src/ui.tsx`), puis les cas écrits en dur. L'éclipse animée (WebGL) disparaît au profit des images fixes de l'essai validé.

**Tech Stack:** Next.js 16 + Tailwind (site), Expo SDK 58 + expo-router + react-native-svg (app), Playwright, Vitest, Jest.

**Spec:** `docs/superpowers/specs/2026-11-29-refonte-vert-or-design.md` (maquettes : `docs/refonte-essai/maquettes/`).

## Global Constraints

- Couleurs du client **sous `.client`** dans `src/app/(client)/client.css`, jamais dans `theme.css` ; l'app dans `mobile/src/theme.ts`.
- Tablette (`/equipe`) et emails inchangés ; `SALON.tagline` (pied des emails) inchangé.
- Aucun écran, étape, élément ni texte retiré ou regroupé ; seul texte changé : le titre de l'accueil.
- Aucune nouvelle dépendance ; `expo-gl` retiré (ligne dans `docs/decisions.md`).
- Gardés : ouverture animée de l'accueil (site et app), « Ouvert / Fermé » lettre à lettre, panneau « Mes rendez-vous » du site, fenêtres iPhone (connexion, mot de passe, offre d'attente).
- Valeurs de départ (maquette) : bouton or `#fee3a6` (haut) → `#eecc87` (milieu) → `#cc7e2b` (bas) ; liseré `#c4aa67` ; texte or pâle `#b5af9d` ; fond `#012317` (centre), `#000f0a` (bas).
- Titre de l'accueil : ligne 1 « L’art de sublimer », ligne 2 « votre style. » (or, italique).
- Interface en français, code en anglais. Shell : pas de heredoc avec apostrophes, écrire les fichiers avec l'outil d'écriture.

## Review Focus

1. Lisibilité hors accueil : un texte posé sur une feuille ou un trait lumineux doit rester lisible (voile ou carte) — vérifié sur captures 390 px de chaque écran.
2. Petits iPhone (375 × 667) : la barre d'onglets flottante ne doit cacher ni le dernier élément d'une page ni la barre « Continuer » de la réservation.
3. Écran large (1440 × 900 et 2560 × 1440) : le fond paysage couvre sans bandes ni étirement visible.
4. « Réduire les animations » activé : l'accueil s'affiche directement dans son état final, rien ne reste invisible.
5. Les fenêtres iPhone (connexion…) gardent un fond opaque vert (aujourd'hui `colors.ink`) : pas de fond transparent qui laisserait voir l'écran derrière.

---

### Task 1: Images (fonds, icône, écran de lancement, icônes du site)

**Files:**
- Create: `public/fond/fond-portrait.webp`, `public/fond/fond-paysage.webp` (depuis `docs/refonte-essai/fond-*.png`, WebP qualité 85, portrait réduit à 1080 px de large)
- Create: `mobile/assets/fond.webp` (portrait, 1290 px, qualité 85)
- Modify: `mobile/assets/icon.png` (copie de `docs/refonte-essai/icon.png`, vérifier : 1024 × 1024, sans alpha), `mobile/assets/splash-icon.png` (les trois barres ivoire sur fond transparent, comme aujourd'hui), `mobile/app.json` (`backgroundColor` et splash `#012317`, `version` `1.1.0`)
- Modify: `mobile/scripts/make-icons.mjs` (copie l'icône de l'essai au lieu de dessiner le E bleu ; fond du splash vert)
- Modify: `src/lib/app-icon.tsx` et `src/app/apple-icon.tsx`, `src/app/favicon.ico` : nouvelle icône
- Delete: `public/fond/eclipse-portrait.webp`, `public/fond/eclipse-paysage.webp` (à la tâche 2, quand plus rien ne les lit)

- [ ] **Step 1:** Convertir les images (sharp de `node_modules/.pnpm`, comme `make-icons.mjs`) ; vérifier dimensions et absence d'alpha de `icon.png` avec sharp `metadata()` (`hasAlpha: false`).
- [ ] **Step 2:** `appIcon(size)` sert la nouvelle icône redimensionnée (lire `docs/refonte-essai/icon.png` copié dans `public/icone-app.png`) ; `/icon/192`, `/icon/512`, `/apple-icon` répondent 200 en PNG.
- [ ] **Step 3:** `pnpm typecheck` vert ; commit `Lot 30 : images de la refonte vert et or (fonds, icône)`.

### Task 2: Site — couleurs et fond fixe

**Files:**
- Modify: `src/app/(client)/client.css` (bloc `.client`, `html:has(.client)`, section « Fond », `.home-rest`)
- Modify: `src/components/client/eclipse-background.tsx` (`ClientBackdrop` : toujours l'image fixe ; renommer le fichier `backdrop.tsx`, classe `.client-backdrop`)
- Modify: `src/app/(client)/layout.tsx`
- Delete: `src/lib/eclipse.ts`, `src/lib/eclipse-math.ts`, `src/lib/eclipse-math.test.ts`
- Modify: `src/modules/mobile/app-sync.test.ts` (retirer les paires eclipse)
- Test: `tests/e2e/accueil.spec.ts` (lignes ~213-275 réécrites)

**Interfaces:** Produces : variables `.client` `--color-ink`, `--color-charcoal`, `--color-graphite`, `--color-graphite-light`, `--color-disabled`, `--color-gold` (or `#e3b25c` de départ), `--color-gold-shine` (`#fee3a6`), `--accent-rgb` (même or en `r g b`), `--color-scrim`, `--color-bar` (vert sombre) ; nouvelles variables `--gold-grad: linear-gradient(180deg,#fee3a6,#eecc87 50%,#cc7e2b)` et `--gold-edge: #c4aa67`.

- [ ] **Step 1: Réécrire les tests e2e du fond** : `test("le fond est une image fixe sur toutes les pages")` : sur `/`, `/reservation`, `/compte/rendez-vous` : `page.locator("canvas")` a 0 élément ; `.client-backdrop` a 1 élément et son `background-image` calculé contient `fond-portrait.webp` (viewport 390 × 844) ou `fond-paysage.webp` (viewport 1440 × 900).
- [ ] **Step 2:** `pnpm test:e2e tests/e2e/accueil.spec.ts` : échec attendu (canvas encore là).
- [ ] **Step 3:** Implémenter : `.client-backdrop` en `position: fixed`, `background: #012317 url(/fond/fond-portrait.webp) center / cover`, paysage dès `min-aspect-ratio: 1/1` ; **pas** de voile `::after` sur l'accueil, voile `rgb(0 20 13 / 0.35)` ailleurs (à ajuster sur captures, Review Focus 1) ; `.home-rest` sans fond plein ni dégradé. Retirer l'éclipse et ses fichiers, les images `eclipse-*`.
- [ ] **Step 4:** `pnpm test`, `pnpm test:e2e tests/e2e/accueil.spec.ts` verts.
- [ ] **Step 5:** Commit `Lot 30 : site, couleurs vert et or et fond fixe`.

### Task 3: Site — composants, titre de l'accueil, retrait du balayage

**Files:**
- Modify: `src/components/client/ui.tsx` (`cta`, `ghost`, `chip`, `Hexagon`, `CheckBox`, `GoldBanner`, flèche du `cta` en noir)
- Modify: `src/app/(client)/client.css` (classes `.c-card` et `.c-rule` ; retrait de `sw-line`, `swA`/`swB` et de leurs `@keyframes`)
- Modify: `src/app/(client)/page.tsx` (titre, boutons de l'arrivée et de `BookingBar` : `cta`/`ghost` au lieu du dégradé ivoire écrit en dur)
- Modify: `src/components/client/panel.tsx:108-112` (même titre)
- Modify: `src/app/(client)/reservation/_components/booking-flow.tsx` (plus de classe `swA`/`swB`)
- Modify (bleus en dur → or, `rgb(var(--accent-rgb) / x)` reste valable) : `offer-view.tsx`, `appointments-view.tsx` (« Déjà venus » : « venus » en or italique), `confirmation/page.tsx`, `date-step.tsx`, `limit-screen.tsx`, `staff-step.tsx`, `access.tsx`, `hours-live.tsx`, `loyalty-card.tsx`, `sheet.tsx`
- Test: `tests/e2e/accueil.spec.ts:23`, nouveau test dans `tests/e2e/reservation*.spec.ts` (le fichier des étapes)

- [ ] **Step 1: Tests** : `accueil.spec.ts:23` attend `getByRole("heading", { level: 1, name: /L.art de sublimer.*votre style\./ })` ; nouveau `test("changer d'étape ne joue plus de balayage")` : après `chooseService`, `page.locator(".sw-line")` a 0 élément.
- [ ] **Step 2:** Les lancer : échec attendu.
- [ ] **Step 3:** Implémenter. `cta` : fond `var(--gold-grad)`, texte `#0b0a09`, coins `rounded-[10px]`, ombre `0 0 18px rgb(var(--accent-rgb) / 0.35)`. `ghost` et `chip` : `border-[var(--gold-edge)]`, coins `rounded-[10px]`. `.c-card` : fond `rgb(1 37 22 / 0.72)`, bordure 1 px `var(--gold-edge)`, coins 16 px, reflets dorés en `::before`/`::after` (dégradé horizontal transparent → `#fee3a6` → transparent, 1 px, haut et bas). Appliquer `.c-card` aux cadres existants (carte de fidélité, RDV passés, offre d'attente, encadrés). `.c-rule` : trait or 56 px sous les titres `h1` de page (pas sur l'accueil, qui a déjà ses règles d'ouverture : les passer en or). Hexagones et cases : contour or. Titre : `o-l2` en `italic text-gold`.
- [ ] **Step 4:** `pnpm lint`, `pnpm typecheck`, `pnpm test:e2e` (tous les fichiers : d'autres parcours peuvent chercher l'ancien titre ou un style) verts.
- [ ] **Step 5:** Captures 390 × 844 de `/`, des 5 étapes, `/compte/rendez-vous`, `/compte`, `/connexion`, et 1440 × 900 de `/` ; comparer aux maquettes ; corriger contraste (Review Focus 1, 3, 4 : rejouer `/` avec `reducedMotion: "reduce"`).
- [ ] **Step 6:** Commit `Lot 30 : site, boutons, cartes, titres et étapes sans balayage`.

### Task 4: App — couleurs et fond fixe

**Files:**
- Modify: `mobile/src/theme.ts` (mêmes rôles, valeurs vertes et or ; `accentShine` → `#fee3a6` ; ajouter `goldEdge: "#c4aa67"`, `goldSoft: "#b5af9d"`, `goldGrad: ["#fee3a6", "#eecc87", "#cc7e2b"] as const`)
- Modify: `mobile/app/_layout.tsx` (fond = `<Image source={require("../assets/fond.webp")} resizeMode="cover" style={StyleSheet.absoluteFill} />` ; voile `rgba(0,20,13,0.35)` hors accueil, aucun sur l'accueil ; `navigationTheme` et `contentStyle` des fenêtres en `colors.ink` vert)
- Delete: `mobile/src/eclipse-background.tsx`, `mobile/src/lib/shared/eclipse-math.ts`, `mobile/src/lib/shared/eclipse-shader.ts` ; `expo-gl` de `mobile/package.json` (`npm uninstall expo-gl`)
- Modify: `mobile/src/home-scroll.ts` et ses usages (`(tabs)/index.tsx`, `access-map.tsx`, `typed.tsx`) : retirer ce qui pilotait le fond (opacité, lift, zoom) ; garder ce dont l'ouverture et « Ouvert / Fermé » ont besoin
- Modify (bleus en dur) : `access-map.tsx`, `auth-form.tsx`, `step-header.tsx`, `(tabs)/fidelite.tsx`, `(tabs)/index.tsx`

- [ ] **Step 1:** Implémenter ; `grep -rnE "3d8bff|5fd8ff|0,13,29|000d1d|04172e" mobile/src mobile/app` ne renvoie rien.
- [ ] **Step 2:** `npm test`, `npm run typecheck`, `npx expo export --platform ios --output-dir .export-check` (puis supprimer le dossier) dans `mobile/` ; `pnpm test` à la racine (`app-sync.test.ts`).
- [ ] **Step 3:** Commit `Lot 30 : app, couleurs vert et or et fond fixe (expo-gl retiré)`.

### Task 5: App — composants et titre de l'accueil

**Files:**
- Modify: `mobile/src/ui.tsx` (`Button`, `Card`, `Title`, `Heading`, `Hexagon`, `Check`, `Rule`)
- Modify: `mobile/app/(tabs)/index.tsx:100-110` (titre), `mobile/app/(tabs)/rendez-vous.tsx:145` (« Déjà venus »), `mobile/app/(tabs)/compte.tsx` (« Mes informations » en or italique)

**Interfaces:**
- Produces : `Button` inchangé à l'appel (`kind` `primary|secondary|danger`) ; `Card` garde `accent?: boolean` (même rendu or pour les deux, `accent` ajoute le reflet) ; `Title` gagne `rule?: boolean` (défaut `true`) ; `Heading` gagne `accent?: string` (fin de titre affichée en or italique : `<Heading accent="venus">Déjà</Heading>`).

- [ ] **Step 1:** `Button` primaire : `react-native-svg` `LinearGradient` vertical sur `colors.goldGrad` derrière le libellé, coins 10, ombre or ; texte `#0b0a09`. Secondaire : bordure `colors.goldEdge`, coins 10. `Card` : fond `rgba(1,37,22,0.72)`, bordure `goldEdge`, coins 16, reflets haut et bas (`LinearGradient` horizontal 1 px). `Title` : Cormorant italique quand la maquette le montre (titres de page), règle or 56 × 1 dessous. Titre de l'accueil : lignes « L’art de sublimer » / « votre style. » (seconde en `colors.accent`, italique), `accessibilityLabel` « L’art de sublimer votre style. ».
- [ ] **Step 2:** Aperçu web (méthode de `CLAUDE.md`, port 8090, Playwright 390 × 844) : captures Accueil, Mes RDV, Fidélité, Compte, connexion, 5 étapes ; comparer aux maquettes et au site (tâche 3) ; Review Focus 1 et 5.
- [ ] **Step 3:** `npm test`, `npm run typecheck` ; commit `Lot 30 : app, boutons, cartes et titres or`.

### Task 6: App — barre d'onglets flottante

**Files:**
- Create: `mobile/src/tab-bar.tsx` (`export function TabBar(props: BottomTabBarProps)` et `export function TabIcon({ name, color }: { name: "home" | "calendar" | "star" | "user"; color: string })`, icônes en `react-native-svg`, trait 1,6)
- Modify: `mobile/app/(tabs)/_layout.tsx` (`tabBar={(p) => <TabBar {...p} />}`)
- Modify: `mobile/src/ui.tsx` (`Screen` : marge basse = hauteur de la barre + `insets.bottom` quand l'écran est dans les onglets)

- [ ] **Step 1:** Barre : position absolue, marges 12 sur les côtés, au-dessus de `insets.bottom`, coins 28, fond `rgba(1,30,20,0.86)`, bordure 1 px `goldEdge` à 40 %, reflet or en haut ; 4 boutons (icône 26 au-dessus du libellé en capitales espacées 11 px) ; actif : icône et libellé `colors.accent` et trait or 40 × 3 arrondi dessous ; inactif ivoire. `accessibilityRole="tab"`, `accessibilityState={{ selected }}`, retour haptique comme aujourd'hui.
- [ ] **Step 2:** Captures sur 390 × 844 et 375 × 667 (Review Focus 2) : bas de Mes RDV, de Compte (bouton « Supprimer mon compte ») visibles en faisant défiler.
- [ ] **Step 3:** `npm run typecheck` ; commit `Lot 30 : app, barre d'onglets flottante avec icônes`.

### Task 7: App — sans glissement ni balayage

**Files:**
- Modify: `mobile/app/_layout.tsx` (`Stack screenOptions` : `animation: "none"` ; les trois écrans `presentation: "modal"` gardent leur présentation)
- Modify: `mobile/app/reserver/_layout.tsx` (même `animation: "none"`)
- Delete: `mobile/src/sweep.tsx` ; retirer la prop `sweep` de `Screen` et des 7 écrans `mobile/app/reserver/*.tsx`

- [ ] **Step 1:** Implémenter ; `grep -rn "sweep\|Sweep" mobile/src mobile/app` ne renvoie rien.
- [ ] **Step 2:** Aperçu web : passer les 5 étapes, l'écran suivant s'affiche sans glisser ; la connexion s'ouvre toujours en fenêtre.
- [ ] **Step 3:** `npm test`, `npm run typecheck`, export iOS ; commit `Lot 30 : app, plus de glissement entre écrans ni de balayage`.

### Task 8: Documentation, vérification complète, livraison

**Files:**
- Modify: `docs/dossier-projet.md` (D-127 « Direction artistique vert et or (lot 30), remplace D-111 » : fond fixe, transitions retirées, titre de l'accueil, décisions de Florent du 29 novembre 2026), `docs/decisions.md` (retrait d'`expo-gl` et de l'éclipse), `CLAUDE.md` (section « Fond animé et couleurs (lot 18) » réécrite : vert et or, fond fixe `.client-backdrop`, plus d'éclipse), `docs/reprise.md` (lot 30 : fait, reste), `mobile/README.md` si l'icône y est décrite.

- [ ] **Step 1:** `pnpm test:all` vert (lint, typecheck, unitaires, intégration, e2e) ; `npm test` et `npm run typecheck` dans `mobile/`.
- [ ] **Step 2:** Envoyer à Florent les captures avant/après (site mobile, site ordinateur, app) ; attendre sa validation.
- [ ] **Step 3:** Commit de la documentation ; `git push` (autorisé par Florent).
- [ ] **Step 4:** Annoncer puis déployer le site (`pnpm audit --prod`, puis `ssh n8n-velto` → `bash ~/elegance/deploy/update.sh`) ; vérifier `/` et `/api/health`.
- [ ] **Step 5:** Avec l'accord de Florent : `npx eas-cli build -p ios --profile production` puis `npx eas-cli submit -p ios --latest` (depuis `mobile/`, PowerShell) ; Florent crée la version 1.1.0 dans App Store Connect, met les nouvelles captures de la fiche et envoie à l'examen.
