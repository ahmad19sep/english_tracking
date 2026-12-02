import { createClient } from "@supabase/supabase-js";
import { expect, it, vi } from "vitest";
import type { Database } from "@/lib/supabase/database.types";
import type { Profile } from "./auth";
import { getInsight } from "./insights";
import type { PlanRow } from "./plan";

vi.mock("server-only", () => ({}));

it("finishes a first-day insight after the daily summary lookup", async () => {
  const today = "2026-12-02";
  const requests: string[] = [];
  const supabase = createClient<Database>("http://localhost", "test-key", {
    global: {
      fetch: async (input) => {
        requests.push(new URL(input instanceof Request ? input.url : input).pathname);
        return Response.json([{ local_date: today }]);
      },
    },
  });

  const message = await getInsight(supabase, "learner", { start_date: today } as Profile, today, { meta: {} } as PlanRow);

  expect(message).toBeNull();
  expect(requests).toEqual(["/rest/v1/v_day_summary"]);
});
