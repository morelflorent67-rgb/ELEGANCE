import { generateKeyPairSync, verify } from "node:crypto";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { anonymizeCustomer } from "../../src/modules/customers/profile";
import {
  cancelAppointment,
  changeAppointmentServices,
  createAppointment,
  salonCancelAppointment,
} from "../../src/modules/booking";
import { processOutbox, type EmailMessage, type EmailTransport } from "../../src/modules/mail";
import { apnsBody, apnsJwt, apnsResult } from "../../src/modules/push/apns";
import { registerDevice, unregisterDevice } from "../../src/modules/push/devices";
import { createFcmTransport, fcmAssertion, fcmBody, fcmResult } from "../../src/modules/push/fcm";
import { createFakePush, routePush } from "../../src/modules/push/transport";
import { joinWaitlist, processWaitlist } from "../../src/modules/waitlist";
import { COUPE, ENES, NOW, ORHAN, TAILLAGE_BARBE, connectTestDb, createCustomer, paris } from "./helpers";

// R-102, D-124 : les notifications de l'app iPhone. Elles accompagnent les emails (rappel, place libérée, RDV déplacé ou
// annulé par le salon) : mêmes règles d'abandon et de report, et elles ne remplacent jamais l'email.

const t = connectTestDb();
const options = { baseUrl: "https://exemple.fr", secret: "secret-de-test" };
const TOKEN_A = "a".repeat(64);
const TOKEN_B = "b".repeat(64);
const SATURDAY = "2026-11-07";

let customerId: string;

beforeEach(async () => {
  await t.reset();
  customerId = await createCustomer(t.sql, { name: "Thomas" });
  await t.sql`update salon_settings set change_cutoff_hours = 48, reminder_hours = 72`;
});
afterAll(() => t.close());

function mailer() {
  const sent: EmailMessage[] = [];
  const transport: EmailTransport = {
    async send(message) {
      sent.push(message);
    },
  };
  return { transport, sent };
}

const book = (startsAt = paris(SATURDAY, "10:00")) =>
  createAppointment(
    t.db,
    { customerId, serviceIds: [COUPE], staffId: ORHAN, startsAt, source: "online" },
    NOW,
  );

/** Un passage du programme d'envoi à `now`, avec un faux Apple. */
async function run(now: Date, reply?: Parameters<typeof createFakePush>[0]) {
  const push = createFakePush(reply);
  const { transport, sent } = mailer();
  await processOutbox(t.db, { ...options, transport, push, now });
  return { push, emails: sent };
}

describe("appareils (R-102)", () => {
  it("enregistre un jeton, le rattache à un autre client s'il change de compte, et refuse un jeton invalide", async () => {
    const other = await createCustomer(t.sql, { name: "Autre" });
    expect(await registerDevice(t.db, customerId, TOKEN_A)).toBe(true);
    expect(await registerDevice(t.db, other, TOKEN_A.toUpperCase())).toBe(true);
    expect(await registerDevice(t.db, customerId, "pas-un-jeton")).toBe(false);
    const rows = await t.sql`select token, customer_id from push_device`;
    expect(rows).toEqual([{ token: TOKEN_A, customer_id: other }]);
  });

  it("n'oublie un jeton que pour son propre client (déconnexion)", async () => {
    const other = await createCustomer(t.sql, { name: "Autre" });
    await registerDevice(t.db, customerId, TOKEN_A);
    await unregisterDevice(t.db, other, TOKEN_A);
    expect(await t.sql`select 1 from push_device`).toHaveLength(1);
    await unregisterDevice(t.db, customerId, TOKEN_A);
    expect(await t.sql`select 1 from push_device`).toHaveLength(0);
  });

  it("la suppression du compte (R-75) efface les appareils", async () => {
    await registerDevice(t.db, customerId, TOKEN_A);
    await anonymizeCustomer(t.db, { customerId, actor: { type: "manager", id: null }, onImminent: "cancel" }, NOW);
    expect(await t.sql`select 1 from push_device`).toHaveLength(0);
  });
});

