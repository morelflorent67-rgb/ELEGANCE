import { expect, test } from "@playwright/test";
import { loginTablet, resetData } from "./helpers";

// R-112 : mode clair ou sombre de la tablette, gardé sur l'appareil.

test.beforeEach(async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) < 768, "parcours de la tablette");
  await resetData();
});

const background = (page: import("@playwright/test").Page) =>
  page.evaluate(() => getComputedStyle(document.body).backgroundColor);

test("R-112 : sombre au départ, le choix du mode clair est gardé et ne touche pas le site client", async ({
  page,
}) => {
  await loginTablet(page);
  await page.goto("/equipe");
  expect(await background(page)).toBe("rgb(11, 10, 9)");

  await page.getByRole("button", { name: "Passer en mode clair" }).click();
  expect(await background(page)).toBe("rgb(245, 243, 236)");
  await page.reload();
  await expect(page.getByRole("button", { name: "Passer en mode sombre" })).toBeVisible();
  expect(await background(page)).toBe("rgb(245, 243, 236)");

  await page.goto("/");
  expect(await background(page)).not.toBe("rgb(245, 243, 236)");

  await page.goto("/equipe");
  await page.getByRole("button", { name: "Passer en mode sombre" }).click();
  expect(await background(page)).toBe("rgb(11, 10, 9)");
});
