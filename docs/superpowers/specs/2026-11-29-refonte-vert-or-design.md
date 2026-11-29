# Refonte visuelle « vert et or » du site client et de l'app iPhone (lot 30)

29 novembre 2026. Demande du client du salon, transmise par Florent, après la validation de l'app par Apple.

## Intention

Le salon veut une nouvelle identité visuelle, la même sur l'app iPhone et sur le site côté client : fond vert profond
avec feuilles et traits de lumière dorés et turquoise, accent doré à la place du bleu actuel (lot 18, D-111), boutons
dorés, cartes à liseré doré, barre d'onglets flottante dans l'app, nouvelle icône d'app. Les maquettes sont des images
générées par IA (5 captures envoyées par Florent) : ce sont des intentions, à adapter aux écrans réels.

Florent ajoute un défaut à corriger : les transitions entre écrans de l'app buguent sur certains iPhone.

## Objectifs

1. **Fond** : celui de l'essai validé par Florent le 29 novembre 2026 (`docs/refonte-essai/`), fixe partout, sans aucun
   mouvement. `fond-portrait.png` (1290 × 2809) pour le téléphone et le site en écran haut, `fond-paysage.png`
   (2560 × 1600) pour le site en écran large. Il remplace l'éclipse : WebGL sur l'accueil du site (`src/lib/eclipse.ts`,
   `eclipse-math.ts`, `components/client/eclipse-background.tsx`), `expo-gl` dans l'app (`mobile/src/eclipse-background.tsx`),
   images `public/fond/eclipse-*.webp`. Les scripts qui ont produit les images sont gardés (`docs/refonte-essai/scripts/`).
2. **Couleurs** : vert profond pour les fonds (`ink`, `charcoal`, `graphite`…, relevés sur le fond : vert presque noir
   `#012317` au centre, `#000f0a` en bas), or pour l'accent (`gold` du site, `accent` de l'app). Dégradé des boutons
   relevé sur la maquette : clair `#fee3a6` en haut, `#eecc87` au milieu, `#cc7e2b` à `#df953c` sur les bords et en bas.
   Liseré des cartes `#c4aa67`, texte secondaire doré pâle `#b5af9d`. Valeurs de départ, à affiner à l'œil sur captures.
3. **Composants**, d'après les maquettes :
   - bouton principal : dégradé doré, texte noir en capitales espacées, coins légèrement arrondis, léger halo ;
   - bouton secondaire (« Contacter ») : fond sombre, contour doré fin, texte ivoire en capitales espacées ;
   - carte (fidélité, RDV passés, cadres) : fond vert sombre légèrement transparent, liseré doré fin, coins arrondis,
     reflet lumineux doré sur le bord haut et bas ;
   - titres en Cormorant Garamond (déjà en place), en italique quand la maquette le montre, un mot en or
     (« votre **style.** », « Déjà **venus** »), petite règle dorée sous les titres de page ;
   - champs soulignés d'or (déjà soulignés aujourd'hui) ; étiquettes en capitales espacées (déjà en place) ;
   - hexagones du compteur de RDV et cases de la carte de fidélité : contour doré.
4. **Barre d'onglets de l'app** : flottante (marges sur les côtés, coins très arrondis), fond vert sombre translucide,
   liseré doré en haut, **icônes** au-dessus des libellés (maison, calendrier, étoile, silhouette), onglet actif en or
   avec un trait doré dessous. Icônes dessinées avec `react-native-svg` (déjà installé), aucune nouvelle dépendance.
5. **Icône de l'app** : `docs/refonte-essai/icon.png` (1024 × 1024, sans canal alpha) devient `mobile/assets/icon.png` ;
   l'écran de lancement (`splash-icon.png`, couleur de fond dans `app.json`) passe au vert. Les icônes du site
   (`favicon`, icône d'écran d'accueil) prennent la nouvelle icône aussi (choix de Claude, à corriger si besoin).
6. **Transitions retirées** (décision de Florent) :
   - app : le glissement d'un écran à l'autre (pile `Stack` d'expo-router : animation `none` ; les fenêtres de connexion, mot de passe et
     liste d'attente gardent leur présentation iPhone, voir « Précisions ») et le balayage de lumière
     à chaque étape de réservation (`mobile/src/sweep.tsx`) ;
   - site : le balayage de lumière à chaque étape de réservation (`sw-line`, `swA`/`swB`), pour rester identique à l'app
     (choix de Claude, à corriger si besoin). Le panneau « Mes rendez-vous » du site, qui monte du bas, reste.
   - **Gardés** : l'ouverture animée de l'accueil (logo, titre, boutons) et l'état « Ouvert / Fermé » écrit lettre à
     lettre, dans l'app et sur le site.

## Non-objectifs

- La tablette du salon (`/equipe`) ne change pas (Sora, doré actuel de `theme.css`).
- Les emails ne changent pas (déjà dorés).
- Aucune étape, aucun écran, aucun texte, aucune règle ne change ; rien n'est regroupé ni supprimé (règle de Florent pour
  l'app, `CLAUDE.md`). Le logo « ELEGANCE STRASBOURG » reste celui du dépôt (`public/logo/elegance-logo-ivoire.svg`).
- Aucun code métier (`src/modules/*`), aucune migration.

## Anti-objectifs

- Un texte moins lisible qu'aujourd'hui : le fond est plus clair et plus chargé que l'éclipse voilée. Sur les écrans
  autres que l'accueil, si un texte passe sur une feuille ou un trait lumineux, assombrir légèrement le fond (voile vert)
  ou poser le texte dans une carte plutôt que perdre la lecture. Contraste vérifié sur captures.
- Une app plus lente ou saccadée : le fond est une image, plus de WebGL ; aucune animation nouvelle.
- Un site et une app qui divergent : chaque écran de l'app est comparé à son équivalent du site (méthode de `CLAUDE.md`).

## Contraintes

- `CLAUDE.md` : couleurs du côté client redéfinies **sous `.client`** dans `src/app/(client)/client.css`, jamais dans
  `theme.css` ; dans l'app, `mobile/src/theme.ts`. Un bleu écrit en dur (`rgb(var(--accent-rgb) / x)`, `#3d8bff`,
  `#5fd8ff`, `rgba(0,13,29,…)`) doit être retrouvé et remplacé partout (environ 20 fichiers en contiennent).
