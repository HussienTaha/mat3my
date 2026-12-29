import { test, expect } from "@playwright/test";

const BASE = "http://localhost:5173";

test("login page shows restaurant branding", async ({ page }) => {
  await page.goto(`${BASE}/login`);
  await expect(page.getByText("دخول الموظفين")).toBeVisible();
  await expect(page.getByPlaceholder("اسم المستخدم")).toBeVisible();
});

test("bad login shows clear error", async ({ page }) => {
  await page.goto(`${BASE}/login`);
  await page.getByPlaceholder("اسم المستخدم").fill("admin");
  await page.getByPlaceholder("كلمة المرور").fill("wrong-password-123");
  await page.getByRole("button", { name: /دخول/ }).click();
  await expect(page.getByText(/غلط|مش صح/)).toBeVisible({ timeout: 10000 });
});

test("customer menu with bad QR shows clear message", async ({ page }) => {
  await page.goto(`${BASE}/t/invalid-token-123`);
  await expect(page.getByText("الكود ده مش شغال")).toBeVisible({ timeout: 10000 });
});
