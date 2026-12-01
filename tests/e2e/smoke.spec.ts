import { expect, test } from "@playwright/test";

/**
 * Smoke test: a new learner signs up, finishes onboarding and lands on day 1 with the baseline tasks.
 * Needs email confirmation OFF (local Supabase default). For a live URL with confirmation on,
 * set E2E_EMAIL and E2E_PASSWORD for an existing confirmed account instead.
 */
test("sign up → onboarding → day 1 baseline", async ({ page }) => {
  const existing = process.env.E2E_EMAIL && process.env.E2E_PASSWORD;
  if (existing) {
    await page.goto("/login");
    await page.getByLabel("Email").fill(process.env.E2E_EMAIL!);
    await page.getByLabel("Password").fill(process.env.E2E_PASSWORD!);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/(today|onboarding)/);
    if (page.url().includes("/onboarding")) {
      for (let i = 0; i < 8; i++) await page.getByRole("button", { name: /^(Next|Skip)/ }).click();
      await page.getByRole("button", { name: "Start day 1" }).click();
      await expect(page).toHaveURL(/\/today/);
    }
  } else {
    const email = `smoke+${Date.now()}@example.com`;
    await page.goto("/signup");
    await page.getByLabel("Your name").fill("Smoke");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill("correct-horse-42");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page).toHaveURL(/\/onboarding/);

    const started = Date.now();
    // 9 steps, one question per screen. Defaults are fine; the exam date is skipped.
    for (let i = 0; i < 8; i++) {
      await page.getByRole("button", { name: /^(Next|Skip)/ }).click();
    }
    await page.getByRole("button", { name: "Start day 1" }).click();
    await expect(page).toHaveURL(/\/today/);
    expect(Date.now() - started).toBeLessThan(120_000);
  }

  await expect(page.getByRole("heading", { name: /Day\s*1/ })).toBeVisible();
  if (!existing) {
    await expect(page.getByText("My hobbies")).toBeVisible();
    await expect(page.getByText("A skill you are proud of")).toBeVisible();
  }
  // On the go hides focus tasks.
  await page.getByLabel("On the go").click();
  if (!existing) await expect(page.getByText("My hobbies")).toBeHidden();
});