describe("rappel (R-61, R-102)", () => {
  it("part avec l'email du rappel, à tous les appareils du client, et dit quel RDV ouvrir", async () => {
    await registerDevice(t.db, customerId, TOKEN_A);
    await registerDevice(t.db, customerId, TOKEN_B);
    const created = await book();
    await run(NOW); // la confirmation part tout de suite (et sa notification)
    // Le rappel est dû 72 h avant le RDV de samedi 10 h.
    const { push, emails } = await run(paris("2026-11-04", "11:00"));
    expect(emails.some((m) => m.subject.startsWith("Rappel"))).toBe(true);
    expect(push.sent.map((s) => s.token).sort()).toEqual([TOKEN_A, TOKEN_B]);
    const message = push.sent[0].message;
    expect(message.title).toBe("Rappel de rendez-vous");
    expect(message.body).toContain("10:00");
    expect(message.data).toEqual({ kind: "appointment", appointmentId: created.id });
  });

  it("n'envoie rien si le client n'a aucun appareil : l'email part quand même", async () => {
    await book();
    const { push, emails } = await run(paris("2026-11-04", "11:00"));
    expect(emails.some((m) => m.subject.startsWith("Rappel"))).toBe(true);
    expect(push.sent).toHaveLength(0);
  });

  it("n'envoie rien si le RDV est annulé avant l'envoi (comme l'email)", async () => {
    await registerDevice(t.db, customerId, TOKEN_A);
    const created = await book();
    await cancelAppointment(t.db, { customerId, appointmentId: created.id }, NOW);
    await run(NOW); // confirmation et annulation (faite par le client : rien pour elle)
    const { push } = await run(paris("2026-11-04", "11:00"));
    expect(push.sent).toHaveLength(0);
  });

  it("attend, comme l'email, qu'un RDV « à traiter » soit traité", async () => {
    await registerDevice(t.db, customerId, TOKEN_A);
    await book();
    await t.sql`insert into absence (staff_id, starts_at, ends_at, reason)
                values (${ORHAN}, ${paris(SATURDAY, "00:00")}, ${paris(SATURDAY, "23:59")}, 'maladie')`;
    await run(NOW); // la confirmation, partie avant l'absence
    const { push } = await run(paris("2026-11-04", "11:00"));
    expect(push.sent).toHaveLength(0);
  });

  it("oublie l'appareil qu'Apple ne connaît plus, sans toucher à l'email", async () => {
    await registerDevice(t.db, customerId, TOKEN_A);
    await registerDevice(t.db, customerId, TOKEN_B);
    await book();
    const { emails } = await run(paris("2026-11-04", "11:00"), (token) => (token === TOKEN_A ? "invalid_token" : "sent"));
    expect(emails.some((m) => m.subject.startsWith("Rappel"))).toBe(true);
    const rows = await t.sql`select token from push_device`;
    expect(rows).toEqual([{ token: TOKEN_B }]);
  });
});

describe("confirmation (R-60, R-102, lot 31)", () => {
  it("part avec l'email de confirmation, en ligne comme au salon, et ouvre Mes RDV", async () => {
    await registerDevice(t.db, customerId, TOKEN_A);
    const online = await book(paris(SATURDAY, "10:00"));
    const { push, emails } = await run(NOW);
    expect(emails.some((m) => /confirm/i.test(m.subject))).toBe(true);
    expect(push.sent).toHaveLength(1);
    expect(push.sent[0].message.title).toBe("Rendez-vous confirmé");
    expect(push.sent[0].message.body).toContain("10:00");
    expect(push.sent[0].message.body).toContain("Orhan");
    expect(push.sent[0].message.data).toEqual({ kind: "appointment", appointmentId: online.id });

    await createAppointment(
      t.db,
      { customerId, serviceIds: [COUPE], staffId: ORHAN, startsAt: paris(SATURDAY, "11:00"), source: "salon", createdByStaffId: ENES },
      NOW,
    );
    const second = await run(NOW);
    expect(second.push.sent.map((s) => s.message.title)).toEqual(["Rendez-vous confirmé"]);
  });

  it("une seule fois, même si le programme d'envoi repasse", async () => {
    await registerDevice(t.db, customerId, TOKEN_A);
    await book();
    await run(NOW);
    const again = await run(NOW);
    expect(again.push.sent).toHaveLength(0);
  });

  it("rien pour un RDV annulé avant l'envoi de la confirmation (comme l'email)", async () => {
    await registerDevice(t.db, customerId, TOKEN_A);
    const created = await book();
    await salonCancelAppointment(t.db, { appointmentId: created.id, authorStaffId: ENES }, NOW);
    const { push } = await run(NOW);
    expect(push.sent.filter((s) => s.message.title === "Rendez-vous confirmé")).toHaveLength(0);
  });
});

