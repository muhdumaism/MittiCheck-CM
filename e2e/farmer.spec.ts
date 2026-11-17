import { expect, test } from "@playwright/test";
import { login } from "./helpers";

test.describe("farmer", () => {
  test("logs in, books a soil test and sees it in My tests", async ({ page }) => {
    await login(page, "9800000001");
    await expect(page.getByRole("heading", { name: /Namaste, Ramesh/ })).toBeVisible();

    await page.getByRole("link", { name: "Book a new test" }).first().click();
    await expect(page).toHaveURL(/\/app\/book/);

    // Step 1: farm
    await page.getByRole("radio", { name: /Home field/ }).click();
    await page.getByRole("button", { name: "Next" }).last().click();
    // Step 2: test
    await page.getByRole("radio", { name: /Basic NPK test/ }).click();
    await page.getByRole("button", { name: "Next" }).last().click();
    // Step 3: lab, date, time (first lab is the farmer's district lab)
    await page.locator("[data-date]:not([disabled])").first().click();
    await page.getByRole("radiogroup", { name: "Time" }).locator("[role=radio]:not([disabled])").first().click();
    await page.getByRole("button", { name: "Next" }).last().click();
    // Step 4: crop + confirm
    await page.getByRole("radio", { name: "Onion" }).click();
    await page.getByRole("button", { name: "Confirm booking" }).last().click();

    await expect(page.getByRole("heading", { name: "Booking confirmed" })).toBeVisible();
    const code = (await page.getByTestId("booking-code").textContent())!.trim();
    expect(code).toMatch(/^SB-\d{2}-\d{5}$/);
    await expect(page.getByRole("heading", { name: "How to collect your soil sample" })).toBeVisible();

    await page.getByRole("link", { name: "See my tests" }).click();
    await expect(page.getByText(code)).toBeVisible();
  });

  test("opens a report and downloads the PDF", async ({ page }) => {
    await login(page, "9800000001");
    await page.goto("/app/reports");
    await page.locator('a[href^="/app/reports/"]').first().click();
    await expect(page.getByRole("heading", { name: "Results" })).toBeVisible();
    await expect(page.getByText("Nitrogen (N)").first()).toBeVisible();

    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("link", { name: "Download PDF" }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/^MittiCheck-SB-\d{2}-\d{5}-v\d+\.pdf$/);
    const stream = await download.createReadStream();
    const chunks: Buffer[] = [];
    for await (const c of stream) chunks.push(c as Buffer);
    expect(Buffer.concat(chunks).subarray(0, 5).toString()).toBe("%PDF-");
  });
});
