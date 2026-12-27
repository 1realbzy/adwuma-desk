import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("desk loads, keeps chat visible, and builds a plan after consent", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Adwuma Desk" })).toBeVisible();
  await expect(page.locator("#ns-input")).toBeVisible();
  await expect(page.locator("#ns-send")).toBeVisible();

  await page.getByRole("button", { name: "Ask the offices" }).click();
  await page.getByRole("button", { name: "Allow ORC Registrar desk" }).click();
  await page.getByRole("button", { name: "Allow GRA TIN desk" }).click();
  await page.getByRole("button", { name: "Allow District Assembly Permit desk" }).click();

  await expect(page.locator("#plan-list li").first()).toBeVisible();
  await expect(page.getByText("Confirmed fees in the starting total")).toBeVisible();
  await expect(page.locator(".badge.conflicting").first()).toBeVisible();
  await expect(page.locator("#share-list")).toContainText("sole_proprietor");
  await expect(page.locator("#share-list")).not.toContainText("Ghana Card");
});

test("declining an office sends nothing", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Ask the offices" }).click();
  await page.getByRole("button", { name: "Decline" }).first().click();
  await page.getByRole("button", { name: "Decline" }).nth(1).click();
  await page.getByRole("button", { name: "Decline" }).nth(2).click();
  await expect(page.locator("#share-list")).toContainText("Nothing was sent.");
});

test("sandbox confirmation can be declined", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Start a demo application" }).click();
  await expect(page.getByRole("heading", { name: "Sandbox confirmation" })).toBeVisible();
  await page.getByRole("button", { name: "No" }).click();
  await expect(page.getByRole("heading", { name: "Sandbox confirmation" })).toBeHidden();
});

test("office desk is standalone", async ({ page }) => {
  await page.goto("/offices/orc/");
  await expect(page.getByRole("heading", { name: "ORC Registrar desk" })).toBeVisible();
  await expect(page.locator("#requirement-list li").first()).toBeVisible();
  await expect(page.locator("#ns-input")).toBeVisible();
});

test("AI model settings list Groq with the other BYOK providers", async ({ page }) => {
  await page.goto("/");
  await page.locator("summary", { hasText: "AI model settings" }).click();
  await expect(page.locator('[data-ns-provider="Groq"]')).toBeVisible();
  await expect(page.locator('[data-ns-provider="Groq"]')).toHaveAttribute("data-router", "https://api.groq.com/openai/v1");
  await expect(page.locator('[data-ns-provider="OpenAI"]')).toBeVisible();
  await expect(page.locator('[data-ns-provider="Anthropic"]')).toBeVisible();
});

test("keyboard can reach the form and axe finds no serious violations", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const results = await new AxeBuilder({ page }).analyze();
  const serious = results.violations.filter((item) => item.impact === "serious" || item.impact === "critical");
  expect(serious).toEqual([]);
});
