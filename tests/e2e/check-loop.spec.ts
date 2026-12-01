import { expect, test } from "@playwright/test";
import { HOBBIES_TEXT, newLearner, REPLY_SAMPLE } from "./helpers";

test("writing: text to saved score by hand in under a minute", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await newLearner(page);
  await page.getByRole("link", { name: /My hobbies/ }).click();
  await expect(page.getByRole("heading", { name: "My hobbies" })).toBeVisible();

  await page.getByLabel("Your text").fill(HOBBIES_TEXT);
  const started = Date.now();
  await page.getByRole("button", { name: "Enter score by hand" }).click();
  await page.getByRole("button", { name: "Increase overall score" }).click(); // 5.5 -> 6.0
  await page.getByRole("button", { name: "Save score" }).click();
  await expect(page.getByText("Score saved")).toBeVisible();
  expect(Date.now() - started).toBeLessThan(60_000);

  await page.getByRole("link", { name: "Back to Today" }).click();
  await expect(page.getByLabel("Score 6")).toBeVisible();
});

test("speaking: paste path reads the RESULT block and fills the Mistake Bank", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await newLearner(page);
  await page.getByRole("link", { name: /A skill you are proud of/ }).click();
  await page
    .getByLabel("Transcript")
    .fill("um so the skill I am proud of is cooking I am doing it since 2019 and I really like it because it is very good for relaxing after work and I learned it from my mother");

  // Copy the prompt (clipboard path), then paste the reply.
  await page.getByRole("button", { name: "Check with AI" }).click();
  await page.getByRole("button", { name: "Copy only" }).click();
  await expect(page.getByText("Copied. Paste it in the chat.")).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain("unedited transcript");
  expect(copied).toContain("===ASCEND RESULT===");

  const started = Date.now();
  await page.getByRole("button", { name: "Paste AI reply" }).click();
  await page.getByRole("textbox", { name: "AI reply" }).fill(REPLY_SAMPLE);
  await page.getByRole("button", { name: "Read reply" }).click();
  await expect(page.getByText("Check and save")).toBeVisible();
  await expect(page.getByLabel("What I wrote").first()).toHaveValue("I am doing it since 2019");
  await page.getByRole("button", { name: "Save score" }).click();
  await expect(page.getByText("Score saved")).toBeVisible();
  await expect(page.getByText(/2 mistakes added/)).toBeVisible();
  expect(Date.now() - started).toBeLessThan(60_000);
  await page.getByRole("button", { name: 'Add "rewarding" to deck' }).click();
  await expect(page.getByRole("button", { name: /added to deck/ })).toBeVisible();
});
