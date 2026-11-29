import { expect, test } from "@playwright/test";

test("demo user can sign in, see the library, and keep private data private", async ({ page }) => {
  await page.goto("/login");
  await page.locator("#email").fill("demo@gamelist.test");
  await page.locator("#password").fill("DemoPassword123!");
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(page).toHaveURL("/");

  await page.goto("/library");
  await expect(page.getByRole("heading", { name: "My library" })).toBeVisible();
  await expect(page.getByText("Games tracked", { exact: true })).toBeVisible();

  await page.goto("/users/demo_player");
  await expect(page.getByRole("heading", { name: "Demo Player" })).toBeVisible();

  const text = await page.locator("body").innerText();
  expect(text).not.toContain("demo@gamelist.test");
  expect(text).not.toContain("Currently working through the campaign.");

  await page.locator("header button").filter({ hasText: "demo_player" }).click();
  await page.getByRole("menuitem", { name: "Log out" }).click();
  await expect(page.getByRole("link", { name: "Log in" }).first()).toBeVisible();
});
