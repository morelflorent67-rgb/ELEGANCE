import { hoursPhrase, lessThanHours } from "@/lib/format";
import { SALON, salonAddressLine } from "@/lib/salon";
import type { SalonRules } from "./load";

// Pages légales : un gabarit à onglets, trois documents. Les textes décrivent ce que le site fait vraiment ; les
// règles chiffrées (rendez-vous à venir, délai de modification, rappel) sont lues dans les réglages du salon, jamais écrites en dur.
// Plus aucun champ à compléter (17 novembre 2026). Un texte entre crochets reste détecté par `placeholdersOf`,
// que le test vérifie vide. Le tout peut être relu par un professionnel (docs/design/README.md §8).

export const LEGAL_SLUGS = ["mentions-legales", "confidentialite", "conditions"] as const;
export type LegalSlug = (typeof LEGAL_SLUGS)[number];

export interface LegalSection {
  /** « 01 » */
  num: string;
  /** « s01 » : ancre du sommaire. */
  id: string;
  title: string;
  body: string;
}

export interface LegalDocument {
  slug: LegalSlug;
  /** Libellé de l'onglet. */
  tab: string;
  title: string;
  description: string;
  sections: LegalSection[];
}

/** Date de la dernière rédaction des textes (à changer quand un texte change). */
export const LEGAL_UPDATED = "18 novembre 2026";

const hoursToWords = (hours: number) =>
  hours % 24 === 0 ? `${hours / 24} ${hours / 24 > 1 ? "jours" : "jour"}` : `${hours} h`;

type Raw = [title: string, body: string];

function mentions(): Raw[] {
  return [
    [
      "Éditeur du site",
      `${SALON.name}\nSARL au capital de 50 €\nSiège social : ${salonAddressLine}\nTéléphone : ${SALON.phoneDisplay}\nEmail : ${SALON.email}\nSIRET : 852 415 736 00010 · RCS Strasbourg 852 415 736\nTVA intracommunautaire : FR39852415736`,
    ],
    ["Directeur de la publication", "Orhan Sevig, gérant."],
    [
      "Hébergement",
      "Le site, sa base de données (comptes et rendez-vous) et les connexions sont hébergés par Contabo GmbH, Welfenstraße 22, 81541 Munich, Allemagne (Union européenne). Les serveurs sont situés dans le centre de données de Lauterbourg (France).\nLes copies de sauvegarde sont chiffrées avant leur envoi chez Backblaze, à Amsterdam (Pays-Bas).\nLes emails sont envoyés par Brevo (France).",
    ],
    [
      "Propriété intellectuelle",
      "Le logo Elegance, les textes et les photos du salon sont la propriété d'Elegance Strasbourg. Toute reproduction ou utilisation sans accord écrit du salon est interdite.",
    ],
    [
      "Contact",
      `Par téléphone au ${SALON.phoneDisplay}, du mardi au samedi, ou sur place au ${SALON.street}, ${SALON.postalCode} ${SALON.city}, ou par email à ${SALON.email}.`,
    ],
  ];
}

