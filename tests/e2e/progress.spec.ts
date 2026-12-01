import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";
import { localServiceKey, newLearner } from "./helpers";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let _admin: SupabaseClient<any> | null = null;
const admin = () => (_admin ??= createClient(process.env.E2E_SUPABASE_URL ?? "http://127.0.0.1:54321", localServiceKey(), { auth: { persistSession: false } }));

test("30-day sample data: Progress numbers match the stored rows", async ({ page, context }) => {
  test.setTimeout(240_000);
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const email = await newLearner(page);
  await page.goto("/me");
  await page.getByRole("button", { name: "Load 30 days" }).click();
  await expect(page.getByText("Loaded 30 days of sample data.")).toBeVisible({ timeout: 180_000 });

  const { data: users } = await admin().auth.admin.listUsers({ perPage: 1000 });
  const uid = users.users.find((u) => u.email === email)!.id;

  // Independent numbers, straight from the tables.
  const { data: tasks } = await admin().from("tasks").select("minutes_spent").eq("user_id", uid);
  const hours = Math.round(((tasks ?? []).reduce((s, t) => s + t.minutes_spent, 0) / 60) * 10) / 10;
  const { data: wChecks } = await admin().from("checks").select("overall, created_at").eq("user_id", uid).eq("track", "writing").eq("is_first", true).order("created_at");
  const last10 = (wChecks ?? []).slice(-10).map((c) => Number(c.overall));
  const rolling = (last10.reduce((a, b) => a + b, 0) / last10.length).toFixed(1);

  await page.goto("/progress?range=all");
  await expect(page.getByRole("heading", { name: "Progress" })).toBeVisible();
  await expect(page.getByText(`Rolling ${rolling} · ${(wChecks ?? []).length} checks`)).toBeVisible();
  await expect(page.locator("span.numeral", { hasText: new RegExp(`^${hours}$`) })).toBeVisible();
  await expect(page.getByText("Evidence level", { exact: true })).toBeVisible();

  // The coach report builds from the same numbers.
  await page.getByRole("button", { name: "Copy only" }).click();
  const report = await page.evaluate(() => navigator.clipboard.readText());
  expect(report).toContain(`Writing: ${rolling}`);
  expect(report).toContain("give me 5 practice sentences that target my top mistake.");

  // Missed days stay visible in the Journal.
  await page.goto("/journal");
  await expect(page.getByText("Missed").first()).toBeVisible();

  await page.goto("/weekly");
  await expect(page.getByRole("heading", { name: "Weekly review" })).toBeVisible();
  await expect(page.getByText("Active days", { exact: true })).toBeVisible();

  await page.goto("/me");
  await page.getByRole("button", { name: "Clear" }).click();
  await expect(page.getByText("Sample data cleared.")).toBeVisible({ timeout: 60_000 });
  const { count } = await admin().from("tasks").select("id", { count: "exact", head: true }).eq("user_id", uid).eq("is_sample", true);
  expect(count).toBe(0);
});
