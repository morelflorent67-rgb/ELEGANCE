import { expect, test } from "@playwright/test";
import {
  barButton,
  chooseService,
  chooseStaff,
  newClient,
  resetData,
  slotButtons,
  fillSignUp,
} from "./helpers";

// Lot 34 (D-134) : la version ordinateur du site client, à 1440 × 900 (dès 1024 px). Le téléphone n'a pas changé :
// ses parcours sont ceux des autres fichiers.

test.beforeEach(async () => {
  await resetData();
});

test("l'accueil : en-tête ordinateur avec Réserver, barre du bas cachée, pas de défilement horizontal", async ({
  page,
}) => {
  await page.goto("/");
  const reserve = page.getByTestId("desktop-reserve");
  await expect(reserve).toBeVisible();
  await expect(reserve).toHaveAttribute("href", "/reservation");
  await expect(
    page.getByRole("navigation", { name: "Principale" }).getByRole("link", { name: "Horaires" }),
  ).toBeVisible();
  await expect(page.locator("#barre-reserver")).toBeHidden();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.mouse.wheel(0, 1500);
  await expect(page.locator("#horaires")).toBeVisible();
  await expect(page.locator("#acces")).toBeVisible();
  await expect(page.locator("#barre-reserver")).toBeHidden();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
  ).toBe(0);
});

test("les liens d'ancre de l'en-tête mènent aux horaires et à l'accès", async ({ page }) => {
  await page.goto("/");
  await page
    .getByRole("navigation", { name: "Principale" })
    .getByRole("link", { name: "Accès" })
    .click();
  await expect(page).toHaveURL(/#acces$/);
  await expect(page.locator("#acces")).toBeInViewport();
});

test("Mes rendez-vous s'ouvre en tiroir à droite et Échap le ferme", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Mes rendez-vous" }).first().click();
  await expect(page).toHaveURL(/\/compte\/rendez-vous$/);
  // Le tiroir entre en glissant : on attend qu'il soit en place.
  const right = async () => {
    const box = await page.locator("#panneau").boundingBox();
    return box ? Math.round(box.x + box.width) : 0;
  };
  await expect.poll(right).toBe(1440);
  expect((await page.locator("#panneau").boundingBox())!.width).toBeCloseTo(520, 0);
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/\/$/);
});

test("réserver de bout en bout : récapitulatif collant qui se remplit, confirmation en carte", async ({
  page,
}) => {
  const client = newClient();
  await page.goto("/reservation");
  const summary = page.getByRole("complementary", { name: "Votre rendez-vous" });
  await expect(summary).toBeVisible();
  await expect(summary).toContainText("À choisir");
  await chooseService(page, "Coupe homme");
  await expect(summary).toContainText("Coupe homme");
  await expect(page.getByRole("list", { name: "Étapes de la réservation" })).toBeVisible();
  await barButton(page, "Continuer").click();
  await chooseStaff(page);
  await slotButtons(page).first().click();
  await expect(summary).not.toContainText("Date et heure À choisir");
  await barButton(page, "Continuer").click();
  await expect(page.getByRole("heading", { name: "Votre compte" })).toBeVisible();
  await fillSignUp(page, client, "step-signup");
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  await expect(page.getByRole("heading", { name: /^Tout est prêt/ })).toBeVisible();
  await barButton(page, "Confirmer").click();
  await expect(page.getByRole("heading", { name: "C'est réservé." })).toBeVisible();
});

test("pages de lecture : sommaire collant à côté du texte, sans débordement", async ({ page }) => {
  await page.goto("/confidentialite");
  await expect(page.getByRole("navigation", { name: "Sommaire" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
  ).toBe(0);
});