function privacy(rules: SalonRules): Raw[] {
  return [
    [
      "Responsable du traitement",
      `${SALON.name}, ${salonAddressLine}. Contact : ${SALON.phoneDisplay}, ${SALON.email}.`,
    ],
    [
      "Données collectées",
      "À la création de votre compte : prénom, nom, numéro de téléphone, adresse email et mot de passe. Votre mot de passe est transformé par le site en une empreinte à sens unique : le salon ne le voit jamais et il n'est jamais lisible.\nLors d'une réservation : les prestations, le coiffeur, la date et l'heure, le prénom du proche pour qui vous réservez et la note que vous laissez éventuellement au salon.\nSi vous réservez par téléphone ou au salon sans compte, le salon enregistre votre prénom, votre nom, votre téléphone et, si vous le donnez, votre email.\nLe salon a aussi repris le fichier clients de son ancien outil de réservation, pour les clients venus ces trois dernières années : prénom, nom, téléphone, email, nombre de visites et date de la dernière visite. Le premier email que vous recevez du site le rappelle. Si vous créez un compte avec la même adresse email, cette fiche devient votre compte.\nLe salon peut noter sur votre fiche qu'un rendez-vous n'a pas été honoré.\nSi vous vous inscrivez à la liste d'attente : les jours, la plage de la journée, les prestations et le coiffeur que vous avez choisis.",
    ],
    [
      "Utilisation",
      `Ces informations servent à gérer vos rendez-vous et à vous écrire à leur sujet : email de confirmation avec un lien d'ajout à l'agenda, rappel ${hoursToWords(rules.reminderHours)} avant le rendez-vous, email si le salon modifie ou annule un rendez-vous${rules.reviewInvitations ? ", et, le lendemain d'un rendez-vous, une invitation à donner votre avis (un lien dans cet email permet de ne plus en recevoir)" : ""}. Si vous vous inscrivez à la liste d'attente, un email vous prévient quand une place qui vous convient se libère ; elle est gardée pour vous ${rules.waitlistHoldMinutes} minutes, puis proposée à la personne suivante, et vous pouvez quitter la liste à tout moment depuis Mes rendez-vous. ${rules.winbackAfterDays} jours après votre dernier rendez-vous, si vous n'en avez pas d'autre de prévu, le salon peut vous écrire une fois pour vous inviter à revenir (un lien dans cet email permet de ne plus en recevoir). Aucun SMS n'est envoyé. Vos données ne sont ni vendues ni cédées à des tiers à des fins commerciales.`,
    ],
    [
      "Prestataires",
      "Contabo (hébergement du site et de la base de données, dans l'Union européenne), Backblaze (copies de sauvegarde chiffrées, aux Pays-Bas), Brevo (envoi des emails), Apple et Google (services de notifications de l'application, sur iPhone et sur Android, pour les seuls utilisateurs qui les acceptent) traitent vos données pour le compte du salon, uniquement pour faire fonctionner le service.",
    ],
    [
      "Application mobile (iPhone et Android)",
      "L'application Elegance Strasbourg, publiée par la société FR Services avec l'autorisation du salon, affiche les mêmes informations que le site et collecte les mêmes données : elle ne contient ni publicité, ni outil de mesure d'audience, ni suivi entre applications, et ne demande donc pas l'autorisation de vous suivre. Elle garde votre connexion dans l'espace de stockage sécurisé du téléphone (trousseau de l'iPhone, Keystore d'Android).\nSi vous acceptez les notifications (l'autorisation est demandée après votre première réservation, jamais au démarrage), l'application envoie au serveur le jeton de notification de votre téléphone, un identifiant fourni par Apple (iPhone) ou par Google (Android, service Firebase Cloud Messaging). Il sert uniquement à vous envoyer, par le service de notifications d'Apple ou de Google, la confirmation et le rappel de votre rendez-vous, une place qui se libère et la modification ou l'annulation d'un rendez-vous par le salon, en plus de l'email correspondant. Il est effacé quand vous vous déconnectez ou supprimez votre compte, et oublié quand Apple ou Google ne le reconnaît plus. Vous pouvez retirer l'autorisation à tout moment dans les réglages du téléphone.\nLa suppression du compte est possible dans l'application : Compte, Mon compte, Supprimer mon compte. Une page d'aide est disponible sur /aide.",
    ],
    [
      "Durée de conservation",
      "Vos données sont conservées tant que votre compte existe. Si vous supprimez votre compte, votre nom, votre téléphone et votre email sont effacés ; vos rendez-vous passés sont gardés sans aucune information qui permette de vous identifier, pour que les statistiques du salon restent justes. Un compte (ou une fiche créée par le salon) sans rendez-vous ni connexion depuis 3 ans est supprimé de la même façon. Sur simple demande au salon, votre compte ou votre fiche est effacé plus tôt.",
    ],
    [
      "Vos droits",
      `Vous pouvez consulter, corriger ou supprimer vos informations à tout moment depuis Mes informations, ou en contactant le salon. Vous pouvez aussi demander l'accès à vos données, leur portabilité, la limitation de leur traitement ou vous y opposer. Écrivez à ${SALON.email} ou appelez le salon : il répond dans un délai d'un mois au plus. Si vous estimez que vos droits ne sont pas respectés, vous pouvez saisir la CNIL (cnil.fr).`,
    ],
    [
      "Cookies",
      "Le site n'utilise que des cookies nécessaires à son fonctionnement : celui qui garde votre connexion et ceux de la tablette du salon. Il n'y a ni publicité ni mesure d'audience, et aucun traceur tiers : aucun bandeau de consentement n'est donc nécessaire.",
    ],
  ];
}

