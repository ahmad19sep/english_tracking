// Temporary: screenshots of the course screens for a visual review. Not committed.
import { test } from "@playwright/test";
import { newLearner } from "./helpers";

const DIR = "C:/Users/Ahmad/AppData/Local/Temp/claude/ecc479af4c3a2dd3/8e51b8b6-eacb-4a22-9664-bd6b8863ad3a/scratchpad/shots";

test("course screens", async ({ page }, info) => {
  test.setTimeout(150_000);
  const p = info.project.name;
  await newLearner(page);
  for (const scheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto("/today");
    await page.screenshot({ path: `${DIR}/${p}-${scheme}-today.png`, fullPage: true });
    await page.goto("/course");
    await page.screenshot({ path: `${DIR}/${p}-${scheme}-course.png`, fullPage: true });
  }
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/course/lesson-002");
  await page.screenshot({ path: `${DIR}/${p}-lesson-intro.png`, fullPage: true });
  await page.getByRole("button", { name: "Start the lesson" }).click();
  await page.screenshot({ path: `${DIR}/${p}-lesson-learn.png`, fullPage: true });
  await page.getByRole("button", { name: "Practice: 8 questions" }).click();
  await page.getByRole("radio").first().click();
  await page.getByRole("button", { name: "Check" }).click();
  await page.screenshot({ path: `${DIR}/${p}-lesson-practice.png`, fullPage: true });
});
