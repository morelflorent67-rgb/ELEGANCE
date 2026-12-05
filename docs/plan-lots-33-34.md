# Plan des lots 33 et 34 : demandes du salon du 5 décembre 2026

Ce plan est écrit pour être exécuté dans **d'autres conversations**, avec un modèle moins coûteux (Sonnet), sans perte de qualité. Il dit quoi faire, où, dans quel ordre, et comment prouver que c'est fini. Toute décision prise ici a été validée par Florent le 5 décembre 2026 ; tout point **non tranché ici** se pose en question à Florent (règle du projet : ne jamais supposer).

- **Lot 33** (une conversation) : A. fichier clients Treatwell et inscription de ces clients ; B. réservation pendant la pause, à la tablette seulement ; C. nouveau logo en haut à gauche de la tablette.
- **Lot 34** (une autre conversation) : D. vraie version ordinateur du site client.

Ordre : lot 33 d'abord (petit, utile tout de suite au salon), puis lot 34. Chaque lot finit par `pnpm test:all` vert, les vérifications visuelles, la mise à jour de `docs/reprise.md`, puis commit et déploiement (annoncés avant, voir « Fin de lot »).

---

## Contraintes communes (à relire avant chaque tâche)

- Lire d'abord `CLAUDE.md`, `docs/reprise.md` (en-tête), puis ce fichier. `docs/dossier-projet.md` fait foi pour les règles R-xx et D-xx.
- Une règle R-xx = au moins un test. Les nouvelles règles et décisions de ce plan sont **R-105**, **R-106**, **D-131** à **D-134** : les écrire dans `docs/dossier-projet.md` au moment où on les code (texte proposé plus bas).
- Créneaux calculés **uniquement côté serveur**, dans `src/modules/availability`. Rien n'est calculé dans le navigateur.
- Aucune nouvelle dépendance (aucune n'est nécessaire ici).
- Interface en français, code en anglais. Shell : pas de heredoc avec apostrophes ; écrire les fichiers avec l'outil d'écriture.
- **Le fichier clients contient des données personnelles** : il ne doit jamais entrer dans le dépôt (public sur GitHub), ni être affiché dans le chat. On n'en montre que des nombres. `.gitignore` refuse déjà `*.csv`.
- Next 16 : lire `node_modules/next/dist/docs/` avant d'écrire du code Next ; dans Playwright, filtrer les textes avec `.filter({ visible: true })`.
- L'app iPhone/Android (`mobile/`) **ne change pas** dans ces deux lots. Si un `DomainErrorCode` est ajouté, `src/modules/mobile/app-sync.test.ts` impose de le traduire dans `mobile/src/lib/errors.ts` ou de le déclarer réservé au salon (ici : réservé au salon).
- Florent est non technique : étapes numérotées, noms exacts des boutons, jamais de secret dans le chat.

---

# LOT 33

## A. Fichier clients Treatwell : retrouver les anciens clients à la tablette, et leur permettre de créer un compte

### Ce qui existe déjà (lot 10, D-70, D-77, D-78) — ne pas le refaire

- `pnpm customers:import "<chemin>"` (`scripts/import-customers.mjs`) lit l'export Treatwell, garde les clients **venus dans les 3 dernières années** et qui ont **un téléphone ou un email**, ne reprend que prénom, nom, téléphone, email, nombre de visites et date de la dernière visite. Bilan chiffré, puis rien n'est écrit sans « oui ». Rejouable sans doublon. Code : `src/modules/customers/import-file.ts` (pur, testé), `import-apply.ts` (SQL, testé en intégration).
- Les fiches importées sont des clients **sans compte** (`customer.auth_user_id` vide, `customer.origin = 'import'`).
- La tablette les retrouve déjà : recherche par nom ou téléphone (`searchCustomers`, `src/modules/customers/staff-view.ts`), réservation pour eux depuis `/equipe/reserver`.
- **À l'inscription (site et app), si l'email tapé est celui d'une fiche sans compte, la fiche est rattachée au nouveau compte** (`registerCustomer`, `src/modules/customers/accounts.ts`, journal `customer.account_linked`) : le client garde son historique.
- Le gérant peut **fusionner** deux fiches (`mergeCustomers`, `salon-customers.ts`, bouton sur `/equipe/gerant/clients/[id]`). `findSamePhone` existe aussi.

Essai à blanc fait le 5 décembre 2026 sur l'export du 25 août 2026 (fichier `Téléchargements\treatwell-pro-customers-40990-2026-08-25 (1).csv`) : 3 313 lignes lues, **1 914 fiches gardées** (791 trop anciennes, 576 sans contact, 27 incomplètes, 5 doublons), dont **472 sans email** (toutes ont un téléphone).

### Le vrai manque

1. **L'import n'a jamais été lancé sur le serveur** (à confirmer, étape A1), et le conteneur `tools` du serveur ne voit aucun fichier de l'hôte : `bash deploy/run.sh customers:import <fichier>` ne peut pas lire le fichier tel quel.
2. **Les 472 clients sans email** : à l'inscription, rien ne les rattache (le téléphone n'est pas vérifié, donc on ne rattache pas par le téléphone : choix de Florent). Résultat aujourd'hui : un compte neuf **et** l'ancienne fiche, en double, sans que la tablette le signale.

