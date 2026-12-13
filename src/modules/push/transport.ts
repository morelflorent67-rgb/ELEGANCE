/**
 * Ce qu'on envoie à un téléphone (D-124). Le texte est celui de la notification ; `data` dit à l'app quoi ouvrir au toucher.
 * Rien de plus que ce que la notification affiche : pas d'adresse, pas de numéro.
 */
export interface PushMessage {
  title: string;
  body: string;
  /** « salon » (R-107) : notification du gérant ; l'app installée ne connaît pas ce cas et s'ouvre simplement. */
  data:
    | { kind: "offer"; offerId: string }
    | { kind: "appointment"; appointmentId: string }
    | { kind: "salon" };
}

/** Lot 32 : un iPhone passe par Apple (APNs), un Android par Google (FCM). */
export type PushPlatform = "ios" | "android";

export interface PushDevice {
  token: string;
  platform: PushPlatform;
}

/** `invalid_token` : Apple ou Google dit que l'appareil n'existe plus (app désinstallée) : on oublie le jeton. */
export type PushResult = "sent" | "invalid_token" | "failed";

export interface PushTransport {
  send(device: PushDevice, message: PushMessage): Promise<PushResult>;
}

/** Transport des tests : garde ce qu'on lui a envoyé et répond ce qu'on lui demande. */
export function createFakePush(
  reply: (token: string) => PushResult = () => "sent",
): PushTransport & { sent: { token: string; platform: PushPlatform; message: PushMessage }[] } {
  const sent: { token: string; platform: PushPlatform; message: PushMessage }[] = [];
  return {
    sent,
    async send(device, message) {
      sent.push({ token: device.token, platform: device.platform, message });
      return reply(device.token);
    },
  };
}

/**
 * Lot 32 : un seul transport pour le programme d'envoi, qui passe chaque appareil au service de sa plateforme. Une
 * plateforme sans clé posée sur le serveur ne reçoit rien (« failed », le jeton est gardé).
 */
export function routePush(by: Partial<Record<PushPlatform, PushTransport>>): PushTransport {
  return {
    async send(device, message) {
      const transport = by[device.platform];
      return transport ? transport.send(device, message) : "failed";
    },
  };
}
