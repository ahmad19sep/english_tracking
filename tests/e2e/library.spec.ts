import { expect, test } from "@playwright/test";
import { newLearner } from "./helpers";

test("in-app reading from Today, listening, sentence bank and model answers", async ({ page }) => {
  test.setTimeout(180_000);
  await newLearner(page);

  // Day 1 always has an in-app article as the reading task.
  await page.getByText("In-app article").click();
  await expect(page.getByText(/words · about \d+ min/)).toBeVisible();
  // Tap a glossary phrase: meaning and "Add to my deck".
  await page.locator("article button").first().click();
  await expect(page.getByRole("button", { name: "Add to my deck" })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "I finished reading" }).click();
  for (const group of await page.getByRole("radiogroup").all()) await group.getByRole("radio").first().click();
  await page.getByRole("button", { name: "Check my answers" }).click();
  await expect(page.getByText(/of 5 correct/)).toBeVisible();
  await page.getByRole("button", { name: /^Save · / }).click();
  await expect(page.getByText("Reading saved.")).toBeVisible();
  await page.goto("/today");
  await expect(page.getByRole("button", { name: /as not done/ }).first()).toBeVisible();

  // Library hub and lists.
  await page.goto("/library");
  for (const name of ["Reading", "Listening", "Sentence bank", "Model answers"]) await expect(page.getByRole("link", { name: new RegExp(name) }).first()).toBeVisible();
  await page.goto("/read");
  await expect(page.getByText(/1 of \d+ done/)).toBeVisible();

  // Listening: transcript, questions and dictation render; saving needs one full listen.
  await page.goto("/listen");
  await page.locator('a[href^="/listen/"]').first().click();
  await expect(page.getByText(/built-in American English speech/)).toBeVisible();
  await page.getByRole("button", { name: "Show transcript" }).click();
  await expect(page.getByRole("button", { name: /Replay line 1/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "Save listening" })).toBeDisabled();

  // Sentence bank: practice one function, answer the first drill.
  await page.goto("/sentences");
  await page.getByRole("link", { name: "Practice" }).click();
  await expect(page.getByText(/1 of \d+/)).toBeVisible();

  // Model answers.
  await page.goto("/library?tab=models");
  await page.locator('a[href^="/library/models/"]').first().click();
  await expect(page.getByRole("heading", { name: "A C2 answer" })).toBeVisible();
});
