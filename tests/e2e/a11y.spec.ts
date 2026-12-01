import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { newLearner } from "./helpers";

async function scan(page: Page, label: string) {
  const run = () => new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  let r;
  try {
    r = await run();
  } catch (e) {
    console.log(`retrying ${label}: ${(e as Error).message.slice(0, 80)}`);
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(1000);
    r = await run();
  }
  const bad = r.violations.map((v) => `${label}: ${v.id} (${v.impact}) ×${v.nodes.length}: ${v.nodes.slice(0, 2).map((n) => n.target.join(" ")).join(" | ")}`);
  return bad;
}

test("no WCAG A/AA violations on any screen, light and dark", async ({ page }) => {
  test.setTimeout(1_200_000);
  const problems: string[] = [];
  for (const url of ["/", "/login", "/signup", "/forgot-password"]) {
    await page.goto(url);
    problems.push(...(await scan(page, url)));
  }
  await newLearner(page);
  await page.goto("/me");
  await page.getByRole("button", { name: "Load 30 days" }).click();
  await expect(page.getByText("Loaded 30 days of sample data.")).toBeVisible({ timeout: 180_000 });
  await page.goto("/today");
  const taskLinks = await page.locator('a[href^="/task/"]').evaluateAll((as) => as.map((a) => a.getAttribute("href")!));
  const urls = [
    "/today", "/progress", "/deck", "/words", "/words/v-g-001", "/mistakes", "/journal", "/weekly", "/ielts", "/me",
    "/library?tab=words", "/library?tab=phrases", "/library?tab=scenarios", "/library?tab=grammar", "/library?tab=accent", "/library?tab=sources", "/library?tab=prompts",
    "/library/grammar/gu-articles", "/library/accent/au-american-r", "/offline",
    "/read", "/read/r2-01", "/listen", "/listen/l2-01", "/sentences", "/sentences?fn=hedging&practice=1", "/library?tab=models", "/library/models/ma-t1a-s2",
    ...taskLinks,
  ];
  // A11Y_MATCH=regex limits the app scan to matching URLs (task links are matched as "/task/").
  const match = process.env.A11Y_MATCH ? new RegExp(process.env.A11Y_MATCH) : null;
  const scan_urls = match ? urls.filter((u) => match.test(u)) : urls;
  for (const scheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    for (const url of scan_urls) {
      await page.goto(url);
      await page.waitForLoadState("networkidle");
      problems.push(...(await scan(page, `${scheme} ${url}`)));
    }
  }
  console.log(problems.join("\n"));
  expect(problems).toEqual([]);
});
