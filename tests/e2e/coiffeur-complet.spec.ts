import { expect, test } from "@playwright/test";
import {
  barButton,
  chooseService,
  chooseStaff,
  openDay,
  parisIso,
  resetData,
  slotButtons,
  sql,
} from "./helpers";

test.beforeEach(async () => {
  await resetData();
});

// R-113 : un coiffeur complet n'est pas un salon complet. R-114 : un ancien client sans compte sait quoi faire.

test("R-113 : Orhan complet, la page dit qui est libre et mène à ses horaires", async ({ page }) => {
  // Orhan n'a plus rien jusqu'à ce jour compris ; ses collègues sont libres.
  const until = openDay(3);
  await sql`insert into absence (staff_id, starts_at, ends_at, reason)
    select id, now() - interval '1 day', ${parisIso(until, "23:59")}::timestamptz, 'complet'
    from staff where first_name = 'Orhan'`;
  await page.goto("/reservation");
  await chooseService(page, "Coupe homme");
  await barButton(page, "Continuer").click();
  await chooseStaff(page, /^Orhan/);

  // Avant tout geste : le premier jour libre d'Orhan est affiché, avec les places plus tôt chez ses collègues.
  await expect(page.getByText(/^Orhan est complet .* encore des places\.$/)).toBeVisible();

  // Sur le jour complet : le même renseignement, puis les horaires de ce jour en un geste.
  const strip = page.getByRole("listbox", { name: "Jour" });
  await strip.getByRole("option", { name: /, complet$/ }).last().click();
  await expect(page.getByText(/^Bonne nouvelle : .* encore des places ce jour-là\.$/)).toBeVisible();
  const label = await page.getByRole("heading", { level: 2 }).filter({ visible: true }).first().innerText();
  await page.getByRole("button", { name: "Voir ces horaires" }).click();
  await expect(slotButtons(page).first()).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: label })).toBeVisible();
  await expect(page.getByRole("button", { name: "Voir ces horaires" })).toHaveCount(0);
});

test("R-113 : rien de plus quand le coiffeur choisi a de la place", async ({ page }) => {
  await sql`delete from absence`;
  await page.goto("/reservation");
  await chooseService(page, "Coupe homme");
  await barButton(page, "Continuer").click();
  await chooseStaff(page);
  await expect(slotButtons(page).first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Voir ces horaires" })).toHaveCount(0);
});

test("R-114 : la connexion invite un client du salon sans compte à en créer un", async ({ page }) => {
  await page.goto("/connexion");
  await expect(page.getByText(/Créez votre compte, même si vous êtes déjà client du salon/)).toBeVisible();
});
