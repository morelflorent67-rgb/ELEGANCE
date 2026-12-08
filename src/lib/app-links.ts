// L'application dans les deux magasins (lot 35). L'adresse /app envoie chaque téléphone vers le sien : c'est elle que
// porte le QR code imprimé au salon, qui reste donc valable même si un lien de magasin change.
export const APP_LINKS = {
  appStore: "https://apps.apple.com/fr/app/id6836380412",
  googlePlay: "https://play.google.com/store/apps/details?id=fr.elegancestrasbourg.app",
} as const;

/**
 * Script posé dans la page /app : un iPhone part vers l'App Store, un Android vers Google Play. Ailleurs (ordinateur,
 * iPad qui se présente comme un Mac), rien ne se passe : la page montre les deux boutons.
 */
export const storeRedirectScript = `(function(){var u=navigator.userAgent;var t=/iPhone|iPad|iPod/.test(u)?${JSON.stringify(
  APP_LINKS.appStore,
)}:/Android/.test(u)?${JSON.stringify(APP_LINKS.googlePlay)}:null;if(t)location.replace(t);})();`;
