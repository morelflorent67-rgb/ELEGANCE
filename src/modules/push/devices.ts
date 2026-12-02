import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import type { Database } from "@/db/types";
import { pushDevice } from "@/db/schema";
import type { PushDevice, PushPlatform } from "./transport";

/** Jeton APNs (iPhone) : 32 octets en hexadécimal (64 caractères), ou plus pour les versions récentes d'iOS. */
const iosToken = z.string().regex(/^[0-9a-f]{64,200}$/i);
/** Jeton FCM (Android, lot 32) : lettres, chiffres, « : », « _ » et « - », sensible à la casse (jamais mis en minuscules). */
const androidToken = z.string().regex(/^[A-Za-z0-9_:-]{100,4096}$/);

const platformSchema = z.enum(["ios", "android"]);

/** Le jeton tel qu'on le garde, ou null s'il n'a pas la forme attendue pour sa plateforme. */
function normalize(raw: unknown, platform: PushPlatform): string | null {
  if (platform === "ios") {
    const parsed = iosToken.safeParse(raw);
    return parsed.success ? parsed.data.toLowerCase() : null;
  }
  const parsed = androidToken.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

/**
 * R-102 : l'appareil s'enregistre quand le client accepte les notifications. Un même jeton ne sert qu'un client à la fois :
 * s'il se connecte avec un autre compte sur le même téléphone, le jeton change de propriétaire. Sans plateforme (versions
 * de l'app d'avant le lot 32), c'est un iPhone.
 */
export async function registerDevice(
  db: Database,
  customerId: string,
  raw: unknown,
  rawPlatform: unknown = "ios",
): Promise<boolean> {
  const platform = platformSchema.safeParse(rawPlatform ?? "ios");
  if (!platform.success) return false;
  const token = normalize(raw, platform.data);
  if (!token) return false;
  await db
    .insert(pushDevice)
    .values({ token, customerId, platform: platform.data })
    .onConflictDoUpdate({ target: pushDevice.token, set: { customerId, platform: platform.data, createdAt: new Date() } });
  return true;
}

/** R-102 : à la déconnexion, l'appareil n'est plus rattaché à personne. Sans effet si le jeton est inconnu ou appartient à un autre client. */
export async function unregisterDevice(db: Database, customerId: string, raw: unknown): Promise<void> {
  const tokens = [normalize(raw, "ios"), normalize(raw, "android")].filter((t): t is string => !!t);
  if (tokens.length === 0) return;
  await db.delete(pushDevice).where(and(inArray(pushDevice.token, tokens), eq(pushDevice.customerId, customerId)));
}

/** Les appareils d'un client, pour lui écrire. */
export async function devicesOf(db: Database, customerId: string): Promise<PushDevice[]> {
  const rows = await db
    .select({ token: pushDevice.token, platform: pushDevice.platform })
    .from(pushDevice)
    .where(eq(pushDevice.customerId, customerId));
  return rows.map((r) => ({ token: r.token, platform: r.platform === "android" ? "android" : "ios" }));
}
