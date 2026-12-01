import { expect, test, type Page } from "@playwright/test";
import { newLearner } from "./helpers";

/**
 * Visual review only. Skipped unless SCREENS_DIR is set.
 *   SCREENS_DIR=<folder>            where the PNGs go
 *   SCREENS_ONLY=today,login,...    only these shots (names below)
 *   SCREENS_SCHEMES=light,dark      default both
 *   SCREENS_SIZES=phone,desktop     default both
 * Public shots: landing, login, signup, forgot, offline, onboarding-1, onboarding-5
 * App shots (with 30 days of sample data): today, progress, weekly, deck, mistakes, library, library-phrases,
 *   library-grammar, library-models, grammar-unit, accent-unit, model, words, word, read, article, listen, listening,
 *   sentences, sentences-practice, journal, journal-day, ielts, me, mistakes-review,
 *   task-writing, task-speaking, task-vocab, task-reading, task-listening
 */
const dir = process.env.SCREENS_DIR;
test.skip(!dir, "set SCREENS_DIR to take screenshots");

const only = process.env.SCREENS_ONLY?.split(",").map((s) => s.trim());
const want = (name: string) => !only || only.includes(name);
const schemes = (process.env.SCREENS_SCHEMES?.split(",") ?? ["light", "dark"]) as Array<"light" | "dark">;
const sizes = ([
  [360, 780, "phone"],
  [1280, 900, "desktop"],
] as const).filter(([, , l]) => !process.env.SCREENS_SIZES || process.env.SCREENS_SIZES.split(",").includes(l));

async function shoot(page: Page, shots: Array<[string, string]>) {
  for (const scheme of schemes) {
    await page.emulateMedia({ colorScheme: scheme });
    for (const [vw, vh, label] of sizes) {
      await page.setViewportSize({ width: vw, height: vh });
      for (const [name, url] of shots) {
        await page.goto(url);
        await page.waitForLoadState("networkidle");
        await page.waitForTimeout(700);
        await page.screenshot({ path: `${dir}/${name}-${label}-${scheme}.png`, fullPage: true });
      }
    }
  }
}

test("screenshots of key screens, phone and desktop, light and dark", async ({ page }) => {
  test.setTimeout(900_000);

  const publicShots = ([
    ["landing", "/"],
    ["login", "/login"],
    ["signup", "/signup"],
    ["forgot", "/forgot-password"],
    ["offline", "/offline"],
  ] as Array<[string, string]>).filter(([n]) => want(n));
  if (publicShots.length) await shoot(page, publicShots);

  // Sign up; capture onboarding on the way if asked.
  const email = `shots+${Date.now()}@example.com`;
  await page.goto("/signup");
  await page.getByLabel("Your name").fill("Ahmad");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("correct-horse-42");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/onboarding/);
  for (let i = 0; i < 8; i++) {
    if ((i === 0 && want("onboarding-1")) || (i === 4 && want("onboarding-5"))) {
      for (const scheme of schemes) {
        await page.emulateMedia({ colorScheme: scheme });
        for (const [vw, vh, label] of sizes) {
          await page.setViewportSize({ width: vw, height: vh });
          await page.waitForTimeout(400);
          await page.screenshot({ path: `${dir}/onboarding-${i + 1}-${label}-${scheme}.png`, fullPage: true });
        }
      }
    }
    await page.getByRole("button", { name: /^(Next|Skip)/ }).click();
  }
  await page.getByRole("button", { name: "Start day 1" }).click();
  await expect(page).toHaveURL(/\/today/);
  void newLearner;

  await page.goto("/me");
  await page.getByRole("button", { name: "Load 30 days" }).click();
  await expect(page.getByText("Loaded 30 days of sample data.")).toBeVisible({ timeout: 180_000 });

  const shots: Array<[string, string]> = [
    ["today", "/today"],
    ["progress", "/progress?range=all"],
    ["weekly", "/weekly"],
    ["deck", "/deck"],
    ["mistakes", "/mistakes?category=articles"],
    ["mistakes-review", "/mistakes/review"],
    ["library", "/library"],
    ["library-phrases", "/library?tab=phrases"],
    ["library-grammar", "/library?tab=grammar"],
    ["library-models", "/library?tab=models"],
    ["grammar-unit", "/library/grammar/gu-articles"],
    ["accent-unit", "/library/accent/au-american-r"],
    ["model", "/library/models/ma-t1a-s2"],
    ["words", "/words"],
    ["word", "/words/v-g-001"],
    ["read", "/read"],
    ["article", "/read/r2-01"],
    ["listen", "/listen"],
    ["listening", "/listen/l2-01"],
    ["sentences", "/sentences"],
    ["sentences-practice", "/sentences?fn=hedging&practice=1"],
    ["journal", "/journal"],
    ["ielts", "/ielts"],
    ["me", "/me"],
  ];
  await page.goto("/today");
  const tasks = await page
    .locator('a[href^="/task/"]')
    .evaluateAll((as) => as.map((a) => [a.textContent ?? "", a.getAttribute("href")!] as [string, string]));
  const find = (re: RegExp) => tasks.find(([t]) => re.test(t))?.[1];
  const taskShots: Array<[string, string | undefined]> = [
    ["task-writing", find(/writing/i)],
    ["task-speaking", find(/speaking/i)],
    ["task-vocab", find(/Vocabulary/i)],
    ["task-reading", find(/In-app article/i)],
    ["task-listening", find(/Listen/i)],
  ];
  for (const [n, u] of taskShots) if (u) shots.push([n, u]);
  await page.goto("/journal");
  const day = await page.locator('a[href^="/journal/2"]').nth(1).getAttribute("href");
  if (day) shots.push(["journal-day", day]);

  await shoot(page, shots.filter(([n]) => want(n)));
});
