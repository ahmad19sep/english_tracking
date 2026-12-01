import { expect, test } from "@playwright/test";
import { newLearner } from "./helpers";

test("listening log with noticed expressions, Library tabs, IELTS mock", async ({ page }) => {
  await newLearner(page);

  await page.getByRole("link", { name: /Listen to native speakers/ }).click();
  await page.getByLabel("Title").fill("Planet Money: why prices stick");
  await page.getByRole("button", { name: "Increase minutes" }).click();
  await page.getByLabel("Expression 1").fill("a sticky price");
  await page.getByLabel("Expression 2").fill("to pass on costs");
  await page.getByLabel("Summary").fill("Prices rarely fall once they rise. Firms fear losing customers. Costs are often passed on slowly.");
  await page.getByRole("button", { name: /^Save/ }).click();
  await expect(page.getByText(/2 expressions added to your deck/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Check my summary (optional)" })).toBeVisible();

  await page.goto("/deck?source=noticed");
  await expect(page.getByText("a sticky price")).toBeVisible();

  for (const [tab, text] of [
    ["phrases", "Situation"],
    ["scenarios", "Goal:"],
    ["grammar", "Articles"],
    ["accent", "American R"],
    ["sources", "Planet Money"],
    ["prompts", "Writing check"],
  ] as const) {
    await page.goto(`/library?tab=${tab}`);
    await expect(page.getByText(text).first()).toBeVisible();
  }

  await page.goto("/ielts");
  await page.getByRole("button", { name: "Save mock result" }).click();
  await expect(page.getByText(/Saved. Overall band/)).toBeVisible();
  await expect(page.getByRole("table")).toBeVisible();
});
