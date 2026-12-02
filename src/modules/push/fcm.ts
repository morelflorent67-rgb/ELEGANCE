import { createPrivateKey, sign } from "node:crypto";
import type { PushMessage, PushResult, PushTransport } from "./transport";

/**
 * Lot 32 (D-130) : envoi aux téléphones Android par Firebase Cloud Messaging (FCM, API HTTP v1), le seul chemin vers un
 * Android. Comme pour Apple, tout est fait avec Node (aucune dépendance) : un jeton signé RS256 avec la clé du compte de
 * service Firebase est échangé contre un jeton d'accès Google (valable 1 h, renouvelé toutes les 50 minutes).
 */
export interface FcmConfig {
  projectId: string;
  /** `client_email` du fichier du compte de service. */
  clientEmail: string;
  /** `private_key` du fichier du compte de service ; les retours à la ligne peuvent être écrits « \n ». */
  privateKey: string;
}

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const SCOPE = "https://www.googleapis.com/auth/firebase.messaging";

const base64url = (input: Buffer | string) => Buffer.from(input).toString("base64url");

/** Jeton signé à échanger contre un jeton d'accès (JWT RS256). Exporté pour le test. */
export function fcmAssertion(config: Pick<FcmConfig, "clientEmail" | "privateKey">, nowSeconds: number): string {
  const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = base64url(
    JSON.stringify({ iss: config.clientEmail, scope: SCOPE, aud: TOKEN_URL, iat: nowSeconds, exp: nowSeconds + 3600 }),
  );
  const signature = sign("sha256", Buffer.from(`${header}.${claims}`), createPrivateKey(config.privateKey.replace(/\\n/g, "\n")));
  return `${header}.${claims}.${base64url(signature)}`;
}

/**
 * Corps envoyé à Google. `data` n'accepte que des chaînes : c'est ce que l'app lit au toucher. Le canal « default » est
 * celui que l'app crée au démarrage (importance haute : bannière et son). Exporté pour le test.
 */
export function fcmBody(token: string, message: PushMessage): string {
  const data: Record<string, string> = Object.fromEntries(Object.entries(message.data).map(([k, v]) => [k, String(v)]));
  return JSON.stringify({
    message: {
      token,
      notification: { title: message.title, body: message.body },
      data,
      android: { priority: "high", notification: { channel_id: "default", sound: "default" } },
    },
  });
}

/**
 * Réponse de Google → résultat. Seuls UNREGISTERED (application désinstallée, jeton expiré) et SENDER_ID_MISMATCH (jeton
 * d'un autre projet) font oublier l'appareil : une erreur de requête ou une panne ne doit jamais effacer les jetons.
 */
export function fcmResult(status: number, body: unknown): PushResult {
  if (status === 200) return "sent";
  const details = (body as { error?: { details?: { errorCode?: string }[] } } | null)?.error?.details ?? [];
  const codes = details.map((d) => d.errorCode);
  if (codes.includes("UNREGISTERED") || codes.includes("SENDER_ID_MISMATCH")) return "invalid_token";
  return "failed";
}

export function createFcmTransport(
  config: FcmConfig,
  now: () => Date = () => new Date(),
  fetcher: typeof fetch = fetch,
): PushTransport {
  let access: { value: string; at: number } | null = null;
  const accessToken = async () => {
    const seconds = Math.floor(now().getTime() / 1000);
    if (access && seconds - access.at < 50 * 60) return access.value;
    const response = await fetcher(TOKEN_URL, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion: fcmAssertion(config, seconds),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error(`Jeton d'accès Google refusé (${response.status})`);
    const json = (await response.json()) as { access_token?: string };
    if (!json.access_token) throw new Error("Jeton d'accès Google absent");
    access = { value: json.access_token, at: seconds };
    return access.value;
  };

  return {
    async send({ token }, message) {
      try {
        const response = await fetcher(`https://fcm.googleapis.com/v1/projects/${config.projectId}/messages:send`, {
          method: "POST",
          headers: { authorization: `Bearer ${await accessToken()}`, "content-type": "application/json" },
          body: fcmBody(token, message),
          signal: AbortSignal.timeout(10_000),
        });
        const body = await response.json().catch(() => null);
        return fcmResult(response.status, body);
      } catch {
        return "failed";
      }
    },
  };
}
