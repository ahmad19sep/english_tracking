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
    ["words", "/words"],
    ["word", "/words/v-g-001"],
    ["read", "/read"],
    ["article", "/read/r2-01"],
    ["listen", "/listen/l2-01"],
    ["sentences", "/sentences"],
    ["journal", "/journal"],
    ["me", "/me"],
  ];
  await page.goto("/today");
  const tasks = await page.locator('a[href^="/task/"]').evaluateAll((as) => as.map((a) => [a.textContent ?? "", a.getAttribute("href")!] as [string, string]));
  const w = tasks.find(([t]) => /writing/i.test(t));
  const sp = tasks.find(([t]) => /speaking/i.test(t));
  const v = tasks.find(([t]) => /Vocabulary/i.test(t));
  if (w) shots.push(["task-writing", w[1]]);
  if (sp) shots.push(["task-speaking", sp[1]]);
  if (v) shots.push(["task-vocab", v[1]]);
  const only = process.env.SCREENS_ONLY?.split(",");
  const list = only ? shots.filter(([n]) => only.includes(n)) : shots;
  for (const scheme of (process.env.SCREENS_SCHEMES?.split(",") ?? ["light", "dark"]) as Array<"light" | "dark">) {
    await page.emulateMedia({ colorScheme: scheme });
    for (const [vw, vh, label] of [
      [360, 780, "phone"],
      [1280, 900, "desktop"],
    ] as const) {
      await page.setViewportSize({ width: vw, height: vh });
      for (const [name, url] of list) {
        await page.goto(url);
        await page.waitForLoadState("networkidle");
        await page.waitForTimeout(600);
        await page.screenshot({ path: `${dir}/${name}-${label}-${scheme}.png`, fullPage: true });
      }
    }
  }
});
