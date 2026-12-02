import { createApnsTransport } from "./apns";
import { createFcmTransport } from "./fcm";
import { routePush, type PushPlatform, type PushTransport } from "./transport";

/**
 * Les transports de la production, ou rien tant qu'aucune clé n'est posée sur le serveur : sans clé, aucune notification
 * ne part et tout le reste (emails, RDV) fonctionne comme avant.
 * - iPhone (Apple) : `APNS_KEY` (contenu du `.p8`), `APNS_KEY_ID`, `APNS_TEAM_ID` ; `APNS_SANDBOX=true` seulement pour une
 *   version de développement.
 * - Android (Google, lot 32) : `FCM_PROJECT_ID`, `FCM_CLIENT_EMAIL`, `FCM_PRIVATE_KEY` (tirés du fichier du compte de
 *   service Firebase ; la clé en une ligne avec des « \n »).
 */
export function pushFromEnv(): PushTransport | undefined {
  const env = process.env;
  const by: Partial<Record<PushPlatform, PushTransport>> = {};
  if (env.APNS_KEY && env.APNS_KEY_ID && env.APNS_TEAM_ID) {
    by.ios = createApnsTransport({
      key: env.APNS_KEY,
      keyId: env.APNS_KEY_ID,
      teamId: env.APNS_TEAM_ID,
      topic: "fr.elegancestrasbourg.app",
      production: env.APNS_SANDBOX !== "true",
    });
  }
  if (env.FCM_PROJECT_ID && env.FCM_CLIENT_EMAIL && env.FCM_PRIVATE_KEY) {
    by.android = createFcmTransport({
      projectId: env.FCM_PROJECT_ID,
      clientEmail: env.FCM_CLIENT_EMAIL,
      privateKey: env.FCM_PRIVATE_KEY,
    });
  }
  return by.ios || by.android ? routePush(by) : undefined;
}
