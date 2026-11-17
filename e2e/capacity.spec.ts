import { expect, test } from "@playwright/test";
import { db, login } from "./helpers";

test.describe("capacity", () => {
  test("a slot that fills up while the farmer is booking is refused, and full slots are disabled", async ({ page }) => {
    await login(page, "9800000003"); // Vithal Shinde, Nashik
    await page.goto("/app/book");
    await page.getByRole("radio", { name: /Upper field/ }).click();
    await page.getByRole("button", { name: "Next" }).last().click();
    await page.getByRole("radio", { name: /Basic NPK test/ }).click();
    await page.getByRole("button", { name: "Next" }).last().click();
    await page.getByRole("radio", { name: /Nashik District Soil Testing Laboratory/ }).click();

    const dateChip = page.locator("[data-date]:not([disabled])").first();
    const date = await dateChip.getAttribute("data-date");
    await dateChip.click();
    const timeGroup = page.getByRole("radiogroup", { name: "Time" });
    const timeChip = timeGroup.locator("[role=radio]:not([disabled])").first();
    const slotId = (await timeChip.getAttribute("data-slot-id"))!;
    await timeChip.click();
    await page.getByRole("button", { name: "Next" }).last().click();
    await page.getByRole("radio", { name: "Soybean" }).click();

    // Someone else takes the last seat before we confirm.
    const slot = await db.slot.findUniqueOrThrow({ where: { id: slotId } });
    await db.slot.update({ where: { id: slot.id }, data: { capacity: slot.bookedCount } });

    await page.getByRole("button", { name: "Confirm booking" }).last().click();
    await expect(page.getByText("Sorry, this slot just filled up. Please pick another time.")).toBeVisible();
    await expect(page).toHaveURL(/step=3/);

    // The full slot is now shown as such and can't be picked. (If it was the day's last open slot,
    // the whole day is marked Full and disabled too.)
    const day = page.locator(`[data-date="${date}"]`);
    if (await day.isEnabled()) await day.click();
    else await expect(day).toContainText("Full");
    const full = timeGroup.locator(`[data-slot-id="${slotId}"]`);
    await expect(full).toBeDisabled();
    await expect(full).toContainText("Full");
    expect(await db.booking.count({ where: { slotId: slot.id, farmer: { phone: "9800000003" } } })).toBe(0);
  });
});
