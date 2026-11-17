import { expect, type Page } from "@playwright/test";
import { PrismaClient } from "@prisma/client";

export const db = new PrismaClient({ datasourceUrl: "file:./e2e.db" });

/** Logs in through the real OTP screens. With the console SMS provider the code is shown in a toast (E2E=1). */
export async function login(page: Page, phone: string) {
  await page.context().clearCookies();
  await page.goto("/login");
  await page.getByRole("textbox", { name: "Mobile number" }).fill(phone);
  await page.getByRole("button", { name: "Send code" }).click();
  const toast = page.getByText(/Development code: \d{6}/);
  await expect(toast).toBeVisible();
  const code = (await toast.textContent())!.match(/\d{6}/)![0];
  await page.getByLabel("Digit 1 of 6").fill(code);
  await page.waitForURL(/\/(app|admin)/);
}