function conditions(rules: SalonRules): Raw[] {
  return [
    [
      "Réservation",
      `La réservation en ligne nécessite un compte. Un client peut avoir au maximum ${rules.maxUpcomingPerCustomer} rendez-vous à venir en même temps. Un rendez-vous est confirmé dès sa réservation ; un email de confirmation vous est envoyé. Il est toujours au nom du titulaire du compte ; Pour qui ? permet d'indiquer le prénom d'un proche.`,
    ],
    [
      "Modification et annulation",
      `Un rendez-vous peut être modifié ou annulé en ligne jusqu'à ${hoursPhrase(rules.changeCutoffHours)} avant son début. Ensuite, ou pour un rendez-vous pris ${lessThanHours(rules.changeCutoffHours)} à l'avance, il faut appeler le salon au ${SALON.phoneDisplay}. Le salon peut lui-même modifier ou annuler un rendez-vous ; il vous prévient alors par téléphone et par email.`,
    ],
    [
      "Rendez-vous non honorés",
      `Un rendez-vous non honoré sans prévenir est noté sur votre fiche. À partir de ${rules.noShowBlockThreshold} rendez-vous non honorés, le salon peut décider de suspendre votre réservation en ligne ; vous pouvez toujours prendre rendez-vous en appelant le salon.`,
    ],
    ...(rules.loyaltyEnabled
      ? ([
          [
            "Programme de fidélité",
            `Chaque passage au salon honoré rapporte des points, selon la prestation. À ${rules.loyaltyThreshold} points, une coupe est offerte, utilisable au salon sur une coupe ou une coupe & barbe (hors tarif formation). Un rendez-vous non honoré ou annulé ne rapporte rien, et ses points sont retirés s'il est ensuite signalé comme non honoré. Les points n'expirent pas, n'ont aucune valeur monétaire, ne se transmettent pas et ne s'échangent pas contre de l'argent. Le salon peut modifier ou arrêter le programme. Aucun point n'est accordé en échange d'un avis.`,
          ],
        ] as Raw[])
      : []),
    [
      "Prestations sur devis",
      `Certaines prestations, signalées sur devis et affichées à partir d'un prix, demandent un échange avant le rendez-vous : elles se réservent uniquement par téléphone au ${SALON.phoneDisplay}.`,
    ],
    [
      "Paiement",
      "Le paiement se fait sur place, au salon, après la prestation. Les prix affichés sont ceux de la carte au moment de la réservation : le prix et la durée d'un rendez-vous ne changent plus une fois réservé.",
    ],
    [
      "Responsabilité",
      "Le salon s'efforce de maintenir le site accessible en permanence, sans pouvoir garantir l'absence d'interruption (maintenance, panne, cause extérieure). En cas de difficulté pour réserver, appelez le salon : un rendez-vous reste possible par téléphone. Chacun reste responsable de la confidentialité de son mot de passe.",
    ],
    [
      "Droit applicable",
      "Ces conditions sont régies par le droit français. En cas de litige, vous pouvez d'abord contacter le salon ; à défaut d'accord, les tribunaux français sont compétents.",
    ],
  ];
}

const META: Record<LegalSlug, Pick<LegalDocument, "tab" | "title" | "description">> = {
  "mentions-legales": {
    tab: "Mentions",
    title: "Mentions légales",
    description: "Éditeur, hébergement et contact du site d'Elegance Strasbourg.",
  },
  confidentialite: {
    tab: "Confidentialité",
    title: "Politique de confidentialité",
    description:
      "Les données collectées par le site d'Elegance Strasbourg, leur usage, leur durée de conservation et vos droits.",
  },
  conditions: {
    tab: "Conditions",
    title: "Conditions d'utilisation",
    description:
      "Réservation, modification et annulation, rendez-vous non honorés et paiement chez Elegance Strasbourg.",
  },
};

export function legalDocument(slug: LegalSlug, rules: SalonRules): LegalDocument {
  const raw =
    slug === "mentions-legales"
      ? mentions()
      : slug === "confidentialite"
        ? privacy(rules)
        : conditions(rules);
  return {
    slug,
    ...META[slug],
    sections: raw.map(([title, body], index) => {
      const num = String(index + 1).padStart(2, "0");
      return { num, id: `s${num}`, title, body };
    }),
  };
}

/** Les champs entre crochets que le salon doit encore fournir ou faire valider, sans doublon. */
export function placeholdersOf(rules: SalonRules): string[] {
  const found = LEGAL_SLUGS.flatMap((slug) =>
    legalDocument(slug, rules).sections.flatMap((s) => s.body.match(/\[[^\]]+\]/g) ?? []),
  );
  return [...new Set(found)];
}

/** Titre et description d'un document, sans les règles du salon : pour les métadonnées de la page. */
export const legalMeta = (slug: LegalSlug) => META[slug];
