# Fiche Google Play : textes à copier dans la Play Console (lot 32, D-130)

Développeur : **FR Services** (compte « organisation »). Nom du paquet : `fr.elegancestrasbourg.app` (définitif).
Images prêtes dans ce dossier : `icone-512.png`, `banniere-1024x500.png`, `captures/` (format 1:2 accepté par Google,
tirées des captures App Store, marges vertes sur les côtés). Images refaites par `node mobile/scripts/make-icons.mjs`.

## Créer l'application

- **Nom de l'application** : `Elegance Strasbourg`
- **Langue par défaut** : Français (France) – fr-FR
- **Application ou jeu** : Application. **Gratuite ou payante** : Gratuite.

## Fiche principale du Play Store

- **Description courte** (80 max) : `Coiffure & barbier à Schiltigheim : réservez, gérez vos RDV, cumulez des points.` (79)
- **Description complète** (4000 max) :

```
Elegance Strasbourg, salon de coiffure et barbier à Schiltigheim, dans votre poche.

Réservez en quelques secondes
Choisissez vos prestations, votre coiffeur (ou « Sans préférence »), puis un créneau libre. Votre rendez-vous est confirmé tout de suite.

Gardez la main
Modifiez ou annulez vos rendez-vous depuis l'application, dans les délais indiqués. Reprenez le même rendez-vous en un geste.

Ne ratez plus une place
Le salon est complet ? Inscrivez-vous à la liste d'attente : si une place se libère, vous êtes prévenu par une notification et la place est gardée pour vous quelques minutes.

Des rappels utiles
Recevez une confirmation et un rappel avant votre rendez-vous, et une notification si le salon doit le déplacer ou l'annuler. Ajoutez le rendez-vous à votre agenda en un geste.

Carte de fidélité et parrainage
Chaque passage rapporte des points : à 100 points, une coupe est offerte. Parrainez vos proches avec votre code : vous gagnez des points tous les deux à leur première visite.

Tout pour venir
Horaires en direct (ouvert ou fermé maintenant), plan d'accès, appel et itinéraire en un geste.

Vos données restent les vôtres : suppression du compte possible à tout moment dans l'application.
```

- **Catégorie** : Beauté. **Tags** : jusqu'à 5 proposés par Google (Coiffure, Beauté…).
- **Email** : `contact@elegance-strasbourg.fr` ; **site web** : `https://elegance-strasbourg.fr`.
- **Règles de confidentialité** : `https://elegance-strasbourg.fr/confidentialite`

## Contenu de l'application (Règles et programmes > Contenu de l'application)

- **Accès à l'application** : « Tout ou partie des fonctionnalités sont soumises à des restrictions » ; identifiants du
  **compte de démonstration** (le même que pour Apple, R-103 : aucun email, hors Bilan et fidélité), **tapés par Florent**.
  Instructions (anglais) :
  `Real hair salon booking app. Bookings made with this demo account appear in the salon planning as a test, send no email and can be cancelled anytime in "Mes RDV". Booking: Accueil > Réserver > service > hairdresser > day and time > confirm (closed Sundays and Mondays). Account deletion: Compte > Mon compte > Supprimer mon compte.`
- **Annonces** : Non, l'application ne contient pas d'annonces.
- **Classification du contenu** (questionnaire IARC) : catégorie « Toutes les autres applications » ; non à tout
  (violence, sexualité, langage, substances, jeux d'argent, contenus générés par les utilisateurs partagés, achats).
- **Public cible** : 13-15, 16-17, 18 ans et plus (pas les moins de 13 ans : l'app n'est pas destinée aux enfants).
- **Application d'actualités** : Non. **Applications gouvernementales** : Non. **Fonctionnalités financières** : aucune.
  **Santé** : aucune. **Identifiant publicitaire** : Non (l'app ne l'utilise pas).
- **Sécurité des données** :
  - Collecte : Oui. Chiffrées en transit : Oui. Suppression possible : Oui, dans l'app et sur
    `https://elegance-strasbourg.fr/aide` (lien « suppression de compte » demandé par Google).
  - Données, toutes **collectées**, **non partagées**, **obligatoires** sauf mention, pour « Fonctionnement de l'application »
    et « Gestion du compte » :
    - Informations personnelles : **Nom**, **Adresse e-mail**, **Numéro de téléphone** (facultatif), **ID utilisateur**.
    - Activité dans l'application : **Autre contenu généré par l'utilisateur** (note laissée au salon, facultative).
    - Appareil ou autres ID : **ID de l'appareil** (jeton de notification, facultatif).
  - Pas de localisation, contacts, photos, données financières ou de santé, ni de journal de plantage envoyé à un tiers.

## Version de production

- **Notes de version** : `Première version de l'application Elegance Strasbourg sur Android.`
- **Pays** : France (au minimum), ou tous les pays.