describe("RDV annulé par le salon (R-102)", () => {
  it("prévient le client ; une annulation faite par le client lui-même ne déclenche aucune notification", async () => {
    await registerDevice(t.db, customerId, TOKEN_A);
    const bySalon = await book(paris(SATURDAY, "10:00"));
    await salonCancelAppointment(t.db, { appointmentId: bySalon.id, authorStaffId: ENES }, NOW);
    const byClient = await book(paris(SATURDAY, "11:00"));
    await cancelAppointment(t.db, { customerId, appointmentId: byClient.id }, NOW);

    const { push } = await run(NOW);
    const cancelled = push.sent.filter((s) => s.message.title.startsWith("Rendez-vous annulé"));
    expect(cancelled.map((s) => s.message.title)).toEqual(["Rendez-vous annulé par le salon"]);
    expect(cancelled[0].message.data).toEqual({ kind: "appointment", appointmentId: bySalon.id });
  });
});

describe("prestations changées par le salon (R-106, R-102)", () => {
  it("prévient le client, sans dire que le RDV a été déplacé", async () => {
    await registerDevice(t.db, customerId, TOKEN_A);
    const created = await book(paris(SATURDAY, "10:00"));
    await changeAppointmentServices(t.db, { appointmentId: created.id, serviceIds: [COUPE, TAILLAGE_BARBE] }, NOW);
    const { push, emails } = await run(NOW);
    expect(emails.map((e) => e.subject)).toContain("Votre rendez-vous du samedi 7 novembre est modifié");
    const changed = push.sent.filter((s) => s.message.title === "Rendez-vous modifié par le salon");
    expect(changed).toHaveLength(1);
    expect(changed[0].message.body).toContain("Les prestations de votre rendez-vous du samedi 7 novembre à 10:00");
    expect(push.sent.some((s) => s.message.title === "Rendez-vous déplacé par le salon")).toBe(false);
  });
});

describe("place libérée (R-82, R-102)", () => {
  it("la notification ouvre l'offre", async () => {
    const holder = await createCustomer(t.sql, { name: "Tenant" });
    const TUESDAY = "2026-11-03";
    await t.sql`insert into absence (staff_id, starts_at, ends_at, reason) values (${ENES}, ${paris(TUESDAY, "00:00")}, ${paris(TUESDAY, "23:59")}, 'plein')`;
    await t.sql`insert into absence (staff_id, starts_at, ends_at, reason) values
      (${ORHAN}, ${paris(TUESDAY, "00:00")}, ${paris(TUESDAY, "10:00")}, 'avant'),
      (${ORHAN}, ${paris(TUESDAY, "10:30")}, ${paris(TUESDAY, "23:59")}, 'après')`;
    const [row] = await t.sql`
      insert into appointment (customer_id, staff_id, starts_at, ends_at, status, source)
      values (${holder}, ${ORHAN}, ${paris(TUESDAY, "10:00")}, ${paris(TUESDAY, "10:30")}, 'confirmed', 'salon') returning id`;
    await t.sql`insert into appointment_item (appointment_id, service_id, name_snapshot, price_cents, duration_min, position)
                values (${row.id}, ${COUPE}, 'Coupe homme', 1800, 30, 0)`;
    await joinWaitlist(t.db, { customerId, serviceIds: [COUPE], staffId: "any", days: [TUESDAY], window: "day" }, NOW);
    await registerDevice(t.db, customerId, TOKEN_A);
    await t.sql`update appointment set status = 'cancelled_by_salon' where id = ${row.id}`;
    await processWaitlist(t.db, NOW);
    const [offer] = await t.sql`select id from waitlist_offer`;

    const { push, emails } = await run(NOW);
    expect(emails.some((m) => m.subject.includes("place"))).toBe(true);
    expect(push.sent).toHaveLength(1);
    expect(push.sent[0].message.title).toBe("Une place s'est libérée");
    expect(push.sent[0].message.data).toEqual({ kind: "offer", offerId: offer.id });
  });
});

