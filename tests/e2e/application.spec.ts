import { expect, test } from "@playwright/test";

// L'application dans les magasins : boutons sur l'accueil, page /app (adresse du QR code du salon).
const APPLE = "https://apps.apple.com/fr/app/id6836380412";
const GOOGLE = "https://play.google.com/store/apps/details?id=fr.elegancestrasbourg.app";

test("l'accueil propose les deux magasins", async ({ page }) => {
  await page.goto("/");
  const section = page.getByRole("region", { name: /L’application/ });
  await expect(section.getByRole("link", { name: "Télécharger dans l’App Store" })).toHaveAttribute("href", APPLE);
  await expect(section.getByRole("link", { name: "Disponible sur Google Play" })).toHaveAttribute("href", GOOGLE);
});

for (const [phone, userAgent, store] of [
  ["un iPhone", "Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15", APPLE],
  ["un Android", "Mozilla/5.0 (Linux; Android 16; Pixel 9) AppleWebKit/537.36", GOOGLE],
]) {
  test.describe(phone, () => {
    test.use({ userAgent });
    test("/app l'envoie vers son magasin", async ({ page }) => {
      await page.route(/apps\.apple\.com|play\.google\.com/, (route) =>
        route.fulfill({ contentType: "text/html", body: "magasin" }),
      );
      await page.goto("/app");
      await page.waitForURL(store);
    });
  });
}
