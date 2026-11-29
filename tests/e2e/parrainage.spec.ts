import { expect, test, type Page } from "@playwright/test";
import {
  addAppointment,
  addCustomer,
  fillSignUp,
  loginTablet,
  newClient,
  parisIso,
  pastOpenDay,
  refreshVitrine,
  resetData,
  setManagerCode,
  signUpClient,
  sql,
} from "./helpers";

// R-104, D-128 : le parrainage. Le client voit son code sur sa carte de fidélité et le partage ; le lien ouvre
// l'inscription avec le code rempli ; à la première visite du filleul, chacun reçoit 5 points. Le gérant pose le
// parrain d'un nouveau client depuis sa fiche (tablette).

test.beforeEach(async () => {
  await resetData();
  await sql`update salon_settings set loyalty_started_at = '2020-01-01T00:00:00Z'`;
  await refreshVitrine();
});

const isPhone = (page: Page) => (page.viewportSize()?.width ?? 0) < 768;
const CODE = "246810";

test.describe("côté client", () => {
  test("le code se partage ; le lien remplit l'inscription ; parrain et filleul reçoivent 5 points à la première visite", async ({
    page,
    browser,
  }) => {
    const karim = { ...newClient(), firstName: "Karim" };
    await signUpClient(page, karim);
    await page.goto("/compte/rendez-vous");
    const card = page.getByRole("region", { name: "Ma carte de fidélité" });
    await expect(card.getByText("Offrez 5 points à un proche")).toBeVisible();
    await expect(card.getByRole("button", { name: "Partager" })).toBeVisible();
    const [row] = await sql`select referral_code from customer where lower(email) = ${karim.email.toLowerCase()}`;
    const code = row.referral_code as string;
    await expect(card.getByText(code, { exact: true })).toBeVisible();

    // Le filleul ouvre le lien partagé, dans un autre navigateur.
    const context = await browser.newContext({ viewport: page.viewportSize() ?? undefined });
    const other = await context.newPage();
    const thomas = newClient();
    await other.goto(`/inscription?parrain=${code}`);
    await expect(other.locator("#signup-referralCode")).toHaveValue(code);
    await fillSignUp(other, thomas, "signup");
    await other.getByRole("button", { name: "Créer mon compte" }).click();
    await expect(other).toHaveURL(/\/reservation$/);
    await context.close();

    // La première visite (posée dans le passé pour le test) doit suivre le jour du parrainage : on recule celui-ci.
    await sql`update customer set referred_at = now() - interval '30 days' where lower(email) = ${thomas.email.toLowerCase()}`;
    await addAppointment(thomas.email, { startsAt: parisIso(pastOpenDay(2), "10:00") });
    await page.reload();
    await expect(card.getByText("5 / 100 points")).toBeVisible();
    await card.getByText("Historique").click();
    await expect(card.getByText("Parrainage de Thomas")).toBeVisible();
  });

  test("un code inconnu est signalé sur le champ, le compte n'est pas créé", async ({ page }) => {
    const thomas = newClient();
    await page.goto("/inscription");
    await fillSignUp(page, thomas, "signup");
    await page.locator("#signup-referralCode").fill("ZZZZ22");
    await page.getByRole("button", { name: "Créer mon compte" }).click();
    await expect(page.getByText("Ce code de parrainage n'existe pas.").filter({ visible: true })).toBeVisible();
    const rows = await sql`select id from customer where lower(email) = ${thomas.email.toLowerCase()}`;
    expect(rows).toHaveLength(0);
  });
});

test.describe("espace gérant (tablette)", () => {
  test("la fiche d'un nouveau client permet de poser son parrain avec le code du parrain", async ({ page }) => {
    test.skip(isPhone(page), "parcours de la tablette");
    await setManagerCode(CODE);
    const karim = await addCustomer("Karim", "Benali");
    await sql`update customer set referral_code = 'KRM234' where id = ${karim.id}`;
    const thomas = await addCustomer("Thomas", "Durand");
    await loginTablet(page);
    await page.goto("/equipe/gerant");
    await page.getByLabel("Code à 6 chiffres").fill(CODE);
    await page.getByRole("button", { name: "Déverrouiller" }).click();
    await expect(page.getByRole("heading", { name: "Gérer le salon" })).toBeVisible();
    await page.getByLabel("Chercher un client").fill("thomas dur");
    await page.getByRole("link", { name: /Thomas Durand/ }).click();
    await expect(page).toHaveURL(new RegExp(`/equipe/gerant/clients/${thomas.id}`));
    const panel = page.getByRole("region", { name: "Parrainage" });
    await expect(panel.getByLabel("Code de parrainage du client")).toHaveText(/^[A-HJ-NP-Z2-9]{6}$/);
    // Saisie reprise tant que la page n'est pas prête (bouton actif seulement une fois la saisie prise en compte).
    await expect(async () => {
      await panel.getByLabel("Code de parrainage du parrain").fill("krm 234");
      await expect(panel.getByRole("button", { name: "Valider" })).toBeEnabled({ timeout: 1000 });
    }).toPass();
    await panel.getByRole("button", { name: "Valider" }).click();
    await expect(panel.getByText("Parrainé par")).toBeVisible();
    await expect(panel.getByRole("link", { name: "Karim" })).toBeVisible();

    await page.goto(`/equipe/gerant/clients/${karim.id}`);
    const karimPanel = page.getByRole("region", { name: "Parrainage" });
    await expect(karimPanel.getByText("En attente de sa première visite")).toBeVisible();
  });
});
