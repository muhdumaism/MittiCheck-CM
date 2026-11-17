import { expect, test } from "@playwright/test";
import { db, login } from "./helpers";

test.describe("lab staff", () => {
  test("collects a sample, enters results and publishes the report", async ({ page }) => {
    const booking = await db.booking.findFirstOrThrow({ where: { status: "BOOKED", slot: { lab: { code: "NSK" } } }, orderBy: { slot: { startsAt: "asc" } } });
    await login(page, "9000000002"); // Priya, Nashik
    await expect(page).toHaveURL(/\/admin$/);

    // Front desk: find by code, collect sample, label opens.
    await page.goto("/admin/checkin");
    await page.getByLabel("Booking code or phone number").fill(booking.code);
    await page.getByRole("button", { name: "Search", exact: true }).click();
    await page.getByRole("link", { name: new RegExp(booking.code) }).click();
    await page.getByLabel("Depth (cm)").fill("20");
    await page.getByRole("button", { name: "Collect sample" }).click();
    await expect(page).toHaveURL(/\/admin\/samples\/.+\/label/);
    await expect(page.getByText(/^MC-NSK-\d{6}-\d{3}$/)).toBeVisible();

    // Result entry: keyboard-first form with live ratings.
    await page.getByRole("link", { name: "Enter results" }).click();
    await expect(page.getByRole("heading", { name: "Enter results" })).toBeVisible();
    const values: Record<string, string> = { "pH": "7.2", "Electrical conductivity (EC)": "0.4", "Organic carbon": "0.45", "Nitrogen (N)": "210", "Phosphorus (P)": "18", "Potassium (K)": "300" };
    for (const [label, v] of Object.entries(values)) {
      const input = page.getByLabel(new RegExp(`^${label.replace(/[()]/g, "\\$&")}`));
      if (await input.count()) await input.first().fill(v);
    }
    await expect(page.getByText("Low").first()).toBeVisible();
    await page.getByLabel(/^pH/).first().fill("2");
    await expect(page.getByText(/Unusual value/)).toBeVisible();
    await page.getByLabel(/^pH/).first().fill("7.2");

    await page.getByRole("button", { name: "Save draft" }).click();
    await expect(page.getByText("Draft saved").first()).toBeVisible();
    await page.getByRole("button", { name: "Preview report" }).click();
    await page.getByRole("button", { name: "Publish report" }).click();
    await expect(page.getByRole("heading", { name: `Report for ${booking.code} published` })).toBeVisible();

    const fresh = await db.booking.findUniqueOrThrow({ where: { id: booking.id }, include: { reports: true } });
    expect(fresh.status).toBe("REPORT_READY");
    expect(fresh.reports.find((r) => r.isCurrent)?.verifyCode).toBeTruthy();
    expect(await db.notification.count({ where: { userId: booking.farmerId, type: "report_ready" } })).toBeGreaterThan(0);
  });

  test("is blocked from another lab's booking", async ({ page }) => {
    const other = await db.booking.findFirstOrThrow({ where: { slot: { lab: { code: "LDH" } } }, include: { farmer: true } });
    await login(page, "9000000002");
    await page.goto(`/admin/bookings/${other.id}`);
    await expect(page.getByTestId("forbidden")).toBeVisible();
    await expect(page.getByText(other.farmer.phone)).toHaveCount(0);

    const res = await page.request.get(`/api/bookings/${other.id}/ics`);
    expect(res.status()).toBe(404);
    // Admin-only pages bounce staff back to the dashboard.
    await page.goto("/admin/labs");
    await expect(page).toHaveURL(/\/admin$/);
  });
});
