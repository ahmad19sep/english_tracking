import { readFileSync } from "node:fs";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";
import { localServiceKey, newLearner } from "./helpers";

// Local Supabase only: the service key moves the finished lesson one day back in time.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let _admin: SupabaseClient<any> | null = null;
const admin = () => (_admin ??= createClient(process.env.E2E_SUPABASE_URL ?? "http://127.0.0.1:54321", localServiceKey(), { auth: { persistSession: false } }));

type Item = { id: string; kind: "mc" | "gap" | "correct"; prompt: string; answer: string };
type Lesson = { id: string; number: number; title: string; practice: Item[]; exit: Item[]; language: Array<{ phrase: string }> };
const lessons = JSON.parse(readFileSync("content/packs/core/lessons/weeks-01-02.json", "utf8")) as Lesson[];
const one = lessons.find((l) => l.number === 1)!;
const two = lessons.find((l) => l.number === 2)!;

/** Answers every question correctly from the answer key, then presses the finish button. */
async function answerAll(page: Page, items: Item[], finish: RegExp) {
  for (const [k, item] of items.entries()) {
    if (item.kind === "mc") await page.getByRole("radio", { name: item.answer, exact: true }).click();
    else if (item.kind === "gap") await page.getByLabel("Your answer").fill(item.answer);
    else await page.getByLabel("Corrected sentence").fill(item.answer);
    await page.getByRole("button", { name: "Check" }).click();
    await expect(page.getByText("Correct.", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: k === items.length - 1 ? finish : /^Next/ }).click();
  }
}

test("a full day of the course: lesson 1, then the next day opens with its revision", async ({ page }) => {
  test.setTimeout(180_000);
  const email = await newLearner(page);

  // Day 1 teaches Lesson 1, in the "Learn" part of the plan.
  await expect(page.getByText("Learn", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: new RegExp(one.title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")) }).click();
  await page.getByRole("button", { name: "Start the lesson" }).click();
  await expect(page.getByRole("heading", { name: "Language to keep" })).toBeVisible();
  await expect(page.getByRole("link", { name: /opens in a new tab/ }).first()).toHaveAttribute("href", /^https:\/\//);
  await page.getByRole("button", { name: "Practice: 8 questions" }).click();
  await answerAll(page, one.practice, /Next: use it yourself/);

  await page.getByLabel("Your sentences").fill("This is my first sentence for today. Here is a second sentence I wrote. And this is the third one I made.");
  await expect(page.getByRole("button", { name: "Copy the check prompt" })).toBeVisible();
  await page.getByRole("button", { name: /Exit ticket: 3 questions/ }).click();
  await answerAll(page, one.exit, /Finish the lesson/);

  await expect(page.getByRole("heading", { name: "Lesson 1 done" })).toBeVisible();
  await expect(page.getByText(`${one.language.length} phrases added to your deck`)).toBeVisible();
  await expect(page.getByText("Every exit question right. You have it.")).toBeVisible();
  await page.getByRole("link", { name: "Back to Today" }).click();
  await expect(page).toHaveURL(/\/today/);

  // The course map shows it done and Lesson 2 up next.
  await page.goto("/course");
  await expect(page.getByText(`Up next · Lesson 2 of`)).toBeVisible();
  await expect(page.getByRole("link", { name: new RegExp(`${one.title.slice(0, 20).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}.*\\(done\\)`) })).toBeVisible();

  // Next day: move the lesson to yesterday and rebuild today's plan.
  const { data: users } = await admin().auth.admin.listUsers({ perPage: 1000 });
  const user = users.users.find((u) => u.email === email)!;
  const { data: logs } = await admin().from("lesson_logs").select("id, local_date, correct, total").eq("user_id", user.id);
  expect(logs).toHaveLength(1);
  expect(logs![0]).toMatchObject({ correct: 11, total: 11 });
  const { data: lessonTask } = await admin().from("tasks").select("status, score, is_bonus").eq("user_id", user.id).eq("task_type", "lesson");
  expect(lessonTask).toEqual([{ status: "done", score: 10, is_bonus: false }]);
  const { count: cards } = await admin().from("vocab_cards").select("id", { count: "exact", head: true }).eq("user_id", user.id).contains("tags", ["lesson"]);
  expect(cards).toBe(one.language.length);
  const today = logs![0].local_date as string;
  const y = new Date(Date.parse(`${today}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
  await admin().from("lesson_logs").update({ local_date: y, created_at: `${y}T12:00:00Z` }).eq("user_id", user.id);
  await admin().from("daily_plans").delete().eq("user_id", user.id).eq("local_date", today);
  await admin().from("profiles").update({ start_date: y }).eq("user_id", user.id);

  await page.goto("/today");
  await expect(page.getByText("Revise", { exact: true })).toBeVisible();
  const first = page.locator(`section[aria-label="Today's tasks"] li`).filter({ has: page.getByRole("link") }).first();
  await expect(first).toContainText(`Revise: ${one.title}`);
  await expect(first).toContainText("Yesterday's lesson");
  await expect(page.getByRole("link", { name: new RegExp(two.title.slice(0, 20).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")) })).toBeVisible();

  await first.getByRole("link").click();
  await page.getByRole("button", { name: "Start the revision" }).click();
  for (let i = 0; i < Math.min(6, one.language.length); i++) {
    await page.getByRole("button", { name: "Show the phrase" }).click();
    await page.getByRole("button", { name: "I knew it" }).click();
  }
  await answerAll(page, one.exit, /See my result/);
  await expect(page.getByRole("heading", { name: "Revision done" })).toBeVisible();
  await expect(page.getByText(/Everything stuck/)).toBeVisible();
  const { data: rev } = await admin().from("lesson_logs").select("kind, correct, total, recall_known").eq("user_id", user.id).eq("kind", "revision");
  expect(rev).toEqual([{ kind: "revision", correct: 3, total: 3, recall_known: Math.min(6, one.language.length) }]);
});
