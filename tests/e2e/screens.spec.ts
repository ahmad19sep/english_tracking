import { expect, test } from "@playwright/test";
import { newLearner } from "./helpers";

/** Visual review only: SCREENS_DIR=<folder> npx playwright test screens. Skipped otherwise. */
const dir = process.env.SCREENS_DIR;
test.skip(!dir, "set SCREENS_DIR to take screenshots");

test("screenshots of key screens, phone and desktop, light and dark", async ({ page }) => {
  test.setTimeout(300_000);
  await newLearner(page);
  await page.goto("/me");
  await page.getByRole("button", { name: "Load 30 days" }).click();
  await expect(page.getByText("Loaded 30 days of sample data.")).toBeVisible({ timeout: 180_000 });

  const shots: Array<[string, string]> = [
    ["today", "/today"],
    ["progress", "/progress?range=all"],
    ["weekly", "/weekly"],
    ["deck", "/deck"],
    ["mistakes", "/mistakes"],
    ["library", "/library"],
  ];
  for (const scheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    for (const [vw, vh, label] of [
      [360, 780, "phone"],
      [1280, 900, "desktop"],
    ] as const) {
      await page.setViewportSize({ width: vw, height: vh });
      for (const [name, url] of shots) {
        await page.goto(url);
        await page.waitForLoadState("networkidle");
        await page.waitForTimeout(600);
        await page.screenshot({ path: `${dir}/${name}-${label}-${scheme}.png`, fullPage: true });
      }
    }
  }
});