describe("Android (lot 32, D-130)", () => {
  const ANDROID = `eY1:APA91bH${"Zz9_-".repeat(30)}`;

  it("garde le jeton FCM tel quel (sensible à la casse) et refuse un jeton iPhone déclaré Android", async () => {
    expect(await registerDevice(t.db, customerId, ANDROID, "android")).toBe(true);
    expect(await registerDevice(t.db, customerId, TOKEN_A, "android")).toBe(false);
    expect(await registerDevice(t.db, customerId, ANDROID, "ios")).toBe(false);
    expect(await t.sql`select token, platform from push_device`).toEqual([{ token: ANDROID, platform: "android" }]);
  });

  it("chaque appareil part vers le service de sa plateforme ; une plateforme sans clé ne reçoit rien", async () => {
    await registerDevice(t.db, customerId, TOKEN_A);
    await registerDevice(t.db, customerId, ANDROID, "android");
    await book();
    const apple = createFakePush();
    const google = createFakePush();
    const { transport } = mailer();
    await processOutbox(t.db, { ...options, transport, push: routePush({ ios: apple, android: google }), now: NOW });
    expect(apple.sent.map((s) => s.token)).toEqual([TOKEN_A]);
    expect(google.sent.map((s) => s.token)).toEqual([ANDROID]);
    expect(google.sent[0].message.title).toBe("Rendez-vous confirmé");

    expect(await routePush({ ios: apple }).send({ token: ANDROID, platform: "android" }, google.sent[0].message)).toBe("failed");
  });

  it("oublie l'appareil Android que Google ne connaît plus", async () => {
    await registerDevice(t.db, customerId, ANDROID, "android");
    await book();
    await run(NOW, () => "invalid_token");
    expect(await t.sql`select 1 from push_device`).toHaveLength(0);
  });
});

