/**
 * Lighthouse accessibility (and PWA basics) on the signed-in screens.
 * Usage: BASE=http://localhost:3001 npx tsx scripts/lighthouse.mts
 * Signs up a fresh learner through the UI, loads sample data if available, then audits each page
 * in the same Chromium session (so the auth cookie is used).
 */
import { chromium } from "@playwright/test";
import lighthouse from "lighthouse";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const BASE = process.env.BASE ?? "http://localhost:3001";
const PORT = 9333;
const ctx = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), "lh-")), {
  headless: true,
  args: [`--remote-debugging-port=${PORT}`],
  viewport: { width: 412, height: 860 },
});
const page = await ctx.newPage();
const email = `lh+${Date.now()}@example.com`;
await page.goto(`${BASE}/signup`);
await page.getByLabel("Your name").fill("Audit");
await page.getByLabel("Email").fill(email);
await page.getByLabel("Password").fill("correct-horse-42");
await page.getByRole("button", { name: "Create account" }).click();
await page.waitForURL(/onboarding/);
for (let i = 0; i < 8; i++) await page.getByRole("button", { name: /^(Next|Skip)/ }).click();
await page.getByRole("button", { name: "Start day 1" }).click();
await page.waitForURL(/today/);
const loader = page.getByRole("button", { name: "Load 30 days" });
await page.goto(`${BASE}/me`);
if (await loader.count()) {
  await loader.click();
  await page.getByText("Loaded 30 days of sample data.").waitFor({ timeout: 180_000 });
}
await page.goto(`${BASE}/today`);
const task = await page.locator('a[href^="/task/"]').first().getAttribute("href");

const urls = ["/", "/login", "/today", "/progress", "/deck", "/mistakes", "/journal", "/weekly", "/library", "/me", "/ielts", task ?? "/today"];
const results: Array<[string, number, number]> = [];
for (const u of urls) {
  const r = await lighthouse(`${BASE}${u}`, {
    port: PORT,
    output: "json",
    logLevel: "error",
    onlyCategories: ["accessibility", "best-practices"],
    formFactor: "mobile",
    screenEmulation: { mobile: true, width: 360, height: 780, deviceScaleFactor: 2, disabled: false },
  });
  const cats = r!.lhr.categories;
  results.push([u, Math.round((cats.accessibility.score ?? 0) * 100), Math.round((cats["best-practices"].score ?? 0) * 100)]);
  const failed = Object.values(r!.lhr.audits).filter((a) => a.score === 0 && cats.accessibility.auditRefs.some((ref) => ref.id === a.id));
  for (const a of failed) console.log(`  ${u}: ${a.id} – ${a.title}`);
}
console.table(results.map(([url, a11y, bp]) => ({ url, accessibility: a11y, "best-practices": bp })));
await ctx.close();
