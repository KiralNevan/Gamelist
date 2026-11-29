import { expect, test } from "@playwright/test";

test("guest can browse the catalog and open a game", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Good games/i })).toBeVisible();

  await page
    .getByRole("link", { name: /Explore the catalog/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/games$/);
  await expect(page.getByRole("heading", { name: "Find your next game." })).toBeVisible();

  await page.getByLabel("Search games").fill("Portal");
  await expect(page).toHaveURL(/q=Portal/);
  await expect(page.getByText("Portal 2").first()).toBeVisible();

  await page
    .getByRole("link", { name: /Portal 2/ })
    .first()
    .click();
  await expect(page.getByRole("heading", { name: "Portal 2" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Sign in to add to library" })).toBeVisible();
});

test("guest is redirected from protected surfaces", async ({ page }) => {
  await page.goto("/library");
  await expect(page).toHaveURL(/\/login\?next=%2Flibrary/);

  await page.goto("/admin");
  await expect(page).toHaveURL(/\/login\?next=%2Fadmin/);
});
