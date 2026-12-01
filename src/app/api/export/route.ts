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
] as const;

function csvCell(v: unknown): string {
  if (v == null) return "";
  const s = typeof v === "object" ? JSON.stringify(v) : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function toCsv(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return "";
  const cols = [...new Set(rows.flatMap((r) => Object.keys(r)))];
  return [cols.join(","), ...rows.map((r) => cols.map((c) => csvCell(r[c])).join(","))].join("\r\n");
}

async function fetchAll(supabase: Awaited<ReturnType<typeof createClient>>, table: (typeof TABLES)[number]) {
  const out: Record<string, unknown>[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from(table).select("*").range(from, from + 999);
    if (error) throw error;
    out.push(...(data as Record<string, unknown>[]));
    if (!data || data.length < 1000) break;
  }
  return out;
}

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) return NextResponse.json({ error: "Sign in first." }, { status: 401 });

  const format = request.nextUrl.searchParams.get("format") === "csv" ? "csv" : "json";
  const table = request.nextUrl.searchParams.get("table");
  const stamp = new Date().toISOString().slice(0, 10);
  const headers = { "Cache-Control": "private, no-store" };

  if (format === "csv") {
    const t = (TABLES as readonly string[]).includes(table ?? "") ? (table as (typeof TABLES)[number]) : "tasks";
    const rows = await fetchAll(supabase, t);
    return new NextResponse(toCsv(rows), {
      headers: {
        ...headers,
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="ascend-${t}-${stamp}.csv"`,
      },
    });
  }

  const data: Record<string, unknown> = { exported_at: new Date().toISOString() };
  for (const t of TABLES) data[t] = await fetchAll(supabase, t);
  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      ...headers,
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="ascend-export-${stamp}.json"`,
    },
  });
}