### Décision de Florent (5 décembre 2026) → D-131

> **D-131** | Les clients du fichier du salon (import Treatwell) sont retrouvés à la tablette avant d'avoir un compte. À l'inscription, le rattachement reste **par l'email seulement** (le téléphone n'est pas vérifié : personne ne doit pouvoir prendre la fiche d'un autre). Pour les fiches importées **sans email**, la tablette affiche « Pas d'email : demandez-le au client » ; une fois l'email ajouté à la fiche, l'inscription la rattache seule. Si un compte est quand même créé avec le **même téléphone** qu'une fiche sans compte, la tablette signale « Doublon probable » sur les deux fiches et le gérant les fusionne (fusion existante) | Florent, 5 décembre 2026

### Étapes

**A1. Constater l'état du serveur (lecture seule, annoncer avant).** Demander à Florent l'accord, puis depuis PowerShell :

```powershell
ssh n8n-velto "docker exec elegance-db psql -U postgres -d elegance -tAc \"select origin, auth_user_id is null as sans_compte, count(*) from customer where anonymized_at is null group by 1,2 order by 1,2\""
```

(Vérifier d'abord le nom d'utilisateur et de base dans `deploy/docker-compose.yml` / `deploy/.env` sans afficher de secret.) S'il y a déjà des lignes `import` : l'import a été fait, passer à A3 (A2 ne sert qu'à le refaire avec un fichier plus récent, rejouable sans doublon).

**A2. Rendre l'import lançable sur le serveur.**
- Créer `deploy/import-customers.sh` : prend le chemin d'un fichier **sur le serveur** (par exemple `~/import-clients/clients.csv`, hors de `~/elegance`), le monte en lecture seule dans le conteneur outils et lance la commande :
  `docker compose -f deploy/docker-compose.yml run --rm -v "<dossier>:/import:ro" tools pnpm customers:import "/import/<nom>"`
  (même style que `deploy/run.sh` : `set -euo pipefail`, `cd "$(dirname "$0")/.."`, refuser un chemin à l'intérieur de `~/elegance`, refuser un fichier absent). La commande pose une question : lancer avec `ssh -t`.
- Rien à changer dans `scripts/import-customers.mjs` (il refuse déjà un fichier dans le dépôt, `/import` est hors de `/app`). Vérifier que `src/lib/phone.ts` et les deux fichiers d'import sont bien dans l'image (`deploy/Dockerfile`).
- Guide pour Florent (à mettre dans `docs/exploitation.md`, section « Importer le fichier clients ») :
  1. Dans Treatwell Pro : exporter un fichier clients **tout neuf** (le fichier du 25 août est vieux ; la règle des 3 ans se compte au jour de l'import).
  2. Copier le fichier sur le serveur : `scp "<chemin du fichier>" n8n-velto:import-clients/clients.csv` (créer le dossier avant : `ssh n8n-velto "mkdir -p ~/import-clients && chmod 700 ~/import-clients"`).
  3. `ssh -t n8n-velto "bash ~/elegance/deploy/import-customers.sh ~/import-clients/clients.csv"`, lire le bilan, taper `oui`.
  4. **Effacer le fichier du serveur** : `ssh n8n-velto "rm ~/import-clients/clients.csv"`.
- Essai complet **en local d'abord** (`pnpm db:start`, `pnpm customers:import "<fichier>"`) avec le fichier de Florent, puis essai du script `deploy/import-customers.sh` sur le serveur uniquement quand Florent est là et d'accord (c'est la vraie base). Le salon prévient ses clients par ses réseaux (D-78) : le rappeler à Florent.

**A3. Fiches sans email : le signaler à la tablette.**
- Fiche client de la tablette (`/equipe/clients/[id]` et `/equipe/gerant/clients/[id]`, données de `loadCustomerFile`) : pour une fiche **sans compte et sans email**, un encart discret : « Pas d'email : demandez-le au client pour qu'il retrouve son historique en créant son compte. » avec le bouton qui ouvre la modification de la fiche (formulaire existant `customer-form.tsx`, qui accepte déjà l'email : vérifier).
- Même indication, en plus petit, dans les résultats de recherche (`searchCustomers` renvoie déjà `email` et `authUserId`) et à l'étape « client » de `/equipe/reserver`.
- Vérifier que l'ajout d'un email à une fiche sans compte refuse un email déjà pris par **un compte** (sinon l'inscription ne pourrait jamais rattacher) : test.

**A4. Doublon probable (même téléphone).**
- Fonction dans `src/modules/customers/staff-view.ts` (ou `salon-customers.ts`, à côté de `findSamePhone`) : pour une fiche, liste des autres fiches **non anonymisées** avec le **même téléphone normalisé** dont **au moins une est sans compte**.
- Fiche client (tablette et gérant) : bandeau « Doublon probable : même téléphone que <Prénom Nom> » avec lien vers l'autre fiche ; côté gérant, le bouton de fusion existant (proposer la fiche **avec compte** comme fiche gardée).
- Option si simple : ajouter ces doublons à `listFlaggedCustomers` (liste « à regarder » du gérant). Sinon, ne pas l'inventer.
- Aucune fusion automatique.

**A5. Inscription : vérifier, ne pas changer.**
- Test d'intégration (s'il manque) : fiche `origin = 'import'` avec email → `registerCustomer` avec le même email (casse différente) → même `customer.id`, `auth_user_id` posé, `legacy_visits` gardé, journal `customer.account_linked`. Même chose par l'API mobile (`tests/integration/mobile-api.test.ts`).
- Test : fiche importée sans email + inscription avec le même téléphone → **deux** fiches (pas de rattachement), et la fonction A4 les signale.

**Tests A** : unitaires/intégration pour A3 (refus d'un email pris), A4 (détection : même téléphone, fiche anonymisée ignorée, deux comptes avec le même téléphone non signalés), A5 ; Playwright tablette (`tests/e2e/`) : fiche importée sans email → encart visible ; doublon → bandeau visible ; gérant fusionne.

---

## B. Réserver pendant la pause, à la tablette seulement

### Décision de Florent (5 décembre 2026) → R-105, D-132

> **R-105** | **Pause du salon** : la pause (le temps entre deux plages d'ouverture d'un même jour) est **réservable à la tablette par toute l'équipe**, sans code gérant. Elle reste **toujours fermée aux clients** (site, app, liste d'attente, modification par le client). Les autres limites ne changent pas : jour fermé, fermeture exceptionnelle, absence ou RDV du coiffeur, grille de 30 minutes, fin au plus tard à l'heure de fermeture (19 h). | Décidé (Florent, 5 décembre 2026)

> **D-132** | Lot 33 : R-104 → R-105 ; **R-04 modifiée** : « … ne chevauche jamais la pause, **sauf réservation faite par le salon (R-105)** ». Les créneaux de la pause sont marqués « Pause » à la tablette | Florent, 5 décembre 2026

### Ce qu'il faut savoir

- La pause n'est pas une donnée à part : c'est le trou entre deux lignes de `opening_hours` du même jour (`openRangesOn` dans `src/modules/availability/engine.ts`).
- Le moteur distingue déjà le public : `Audience = "online" | "salon"` (`src/modules/availability/types.ts`). La tablette passe `"salon"` (`src/app/equipe/actions.ts`, `src/modules/booking/salon-changes.ts`, `createAppointment` avec `source`). Le client passe `"online"` (site, `mobile/api.ts`, `change-appointment.ts` ligne « online », liste d'attente).
- Le glisser-déposer du planning a sa propre vérification côté navigateur pour l'affichage (`src/lib/drag-move.ts`, refus `closed`), puis le serveur revérifie (`rescheduleAppointmentAsSalon`).

### Étapes

**B1. Moteur (TDD).** Dans `engine.ts` :
- Nouvelle fonction pure `bookableRangesOn(snapshot, date, audience)` : pour `"online"`, les plages telles quelles ; pour `"salon"`, **une seule plage** de la première ouverture à la dernière fermeture du jour (les trous comblés). Jour fermé ou fermeture exceptionnelle : `[]` dans les deux cas.
- `checkSlot` et `slotsForDay` utilisent `bookableRangesOn(…, audience)` au lieu de `openRangesOn`. Rien d'autre ne change (passé, grille, occupation, absences, places gardées).
- `Slot` reçoit `inBreak: boolean` (vrai si le créneau chevauche un trou entre les plages d'ouverture) pour l'affichage tablette.
- Vérifier tous les appelants de `openRangesOn` (`grep -rn openRangesOn src`) : le planning (fond grisé de la pause) doit **garder** les vraies plages.
- Tests dans `engine.test.ts` : salon dans la pause → ok ; online dans la pause → `outside_hours` ; salon à cheval sur la pause → ok ; salon après la fermeture → refusé ; salon un jour fermé → refusé ; salon dans la pause avec le coiffeur absent → `busy` ; `inBreak` juste.

**B2. Écritures (intégration).** `tests/integration/` : `createAppointment` source salon dans la pause → créé ; source online → refus ; `rescheduleAppointment` par le client vers la pause → refus ; `rescheduleAppointmentAsSalon` vers la pause → ok ; série répétée depuis la tablette (`series.ts`, `recurrence.ts`) : vérifier qu'elle passe par l'audience salon et accepte la pause (sinon demander à Florent s'il le veut aussi pour les séries) ; `processWaitlist` n'offre jamais une place dans la pause ; `/api/mobile/v1/days` ne renvoie aucun créneau de pause.

**B3. Tablette.**
- `/equipe/reserver` : les créneaux de la pause apparaissent, avec une étiquette discrète « Pause » (couleur d'avertissement douce, pas de rouge), pour que l'équipe sache ce qu'elle fait.
- Planning, glisser-déposer : dans `drag-move.ts`, accepter une cible dans la pause (garder le refus avant l'ouverture et après la fermeture) et annoncer « Pause » dans le bloc fantôme au lieu de « Fermé » ; la confirmation `move-confirm.tsx` le rappelle. Le fond grisé de la pause reste dans le planning ; un RDV posé dedans s'affiche normalement par-dessus.
- Tests Playwright tablette : réserver un créneau de la pause → visible au planning ; `tests/e2e/glisser.spec.ts` : la note dit « Une position de test … dans la pause est Fermé : viser 14:00 ou 13:00 » → **mettre à jour** ces tests (la pause devient acceptée) et ajouter : glisser dans la pause → accepté ; avant l'ouverture → « Fermé ». Parcours client (mobile) : aucun créneau de la pause proposé.

**B4. Textes.** `docs/dossier-projet.md` : R-105, R-04 modifiée, D-132. Aucun texte client ne cite la pause (vérifier `src/modules/vitrine` : les horaires affichés au client gardent la pause, c'est voulu).

---

## C. Nouveau logo en haut à gauche de la tablette

### Décision de Florent → D-133

> **D-133** | La tablette (`/equipe`) affiche en haut à gauche **le logo fourni par le client au lot 31** (celui de l'icône de l'app, `docs/logo-app/elegance-logo-client.svg`), à la place du logo noir sur plaque ivoire | Florent, 5 décembre 2026

### Étapes

- Le fichier `docs/logo-app/elegance-logo-client.svg` est **carré** (1254 × 1254, tuile arrondie avec effets). Le copier dans `public/logo/elegance-logo-client.svg` (ou réutiliser `public/icone-app.png` s'il est identique : comparer). Vérifier qu'il s'affiche net à 40–48 px (sinon produire un PNG 192 × 192 avec le même outil que `mobile/scripts/make-icons.mjs`, sans dépendance nouvelle).
- `src/components/ui.tsx` : le composant `Logo` est utilisé par la tablette (`team-nav.tsx` largeur 60, `equipe/connexion/page.tsx` largeur 120) **et** ligne ~100 du même fichier (à identifier : savoir qui l'utilise avant de toucher). Ne pas changer le `Logo` partagé à l'aveugle : créer `TabletLogo` (carré, sans plaque ivoire, `alt="Elegance Strasbourg"`) et l'utiliser dans `team-nav.tsx` ; demander à Florent si l'écran de connexion de la tablette doit aussi changer (proposer oui).
- Vérifier la barre du haut de la tablette à 1194 × 834 et 1024 × 768 (iPad) : alignement, hauteur, rien ne déborde. Capture à montrer à Florent.
- Tests Playwright existants qui cherchent le logo par son nom : les garder verts.

---

## Fin du lot 33

1. `pnpm test:all` vert (lint, types, unitaires, intégration, Playwright mobile et tablette), ceux des lots précédents compris.
2. Parcours vérifiés au navigateur intégré : tablette 1194 × 834 (réserver dans la pause, glisser dans la pause, fiche sans email, doublon, logo) ; téléphone 390 × 844 (le client ne voit pas la pause).
3. `docs/reprise.md` (nouvel en-tête « lot 33 »), `docs/dossier-projet.md` (R-105, R-04, D-131 à D-133), `docs/decisions.md` (script `deploy/import-customers.sh`), `CLAUDE.md` (une ligne sur R-105 sous « Modules métier » et sur l'import au serveur sous « Commandes »).
4. Branche `lot-33-salon`, commit, puis **demander à Florent** avant de fusionner dans `main` et de déployer (`ssh n8n-velto "bash ~/elegance/deploy/update.sh"`, puis `/api/health`). Aucune migration attendue dans ce lot (si une apparaît : la signaler).
5. Puis l'import réel (A2) avec Florent.

---

# LOT 34

## D. Vraie version ordinateur du site client, « vraiment jolie »

### Décision de Florent → D-134

> **D-134** | Lot 34 : le site client a une **vraie mise en page ordinateur** dès 1024 px de large, sur **toutes les pages client** (accueil, réservation, confirmation, Mes rendez-vous, Mon compte, connexion, inscription, mot de passe, liste d'attente, pages légales, aide, désinscriptions). Sous 1024 px, **rien ne change** (téléphone et petite tablette gardent la colonne actuelle). Même charte vert et or (D-127), mêmes textes, mêmes étapes (aucune étape ni élément retiré ou regroupé). Une capture de l'accueil est validée par Florent avant de faire les autres pages (précise D-72, qui centrait la colonne de téléphone) | Florent, 5 décembre 2026

### Ce qui existe

- Gabarit `src/app/(client)/layout.tsx` : colonne `max-w-[430px]` centrée, fond fixe autour (`ClientBackdrop`, image paysage dès que l'écran est plus large que haut).
- La colonne de 430 px est aussi écrite en dur dans : `components/client/panel.tsx` (panneaux Mes RDV / compte / connexion, deux fois), `components/client/sheet.tsx` (feuille liste d'attente), `app/(client)/page.tsx` (barre « Réserver + Appeler » `c-bar`), `reservation/_components/booking-flow.tsx` (le parcours en plein écran). **Aucun** `md:`/`lg:` aujourd'hui dans le site client.
- Accueil (`page.tsx`) : `Arrival` en positions absolues calées sur 844 px de haut (animation d'ouverture `o-*` dans `client.css`), puis `.home-rest` : `ReviewsBadge`, phrase fidélité, `HoursLive`, `Access` (plan dessiné, `access-map-data.ts`), pied avec `LegalLinks`, `BookingBar`.
- Animations : `client.css` (« chaque classe a pour style de base son état final »), `prefers-reduced-motion` respecté. Tout texte qui cite carte/équipe/horaires vient de la base.
- Attention tests : le profil Playwright « tablette » fait **1194 px** de large et visite peut-être des pages client : la nouvelle mise en page s'y appliquera. Lancer la suite tôt pour voir ce qui casse, et corriger les tests (sélecteurs), pas le site.

### Méthode (pour garder la qualité avec un modèle moins coûteux)

1. Charger le skill de conception `impeccable:impeccable` (ou `design-taste-frontend:design-taste-frontend`) avant d'écrire du CSS, et lire `docs/design/README.md`, `src/app/(client)/client.css`, `components/client/ui.tsx`, les maquettes `docs/refonte-essai/maquettes/` et le fond `docs/refonte-essai/3-fond-ordinateur.jpg`.
2. **Avant tout code** : prendre des captures de référence de toutes les pages client à **390 × 844** (téléphone) avec Playwright et les garder dans le dossier scratchpad. À la fin, recapturer et comparer : **aucune différence** attendue sous 1024 px.
3. Faire l'**accueil** d'abord ; captures à 1280 × 800, 1440 × 900, 1920 × 1080 et 2560 × 1440 ; les montrer à Florent (SendUserFile) ; corriger jusqu'à son accord. Ensuite seulement les autres pages, dans l'ordre ci-dessous.
4. Après chaque page : captures aux 4 tailles + une à 1024 × 768 (iPad paysage) + 390 × 844 ; relire soi-même avec la grille de relecture (fin de section).
5. Toutes les règles de largeur passent par le préfixe `lg:` (1024 px). Ne pas toucher aux classes sans préfixe (c'est le téléphone).

### Direction visuelle (à respecter)

Un salon de barbier haut de gamme, sobre, beaucoup d'air, le fond vert et or visible et fixe. Pas de « template de site » : pas de grilles de cartes génériques, pas d'icônes décoratives en série, pas de dégradés nouveaux. On réutilise **exactement** les éléments existants (`cta`, `ghost`, `chip`, `.c-card`, `h1.font-display` italique avec règle or, `.t-gold`, Cormorant pour titres et chiffres, Manrope pour le texte, capitales espacées pour les petites étiquettes).

- **Largeur utile** : conteneur `lg:max-w-[1200px]` centré, marges `lg:px-12` ; les textes courants ne dépassent pas ~68 caractères par ligne.
- **Échelle** (ordinateur) : h1 de l'accueil 84–96 px (Cormorant italique), titres de section 44–52 px, texte 16–17 px, étiquettes 11–12 px capitales espacées 0,24–0,3 em.
- **En-tête ordinateur** (nouveau, `lg:` seulement, sur toutes les pages client) : à gauche le logo ivoire (`/logo/elegance-logo-ivoire.svg`, ~150 px) ; au centre des liens d'ancre discrets « Horaires », « Accès » (sur l'accueil ; ailleurs, retour à l'accueil) ; à droite « Mes rendez-vous » (icône agenda + texte) et le bouton or « Réserver ». Hauteur 76 px, transparent en haut de l'accueil, puis fond vert sombre translucide avec flou et liseré or fin après défilement. Sur téléphone, l'en-tête actuel ne change pas.
- **Accueil, arrivée** (plein écran, `min-h-[100dvh]`) : deux colonnes (7/5). Colonne gauche, alignée à gauche : petite étiquette « Coiffure homme et barbe · Schiltigheim », le titre « L’art de sublimer / votre style. » (2e ligne en or), la phrase, puis **côte à côte** « Réserver » (or) et « Contacter » (ghost), puis la ligne des trois mentions (Coupe homme · Taille de barbe · Sur rendez-vous) en une rangée avec de fins séparateurs or. Colonne droite : le **logo néon** entre ses deux faisceaux, agrandi (~360 px), même animation d'ouverture ; sous lui, l'avis Google (`ReviewsBadge`) et la phrase fidélité dans une `.c-card`. L'indicateur de défilement reste, centré en bas. Garder les classes `o-*` (l'ouverture se joue pareil, se saute au premier geste, `skipOpeningIfPlayed`) : les positions absolues calées sur 844 px deviennent un flux normal **seulement sous `lg:`** — tester que l'animation reste juste aux deux tailles.
- **Horaires et accès** : une section à deux colonnes. Gauche (5/12) : `HoursLive` dans une `.c-card`, titre de section, le jour encadré d'or, « Ouvert maintenant » lettre à lettre (inchangé). Droite (7/12) : `Access`, plan dessiné **plus grand** (il est déjà dessiné sur 1420 de large : vérifier qu'il s'adapte), adresse, boutons Google Maps / Waze, puis parking, bus, vélo en trois colonnes.
- **Pied de page ordinateur** : bande pleine largeur, fond vert très sombre, liseré or en haut ; trois colonnes : logo + phrase courte, adresse + téléphone (lien `tel:`), liens légaux ; « © Elegance Strasbourg ». Textes et liens identiques au pied actuel, plus l'adresse et le téléphone qui viennent de `SALON` / la base.
- **Barre « Réserver + Appeler »** (`c-bar`) : cachée dès `lg:` (l'en-tête porte « Réserver »).
- **Réservation** (`/reservation`, une étape par écran, l'historique du navigateur suit toujours les étapes) : sur ordinateur, une carte centrale de 1080 px max : à gauche (≈ 640 px) l'étape en cours, à droite un **récapitulatif collant** « Votre rendez-vous » (`.c-card`) qui se remplit au fil des étapes (prestation et prix, coiffeur, date et heure) avec, en haut, un fil d'étapes horizontal (1 Prestation · 2 Coiffeur · 3 Date · 4 Coordonnées · 5 Récapitulatif — reprendre les vrais noms des étapes de `BookingFlow`). Le récapitulatif ne fait que **montrer** l'état déjà connu de `BookingFlow` : aucune nouvelle règle, aucun calcul de prix nouveau (le prix vient de la carte déjà chargée). Étape « Quand ? » : la bande de jours reste (plus de jours visibles), les créneaux en grille de 5–6 colonnes. Boutons « Continuer » en bas à droite de la colonne d'étape, pas en barre pleine largeur. La feuille liste d'attente (`sheet.tsx`) devient une fenêtre centrée de 520 px.
- **Confirmation** : carte centrée 640 px, même contenu.
- **Panneaux** (Mes rendez-vous, Mon compte, connexion depuis l'accueil, `panel.tsx`) : sur ordinateur, **tiroir à droite** de 520 px, pleine hauteur, au-dessus de l'accueil assombri (clic dehors ou Échap = fermer, même comportement de retour que le panneau téléphone). Contenu identique (carte de fidélité, parrainage, liste d'attente…).
- **Pages de formulaire** (connexion, inscription, mot de passe, désinscriptions, offre d'attente) : carte centrée 480–560 px sous l'en-tête ordinateur.
- **Pages de lecture** (mentions légales, confidentialité, conditions, aide) : colonne de lecture 720 px, titres plus grands, sommaire collant à gauche si la page a des sections (aide, confidentialité), sinon rien.
- **Fond** : l'image paysage reste fixe ; le voile hors accueil reste. Vérifier à 2560 × 1440 : pas de bande, pas d'étirement visible.
- **Animations** : seulement celles qui existent (entrée des sections `in-view`, ouverture, lettre à lettre) ; aucune nouvelle animation lourde ; `prefers-reduced-motion` : tout s'affiche à l'état final.
- **Accessibilité** : contraste du texte sur le fond ≥ 4,5:1 (voile ou carte si besoin), focus clavier visible (anneau or), tiroir et fenêtre gèrent le focus (piège et retour), ordre de lecture logique, liens d'ancre de l'en-tête vers des `id` réels.

### Ordre des tâches du lot 34

1. Captures de référence 390 × 844 de toutes les pages client.
2. Gabarit (`layout.tsx`) : colonne de 430 px seulement sous `lg:` ; en-tête et pied ordinateur (nouveaux composants dans `components/client/`, par exemple `desktop-header.tsx`, `desktop-footer.tsx`, rendus cachés sous `lg:`).
3. Accueil → **validation de Florent sur captures**.
4. Réservation (toutes les étapes + feuille liste d'attente + confirmation).
5. Panneaux (tiroir) : Mes rendez-vous, Mon compte, connexion depuis l'accueil.
6. Pages de formulaire, puis pages de lecture.
7. Tests : Playwright — ajouter un profil ou des tests à **1440 × 900** pour les parcours clés (réserver de bout en bout, ouvrir Mes rendez-vous en tiroir et le fermer à Échap, en-tête « Réserver » visible, barre `c-bar` cachée) ; corriger les tests du profil tablette 1194 px que la nouvelle mise en page change. `pnpm measure:vitrine` avant/après : pas de recul notable (LCP, CLS).
8. Comparaison finale des captures 390 × 844 avant/après : identiques.

### Grille de relecture (à passer sur chaque capture ordinateur)

- L'œil sait où aller : un seul bouton or dominant par écran.
- Rien ne colle au bord ; alignements sur la même grille ; espacements réguliers (multiples de 8 px).
- Aucun texte posé directement sur une zone claire du fond sans voile ni carte.
- Les titres en Cormorant italique gardent leur règle or ; pas de police ou couleur nouvelle.
- 1024 × 768 : rien ne déborde ni ne se chevauche ; 2560 × 1440 : la page ne paraît pas vide (largeur utile 1200 px, fond qui respire autour).
- Téléphone 390 × 844 : identique à avant.

### Fin du lot 34

Comme le lot 33 : `pnpm test:all` vert, vérification sur ordinateur (1440 et 1920), tablette (1024 et 1194) et téléphone (390), docs à jour (`reprise.md`, D-134 dans `dossier-projet.md`, `CLAUDE.md` section « Page client » : préfixe `lg:` = ordinateur, en-tête et pied ordinateur), branche `lot-34-ordinateur`, accord de Florent sur les captures, puis fusion et déploiement annoncés.

---

## Messages de démarrage (à coller dans une nouvelle conversation, modèle Sonnet)

**Lot 33 :**

> On fait le lot 33 d'Elegance Strasbourg. Lis `CLAUDE.md`, l'en-tête de `docs/reprise.md`, puis `docs/plan-lots-33-34.md` (partie LOT 33) et suis-le étape par étape : A (fichier clients Treatwell, fiches sans email, doublons), B (réservation pendant la pause à la tablette seulement), C (nouveau logo de la tablette). Les décisions sont déjà prises dans le plan ; pour tout point qui n'y est pas tranché, pose-moi la question. Une règle = au moins un test. Mon fichier clients est dans `Téléchargements` (ne jamais le mettre dans le projet ni afficher son contenu). Je suis non technique : guide-moi pas à pas. Tu peux commiter sur une branche ; demande-moi avant de fusionner, de déployer ou de toucher à la base du serveur.

**Lot 34 :**

> On fait le lot 34 d'Elegance Strasbourg : la vraie version ordinateur du site client. Lis `CLAUDE.md`, l'en-tête de `docs/reprise.md`, puis `docs/plan-lots-33-34.md` (partie LOT 34) et suis-le dans l'ordre. Charge le skill de conception indiqué avant d'écrire du CSS. Fais d'abord les captures de référence téléphone, puis l'accueil ordinateur, et montre-moi les captures avant de faire les autres pages. Rien ne doit changer sur téléphone. Je suis non technique. Tu peux commiter sur une branche ; demande-moi avant de fusionner ou de déployer.
