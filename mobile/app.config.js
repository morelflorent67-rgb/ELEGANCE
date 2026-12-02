// Lot 32 (D-130) : le fichier Firebase d'Android n'est pas dans le dépôt (public). En local, il est lu dans ce dossier ;
// sur les serveurs d'Expo (EAS Build), il vient de la variable de type fichier GOOGLE_SERVICES_JSON (eas env).
module.exports = ({ config }) => ({
  ...config,
  android: {
    ...config.android,
    googleServicesFile: process.env.GOOGLE_SERVICES_JSON ?? "./google-services.json",
  },
});
