import { expect, test } from "@playwright/test";

async function loginAsAdmin(page: import("@playwright/test").Page) {
  await page.goto("/login");
  await page.locator("#email").fill("admin@gamelist.test");
  await page.locator("#password").fill("AdminPassword123!");
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(page).toHaveURL("/");
}

test("signed-in non-admin receives a 404 admin surface", async ({ page }) => {
  await page.goto("/login");
  await page.locator("#email").fill("demo@gamelist.test");
  await page.locator("#password").fill("DemoPassword123!");
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(page).toHaveURL("/");

  const response = await page.goto("/admin");
  expect(response?.status()).toBe(404);
  await expect(page.getByText("Not found")).toBeVisible();
});

test("admin can open the console and hide/unhide a game", async ({ page }) => {
  await loginAsAdmin(page);
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();

  await page.goto("/admin/games?q=Skyrim");
  await expect(page.getByRole("heading", { name: "Games" })).toBeVisible();

  await page.getByRole("button", { name: "Hide", exact: true }).first().click();
  await page.getByPlaceholder(/Reason/).fill("E2E audit test hide.");
  await page.getByRole("button", { name: "Hide game" }).click();
  await page.getByText("Hidden").first().waitFor();

  await page.getByRole("button", { name: "Unhide" }).first().click();
  await page.getByText("Game is public again.").waitFor();

  await page.goto("/admin/audit");
  await expect(page.getByRole("heading", { name: "Audit log" })).toBeVisible();
  await expect(page.locator("tbody").getByText("game.hide").first()).toBeVisible();
  await expect(page.locator("tbody").getByText("game.unhide").first()).toBeVisible();
});
