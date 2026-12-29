# Elegance Strasbourg — Dossier projet

Version du 20 octobre 2026 — document de référence, il fait foi.

## Note de cadrage

Elegance Strasbourg remplace Planity par son propre site : une vitrine premium, une réservation mobile en moins d'une minute et un planning fiable sur tablette. C'est le document de référence du projet : il fait foi pour les règles et les décisions. Deux documents en découlent : le brief Claude Design et le dossier de transmission Claude Code.

### Le salon aujourd'hui

- **Activité** : coiffure masculine et barbe, d'après la carte (coupe, barbe, rasage, soin du visage, coloration).
- **Équipe** : 4 coiffeurs, dont 2 apprentis. Orhan et Enes, coiffeurs ; Kaan et Taha, apprentis. La seconde fiche de Kaan sur Planity est un doublon.
- **Horaires** : du mardi au samedi, de 10 h à 12 h et de 13 h à 19 h, pause commune à midi, uniquement sur rendez-vous. Adresse : 162 route de Bischwiller, 67300 Schiltigheim ; téléphone 03 88 97 74 68.
- **Outils** : Planity pour les réservations, un logiciel de caisse séparé, une tablette partagée au salon.
- **Clientèle** : francophone ; aucun nouveau client n'arrive par la marketplace Planity.
- **Réseaux** : Instagram @elegance\_strasbourg et Snapchat barb.hair ; domaine visé : elegance-strasbourg.com.
- **Identité** : logo ELEGANCE aux E en trois barres, signature « Bien plus qu'une coupe », valeurs « Style, Soin, Confiance », salon graphite, blanc, bois et lignes de lumière.

### Objectifs

1. Quitter Planity au plus vite, sans perdre un seul rendez-vous.
2. Faire réinscrire tous les clients sur l'app Elegance, sans import de fichier.
3. Réduire les lapins.
4. Donner au gérant une vue simple de l'activité, dont un chiffre d'affaires indicatif.
5. Porter une image de marque premium, d'abord sur mobile.

### Qui fait quoi

| Rôle | Accès | Peut |
| --- | --- | --- |
| Visiteur | Site public | Découvrir le salon, les prestations et les tarifs |
| Client | Compte avec email et mot de passe | Réserver, modifier ou annuler jusqu'à 48 h avant, revoir son historique |
| Équipe | Tablette du salon, session partagée | Tenir le planning, réserver pour un client, signaler un lapin |
| Gérant | Tablette, avec un code | Tout, plus prestations, tarifs, équipe, horaires, absences et chiffre d'affaires |

### Périmètre

La V1 réunit tout ce qu'il faut pour fermer Planity ; le reste attendra quelques semaines de données réelles.

**V1, pour quitter Planity**

- Vitrine : accueil, prestations et tarifs lus dans le catalogue de l'app, salon et équipe, contact et accès, pages légales.
- Réservation sur une seule page, inspirée de Planity : prestations, coiffeur ou « Sans préférence », créneau, identification, confirmation ; note au salon.
- Espace client : RDV à venir et passés, modification ou annulation dans les délais, « Reprendre le même RDV ».
- Notifications par email uniquement : confirmation avec ajout à l'agenda, rappel, modification ou annulation. Pas de SMS en V1.
- Planning tablette : une colonne par coiffeur, réservation pour un client, fiches clients, signalement des lapins.
- Gestion : prestations et tarifs, équipe, horaires, absences avec traitement des RDV concernés.
- Tableau de bord gérant : chiffre d'affaires indicatif, nombre de RDV, lapins.
- Socle : sécurité, sauvegardes, journal des actions, application installable sur tablette et mobile.

**Juste après le lancement**

- Statistiques détaillées : occupation par coiffeur, prestations phares, fidélité.
- Message « il est temps de repasser » quelques semaines après une coupe, avec désinscription possible.
- Avis clients vérifiés sur 4 critères, avec réponse du salon, et lien vers Google.
- Liste d'attente sur les créneaux libérés.
- Vue semaine et glisser-déposer dans le planning.

**Plus tard, si le besoin se confirme**

- Empreinte bancaire ou acompte contre les lapins.
- Cartes cadeaux en ligne.
- Rappels par SMS.
- Connexion avec Google ou Apple.
- Accès de chaque coiffeur à son planning depuis son téléphone.

**Hors périmètre** : encaissement, comptabilité, second salon, langues étrangères, marketplace, boutique en ligne.

### Principes

- La fiabilité passe avant les fonctionnalités.
- Une seule source de vérité : prestations, prix et horaires saisis une fois, affichés partout.
- Mobile d'abord pour les clients, tablette d'abord pour le salon.
- Un site premium est un site rapide : l'animation ne retarde jamais une action.
- Des données minimales, hébergées en Europe quand c'est possible, exportables à tout moment.
- Une maintenance à la portée du porteur du projet : architecture simple, mises à jour automatisées, alertes, guide d'exploitation.

### Stack envisagée

À confirmer à l'étape Code ; budget de fonctionnement estimé entre 45 et 60 € par mois, sans SMS.

| Besoin | Choix envisagé | Pourquoi |
| --- | --- | --- |
| Site et application | Next.js, TypeScript, Tailwind | Socle solide, que Claude Code maîtrise bien |
| Base de données et comptes | Supabase, offre Pro | L'offre gratuite se met en pause sans activité |
| Emails | Brevo | Société française ; les SMS s'activeront plus tard sans changer d'outil |
| Application installable | Serwist | Successeur maintenu de next-pwa |
| Planning tablette | Développement sur mesure | 4 colonnes fixes ; la vue par coiffeur de FullCalendar est payante |
| Animations | GSAP | Entièrement gratuit, idéal pour le logo vectoriel |
| Hébergement | Vercel, offre Pro | L'offre gratuite exclut l'usage commercial |

