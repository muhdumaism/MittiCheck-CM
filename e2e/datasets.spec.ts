import { expect, test } from "@playwright/test";
import { login } from "./helpers";

test.describe("SOIL CARE dataset pages", () => {
  test("lab directory filters by state and opens a lab", async ({ page }) => {
    await page.goto("/labs");
    await expect(page.getByRole("heading", { name: "Soil testing labs in India" })).toBeVisible();
    await expect(page.getByText("248 labs", { exact: true })).toBeVisible();
    await page.getByLabel("State or UT").selectOption("Haryana");
    await page.getByRole("button", { name: "Show labs" }).click();
    await expect(page.getByText("14 labs", { exact: true })).toBeVisible();
    await page.locator('a[href^="/labs/LAB-IN-"]').first().click();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText("Real data").first()).toBeVisible();
    await expect(page.getByRole("link", { name: "All labs" })).toBeVisible();
  });

  test("soil guide explains a parameter and a crop", async ({ page }) => {
    await page.goto("/guide");
    await page.getByRole("link", { name: /Available Nitrogen/ }).click();
    await expect(page.getByRole("heading", { name: /Available Nitrogen/ })).toBeVisible();
    await expect(page.getByText("How to correct it")).toBeVisible();
    await page.goto("/guide");
    await page.getByRole("link", { name: /^Onion/ }).click();
    await expect(page.getByText("Preferred pH")).toBeVisible();
  });

  test("real soil data shows samples, raw and comparable values", async ({ page }) => {
    await page.goto("/data");
    await expect(page.getByRole("heading", { name: "Real soil data from India" })).toBeVisible();
    await expect(page.getByText("Quality checks")).toBeVisible();
    await page.getByRole("link", { name: "SOIL-IN-0001" }).click();
    await expect(page.getByRole("heading", { name: /SOIL-IN-0001/ })).toBeVisible();
    await expect(page.getByRole("columnheader", { name: "For comparison" })).toBeVisible();
  });

  test("farmer report links to the guide and shows crop fit and comparison", async ({ page }) => {
    await login(page, "9800000001");
    await page.goto("/app/reports");
    await page.locator('a[href^="/app/reports/"]').first().click();
    await expect(page.getByRole("heading", { name: /Is this soil right for/ })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Compared with real Indian soils" })).toBeVisible();
    await page.getByRole("link", { name: /Nitrogen \(N\)/ }).first().click();
    await expect(page).toHaveURL(/\/guide\/available-nitrogen/);
  });
});