- Aucune dépendance nouvelle. `expo-gl` devient inutile : le retirer de `mobile/package.json` et le noter dans
  `docs/decisions.md`.
- Tests : tous verts (`pnpm test:all`, `npm test` et `npm run typecheck` dans `mobile/`). Les parcours qui vérifient
  l'éclipse (`tests/e2e/accueil.spec.ts`, « canvas.eclipse-canvas », « .eclipse-still ») et le balayage sont réécrits
  pour vérifier le nouveau fond fixe et l'absence de balayage.
- Vérification visuelle : site sur mobile (390 px) et sur ordinateur ; app dans l'aperçu web (méthode de `CLAUDE.md`,
  port 8090) ; captures de l'accueil, de la réservation (5 étapes), de Mes RDV, Fidélité, Compte, connexion.
- Images servies légères : convertir les fonds en WebP (qualité ~85) pour le site ; dans l'app, une image locale
  (`expo-image` n'est pas requis, `Image` de React Native suffit).
- Mise en ligne : déploiement sur le VPS (annoncer avant), puis nouvelle construction EAS et envoi à Apple (une
  nouvelle version de l'app : 1.1.0) ; la publication reste déclenchée par Florent.
- Une décision **D-127** (« Direction artistique vert et or, remplace D-111 ») dans `docs/dossier-projet.md`.

## Approches

**Fond** (étudiées avec Florent le 29 novembre 2026) :
- A. Agrandir l'image d'origine : identique mais mou, et rien pour l'écran large.
- **B. Retenue** : image d'origine nettoyée et agrandie, traits dorés redessinés nets, feuilles reprises de l'image ;
  version large composée à partir des deux moitiés. Essai fait et validé par Florent.
- C. Tout redessiner : net mais les feuilles ne ressembleraient plus à l'image. Écartée.

**Refonte** :
- **Retenue : changer les couleurs à leur source puis reprendre les composants partagés** (`components/client/ui.tsx`,
  `mobile/src/ui.tsx`, barre d'onglets), puis écran par écran pour les cas particuliers. Le site et l'app ont déjà
  leurs couleurs centralisées (`.client`, `theme.ts`) : la plupart des écrans suivent sans être touchés.
- Écartée : réécrire chaque écran d'après les maquettes. Plus long, et risque de perdre des éléments que les maquettes
  ne montrent pas (horaires, plan d'accès, liste d'attente…).

## Décidé par Florent

- Méthode B pour le fond ; fond fixe ; icône refaite à l'identique (essai validé le 29 novembre 2026).
- Retirer le glissement entre écrans et le balayage de lumière ; garder l'ouverture animée et « Ouvert / Fermé ».
- La tablette reste comme elle est. On garde l'app comme elle est, tout est adapté au nouveau style.

## Précisions (relecture du 29 novembre 2026)

- **Maquettes** : `docs/refonte-essai/maquettes/` (`accueil`, `mes-rdv`, `fidelite`, `compte`, `icone`, `fond-original`).
- **Mot doré dans les titres** (choix de Claude) : les titres de page restent ivoire, avec la petite règle dorée dessous ;
  un titre en deux parties met sa seconde partie en or italique : la seconde ligne du titre de l'accueil, « venus » dans
  « Déjà venus ». Les sous-titres de section qui annoncent un formulaire (« Mes informations ») sont en or italique.
  Aucun texte ne change pour autant.
- **Accueil** (choix de Claude) : le fond fixe se voit sur toute la page ; la zone pleine sous l'arrivée (`.home-rest`,
  posée pour cacher l'éclipse) disparaît. Les horaires et l'accès gardent leur lisibilité par leurs cadres.
- **Titre de l'accueil** (réponse de Florent : le client veut le texte de la maquette, exactement) : « L'art de
  sublimer » / « votre style. » remplace « Bien plus » / « qu'une coupe. », sur le site et dans l'app ; seconde ligne
  en or italique. Seule exception à « aucun texte ne change ». La ligne « Coiffure homme et barbe · Strasbourg » reste.
  Les tests qui cherchent l'ancien titre sont mis à jour.
- **Fenêtres de l'app** (connexion, mot de passe, offre de la liste d'attente) : réponse de Florent, on les **garde**
  telles qu'elles sont (fenêtre iPhone qui monte du bas et se ferme en glissant). Seul le glissement entre écrans de la
  pile est retiré.

## Laissé au constructeur

- Les teintes exactes (à partir des valeurs relevées), l'intensité des halos, l'épaisseur des liserés.
- Le voile éventuel sur le fond hors accueil, au cas par cas, pour la lisibilité.
- Le dessin des quatre icônes de la barre d'onglets (trait fin, dans l'esprit de la maquette).
- Le découpage en étapes du plan et l'ordre (site d'abord ou app d'abord).