Sources : [Vercel](https://vercel.com/docs/platform/fair-use-policy) · [Supabase](https://supabase.com/pricing) · [Brevo](https://www.formalive.fr/avis-brevo/) · [Serwist](https://gist.github.com/nurmdrafi/f3ddef604f80dfd1a4139a7a8ddc76c8) · [FullCalendar](https://fullcalendar.io/premium) · [GSAP](https://webflow.com/blog/gsap-becomes-free)

### Feuille de route

1. Cadrage (Claude Chat) — validé : dossier projet.
2. Design (Claude Design) — validé : maquettes, direction A « Lumière ».
3. Développement (Claude Code) — validation : tests au vert, lot par lot.
4. Recette et bascule — validation : Planity fermé.

Les tests automatiques accompagnent chaque lot de code dès le premier jour, pas seulement la fin du projet.

## Carte des prestations

La carte retenue compte 10 prestations, dont 4 réservables seulement par téléphone ; le rasage complet pourra être ajouté plus tard depuis l'app. Les apprentis y ont leurs propres prestations « tarif formation », plus longues et moins chères : nous reprenons ce modèle, plus simple qu'un prix variable selon le coiffeur.

| Prestation | Prix | Durée | Réalisée par | Réservable en ligne |
| --- | --- | --- | --- | --- |
| Coupe homme | 18 € | 30 min | Coiffeurs | Oui |
| Coupe & taille de barbe | 28 € | 30 min | Coiffeurs | Oui |
| Coupe, tarif formation | 10 € | 45 min | Apprentis | Oui |
| Coupe & taille de barbe, tarif formation | 15 € | 45 min | Apprentis | Oui |
| Taillage barbe | 12 € | 15 min | Coiffeurs | Oui |
| Soin du visage à la vapeur | 25 € | 30 min | Coiffeurs | Oui |
| Coloration | 15 € | 30 min | Coiffeurs | Non |
| Tribal | 10 € | 30 min | Coiffeurs | Non |
| Défrisage | 10 € | 30 min | Coiffeurs | Non |
| Lissage brésilien | 60 € | 30 min | Coiffeurs | Non |

Source : [page Planity du salon](https://www.planity.com/elegance-strasbourg-67300-schiltigheim), consultée le 20 octobre 2026. Les 4 prestations par téléphone restent visibles en ligne, avec leur prix, leur durée et un bouton d'appel.

## Parcours de réservation

Le parcours reprend celui de Planity, que vos clients connaissent déjà : une seule page, où chaque étape validée se replie en un résumé modifiable. Ce que nous gardons et ce que nous améliorons tient en trois listes.

### Les cinq étapes

1. **Prestation** : la carte avec prix et durée ; un bouton « Ajouter une prestation à la suite ».
2. **Coiffeur** : un choix « Avec qui ? », réglé sur « Sans préférence » par défaut ; seuls les coiffeurs habilités apparaissent.
3. **Date et heure** : les prochains jours en accordéon, les créneaux libres du jour, « Voir plus », et un calendrier pour une date lointaine.
4. **Identification** : connexion ou création de compte ; déjà connecté, tout est pré-rempli. Une option : une note au salon de 300 caractères.
5. **Confirmation** : récapitulatif, rappel de la règle des 48 h, bouton Confirmer, puis email.

### L'espace client

- **Mes RDV** : à venir et passés, avec « Modifier », « Annuler » et « Reprendre le même RDV ».
- **Mes informations** : prénom, nom, téléphone, email, mot de passe, suppression du compte.
- Pas de favoris, contrairement à Planity : il n'y a qu'un salon.

### Ce que nous faisons mieux que Planity

- L'identité Elegance partout, là où Planity reste neutre.
- Aucun salon concurrent affiché, aucune pub pour l'application Planity.
- « Reprendre le même RDV » en un geste depuis l'historique.
- La date limite de modification affichée sur chaque RDV.
- Les prestations par téléphone avec un bouton d'appel direct.

### La fiche du salon à reprendre sur la vitrine

Planity montre une galerie de 6 photos, l'adresse avec carte, les horaires, l'équipe et des avis notés sur 4 critères : accueil, propreté, cadre et ambiance, qualité de la prestation. Le salon y répond aux avis. La vitrine Elegance reprend ces blocs, mis en scène dans l'identité de la marque.

## Règles métier

Ces 52 règles fixent le comportement du moteur de réservation : toutes sont décidées. Chacune deviendra un test automatique à l'étape Code ; changez son statut dès que vous la validez.

### Horaires et créneaux

| N° | Règle | Statut |
| --- | --- | --- |
| R-01 | Le salon est ouvert du mardi au samedi, de 10 h à 12 h et de 13 h à 19 h. | Décidé |
| R-02 | Tous les coiffeurs suivent ces horaires ; une exception individuelle passe par une absence (R-40). | Décidé |
| R-03 | Le gérant modifie les horaires et déclare les fermetures exceptionnelles : jours fériés, congés annuels. | Décidé |
| R-04 | Un créneau commence à l'heure pile ou à la demie, en ligne comme au salon, pour toutes les prestations (D-65, remplace D-39). Un RDV finit au plus tard à 19 h et ne chevauche jamais la pause, **sauf réservation faite par le salon (R-105, D-132)**. | Décidé |
| R-05 | Le dernier départ possible découle de la durée, sur la grille de 30 minutes ; la règle « dernier créneau à 18 h 30 » disparaît. Une prestation de 45 min part au plus tard à 18 h. | Décidé |
| R-06 | En ligne, un client réserve au plus tard 1 h avant le RDV et au plus tôt 6 semaines avant. | Décidé |
| R-07 | Le salon reçoit uniquement sur rendez-vous : pas de client sans RDV. | Décidé |

### Prestations et prix

| N° | Règle | Statut |
| --- | --- | --- |
| R-10 | Une prestation a un nom, une durée en multiple de 15 minutes et un prix. | Décidé |
| R-11 | Le gérant ajoute, modifie et retire des prestations. | Décidé |
| R-12 | Les apprentis ont leurs propres prestations « tarif formation », avec leur prix et leur durée. | Décidé |
| R-13 | Chaque prestation indique les coiffeurs habilités à la réaliser. | Décidé |
| R-14 | Le client ajoute des prestations à la suite dans un même RDV, avec le même coiffeur : durées et prix s'additionnent. | Décidé |
| R-15 | Toutes les prestations ont un prix fixe : aucune n'est sur devis. | Décidé |
| R-16 | Prix et durée sont figés dans le RDV ; une prestation retirée reste visible dans l'historique. | Décidé |
| R-17 | Une prestation non réservable en ligne est présentée « Sur devis » : elle reste affichée, avec « à partir de » son prix, sa durée et un bouton d'appel du salon (D-112). | Décidé |
| R-18 | Un RDV ne mélange pas prestations « Coiffeurs » et « Apprentis » : personne ne peut réaliser les deux ; l'autre catégorie est grisée, avec un message. | Décidé |

### Réservation

| N° | Règle | Statut |
| --- | --- | --- |
| R-20 | Le client choisit un coiffeur ou « Sans préférence », proposé par défaut. | Décidé |
| R-21 | Un coiffeur réalise une seule prestation à la fois et reste occupé pendant toute une coloration. | Décidé |
| R-22 | Un créneau n'est proposé que si le coiffeur est libre sur toute la durée : ni RDV, ni absence, ni pause. | Décidé |
| R-23 | Deux réservations sur le même créneau sont impossibles, même à la même seconde : la base refuse la seconde. | Décidé |
| R-24 | Un RDV créé est immédiatement confirmé. | Décidé |
| R-25 | Un client a au plus 5 RDV à venir en même temps (D-66, réglage), hors RDV répétés (D-87). | Décidé (précisée le 22/10/2026) |
| R-26 | Le salon réserve par téléphone ou au comptoir, pour un client inscrit ou pour une fiche sans compte qu'il crée sur place (D-70, D-76). | Décidé (modifiée le 21/10/2026) |
| R-27 | Pour réserver en ligne, le client s'inscrit lui-même ; le salon n'est pas soumis aux délais de R-06. | Décidé (modifiée le 21/10/2026) |
| R-28 | Un RDV est toujours au nom du titulaire de la fiche, même pris pour quelqu'un d'autre ; « Pour qui ? » donne le prénom du proche (D-80). | Décidé (précisée le 21/10/2026) |
| R-29 | Le client peut laisser une note au salon, de 300 caractères au plus. | Décidé |

### Modification et annulation

| N° | Règle | Statut |
| --- | --- | --- |
| R-30 | Le client modifie ou annule son RDV en ligne jusqu'à 1 h avant son début (D-63, réglage). | Décidé |
| R-31 | Passé ce délai, l'app affiche « Contactez le salon » avec un bouton d'appel. | Décidé |
| R-32 | Un RDV pris moins de 1 h avant ne se modifie pas en ligne : le client appelle le salon (D-63). | Décidé |
| R-33 | Le salon modifie ou annule un RDV à tout moment, et le client en est prévenu. | Décidé |

### Absences

| N° | Règle | Statut |
| --- | --- | --- |
| R-40 | Une absence couvre quelques heures, une journée ou une période, avec un motif ; elle remplace la notion d'indisponibilité. | Décidé |
| R-41 | Aucun créneau n'est proposé pendant une absence. | Décidé |
| R-42 | À la déclaration, l'app liste les RDV concernés ; pour chacun : confier à un collègue, proposer un autre créneau ou annuler avec excuses. | Décidé |
| R-43 | Aucun message ne part au client sans la confirmation du gérant ; chaque traitement est inscrit au journal. | Décidé |

### Statuts et chiffre d'affaires

| N° | Règle | Statut |
| --- | --- | --- |
| R-50 | Un RDV passe de Confirmé à Honoré, Non venu, Annulé par le client ou Annulé par le salon. | Décidé |
| R-51 | Une fois passé, un RDV est honoré par défaut ; l'équipe signale seulement les lapins, en un geste. | Décidé |
| R-52 | Chaque lapin s'ajoute à la fiche client ; après 2 lapins, le gérant peut bloquer la réservation en ligne du client, puis la débloquer. | Décidé |
| R-53 | Le chiffre d'affaires indicatif additionne les RDV honorés à leur prix figé, ajustable à la clôture. | Décidé |
| R-54 | Toute correction de montant à la clôture d'un RDV est inscrite au journal. | Décidé |
| R-55 | Ce chiffre sert de repère, sans valeur comptable : la caisse fait foi. | Décidé |

### Notifications

| N° | Règle | Statut |
| --- | --- | --- |
| R-60 | Un email de confirmation part dès la réservation, avec un lien d'ajout à l'agenda. | Décidé |
| R-61 | Un rappel par email part 24 h avant (D-64, réglage), pour les RDV pris plus tôt, avec la date limite de modification. | Décidé |
| R-62 | Pas de SMS en V1 : tous les messages partent par email ; le SMS pourra s'ajouter plus tard. | Décidé |
| R-63 | Quand le salon modifie ou annule un RDV, il appelle le client ; un email confirme le changement. | Décidé |
| R-64 | Le lendemain d'un RDV honoré, un email invite le client à laisser un avis. | Décidé |
| R-107 | **Notifications du salon** : les comptes clients cochés par le gérant (« Recevoir les notifications du salon », fiche client de l'espace gérant ; plusieurs possibles, au départ celui du gérant) reçoivent dans l'app Elegance une notification à chaque RDV **pris, déplacé ou annulé par un client** (site, app, place libérée de la liste d'attente). **Rien pour ce que fait l'équipe à la tablette**, rien pour le compte de démonstration d'Apple. Texte : prénom et initiale du nom, l'action, le jour, l'heure et le coiffeur (« Florent M. a pris RDV le mardi 12 janvier à 10:00 avec Orhan. »). Une notification de plus de 2 h en retard n'est plus envoyée. Aucune mise à jour de l'app | Décidé (Florent, 13 décembre 2026, D-138) |

### Comptes et accès

| N° | Règle | Statut |
| --- | --- | --- |
| R-70 | Le compte client demande prénom, nom, email et mot de passe ; le téléphone est **facultatif** (D-126) : un numéro saisi doit être valide, un champ vide n'enregistre aucun numéro. | Décidé |
| R-71 | Le compte se crée à l'étape d'identification de la première réservation (avant le récapitulatif), avec acceptation des conditions (D-44). | Décidé |
| R-72 | La tablette reste connectée en mode équipe : planning, RDV et fiches clients. | Décidé |
| R-73 | Les fonctions gérant demandent un code : tarifs, équipe, horaires, chiffre d'affaires, suppressions. | Décidé |
| R-74 | ~~Sur la tablette, qui modifie ou annule un RDV choisit son nom~~ **Modifiée au lot 35 (D-135)** : la tablette ne demande plus « Qui fait la modification ? », nulle part (RDV, réservation, séries, encaissement, coupe offerte, montant, absences, fiches). L'action reste inscrite au journal, signée « Équipe ». Les mentions « signé d'un prénom (R-74) » des autres règles et décisions sont caduques ; « Pour quel coiffeur ? » de l'encaissement hors rendez-vous (R-94) reste, il dit à qui compter le montant. | Décidé (Florent, 13 décembre 2026) |
| R-75 | Le gérant peut supprimer une fiche client, et un client peut supprimer son compte. | Décidé |
| R-76 | L'espace client regroupe ses RDV et ses informations. | Décidé |

**Liste d'attente et relance (lot 13)**

| R-80 | Un client connecté s'inscrit à la liste d'attente quand rien n'est libre : un ou plusieurs jours complets (14 au plus, dans l'horizon de réservation), un coiffeur ou « Sans préférence », une plage (matin avant midi, après-midi, journée). Refusé s'il reste une place qui lui convient (il la réserve) ; 5 inscriptions en cours au plus. | Décidé (D-73, D-99, D-101) |
| R-81 | Quand une place libre convient à une inscription, elle est offerte à **une seule personne** : la première inscrite, dans l'ordre d'inscription. Elle lui est gardée `waitlist_hold_minutes` (15 min, réglage), au plus jusqu'au délai minimal de réservation (R-06). | Décidé (D-100) |
| R-82 | Une place gardée n'est pas réservable en ligne par un autre client ; le salon peut la prendre. | Décidé (D-100) |
| R-83 | « Prendre cette place » crée le RDV par le chemin ordinaire (limite de RDV à venir R-25, délais, créneau encore libre revérifiés), clôt l'offre et l'inscription, et envoie la confirmation. À la limite de RDV, l'offre reste en cours : le client peut annuler un RDV, puis revenir avant la fin du délai. | Décidé |
| R-84 | « Pas cette fois » ou délai écoulé : la place passe à la personne suivante ; la même inscription ne se la voit pas reproposer, et reste sur la liste. Une place prise entre-temps rend l'offre « perdue ». | Décidé (D-100) |
| R-85 | « Quitter la liste d'attente » (page de l'offre) ou « Me retirer » (Mes rendez-vous) ferme l'inscription ; sa place gardée passe à la suivante. | Décidé |
| R-86 | Le traitement de la liste se lance après chaque place libérée (annulation, déplacement, absence ou fermeture retirée), après chaque réponse à une offre, et par le cron. Une inscription dont tous les jours sont passés se ferme. | Décidé (D-102) |
| R-87 | 15 jours (réglage `winback_after_days`) après son dernier RDV honoré, un client **avec compte** et sans RDV à venir reçoit une fois « Nous serions ravis de vous revoir » (une fois par visite, à partir de 8 h). Pas pour une fiche sans compte, un client désinscrit, bloqué en ligne ou supprimé. | Décidé (D-74, D-103) |
| R-88 | L'email de relance a un lien « Ne plus recevoir ces messages » (lien signé, page `/relance/desinscription`) ; désinscription, nouveau RDV ou lapin sont revérifiés à l'envoi. | Décidé (D-74) |
| R-89 | « Encaisser » (fiche RDV, tout RDV commencé qui n'est ni lapin ni annulé) envoie au terminal le montant de la fiche (le montant corrigé s'il y en a un, sinon le prix de la carte), signé d'un prénom (R-74). Refusé : montant à 0 € ou au-delà de 1 000 €, RDV déjà encaissé, terminal non relié ou injoignable. **Un seul encaissement en cours pour tout le salon** (un seul terminal) | Décidé (D-75, D-105) |
| R-90 | Le résultat du terminal ne compte qu'au succès : le montant réellement débité devient le montant encaissé du RDV (comme une correction, R-53) et le chiffre d'affaires du Bilan le lit, quel que soit le moyen de paiement ; l'entrée est au journal. Un refus ou une annulation ne change rien : le RDV reste à encaisser et on peut réessayer | Décidé (D-105) |
| R-91 | Le rappel de SumUp (webhook) est idempotent et ne se croit pas sur parole : l'adresse porte un secret, et le résultat est relu chez SumUp avant d'être enregistré. Un rappel en double, inconnu ou trop tôt est sans effet | Décidé (D-106) |
| R-92 | Un encaissement resté sans réponse plus de 5 minutes est clos « échoué » (terminal éteint, client parti) et le terminal est interrompu ; un paiement arrivé entre-temps l'emporte | Décidé (D-107) |
| R-93 | « Annuler sur le terminal » interrompt le terminal et clôt l'encaissement « annulé » ; si le client a déjà payé, le paiement est gardé et l'annulation est sans effet | Décidé (D-105) |
| R-94 | « Encaisser » dans la barre du planning (page `/equipe/encaisser`) : encaissement **hors rendez-vous** (passage sans RDV, produit, supplément) au terminal : montant libre au pavé numérique (de 0,01 € à 1 000 €), raccourcis de la carte qui s'additionnent, **coiffeur concerné obligatoire**, libellé facultatif (60 caractères), signé d'un prénom (R-74). Au succès, le montant entre dans le chiffre d'affaires du jour (heure du paiement) et dans celui du coiffeur, avec une mention « hors rendez-vous » ; il ne compte ni comme rendez-vous ni sur une fiche client. Mêmes garde-fous que R-89 à R-93 (terminal unique, abandon à 5 min, annulation) | Décidé (D-109) |
| R-95 | Sur le planning de la tablette, un RDV à venir ou en cours se **glisse** (appui long au toucher, glissement à la souris) vers une autre heure ou un autre coiffeur du même jour. Le bloc s'aligne sur la grille des créneaux du salon (`salon_slot_step_minutes`) et l'endroit est annoncé libre ou non pendant le glisser (pris, absence, fermé ou pause, passé). **Le dépôt ne déplace rien** : il ouvre une confirmation avec le prénom de qui déplace (R-74) ; la confirmation suit le chemin de « Modifier » (mêmes contrôles du serveur, email au client, email retenu pour un RDV à traiter, R-33, R-43). Un RDV terminé, annulé ou lapin ne se glisse pas ; changer de jour reste « Modifier » | Décidé (D-110) |
| R-96 | Carte de fidélité : un RDV **honoré** (R-51 : terminé et non signalé lapin) rapporte la **somme des points de ses prestations** (`service.loyalty_points`, réglable par le gérant ; barème de départ : 10 points coupe, coupe & barbe, soin et prestations sur devis ; 5 points taillage de barbe et tarifs formation ; **depuis le lot 31 (29 novembre 2026), coupe homme et coupe & barbe à 5 points, soit 20 passages pour une coupe offerte au lieu de 10, les points déjà gagnés restant acquis**, migration 0019). Rien pour un lapin, une annulation ou un RDV à venir. Les RDV d'avant l'activation du programme (`loyalty_started_at`) ne comptent pas : tout le monde part de zéro. L'encaissement hors RDV ne donne pas de points. Les gains s'écrivent à la demande, une fois par RDV (D-114) | Décidé (D-114) |
| R-97 | Si un RDV honoré devient « non venu » (ou est annulé), ses points sont retirés par une **écriture inverse** (jamais une suppression) ; si le lapin est retiré, les mêmes points sont rendus, même si le barème a changé entre-temps | Décidé (D-114) |
| R-98 | **100 points** (`loyalty_reward_threshold`) = **une coupe offerte**, utilisée **au salon** sur la fiche RDV de la tablette (« Utiliser la coupe offerte », visible dès le seuil, RDV commencé, ni lapin ni annulé ni encaissé) : confirmation et prénom obligatoires (R-74), 100 points débités, montant à encaisser baissé du prix de la prestation éligible (`service.loyalty_reward_eligible` : coupe homme et coupe & barbe, **offertes en entier** ; pas les tarifs formation ; une seule remise, la plus chère). Journal d'audit | Décidé (D-114) |
| R-99 | Une seule coupe offerte par RDV. « Annuler la coupe offerte » (erreur, avant encaissement) rend les points et rétablit le montant d'avant | Décidé (D-114) |
| R-100 | Le solde de points ne descend **jamais sous 0** : refusé par le module et par la base (déclencheur). Les points n'expirent jamais. Le gérant corrige un solde à la main (ajout ou retrait, motif obligatoire, journal) depuis la fiche client, et active ou arrête le programme depuis « Carte et tarifs » ; aucune récompense n'est liée à un avis Google | Décidé (D-114) |
| R-101 | Chaque jour, le cron supprime (comme R-75 : identité effacée, RDV passés gardés sans identité, journal « system » / motif « inactive ») les fiches dont la dernière activité date de plus de 3 ans : création de la fiche, dernier RDV (même annulé, ou à venir), dernière connexion, dernière visite du fichier repris. Les comptes de l'équipe sont exclus. 50 fiches au plus par passage | Décidé (D-121) |
| R-102 | **Notifications de l'app (iPhone, et Android depuis le lot 32)** : elles accompagnent les emails (l'email part toujours), seulement pour la **confirmation** (lot 31, demandée par le salon, réservation en ligne comme au salon ; une seule pour des RDV répétés), le rappel, la place libérée, un RDV **déplacé ou annulé par le salon** ; jamais pour l'avis ni la relance. Elles suivent les règles de l'email (RDV annulé, déplacé, « à traiter » ou email retenu : rien). L'autorisation se demande après la première réservation, jamais au démarrage ; l'appareil (jeton APNs sur iPhone, FCM sur Android) est rattaché au compte à la connexion, retiré à la déconnexion, effacé avec le compte (R-75, R-101). Un jeton qu'Apple ou Google ne reconnaît plus est oublié | Décidé (D-124) |
| R-103 | **Compte de démonstration Apple** (fiche client marquée `apple_review`, commande `pnpm review:account`) : ses RDV sont réels et visibles au planning avec l'étiquette « Test Apple, ne pas tenir compte » ; **aucun email** ne lui est jamais mis en file (donc aucune notification : R-102) ; ses RDV ne comptent **ni au Bilan ni à la fidélité** ; il peut **modifier et annuler à tout moment** jusqu'au début du RDV (délai de modification à 0 h pour lui seul). Le salon est prévenu le jour de l'envoi à Apple | Décidé (D-125) |
| R-104 | **Parrainage** : chaque client a un **code de parrainage unique** de 6 caractères tiré au hasard (sans I, O, 0 ni 1 ; jamais deux fois le même, garanti par la base), visible sur sa carte de fidélité (site et app) avec un bouton « Partager » (le lien ouvre l'inscription avec le code rempli). Un **nouveau client** (aucune visite honorée avant le jour du parrainage, aucun passage repris de l'ancien fichier) donne ce code **à l'inscription** (site ou app, champ facultatif ; code inconnu ou client déjà venu : refus sur le champ), ou le **gérant** le pose sur sa fiche (tablette, code gérant, journal) ; un seul parrain, jamais soi-même ni son propre filleul. À la **première visite honorée** du filleul (R-51) depuis le jour du parrainage, le parrain **et** le filleul reçoivent chacun `referral_points` points (**5**, réglage en base ; 0 arrête le parrainage) sur leur carte. **Pas de plafond** de filleuls. Si cette visite devient un lapin, les points sont retirés aux deux (écriture inverse, jamais sous 0, R-100) puis rendus à la visite honorée suivante. Rien pour le compte de démonstration Apple ni quand la fidélité est arrêtée. Le gérant peut retirer un parrain posé par erreur tant que les points ne sont pas donnés | Décidé (D-128) |
| R-105 | **Pause du salon** : la pause (le temps entre deux plages d'ouverture d'un même jour) est **réservable à la tablette par toute l'équipe**, sans code gérant. Elle reste **toujours fermée aux clients** (site, app, liste d'attente, modification par le client). Les autres limites ne changent pas : jour fermé, fermeture exceptionnelle, absence ou RDV du coiffeur, grille de 30 minutes, fin au plus tard à l'heure de fermeture (19 h). À la tablette, les créneaux de la pause sont marqués « Pause » | Décidé (Florent, 5 décembre 2026) |
| R-106 | **Changer la prestation d'un RDV à la tablette** (fiche RDV du planning, bouton « Changer la prestation ») : même heure, même coiffeur, nouvelles prestations de la carte (une ou plusieurs ; règle R-18 des catégories). Possible sur un RDV à venir, en cours ou terminé, tant qu'il n'est ni annulé ni lapin, **ni encaissé ou en cours d'encaissement, ni avec une coupe offerte utilisée**. Le prix suit la carte et **un montant corrigé à la main est effacé** (retour au prix de la carte, affiché avant de confirmer). Si la nouvelle durée **chevauche le RDV suivant du coiffeur, c'est refusé** (R-23). Si elle **dépasse la fermeture ou tombe sur une absence**, ou si le coiffeur **n'est pas habilité** à une prestation : avertissement puis « Êtes-vous sûr ? » Oui / Non. Le client reçoit un email « prestations modifiées » et sa notification, **sauf si le RDV a déjà commencé**. Journal (`appointment.services_changed`) | Décidé (Florent, 13 décembre 2026, D-136) |
| R-108 | **Ajout rapide au planning** : toucher une heure libre d'une colonne ouvre le panneau « Nouveau rendez-vous » à droite (heure arrondie à la grille du salon, réglable par −/+), avec la recherche de client ou une nouvelle fiche sans compte, « Pour qui ? », les prestations (plusieurs possibles) ; rien n'est créé avant « Réserver », qui suit le chemin de la réservation par le salon (mêmes contrôles, pause réservable R-105, email de confirmation). Toucher un RDV ouvre sa fiche, glisser le planning ne crée rien | Décidé (Florent, 13 décembre 2026, D-137) |
| R-109 | **Historique « Activité » à la tablette** : un onglet « Activité » de la barre de la tablette liste, du plus récent au plus ancien et par jour, les RDV **pris, déplacés ou annulés par un client** (mêmes actions que R-107 : site, app, place libérée de la liste d'attente ; **jamais les actions de l'équipe**, qui noieraient la liste) : heure de l'action, nom du client, action, jour, heure et coiffeur du RDV, prestations, origine (Site, App, Liste d'attente). Une pastille sur l'onglet compte les actions pas encore vues (relue chaque minute) ; ouvrir l'onglet les marque vues (étiquette « Nouveau » à cet affichage). Toucher une ligne ouvre le planning du jour du RDV (et sa fiche s'il est encore au planning). **Gardé 60 jours**, puis effacé. Ouvert à toute l'équipe, sans code gérant. Rien dans l'app | Décidé (Florent, 13 décembre 2026, D-139) |
| R-110 | **Corriger l'heure d'un RDV en cours ou passé** : à la tablette, l'équipe déplace un RDV **en cours ou terminé** (confirmé, ni annulé ni lapin) vers un créneau **en cours ou passé**, pour que le planning, la fidélité et le Bilan disent vrai (le client est passé à une autre heure ou chez un autre coiffeur). Par le glisser-déposer (même jour) et par « Déplacer » (autre jour), **jusqu'à 7 jours en arrière** (à partir de minuit, heure de Paris, il y a 7 jours), pas plus loin. Mêmes contrôles qu'un déplacement (coiffeur libre, absence, salon ouvert, pause comprise R-105, grille) ; seule l'interdiction « dans le passé » est levée, **pour le salon seulement** (site, app et liste d'attente inchangés). Un RDV terminé ne va que vers un créneau déjà commencé ou passé ; un RDV à venir ne va pas dans le passé. Avant d'enregistrer, la confirmation dit que le RDV est déjà commencé ou passé. **Aucun email, rappel ni notification au client** quand la nouvelle heure est déjà commencée ou passée, aucun avis « Activité » (R-109) ; vers une heure à venir, c'est un déplacement ordinaire avec son email (R-33). Journal : un déplacement, signé « Équipe ». Points de fidélité, coupe offerte et encaissement restent attachés au RDV ; montant et Bilan suivent la nouvelle date | Décidé (Florent, 16 décembre 2026, D-140) |
| R-111 | **Échanger des RDV déjà commencés ou passés entre coiffeurs** : à la tablette, glisser un RDV commencé ou passé (7 jours au plus, R-110) sur le RDV d'un autre coiffeur, ou « Changer de coiffeur » dans sa fiche, propose l'**échange** : chacun prend le RDV de l'autre, après confirmation. Tout ou rien, dans une seule transaction : coiffeurs habilités, sans absence, sans chevauchement après l'échange ; un RDV à venir n'est jamais échangé. Un lapin peut être en face, jamais glissé lui-même. **Aucun email, aucune notification au client.** Le Bilan suit le nouveau coiffeur ; une ligne au journal par RDV | Décidé (Florent, 29 décembre 2026, D-141) |
| R-112 | **Mode clair ou sombre de la tablette** : un bouton de la barre change le thème de tout l'espace `/equipe`. Sombre au départ ; le choix est gardé **sur l'appareil** (chaque tablette, chaque ordinateur a le sien). Le site client et l'app ne changent pas | Décidé (Florent, 29 décembre 2026, D-142) |
| R-113 | **Coiffeur complet, salon libre** : sur le site, quand le coiffeur choisi est complet un jour où d'autres coiffeurs habilités ont de la place, l'étape « Quand ? » donne leurs prénoms et un bouton « Voir ces horaires » (passe en « Sans préférence » sur ce jour). Même message si le premier jour libre du coiffeur choisi est plus tard que celui d'un collègue. La liste d'attente reste proposée | Décidé (Florent, 29 décembre 2026, D-146) |
| R-114 | **Ancien client sans compte** : l'écran de connexion du site dit à tous « Première réservation ici ? Créez votre compte, même si vous êtes déjà client du salon. » Le texte ne dépend jamais de l'adresse saisie (il ne révèle pas qui est client) | Décidé (Florent, 29 décembre 2026, D-146) |

## Journal des décisions

Le 20 octobre 2026, 57 décisions ont fixé le cadre du projet ; le 21 octobre 2026, les demandes du salon ont ajouté D-63 à D-75, puis le lot 10 D-76 à D-82, le lot 11 D-83 à D-92 ; on ne revient sur l'une d'elles qu'en l'écrivant ici.

| N° | Décision | Raison |
| --- | --- | --- |
| D-01 | Un seul salon | Aucun second salon envisagé |
| D-02 | Site en français uniquement | Clientèle francophone |
| D-03 | Horaires communs : du mardi au samedi, 10 h–12 h et 13 h–19 h | Toute l'équipe travaille aux mêmes heures |
| D-04 | Une prestation occupe le coiffeur toute sa durée, coloration comprise | Pas de second client pendant une pose ; moteur plus simple |
| D-05 | Compte client complet, avec email et mot de passe | Un vrai compte, comme sur Planity ; connexion par code écartée |
| D-06 | Modification et annulation en ligne jusqu'à 48 h avant (remplacée par D-63) | Au-delà, le client appelle le salon |
| D-07 | Paiement au salon uniquement | Pas de paiement en ligne en V1 |
| D-08 | Chiffre d'affaires indicatif, sans comptabilité | La caisse existante reste l'outil d'encaissement |
| D-09 | Aucun import de fichier clients, même s'il était possible | Tous les clients se réinscrivent sur l'app Elegance |
| D-10 | Le gérant gère la carte | Carte évolutive |
| D-11 | Une tablette partagée au salon, une colonne par coiffeur | Organisation actuelle de l'équipe |
| D-12 | Maintenance assurée par vous, pour le compte du salon | Votre choix |
| D-13 | Lancement dès que possible | Aucune échéance imposée |
| D-14 | L'outil à remplacer est Planity, pas Treatwell | Constaté lors de la visite de la page du salon |
| D-15 | Pas de SMS en V1, emails uniquement | Votre choix ; le SMS reste possible plus tard |
| D-16 | Parcours de réservation calqué sur Planity, sur une seule page | Déjà connu des clients, éprouvé |
| D-17 | Apprentis : prestations « tarif formation » distinctes | Pratique actuelle sur Planity, plus simple qu'un prix par coiffeur |
| D-18 | Le salon réserve uniquement pour des clients qui ont un compte | Un client sans compte s'inscrit lui-même |
| D-19 | Coloration, tribal, défrisage et lissage brésilien : sur appel uniquement | Pratique actuelle sur Planity |
| D-20 | En cas de changement décidé par le salon, l'équipe appelle le client | Votre choix ; un email confirme ensuite |
| D-21 | Équipe de 4 : Orhan et Enes coiffeurs, Kaan et Taha apprentis | La seconde fiche de Kaan sur Planity est un doublon |
| D-22 | Taillage barbe à 12 € ; rasage complet retiré de la carte | Le rasage pourra être ajouté plus tard depuis l'app |
| D-23 | Uniquement sur rendez-vous | Pas de client sans RDV à gérer dans le planning |
| D-24 | Bascule dès que l'app est prête | Planity est sans engagement |
| D-25 | Nom de domaine visé : elegance-strasbourg.com | Votre choix ; disponibilité à vérifier avant achat |
| D-26 | Coloration à 15 € ; toutes les prestations ont un prix fixe | Votre choix ; plus de prestation sur devis |
| D-27 | Pas de réservation pour un proche : le RDV reste au nom du titulaire du compte | Éviter les fonctions peu utiles ; la note au salon suffit |
| D-28 | Site sombre | Votre choix |
| D-29 | L'animation d'intro est une référence de style, pas un élément du site | Le motion design est à créer à l'étape Design |
| D-30 | Pas de séance photo : le site utilise les 6 photos actuelles | Votre choix ; l'équipe est présentée sans portrait |
| D-31 | Logo manuscrit « Strasbourg » réservé au salon | Pas de fichier vectoriel ; à reconsidérer si l'enseigniste le fournit |
| D-32 | Direction artistique A « Lumière » ; police Sora ; aucun coin arrondi | Validée à l'étape Design |
| D-33 | Logo noir uniquement, toujours sur une plaque ivoire | Choix de l'étape Design ; la version ivoire n'est pas utilisée |
| D-34 | Paiement en ligne non développé en V1, même désactivé | D-07 ; les maquettes de paiement restent en archive |
| D-35 | Blocage après lapins décidé par le gérant, pas automatique | R-52 fait foi ; le design proposait une suspension automatique |
| D-36 | Soin du visage réservable en ligne, tribal sur appel | La carte de ce document fait foi ; la livraison design les avait inversés |
| D-37 | Pages ordinateur dérivées du mobile par Claude Code | Non dessinées ; conteneur de 1 200 px, grilles de 2 à 3 colonnes dès 1 024 px |
| D-38 | Avis développés mais masqués jusqu'à leur lancement | Prévu juste après la V1 ; aucun avis sur l'accueil |
| D-39 | Créneaux de 30 minutes en ligne, de 15 minutes au salon (modifie R-04) (remplacée par D-65) | Parcours familier de Planity ; le salon garde la finesse pour combler les trous laissés par un RDV de 45 min |
| D-40 | « Sans préférence » attribue le coiffeur qui a le moins de RDV ce jour-là ; à égalité, l'ordre d'affichage (précise R-20) | Répartition équitable de la charge, règle simple et prévisible |
| D-41 | Le salon est limité à 2 RDV à venir par client (R-25) mais peut réserver pour un client bloqué en ligne (R-52) (limite portée à 5 par D-66) | Le blocage ne vise que la réservation en ligne |
| D-42 | L'inscription ne bloque pas sur la vérification de l'email : l'email de confirmation en tient lieu (précise R-71) | Ne pas casser le parcours de réservation ; le mot de passe oublié passe par l'email |
| D-43 | La suppression d'un compte efface le nom, le téléphone et l'email, et garde les RDV passés sans identité (précise R-75) | Le chiffre d'affaires et le journal restent justes |
| D-44 | Le compte se crée à l'étape 4 du parcours (« Créer mon compte »), et non au clic sur « Confirmer » (précise R-71) | Parcours de la maquette ; un abandon laisse un compte sans RDV, sans conséquence |
| D-45 | « Mot de passe oublié » fait partie de la V1 : lien par email, réponse identique que l'adresse ait un compte ou non | Sans lui, un client qui oublie son mot de passe est bloqué (D-42) |
| D-46 | « Modifier » change le jour, l'heure et le coiffeur ; les prestations et leur prix restent ceux du RDV (précise R-30). Pour changer de prestation : annuler puis reprendre un RDV | Prix et durée figés (R-16) ; c'est le sens de l'email « Votre rendez-vous est déplacé » |
| D-47 | Un client peut déplacer son RDV vers un créneau dans moins de 48 h ; le RDV n'est plus modifiable en ligne ensuite (précise R-30, R-32) | Même souplesse qu'à la réservation ; R-32 se déduit de R-30 : modifiable si on est à 48 h ou plus du début |
| D-48 | Un client ne peut pas supprimer son compte tant qu'un RDV tombe dans les 48 h : « Contactez le salon ». Les RDV à plus de 48 h sont annulés avec la suppression (précise R-75) | On ne contourne pas la règle des 48 h en supprimant son compte |
| D-49 | Changer son email, changer son mot de passe ou supprimer son compte demande le mot de passe actuel (précise R-76) | Une session laissée ouverte ne suffit pas à prendre le compte |
| D-50 | La tablette du salon se connecte avec un compte « équipe » unique, session longue (précise R-72) | Plus sûr qu'un code partagé ; le compte se révoque si la tablette est perdue |
| D-51 | Quand le salon modifie un RDV, il change le jour, l'heure et le coiffeur ; pour une autre prestation, il annule et refait un RDV (précise R-33, comme D-46) | Prix et durée figés (R-16) |
| D-52 | Quand le salon modifie ou annule un RDV, l'email part automatiquement à la validation, avec un texte « suite à notre échange » (précise R-63) | Le client est toujours prévenu |
| D-53 | Le code gérant a 6 chiffres ; l'espace gérant se reverrouille 5 minutes après la dernière action ou en le quittant ; essais limités (précise R-73) | Sécurité des fonctions gérant sur une tablette partagée |
| D-54 | Un lapin se signale dès l'heure de début du RDV et se corrige ; un RDV terminé n'est ni modifié ni annulé par le salon ; le compteur de lapins se déduit des RDV « non venu » (précise R-33, R-51, R-52) | Pas de tâche programmée ; l'historique reste vrai |
| D-55 | L'équipe déclare une absence et prépare le traitement des RDV touchés depuis la tablette ; le code gérant n'est demandé que pour confirmer, donc avant tout email au client (précise R-42, R-43, R-73) | Un coiffeur malade ne doit pas attendre que le gérant déverrouille la tablette ; R-43 reste respectée |
| D-56 | Le traitement d'un RDV touché s'applique tout de suite au planning (déplacé ou annulé), mais ses emails restent en attente jusqu'à la confirmation du gérant, qui les envoie d'un coup ; l'équipe appelle les clients entre-temps (précise R-43, D-20, D-52) | Planning toujours vrai, créneaux libérés sans attendre, aucun message sans accord du gérant |
| D-57 | Fermeture exceptionnelle, nouveaux horaires, départ d'un coiffeur ou habilitation retirée qui touchent des RDV déjà pris suivent le même circuit que les absences : liste des RDV touchés, déplacement ou annulation avec excuses, confirmation du gérant avant email ; « confier à un collègue » n'est proposé que si un collègue habilité est libre (précise R-03, R-13, R-42) | Un seul circuit à apprendre et à tester ; aucun RDV oublié un jour de fermeture |
| D-58 | L'invitation à un avis (R-64) est un email avec un seul bouton « Laisser un avis », qui mène à la page d'avis externe du salon (lien dans les réglages, `review_url`). Pas de grille de notes dans l'email, aucun avis enregistré chez nous (précise R-64, D-38). Sans lien renseigné, aucune invitation ne part. Chaque email contient « Ne plus recevoir ces invitations » | Décidé par Florent le 20 octobre 2026 : une page externe ne reçoit pas la note choisie depuis un email ; le réglage évite d'envoyer un bouton qui ne mène nulle part |
| D-59 | Le rappel (R-61) est programmé à la réservation et à chaque déplacement, 72 h avant (réglage). Il ne part pas pour un RDV annulé ou déplacé depuis ; il attend tant que le RDV est « à traiter » (absence, fermeture…), puis part si le RDV tient encore (précise R-61, R-43) (délai porté à 24 h par D-64) | Le client ne reçoit jamais un rappel qui contredit ce que le salon lui a dit |
| D-60 | Le tableau de bord (« Bilan ») est une fonction gérant : il demande le code (précise R-73, R-53). Il montre aujourd'hui, la semaine (lundi au dimanche) ou le mois, avec des flèches « précédent / suivant » pour revenir en arrière, jamais dans le futur | Le chiffre d'affaires par membre ne se lit pas sur une tablette partagée ; flèches décidées par Florent le 20 octobre 2026 |
| D-61 | Au bilan, « Rendez-vous » compte les RDV non annulés de la période (honorés, en cours, à venir et lapins) ; le chiffre d'affaires compte seulement les honorés (R-51), au prix figé ou au montant corrigé (précise R-53) | Comme la maquette : la ligne d'un membre qui a un lapin le compte dans ses RDV, pas dans son chiffre |
| D-62 | Toute l'équipe peut corriger le montant encaissé d'un RDV, en choisissant son nom (R-74), dès qu'il a commencé et tant qu'il n'est ni lapin ni annulé. Montant de 0 à 1 000 €, ou retour au prix de la carte. Chaque correction est inscrite au journal avec l'ancien et le nouveau montant (précise R-53, R-54) | Le coiffeur qui encaisse note l'écart sur le moment, sans le code gérant ; décidé par Florent le 20 octobre 2026 |
| D-63 | Le client modifie ou annule son RDV en ligne jusqu'à **1 h** avant son début, au lieu de 48 h (modifie R-30, R-32, D-06 ; D-47 et D-48 suivent ce délai) | Demande du salon, 21 octobre 2026 ; la liste d'attente (D-73) reprendra les créneaux libérés tard |
| D-64 | Le rappel part **24 h** avant le RDV, au lieu de 72 h (modifie R-61, D-59) | Demande du salon, 21 octobre 2026 : avec un délai de 1 h, un rappel la veille suffit |
| D-65 | Un RDV commence **toujours à l'heure pile ou à la demie**, en ligne comme au salon, quelle que soit la prestation (modifie R-04, remplace D-39) | Demande du salon, 21 octobre 2026 ; après une prestation de 45 min, le quart d'heure suivant reste libre |
| D-66 | Un client a au plus **5** RDV à venir, au lieu de 2 (modifie R-25, D-41) | Demande du salon, 21 octobre 2026 : un parent réserve aussi pour ses enfants |
| D-67 | L'email d'avis mène au lien direct « Donner un avis » de Google et propose aussi « Prendre un nouveau RDV » (précise D-58) | Lien reçu le 21 octobre 2026 |
| D-68 | Au planning, les RDV pris en ligne et ceux pris par le salon ont deux couleurs ; le panneau de droite se replie pour agrandir le planning | Demandes du salon et de Florent, 21 octobre 2026 |
| D-69 | Icône de l'application : le « E » du logo, ivoire sur fond noir (exception à D-33). Le site s'installe sur l'écran d'accueil (tablette et téléphones) ; **pas d'App Store** pour l'instant | Florent, 21 octobre 2026 : publier un site emballé sur l'App Store est souvent refusé par Apple et coûte 99 $ par an |
| D-70 | **Codé (lot 10), précisé par D-76 à D-82.** Le salon réserve depuis la tablette pour une personne sans compte (nom et téléphone) ; le fichier clients du salon (export Treatwell) est importé en fiches sans compte, rattachées au compte si la personne s'inscrit ensuite (modifie R-26, D-09, D-18) | Florent, 21 octobre 2026 : fichier du salon lui-même ; le planning ne montre plus deux RDV au même nom |
| D-71 | **Codé (lot 11), précisé par D-83 à D-92.** Depuis la tablette, un RDV se répète : toutes les 1, 2, 3 ou 4 semaines, ou chaque mois (même date ou même jour, par exemple « 2e mardi »), jusqu'à une date ou un nombre de fois, 6 mois au plus. Les dates impossibles sont sautées et affichées ; la série échappe à la limite de R-25 ; on annule « ce RDV » ou « celui-ci et les suivants » ; un seul email liste les dates, chaque RDV a son rappel | Florent, 21 octobre 2026 : comme Planity, renouvelée au besoin |
| D-72 | **À coder (lot 12).** L'interface client devient une seule page de réservation, sans photos ni onglets, en motion design poussé, avec les horaires et un plan animés ; les pages légales restent, en liens discrets ; sur ordinateur, la même page centrée (remplace la vitrine du lot 6, D-30, D-37) | Le salon trouve la vitrine trop « site internet » ; maquettes à refaire avec Claude Design |
| D-73 | **Codé (lot 13), précisé par D-99 à D-104.** Liste d'attente : quand rien n'est libre, le client s'inscrit pour un ou plusieurs jours, un coiffeur ou « Sans préférence » et une plage (matin, après-midi, journée). Quand une place qui lui convient se libère, elle lui est gardée quelques minutes, une personne à la fois (D-100) | Demande du salon, 21 octobre 2026 |
| D-74 | **Codé (lot 13), précisé par D-103.** 15 jours après son dernier RDV honoré, un client avec compte et sans RDV à venir reçoit une fois « Nous serions ravis de vous revoir », avec un bouton pour réserver, « Reprendre le même RDV » et un lien de désinscription (délai en réglage) | Demande du salon, 21 octobre 2026 |
| D-75 | **Codé au lot 14 (D-105 à D-108).** La fiche RDV envoie le montant au terminal SumUp Solo (Cloud API SumUp) ; le résultat revient tout seul et devient le montant encaissé (précise D-08, R-53) | Le salon tape aujourd'hui le montant dans l'application SumUp ; le Solo accepte les paiements lancés à distance |
| D-76 | Une fiche sans compte, créée à la tablette, demande **prénom, nom et téléphone** ; l'email est facultatif. Un email ne sert qu'à une fiche ; un numéro déjà connu est signalé et la tablette propose de choisir la fiche existante, ou de créer quand même (une famille partage un numéro). L'équipe corrige une fiche sans compte en choisissant son nom (R-74) ; une fiche avec compte appartient à son titulaire (précise D-70, R-26) | Florent, 21 octobre 2026 |
| D-77 | Import du fichier du salon : seulement les clients **venus dans les 3 dernières années** et qui ont **un téléphone ou un email** ; seuls le prénom, le nom, le téléphone, l'email, le nombre de visites et la date de la dernière visite sont repris (rien d'autre : ni genre, ni dépense, ni adresse). L'import se fait par une commande lancée par Florent, rejouable sans doublon, sur la base locale d'abord ; en ligne seulement avec son accord (précise D-70) | Florent, 21 octobre 2026 : 1 968 fiches sur 3 313 lignes de l'export Treatwell du 25 août 2026 ; le salon prend aujourd'hui ses RDV sur Planity |
| D-78 | **Aucun email groupé** à l'import. Le salon prévient ses clients par ses réseaux, et le **premier email** reçu par une fiche importée dit d'où vient l'adresse (fichier clients du salon) et comment la faire effacer ; la page Confidentialité le dit aussi | Florent, 21 octobre 2026 ; plafond de Brevo gratuit (300 emails par jour) ; à faire valider avec les textes légaux |
| D-79 | Une personne qui **s'inscrit avec l'email d'une fiche sans compte** retrouve cette fiche (rattachement automatique, avec ses RDV et son historique). Le même téléphone seul ne rattache rien : les fiches au même numéro se signalent sur la fiche client, et le **gérant les fusionne** (code gérant) ; la fiche qui a un compte reste toujours, deux comptes ne se fusionnent pas | Florent, 21 octobre 2026 : le site ne vérifie pas l'email à l'inscription (D-42), risque de prise de fiche jugé faible |
| D-80 | « **Pour qui ?** » : en ligne comme à la tablette, un champ facultatif donne le prénom du proche (40 caractères au plus). Au planning, le proche en premier, le titulaire en petit (« Inès · Lina M. ») ; la fiche RDV, Mes rendez-vous et les emails le rappellent (précise R-28) | Florent, 21 octobre 2026 : le client en ligne garde cette possibilité |
| D-81 | Une fiche sans compte qui a un email reçoit les mêmes emails qu'un client inscrit (confirmation, rappel, modification, annulation, invitation à un avis) ; « Gérer mon rendez-vous » y devient « **Créer mon compte** », et les changements passent par le téléphone du salon. Sans email, rien ne part et la tablette le dit | Florent, 21 octobre 2026 |
| D-82 | Planning : la case du RDV est **entièrement remplie** de sa couleur (or en ligne, ivoire au salon, texte noir) ; un RDV honoré garde sa couleur assombrie, un lapin redevient sombre au contour brique. Replié, le résumé du jour ne prend plus de colonne : seule une **languette avec la flèche** dépasse du bord droit (précise D-68) | Retour de Florent sur le lot 9, 21 octobre 2026 |
| D-83 | Une série se crée **depuis la fiche d'un RDV** du planning (panneau de droite), bouton « **Répéter ce RDV** » : ce RDV devient le premier de la série. Toute l'équipe le peut, en choisissant son nom (R-74), sans code gérant ; jamais en ligne (précise D-71) | Florent, 22 octobre 2026 : comme l'application de son ami, tout se fait en touchant le RDV |
| D-84 | Coiffeur d'une série : un coiffeur précis (par défaut celui du RDV) ou « Sans préférence ». Avec un coiffeur précis, une date où il est pris ou absent est **sautée** ; avec « Sans préférence », chaque date prend un coiffeur libre, le moins chargé ce jour-là (D-40). Chaque date sautée est listée avec sa raison et un raccourci « Réserver à une autre heure » (précise D-71) | Florent, 22 octobre 2026 |
| D-85 | « Chaque mois » : **même date** (un RDV le 31 saute les mois sans 31) ou **même jour** (« 2e mardi », du 1er au 4e ; « dernier mardi » quand le premier RDV est le dernier mardi du mois) (précise D-71) | Florent, 22 octobre 2026 |
| D-86 | Fin d'une série : « **N rendez-vous en tout** », celui de départ compris, ou « **jusqu'au** » une date ; jamais plus de **6 mois** après le premier RDV. Avec N, une date impossible est remplacée par la suivante de la règle, pour obtenir N RDV dans la limite des 6 mois (précise D-71) | Florent, 22 octobre 2026 : la documentation de Planity ne dit pas comment il compte ; le client qui veut 6 coupes en attend 6 |
| D-87 | Les RDV d'une série **ne comptent pas** dans la limite de RDV à venir (R-25) : ni pour la série elle-même, ni quand le client réserve ensuite en ligne, ni quand le salon ajoute un RDV simple. La limite vaut pour les RDV hors série (précise R-25, D-71) | Florent, 22 octobre 2026 : un client qui a une série de 12 RDV doit pouvoir réserver seul en ligne |
| D-88 | Annulation par le salon : « **Ce RDV** », « **Celui-ci et les suivants** » et, quand des RDV à venir de la série le précèdent, « **Tous les RDV à venir de la série** » (comme Planity ; les RDV passés restent). En ligne, le client annule ou modifie chaque RDV un par un, jusqu'à 1 h avant (R-30) (précise D-71) | Florent, 22 octobre 2026 ; troisième choix repris de Planity (« Toute la série ») |
| D-89 | Un RDV de la série se **déplace seul** ; pas de déplacement groupé : pour changer l'heure ou le coiffeur de la suite, on annule les suivants et on répète le RDV voulu (précise D-71) | Florent, 22 octobre 2026 |
| D-90 | « **Prolonger la série** », dans la fiche d'un RDV de la série : la même règle reprend après la dernière date prévue, pour 6 mois au plus, avec les mêmes choix de fin. La fiche du dernier RDV dit « Dernier RDV de la série » ; pas d'alerte automatique (précise D-71) | Florent, 22 octobre 2026 : « renouvelée au besoin » |
| D-91 | Emails d'une série : **un seul email** à la création, qui liste les dates réservées (pas les sautées), avec « Ajouter à l'agenda » pour toutes les dates ; un email qui liste les nouvelles dates à la prolongation ; un seul email qui liste les dates annulées pour une annulation groupée ; un RDV annulé ou déplacé seul reçoit l'email habituel ; un rappel 24 h avant chaque RDV (R-61). Sans email sur la fiche, rien ne part (D-81) (précise R-60, D-71) | Florent, 22 octobre 2026 |
| D-92 | Affichage : symbole **↻** sur la case du planning ; la fiche RDV dit « RDV répété · toutes les 2 semaines · 3e sur 8 » et liste les dates à venir de la série ; Mes rendez-vous ajoute « RDV répété ». Chaque RDV garde le **prix de la carte du jour** où il est posé (création ou prolongation, R-16) | Florent, 22 octobre 2026 |
| D-93 | Polices de l'interface client (lot 12) : **Cormorant Garamond** (titres, chiffres, prix) et **Manrope** (texte) sur la page client, la réservation, Mes rendez-vous, les pages légales et **tous les emails aux clients**. La **tablette garde Sora** (précise D-72) | Florent, 22 octobre 2026 : maquettes « Lot12- », piste 1 de « Lot12-Polices » |
| D-94 | La page client `/` ne montre que l'arrivée (logo, « Bien plus qu'une coupe. », Réserver, Appeler), les **horaires** et l'**accès** ; **pas de section équipe** (les prénoms apparaissent à l'étape « Avec qui ? »). Sur cette page, le logo officiel est **ivoire, sans plaque**, allumé comme un néon. `/prestations` et `/salon` redirigent vers `/` (précise D-72) | Florent, 22 octobre 2026 : « comme dans les maquettes » |
| D-95 | Connexion du client par **email seul** et mot de passe (pas « Email ou téléphone » des maquettes) | Florent, 22 octobre 2026 : un même numéro peut appartenir à deux fiches (D-79) |
| D-96 | La bande de jours de la réservation couvre **tout l'horizon de réservation** (R-06, 42 jours aujourd'hui) et défile ; les jours fermés et complets y restent, marqués « fermé » et « complet » | Florent, 22 octobre 2026 |
| D-97 | Les **formes rondes** des maquettes sont gardées (repère de l'en-tête, pastilles, anneau de la confirmation, épingle du plan) : exception à « aucun coin arrondi » pour ces seuls détails | Florent, 22 octobre 2026 : « ça ne me dérange plus » |
| D-98 | Infos d'accès affichées : parking de l'Hôtel de ville, bus 60 et C3 arrêt Mairie, piste cyclable, boutons Google Maps et Waze ; plan dessiné d'après OpenStreetMap (mention obligatoire). Récapitulatif : « Total · sur place · carte ou espèces » | Florent, 22 octobre 2026 : « c'est juste », « c'est exact » |
| D-99 | **Tranché le 22 octobre 2026 (lot 13).** Les maquettes de la liste d'attente l'emportent sur D-73 : la place est gardée pour une seule personne à la fois (« Pas cette fois », « Quitter la liste »), plusieurs jours au choix ; l'email « ravis de vous revoir » ne propose **pas** les 3 horaires de la maquette (un seul bouton, D-74) | Florent, 22 octobre 2026 |
| D-100 | Une place libérée est **offerte à une seule personne**, la première inscrite, et **gardée 15 minutes** (réglage `waitlist_hold_minutes`), au plus jusqu'à une heure avant le RDV (R-06). Pendant ce temps elle n'est pas réservable en ligne par les autres (le salon peut la prendre) : le moteur de disponibilité lit les offres en cours (`holds`). Passé le délai, ou après « Pas cette fois », elle passe à la suivante | Florent, 22 octobre 2026 (écart D-99) |
| D-101 | Inscription : ni jour passé ni hors horizon, 14 jours et 5 inscriptions en cours au plus (anti-abus, limites techniques non réglables), refusée si une place convient déjà. La liste est liée au compte : un client non connecté est invité à se connecter | Lot 13 |
| D-102 | Le passage à la suivante à la minute près demande un déclencheur fréquent : les actions qui libèrent une place et les réponses aux offres réveillent la liste tout de suite (`wakeWaitlist`, après la réponse) ; le cron la fait aussi avancer. **Avec Vercel Hobby (cron une fois par jour), une offre sans réponse n'expire pour les autres qu'au prochain réveil** : le passage du cron à `* * * * *` (Vercel Pro, action 5 de la reprise) la rend exacte | Florent, 22 octobre 2026 |
| D-103 | La relance n'est envoyée qu'aux **comptes clients**, pas aux fiches sans compte ni importées (pas de consentement à ces emails) ; une fois par visite ; délai en réglage (`winback_after_days`) | Florent, 22 octobre 2026 |
| D-104 | La confidentialité cite la liste d'attente (données, email, retrait) et la relance (délais lus dans les réglages) | Lot 13 |
| D-105 | Encaissement au terminal SumUp Solo (Cloud API) depuis la fiche RDV, par toute l'équipe en choisissant son nom. Montant envoyé : celui de la fiche. Pas de pourboire, pas de bouton « espèces » (une correction manuelle du montant reste possible), pas de remboursement (à faire dans l'application SumUp). Un seul terminal. Le bilan additionne les montants sans distinguer le moyen de paiement. Code marchand et identifiant du terminal en base (réglages), clé d'API dans l'environnement | Réponses de Florent, 22 octobre 2026 |
| D-106 | SumUp ne signe pas ses rappels : l'adresse du rappel contient un secret (`SUMUP_WEBHOOK_SECRET`, sinon dérivé de `APP_SECRET`) et le contenu de l'appel ne sert qu'à retrouver l'encaissement ; l'état et le montant sont relus chez SumUp. La tablette relit aussi le résultat toutes les 2,5 s pendant l'attente : le paiement est enregistré même si le rappel n'arrive pas | Lot 14 |
| D-107 | Délai d'abandon d'un encaissement : 5 minutes (limite technique, pas un réglage) | Lot 14 |
| D-108 | Le terminal se relie dans l'espace gérant (« Terminal d'encaissement ») : code marchand du compte SumUp et code d'appairage affiché sur le terminal (Connexions, API, valable 5 minutes). Le client SumUp est écrit d'après la documentation et **pas encore essayé sur un vrai compte** (clé d'API en attente) | Lot 14 |
| D-109 | Encaissement hors rendez-vous : table `payment` sans RDV (`appointment_id` nul, `staff_id` et `label`), compté au Bilan par le coiffeur choisi. Pas de faux client ni de faux RDV « de passage » (R-07, chiffres de RDV faussés). Réponses de Florent, 3 novembre 2026 : il compte dans le chiffre d'affaires ; le coiffeur se choisit à chaque fois ; des raccourcis de la carte s'ajoutent au pavé numérique libre | Lot 15 |
| D-110 | Glisser-déposer : événements de pointeur, sans bibliothèque ; appui long de 250 ms au toucher (un doigt qui bouge avant fait défiler), 5 px à la souris ; confirmation obligatoire avant tout déplacement, pour ne pas écrire au client sur un faux geste de la tablette partagée ; pas de changement de jour par glissement. Demande du client, étude du 3 novembre 2026 | Lot 16 |
| D-111 | Lot 18 : direction artistique bleue **côté client seulement** (la tablette garde ses couleurs). Fond `#000d1d` (bleu nuit de l'éclipse), surfaces `#04172e` / `#0a1f3a` / `#102a4d`, accent bleu lumineux `#3d8bff` (reflet cyan `#5fd8ff` à la confirmation) à la place du doré ; bouton principal crème à léger dégradé. Variables redéfinies sous `.client`, jamais dans `theme.css`. **Les emails restent dorés** (réponse de Florent, 16 novembre 2026). | Lot 18 |
| D-113 | Lot 18 : fond animé « éclipse » (WebGL, script de Florent repris tel quel, sans bibliothèque) sur l'accueil seulement : il s'efface au défilement (0 à 600 px, léger zoom et montée) et la boucle s'arrête quand il est invisible ; image figée et dimmée (`public/fond/`, portrait et paysage) sur toutes les autres pages client ; fond vivant de l'ordinateur (lignes, hexagones) retiré. `breathMin` à 0,25 (le halo ne disparaît jamais tout à fait, accord de Florent), densité de pixels 1,5 sur téléphone, perte de contexte WebGL gérée, mouvement réduit = image fixe. | Lot 18 |
| D-114 | Lot 19 : carte de fidélité. « Honoré » étant un état **calculé** (R-51, rien n'est écrit quand un RDV se termine), les gains sont **matérialisés à la demande** (`settleLoyalty`, sous le verrou de la fiche client) avant toute lecture ou écriture du solde : pour chaque RDV, on écrit la différence entre les points dus et ceux déjà écrits (idempotent, un lapin retiré puis remis se corrige seul). Solde = somme de `loyalty_entry`, sans colonne à tenir. Le RDV sur lequel la coupe offerte est utilisée **ne rapporte aucun point** (demande de Florent). Réponses de Florent : coupe et coupe & barbe offertes, pas les tarifs formation ; pas d'expiration ; départ à zéro ; barème du plan tel quel | Lot 19 |
| D-112 | Lot 17 : « Sur appel » devient « Sur devis », affiché « à partir de X € » (le bouton lance toujours l'appel) ; le bouton « Appeler » de l'accueil devient « Contacter » (appel) ; bandeau « Plus de 1 000 avis » : total cumulé de plusieurs plateformes **sans en citer aucune ni mettre de lien**, cinq étoiles pleines sans note chiffrée, total en base (`salon_settings.review_count`, nul = masqué, arrondi à la centaine inférieure) ; pas de `aggregateRating` dans les données structurées. Réponses de Florent, 16 novembre 2026 | Lot 17 |
| D-115 | Hébergement de tout le service (site, base, comptes, tâches planifiées) sur le VPS de Florent (Contabo GmbH, Munich), **à côté de n8n, d'un site et de Docker déjà présents : le serveur n'est pas réinstallé** ; Vercel et Supabase abandonnés. Remplace les lignes « Hébergement » et « Base de données et comptes » du tableau des prestataires. Domaine : `elegance-strasbourg.fr`, commandé par le client. Réponses de Florent, 16 novembre 2026 | Lots 21 à 23 |
| D-116 | Comptes gérés par l'app : mots de passe hachés par scrypt (`node:crypto`, aucune dépendance), sessions en base (jeton aléatoire dans un cookie httpOnly, seule son empreinte SHA-256 est stockée), 90 jours glissants, lien de réinitialisation valable 1 h, à usage unique | Lot 21 |
| D-117 | Emails de réinitialisation du mot de passe envoyés par l'app via Brevo, **hors de la file** `email_outbox` (le lien est un secret : il ne doit pas dormir dans la base) ; en cas d'échec, le client redemande un lien | Lot 21 |
| D-118 | Sauvegarde chaque nuit (3 h, heure de Paris) : `pg_dump` chiffré par restic vers Backblaze B2 (EU Central, Amsterdam) ; on garde 7 nuits et 4 semaines. Restauration essayée avant l'ouverture. Alertes à morel.florent67@gmail.com. Vercel et Supabase coupés après une semaine sans incident sur le VPS | Lot 23 |
| D-119 | Le site tourne **dans Docker, comme lafineequipe** (écart à « pas de Docker » : le serveur a déjà Docker et un Caddy en conteneur) : conteneurs `elegance` (Next.js) et `elegance-db` (PostgreSQL 17, réseau privé, aucun port ouvert, volume à lui) ; la base de n8n n'est pas touchée. Le Caddy de n8n reçoit un bloc pour `elegance-strasbourg.fr`. Centre de données Contabo : Lauterbourg | Lot 22 |
| D-121 | Conservation : un compte ou une fiche créée par le salon **sans rendez-vous ni connexion depuis 3 ans** est supprimé automatiquement (17 novembre 2026, réponse de Florent : « pas trop compliqué ») | Durée recommandée par la CNIL pour les clients ; la page de confidentialité l'annonce (R-101) |
| D-122 | **App Store (remplace la fin de D-69)** : une application iPhone native (Expo / React Native), **côté clients seulement**, publiée par **FR Services** (société de Florent, maintenance D-12) avec l'autorisation écrite du salon ; la tablette reste le site. Plan : `docs/plan-app-store.md` (lots 24 à 29) | Florent, 17 novembre 2026 : une vraie app (notifications, calendrier) évite le refus des « sites emballés » (règle 4.2) ; construite et envoyée sans Mac par les services gratuits d'Expo |
| D-123 | **API mobile (lot 25)** : l'app iPhone parle au serveur par `/api/mobile/v1/*` (JSON), avec le même jeton de session que le site envoyé en `Authorization: Bearer` ; aucune règle n'est dans l'API ni dans l'app : tout refus est un `DomainError` rendu en `{ code }` | Plan `docs/plan-app-store.md` : les règles restent dans `src/modules/*`, l'app affiche et envoie ; la version dans l'adresse parce qu'une app installée ne se met pas à jour toute seule | | Florent (plan lots 24-29), 17 novembre 2026 | 
| D-124 | **Notifications (lot 27)** : envoi **direct à Apple (APNs)** depuis le serveur (HTTP/2 et jeton ES256 avec la clé `.p8`, `node:crypto` et `node:http2`, aucune dépendance), sans passer par Expo ni un autre tiers ; clé dans `deploy/.env` (`APNS_KEY`, `APNS_KEY_ID`, `APNS_TEAM_ID`), rien ne part tant qu'elle n'y est pas. Rappel, place libérée, RDV modifié ou annulé par le salon ; les emails continuent en plus (réponse de Florent, 17 novembre 2026) | Évite un sous-traitant de plus dans la politique de confidentialité (seul Apple intervient) ; l'email reste la preuve écrite |
| D-125 | **Lot 28** : compte de démonstration marqué plutôt que compte normal (réponse de Florent, 18 novembre 2026), adresse d'assistance `contact@elegance-strasbourg.fr` (`SUPPORT_EMAIL`, boîte à pouvoir recevoir des messages), sous-titre « Coiffure & barbier, réservez », page d'aide `/aide`, section « Application iPhone » de la confidentialité (jeton de notification, Apple) | L'examinateur d'Apple réserve pour de vrai : sans marque, le salon recevrait de faux RDV comptés au Bilan, avec emails, et devrait les annuler à la main ; la page d'aide et le contact sont exigés sur la fiche App Store |
| D-126 | **Téléphone facultatif pour le client** (R-70), sur le site comme dans l'app iPhone, à l'inscription et dans « Mes informations » : libellé « Téléphone (facultatif) », aide « Pour que le salon puisse vous prévenir en cas d'imprévu. » Un numéro saisi reste vérifié et normalisé ; un champ vide enregistre « aucun numéro ». Les fiches créées par le salon (tablette) gardent le téléphone obligatoire. Décision de Florent, 27 novembre 2026 | Demandé par Apple (second refus, règle 5.1.1(v) : ne pas exiger de données personnelles inutiles au service) ; le salon prévient par email, le téléphone n'est qu'un plus |
| D-127 | **Lot 30 : direction artistique vert et or (remplace D-111 et D-113)**, sur le site côté client et l'app iPhone (la tablette et les emails ne changent pas) : fond vert profond fixe, sans mouvement (image de l'essai validé par Florent le 29 novembre 2026, `docs/refonte-essai/`), accent or, boutons en dégradé or, cartes au liseré or, titres en Cormorant italique, barre d'onglets flottante avec icônes dans l'app, nouvelle icône (le E ivoire sur facettes noires, vertes et dorées). Titre de l'accueil : « L'art de sublimer votre style. » (texte voulu par le client). Retirés : le glissement entre écrans de l'app et le balayage de lumière des étapes (site et app) ; gardés : l'ouverture animée de l'accueil, « Ouvert / Fermé » lettre à lettre, les fenêtres iPhone de connexion. Conception : `docs/superpowers/specs/2026-11-29-refonte-vert-or-design.md` | Demande du client du salon après la validation de l'app par Apple ; Florent : le glissement buguait sur certains iPhone ; un fond fixe est aussi plus léger que l'éclipse WebGL |
| D-128 | **Lot 31 : parrainage (R-104)**, demandé par le salon le 29 novembre 2026 : code aléatoire unique par client (pas le même deux fois), 5 points au parrain **et** au filleul, sans plafond ; le code se saisit à l'inscription (site et app) et le gérant peut le poser depuis la fiche client de la tablette (choix de Claude, validé par Florent : « choisis au mieux »). Points donnés à la **première visite honorée** et non à l'inscription, pour ne pas récompenser de faux comptes ; calculés à la demande comme les gains de passage (D-114). | Florent, 29 novembre 2026 |
| D-129 | **Lot 31 : emails vert et or** (remplace « les emails ne changent pas » de D-127) : même charte que le site et l'app (fond vert profond, en-tête tiré du fond du site avec le logo ivoire, titres en Cormorant italique soulignés d'or, cartes au liseré or, bouton principal en dégradé or). Appliquée dans le gabarit commun (`mail/layout.ts`) : les textes des emails ne changent pas. **Nouvelle icône de l'app** : le logo fourni par le client (`docs/logo-app/`), à fond perdu. **Notification de confirmation** ajoutée (R-102). | Florent, 29 novembre 2026 |
| D-130 | **Lot 32 : l'app sur Google Play (Android)**, demandée par le client du salon. Même app (Expo), publiée par **FR Services** (compte Google Play « organisation »), identifiant `fr.elegancestrasbourg.app`. **Notifications Android dès la première version** (choix de Florent) : envoi direct à Google (Firebase Cloud Messaging), mêmes règles que l'iPhone (R-102). Sur Android, « Itinéraire » ouvre Google Maps et « Ajouter au calendrier » ouvre l'agenda du téléphone sur l'événement rempli (aucune autorisation d'accès au calendrier). Florent n'a pas de téléphone Android : essais par le rapport automatique de Google Play et l'aperçu web. | Florent, 2 décembre 2026 |
| D-131 | **Lot 33 : clients du fichier du salon (import Treatwell)** retrouvés à la tablette avant d'avoir un compte. À l'inscription, le rattachement reste **par l'email seulement** (le téléphone n'est pas vérifié : personne ne doit pouvoir prendre la fiche d'un autre). Pour les fiches importées **sans email**, la tablette affiche « Pas d'email : demandez-le au client » ; une fois l'email ajouté à la fiche, l'inscription la rattache seule. Si un compte est créé avec le **même téléphone** qu'une fiche sans compte, la tablette signale « Doublon probable » sur les deux fiches et le gérant les fusionne (fusion existante, la fiche avec compte reste). Deux comptes au même numéro (une famille) ne sont pas signalés | Florent, 5 décembre 2026 |
| D-132 | Lot 33 : R-105 ; **R-04 modifiée** : « … ne chevauche jamais la pause, sauf réservation faite par le salon ». Les créneaux de la pause sont marqués « Pause » à la tablette (liste de créneaux, glisser-déposer, confirmation) | Florent, 5 décembre 2026 |
| D-133 | La tablette (`/equipe`) affiche en haut à gauche **le logo fourni par le client au lot 31** (celui de l'icône de l'app), à la place du logo noir sur plaque ivoire | Florent, 5 décembre 2026 |
| D-134 | Lot 34 : le site client a une **vraie mise en page ordinateur dès 1024 px** de large, sur toutes les pages client (accueil, réservation, confirmation, Mes rendez-vous, Mon compte, connexion, inscription, mots de passe, liste d'attente, pages légales, aide, désinscriptions). Sous 1024 px **rien ne change**. Même charte vert et or (D-127), mêmes textes, mêmes étapes. Précise D-72 (colonne de téléphone centrée). Mise en œuvre : préfixe `lg:` seulement ; en-tête et pied ordinateur ; réservation en carte avec récapitulatif « Votre rendez-vous » ; panneaux en tiroir à droite (520 px, Échap ferme) ; lecture en colonne de 720 px avec sommaire collant | Florent, 5 décembre 2026 |
| D-135 | Lot 35 : **« Qui fait la modification ? » retiré de toute la tablette** (R-74 modifiée). Le journal signe « Équipe » (auteur vide) ; les colonnes `appointment_series.created_by_staff_id` et `payment.started_by_staff_id` acceptent le vide (migration 0022) ; un prénom inconnu reste refusé | Demande du salon relayée par Florent, 13 décembre 2026 |
| D-136 | Lot 35 : R-106. Choix laissés à Claude par Florent : chevauchement du RDV suivant **refusé** (la base l'interdit, R-23) plutôt qu'averti ; montant corrigé **remis au prix de la carte** ; **pas d'email** pour un RDV déjà commencé (le client est au salon) ; RDV encaissé ou avec coupe offerte : refusé (le montant et les points en dépendent). Le bouton « Modifier » de la fiche devient « Déplacer » | Florent, 13 décembre 2026 |
| D-137 | Lot 35 : R-108. **Simple toucher** plutôt qu'appui long (crainte de Florent : un toucher par erreur ou en faisant défiler) : un toucher n'ouvre qu'un panneau, rien n'est réservé sans « Réserver », le défilement et le glisser d'un RDV n'ouvrent rien ; un bloc pointillé or montre l'heure choisie | Florent (« je te laisse faire »), 13 décembre 2026 |
| D-138 | Lot 35 : R-107. **Le compte client du gérant devient destinataire** (option choisie par Florent), sans rien changer à l'app : le serveur envoie aux appareils des comptes cochés (`customer.salon_notifications`, migration 0023) ; l'avis s'écrit dans la transaction de l'action (`salon_notice`), part juste après (comme l'email) ou au passage suivant du cron, **une seule fois** (pris avant l'envoi). Au toucher, l'app installée s'ouvre simplement (type de données « salon » qu'elle ignore) | Florent, 13 décembre 2026 |
| D-139 | Lot 36 : R-109. **Historique à la tablette seulement** (choix de Florent : plus simple, aucune mise à jour de l'app sur les stores ; l'app pourra le reprendre plus tard par l'API). Sans le journal de l'équipe (« ça va noyer les notifications »), conservation 60 jours. Source : les avis du salon de R-107 (`salon_notice`), qui gagnent l'origine (`channel`) et l'état « vu » (`seen_at`) ; « vu » est commun à la tablette (un seul compte équipe) | Florent, 13 décembre 2026 |
| D-140 | Lot 37 : R-110, demandée par le client. **Assouplit D-54** : un RDV terminé n'est toujours ni annulé ni déplacé vers l'avenir par le salon, mais son jour, son heure et son coiffeur se **corrigent** dans les 7 jours. **Précise R-95** : un RDV terminé dans la fenêtre se glisse aussi, et la zone passée du planning n'est plus « Passé » pour un RDV en cours ou terminé. Les 7 jours sont une limite technique non réglable (comme D-101) : au-delà, le Bilan a été lu. Pas d'email pour une heure passée : annoncer au client un RDV « déplacé » à une heure déjà dépassée n'aurait pas de sens | Florent, 16 décembre 2026 |
| D-141 | Lot 38 : R-111, demandée par le client. Le glisser-déposer de R-110 refusait un créneau occupé : corriger « qui a fait quoi » demandait de libérer d'abord une place. Il s'agit bien d'un **échange** (confirmé par Florent) | Florent, 29 décembre 2026 |
| D-142 | Lot 38 : R-112. Thème gardé sur l'appareil, rien en base : un écran près de la vitrine et un ordinateur au bureau n'ont pas les mêmes besoins | Florent, 29 décembre 2026 |
| D-143 | Lot 38 : **emails refaits** (remplace la charte de D-129, jugée trop « générée par IA » par le client) : couleurs de l'app (vert profond, or, ivoire) **en aplats**, un « ticket » or qui porte le rendez-vous (date, heure en très grand, coiffeur) et l'unique bouton ; ticket vert éteint et barré pour une annulation. **Aucune photo**, ni feuillage, ni dégradé, ni cadre fin, ni petites capitales espacées. Une première version ivoire avec photos du salon a été refusée. Règles, objets, liens et versions texte inchangés | Florent, 29 décembre 2026 |
| D-144 | Lot 38 : **lien d'avis Google posé** (R-64). Il manquait sur le serveur depuis le passage au VPS : aucune invitation n'est jamais partie. Premières invitations le 30 décembre 2026 | Florent, 29 décembre 2026 |
| D-145 | Lot 38, retour du salon : en **mode clair** seulement, les RDV pris en ligne sont **dorés** (texte foncé) et ceux du salon **noirs** (texte blanc), après un essai en rouge et bleu (les passés gardent la même couleur vive, avec la mention « Honoré »). Un lapin reste sur fond blanc, bordé et barré. Le mode sombre garde l'or et l'ivoire (D-68) | Le salon, par Florent |
| D-146 | R-113 et R-114, après des clients qui disaient ne pas réussir à réserver | 29 décembre 2026 : aucune panne trouvée (13 réservations en ligne ce jour-là), mais Orhan et Omer complets jusqu'au 2 janvier alors que Kaan et Taha étaient libres, et environ 1 300 clients importés sans compte. Site seulement ; l'app demande une nouvelle version |

## Documents liés

Ce document fait foi ; les deux autres en découlent et le citent.

| Document | Pour | Contenu |
| --- | --- | --- |
| [Brief Claude Design](https://claude.ai/code/artifact/747fde4f-5264-49db-92f4-6742d4d6a7e4) | Étape Design | Identité, direction artistique, motion design, écrans, photos, livrables |
| [Transmission Claude Code](https://claude.ai/code/artifact/f9e017a6-e8b8-458f-9105-9bad2e795bbe) | Étape Code | Stack, principes d'architecture, modèle de données, lots, CLAUDE.md |
| [Canevas Claude Design](https://claude.ai/code/artifact/89f78eff-5469-48ae-9996-f775496f1782) | Étape Code | Maquettes validées, prototype de réservation, fiche des animations |

Une décision qui change en cours de route s'inscrit d'abord ici, au journal, puis dans le document concerné.

## Prochaine étape

L'étape Design est terminée : le projet est prêt pour Claude Code. Restent à fournir avant la mise en ligne : les textes légaux, à faire valider par un professionnel, et le nom de domaine définitif.
