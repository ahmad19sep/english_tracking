import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";
import { localServiceKey, newLearner, REPLY_SAMPLE } from "./helpers";

// Local Supabase only: the service key lets the test move rows one day back in time.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let _admin: SupabaseClient<any> | null = null;
const admin = () => (_admin ??= createClient(process.env.E2E_SUPABASE_URL ?? "http://127.0.0.1:54321", localServiceKey(), { auth: { persistSession: false } }));

test("vocabulary session: learn new phrases, rate them, finish", async ({ page }) => {
  await newLearner(page);
  await page.getByRole("link", { name: /Vocabulary review and new phrases/ }).click();
  await page.getByRole("button", { name: "Start" }).click();
  // Day 1: 10 new phrases, shown in full, then rated.
  for (let i = 0; i < 10; i++) {
    await page.getByRole("button", { name: /^Good/ }).click();
  }
  await expect(page.getByText("10 cards reviewed.")).toBeVisible();
  await page.getByRole("button", { name: "Finish vocabulary" }).click();
  await expect(page).toHaveURL(/\/today/);
  await expect(page.getByRole("button", { name: /Mark "Vocabulary review and new phrases" as not done/ })).toBeVisible();

  await page.goto("/deck");
  await expect(page.getByText(/10 phrases in your deck/)).toBeVisible();
});

test("mistakes from a check reach the Mistake Bank and the next day's review", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const email = await newLearner(page);
  await page.getByRole("link", { name: /A skill you are proud of/ }).click();
  await page.getByLabel("Transcript").fill("so the skill I am proud of is cooking I am doing it since 2019 and I learned it from my mother in the nature");
  await page.getByRole("button", { name: "Paste AI reply" }).click();
  await page.getByRole("textbox", { name: "AI reply" }).fill(REPLY_SAMPLE);
  await page.getByRole("button", { name: "Read reply" }).click();
  await page.getByRole("button", { name: "Save score" }).click();
  await expect(page.getByText("Score saved")).toBeVisible();

  await page.goto("/mistakes");
  await expect(page.getByText("Tense")).toBeVisible();
  await expect(page.getByText("Articles")).toBeVisible();

  // Same day: nothing to review yet. Move the mistakes to "yesterday".
  const { data: users } = await admin().auth.admin.listUsers({ perPage: 1000 });
  const user = users.users.find((u) => u.email === email)!;
  const { data: rows } = await admin().from("mistakes").select("id, first_seen").eq("user_id", user.id);
  const y = new Date(Date.parse(`${rows![0].first_seen}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
  await admin().from("mistakes").update({ first_seen: y, last_seen: y }).eq("user_id", user.id);

  await page.goto("/mistakes/review");
  await expect(page.getByText("from yesterday").first()).toBeVisible();
  await expect(page.getByText("I am doing it since 2019")).toBeVisible();
  await page.getByRole("textbox", { name: "Write it correctly" }).fill("I have been doing it since 2019");
  await page.getByRole("button", { name: "Show answer" }).click();
  await expect(page.getByText("That matches.")).toBeVisible();
  await page.getByRole("button", { name: "I got it right" }).click();
  await expect(page.getByText("in the nature")).toBeVisible();
});
