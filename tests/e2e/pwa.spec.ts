import { expect, test } from "@playwright/test";

/** PWA checks need a production build (the service worker registers only in production).
 *  Run: npm run build && npx next start -p 3001, then PWA_BASE=http://localhost:3001 npx playwright test pwa */
const BASE = process.env.PWA_BASE;
test.skip(!BASE, "set PWA_BASE to a production server");

test("installable manifest, service worker, offline page", async ({ page, request, context }) => {
  const m = await request.get(`${BASE}/manifest.webmanifest`);
  expect(m.ok()).toBe(true);
  const manifest = await m.json();
  expect(manifest.display).toBe("standalone");
  expect(manifest.start_url).toBe("/today");
  expect(manifest.icons.some((i: { sizes: string; purpose?: string }) => i.sizes === "512x512" && i.purpose === "maskable")).toBe(true);
  for (const icon of manifest.icons) expect((await request.get(`${BASE}${icon.src}`)).ok()).toBe(true);

  await page.goto(`${BASE}/`);
  await page.waitForFunction(() => navigator.serviceWorker?.controller != null || navigator.serviceWorker?.ready.then(() => true), null, { timeout: 15_000 });
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload(); // now controlled by the service worker
  expect(await page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);

  await context.setOffline(true);
  await page.goto(`${BASE}/today`).catch(() => {});
  await expect(page.getByRole("heading", { name: "You are offline." })).toBeVisible();
  await context.setOffline(false);
});