describe("FCM : jeton, corps et réponses de Google", () => {
  const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const pem = privateKey.export({ type: "pkcs8", format: "pem" }).toString();
  const message = { title: "T", body: "B", data: { kind: "offer" as const, offerId: "o1" } };

  it("signe un jeton RS256 pour le compte de service, que la clé publique vérifie", () => {
    const jwt = fcmAssertion({ clientEmail: "envoi@projet.iam.gserviceaccount.com", privateKey: pem.replace(/\n/g, "\\n") }, 1_700_000_000);
    const [header, claims, signature] = jwt.split(".");
    expect(JSON.parse(Buffer.from(header, "base64url").toString())).toEqual({ alg: "RS256", typ: "JWT" });
    expect(JSON.parse(Buffer.from(claims, "base64url").toString())).toEqual({
      iss: "envoi@projet.iam.gserviceaccount.com",
      scope: "https://www.googleapis.com/auth/firebase.messaging",
      aud: "https://oauth2.googleapis.com/token",
      iat: 1_700_000_000,
      exp: 1_700_003_600,
    });
    expect(verify("sha256", Buffer.from(`${header}.${claims}`), publicKey, Buffer.from(signature, "base64url"))).toBe(true);
  });

  it("le corps ne contient que le texte, ce que l'app ouvre (en chaînes) et le canal de l'app", () => {
    expect(JSON.parse(fcmBody("jeton", message))).toEqual({
      message: {
        token: "jeton",
        notification: { title: "T", body: "B" },
        data: { kind: "offer", offerId: "o1" },
        android: { priority: "high", notification: { channel_id: "default", sound: "default" } },
      },
    });
  });

  it("n'oublie un appareil que si Google dit qu'il n'existe plus", () => {
    const error = (code: string) => ({ error: { details: [{ "@type": "type.googleapis.com/google.firebase.fcm.v1.FcmError", errorCode: code }] } });
    expect(fcmResult(200, {})).toBe("sent");
    expect(fcmResult(404, error("UNREGISTERED"))).toBe("invalid_token");
    expect(fcmResult(403, error("SENDER_ID_MISMATCH"))).toBe("invalid_token");
    expect(fcmResult(400, error("INVALID_ARGUMENT"))).toBe("failed");
    expect(fcmResult(503, error("UNAVAILABLE"))).toBe("failed");
    expect(fcmResult(500, null)).toBe("failed");
  });

  it("échange le jeton signé contre un jeton d'accès, le réutilise, et envoie au bon projet", async () => {
    const calls: { url: string; init?: RequestInit }[] = [];
    const fetcher = (async (url: string, init?: RequestInit) => {
      calls.push({ url, init });
      if (url.includes("oauth2")) return new Response(JSON.stringify({ access_token: "acces" }), { status: 200 });
      return new Response(JSON.stringify({ name: "projects/p/messages/1" }), { status: 200 });
    }) as typeof fetch;
    const fcm = createFcmTransport({ projectId: "elegance-p", clientEmail: "e@p.iam.gserviceaccount.com", privateKey: pem }, () => NOW, fetcher);
    expect(await fcm.send({ token: "jeton", platform: "android" }, message)).toBe("sent");
    expect(await fcm.send({ token: "jeton2", platform: "android" }, message)).toBe("sent");
    expect(calls.map((c) => c.url)).toEqual([
      "https://oauth2.googleapis.com/token",
      "https://fcm.googleapis.com/v1/projects/elegance-p/messages:send",
      "https://fcm.googleapis.com/v1/projects/elegance-p/messages:send",
    ]);
    expect((calls[1].init?.headers as Record<string, string>).authorization).toBe("Bearer acces");
  });

  it("une panne de réseau ne lève rien : « failed »", async () => {
    const fetcher = (async () => {
      throw new Error("réseau");
    }) as typeof fetch;
    const fcm = createFcmTransport({ projectId: "p", clientEmail: "e", privateKey: pem }, () => NOW, fetcher);
    expect(await fcm.send({ token: "jeton", platform: "android" }, message)).toBe("failed");
  });
});

describe("APNs : jeton, corps et réponses d'Apple", () => {
  const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
  const pem = privateKey.export({ type: "pkcs8", format: "pem" }).toString();

  it("signe un jeton ES256 que la clé publique vérifie (clé écrite avec des \\n comme dans deploy/.env)", () => {
    const jwt = apnsJwt({ key: pem.replace(/\n/g, "\\n"), keyId: "ABC123DEFG", teamId: "TEAM123456" }, 1_700_000_000);
    const [header, claims, signature] = jwt.split(".");
    expect(JSON.parse(Buffer.from(header, "base64url").toString())).toEqual({ alg: "ES256", kid: "ABC123DEFG" });
    expect(JSON.parse(Buffer.from(claims, "base64url").toString())).toEqual({ iss: "TEAM123456", iat: 1_700_000_000 });
    const ok = verify("sha256", Buffer.from(`${header}.${claims}`), { key: publicKey, dsaEncoding: "ieee-p1363" }, Buffer.from(signature, "base64url"));
    expect(ok).toBe(true);
  });

  it("le corps ne contient que le texte et ce que l'app ouvre", () => {
    const body = JSON.parse(apnsBody({ title: "T", body: "B", data: { kind: "offer", offerId: "o1" } }));
    expect(body).toEqual({ aps: { alert: { title: "T", body: "B" }, sound: "default" }, data: { kind: "offer", offerId: "o1" } });
  });

  it("distingue l'appareil disparu d'une panne passagère", () => {
    expect(apnsResult(200, undefined)).toBe("sent");
    expect(apnsResult(410, "Unregistered")).toBe("invalid_token");
    expect(apnsResult(400, "BadDeviceToken")).toBe("invalid_token");
    expect(apnsResult(503, "ServiceUnavailable")).toBe("failed");
    expect(apnsResult(403, "ExpiredProviderToken")).toBe("failed");
  });
});
