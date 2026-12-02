import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** Every table that holds the learner's data. RLS limits each query to the signed-in user. */
const TABLES = [
  "profiles",
  "track_stages",
  "daily_plans",
  "tasks",
  "submissions",
  "checks",
  "mistakes",
  "mistake_events",
  "vocab_cards",
  "vocab_state",
  "review_log",
  "input_logs",
  "grammar_attempts",
  "ielts_tests",
  "weekly_reviews",
  "lesson_logs",
] as const;
type Table = (typeof TABLES)[number];

/** Stable order so paging never skips or repeats rows. */
const ORDER: Record<Table, string[]> = {
  profiles: ["user_id"],
  vocab_state: ["created_at", "card_id"],
  ...(Object.fromEntries(
    TABLES.filter((t) => t !== "profiles" && t !== "vocab_state").map((t) => [t, ["created_at", "id"]]),
  ) as Record<Exclude<Table, "profiles" | "vocab_state">, string[]>),
};

/** Spreadsheet apps run cells that start with = + - @ (or tab/CR) as formulas: prefix them with '. */
function csvCell(v: unknown): string {
  if (v == null) return "";
  let s = typeof v === "object" ? JSON.stringify(v) : String(v);
  if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

type DB = Awaited<ReturnType<typeof createClient>>;

async function* pages(supabase: DB, table: Table) {
  for (let from = 0; ; from += 1000) {
    let q = supabase.from(table).select("*");
    for (const col of ORDER[table]) q = q.order(col, { ascending: true });
    const { data, error } = await q.range(from, from + 999);
    if (error) throw error;
    const rows = (data ?? []) as Record<string, unknown>[];
    if (rows.length) yield rows;
    if (rows.length < 1000) break;
  }
}

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) return NextResponse.json({ error: "Sign in first." }, { status: 401 });

  const format = request.nextUrl.searchParams.get("format") === "csv" ? "csv" : "json";
  const table = request.nextUrl.searchParams.get("table");
  const stamp = new Date().toISOString().slice(0, 10);
  const enc = new TextEncoder();

  if (format === "csv") {
    const t: Table = (TABLES as readonly string[]).includes(table ?? "") ? (table as Table) : "tasks";
    let cols: string[] | null = null;
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        try {
          for await (const rows of pages(supabase, t)) {
            if (!cols) {
              cols = Object.keys(rows[0]);
              controller.enqueue(enc.encode(cols.join(",") + "\r\n"));
            }
            for (const r of rows) controller.enqueue(enc.encode(cols.map((c) => csvCell(r[c])).join(",") + "\r\n"));
          }
          controller.close();
        } catch (e) {
          controller.error(e);
        }
      },
    });
    return new NextResponse(stream, {
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="ascend-${t}-${stamp}.csv"`,
      },
    });
  }

  // JSON is streamed table by table, so a large history never hits the function response limit.
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        controller.enqueue(enc.encode(`{\n"exported_at": ${JSON.stringify(new Date().toISOString())}`));
        for (const t of TABLES) {
          controller.enqueue(enc.encode(`,\n"${t}": [`));
          let first = true;
          for await (const rows of pages(supabase, t)) {
            for (const r of rows) {
              controller.enqueue(enc.encode((first ? "\n" : ",\n") + JSON.stringify(r)));
              first = false;
            }
          }
          controller.enqueue(enc.encode("]"));
        }
        controller.enqueue(enc.encode("\n}\n"));
        controller.close();
      } catch (e) {
        controller.error(e);
      }
    },
  });
  return new NextResponse(stream, {
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="ascend-export-${stamp}.json"`,
    },
  });
}
