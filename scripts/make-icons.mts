/**
 * Renders the app icons from the logo mark with Playwright's Chromium.
 * Usage: npx tsx scripts/make-icons.mts
 */
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";

const INK = "#1d2333";
const PAPER = "#f7f3ea";
const FLAME = "#ee6700";

function svg(size: number, maskable: boolean) {
  // Maskable icons keep the mark inside the 80% safe zone on a full-bleed background.
  const pad = maskable ? size * 0.2 : 0;
  const s = size - pad * 2;
  const u = s / 32;
  const r = maskable ? 0 : 9 * u;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" rx="${maskable ? 0 : r}" fill="${INK}"/>
  <g transform="translate(${pad} ${pad})">
    <rect x="${7 * u}" y="${18 * u}" width="${5 * u}" height="${7 * u}" rx="${1.5 * u}" fill="${PAPER}" fill-opacity="0.45"/>
    <rect x="${13.5 * u}" y="${13 * u}" width="${5 * u}" height="${12 * u}" rx="${1.5 * u}" fill="${PAPER}" fill-opacity="0.7"/>
    <rect x="${20 * u}" y="${7 * u}" width="${5 * u}" height="${18 * u}" rx="${1.5 * u}" fill="${FLAME}"/>
  </g>
</svg>`;
}

const out = "public/icons";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage();
const targets: Array<[string, number, boolean]> = [
  ["icon-192.png", 192, false],
  ["icon-512.png", 512, false],
  ["maskable-512.png", 512, true],
  ["apple-touch-icon.png", 180, true],
  ["favicon-32.png", 32, false],
];
for (const [name, size, maskable] of targets) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<html><body style="margin:0;background:transparent">${svg(size, maskable)}</body></html>`);
  await page.screenshot({ path: `${out}/${name}`, omitBackground: !maskable, clip: { x: 0, y: 0, width: size, height: size } });
}
await browser.close();
console.log("icons written to", out);
