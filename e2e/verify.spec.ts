import { expect, test } from "@playwright/test";

test.describe("public verify page", () => {
  test("confirms a genuine report without login and masks the phone", async ({ page }) => {
    await page.goto("/verify/DEMO0001");
    await expect(page.getByTestId("verify-genuine")).toHaveText("Genuine MittiCheck report");
    await expect(page.getByText(/98•••••\d{3}/)).toBeVisible();
    await expect(page.getByText(/98000\s?00001/)).toHaveCount(0);
  });

  test("says when a code doesn't exist", async ({ page }) => {
    await page.goto("/verify/NOTREAL9");
    await expect(page.getByRole("heading", { name: "Report not found" })).toBeVisible();
  });

  test("landing page form leads to the verify page", async ({ page }) => {
    await page.goto("/");
    await page.getByLabel("Report code").fill("demo0002");
    await page.getByRole("button", { name: "Check report" }).click();
    await expect(page).toHaveURL(/\/verify\/DEMO0002$/);
  });
});
