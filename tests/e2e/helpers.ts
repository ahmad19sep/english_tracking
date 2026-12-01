import { expect, type Page } from "@playwright/test";

export const REPLY_SAMPLE = `**Scores**
- Overall: 6.0 — solid B2+.

Here is your corrected text...

===ASCEND RESULT===
{"v":1,"overall":6,"criteria":{"fluency":6,"vocabulary":6.5,"grammar":5.5},"ielts_band":6,"cefr":"B2+","mistakes":[{"category":"tense","wrong":"I am doing it since 2019","right":"I have been doing it since 2019","why":"Use the present perfect continuous with since."},{"category":"articles","wrong":"in the nature","right":"in nature","why":"Nature in general takes no article."}],"upgrades":[{"from":"very good","to":"rewarding"}],"focus_next":"Use the present perfect with since and for."}
===END RESULT===`;

/** Signs up a fresh learner and completes onboarding with defaults. Returns the email. */
export async function newLearner(page: Page): Promise<string> {
  const email = `e2e+${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  await page.goto("/signup");
  await page.getByLabel("Your name").fill("Tester");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("correct-horse-42");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/onboarding/);
  for (let i = 0; i < 8; i++) await page.getByRole("button", { name: /^(Next|Skip)/ }).click();
  await page.getByRole("button", { name: "Start day 1" }).click();
  await expect(page).toHaveURL(/\/today/);
  return email;
}

export const HOBBIES_TEXT =
  "In my free time I really enjoy cycling and reading. I started cycling five years ago when a friend lent me his old bike, and since then I have ridden almost every weekend. " +
  "What I enjoy most about it is the feeling of freedom on long country roads, far away from screens and deadlines. Reading is quieter. I usually read history books and long articles " +
  "about technology before bed. Both hobbies have changed me. Cycling has taught me to be patient and to plan my energy, and reading has given me a wider vocabulary, which helps me at work " +
  "when I write to clients. I would like to cycle across my country one day, and I hope to read fifty books this year.";

/**
 * Local Supabase service key for tests that need admin access (moving rows back in time,
 * checking sample rows). Read at run time from `supabase status`, never stored in the repo.
 */
export function localServiceKey(): string {
  if (process.env.E2E_SUPABASE_SECRET) return process.env.E2E_SUPABASE_SECRET;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { execSync } = require("node:child_process") as typeof import("node:child_process");
  const out = execSync("npx supabase status -o json", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const json = JSON.parse(out.slice(out.indexOf("{")));
  return json.SECRET_KEY ?? json.SERVICE_ROLE_KEY;
}
