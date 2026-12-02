"use client";

import { useId } from "react";
import { BarChart3, ChevronDown, Table2 } from "lucide-react";
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cn } from "@/lib/utils";

/** Fixed stack order of the track hues, validated for CVD separation (DECISIONS D-023, Lesson added in D-028). */
export const CHART_TRACKS = [
  { key: "lesson", label: "Lesson", color: "var(--chart-lesson)" },
  { key: "writing", label: "Writing", color: "var(--writing)" },
  { key: "client", label: "Client", color: "var(--client)" },
  { key: "speaking", label: "Speaking", color: "var(--speaking)" },
  { key: "listening", label: "Listening", color: "var(--listening)" },
  { key: "vocabulary", label: "Vocabulary", color: "var(--vocabulary)" },
  { key: "reading", label: "Reading", color: "var(--reading)" },
  { key: "grammar", label: "Grammar", color: "var(--grammar)" },
  { key: "accent", label: "Accent", color: "var(--accent-track)" },
  { key: "other", label: "Other", color: "var(--muted-foreground)" },
] as const;

const axis = { stroke: "var(--muted-foreground)", fontSize: 11, tickLine: false, axisLine: false, tickMargin: 6 } as const;
const gridStroke = "color-mix(in oklch, var(--foreground) 9%, transparent)";
const grid = <CartesianGrid stroke={gridStroke} strokeDasharray="0" vertical={false} />;
const tooltipStyle = {
  contentStyle: {
    background: "var(--popover)",
    border: "1px solid var(--border)",
    borderRadius: 14,
    color: "var(--popover-foreground)",
    fontSize: 12,
    padding: "8px 12px",
    boxShadow: "var(--elev-2)",
  },
  labelStyle: { color: "var(--muted-foreground)", marginBottom: 4, fontWeight: 500 },
  itemStyle: { color: "var(--popover-foreground)", padding: 0 },
  cursor: { stroke: "var(--muted-foreground)", strokeWidth: 1, strokeDasharray: "3 3", fill: "var(--muted)", fillOpacity: 0.45 },
};
const legendStyle = { fontSize: 12, color: "var(--foreground)", paddingTop: 10 };
/** Legend labels wear the text color; the swatch beside them carries the series color. */
const legendText = (value: unknown) => <span style={{ color: "var(--foreground)" }}>{String(value)}</span>;
/** Legends follow the order the series are drawn in (the fixed track order), not the alphabet. */
const legendProps = { wrapperStyle: legendStyle, iconType: "circle", iconSize: 8, formatter: legendText, itemSorter: null } as const;
const refLabel = { fontSize: 10, fill: "var(--muted-foreground)" } as const;

const shortDate = (d: string) => {
  const [, m, day] = d.split("-").map(Number);
  return `${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m - 1]} ${day}`;
};

/** Every chart: a title, the plot, and a table view (identity is never color alone). */
export function ChartFrame({
  title,
  description,
  table,
  children,
  className,
  empty,
  accent,
  aside,
}: {
  title: string;
  description?: React.ReactNode;
  table?: { headers: string[]; rows: Array<Array<string | number>> };
  children: React.ReactNode;
  className?: string;
  empty?: string | null;
  /** A CSS color for the small marker beside the title (the series or track hue). */
  accent?: string;
  /** Sits at the top right: a headline number or a small chip. */
  aside?: React.ReactNode;
}) {
  return (
    <figure className={cn("surface flex min-w-0 flex-col p-4 sm:p-5", className)}>
      <figcaption className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-[15px] leading-snug font-semibold tracking-tight">
            {accent && <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ background: accent }} />}
            {title}
          </p>
          {description && <p className="mt-0.5 text-[13px] leading-snug text-muted-foreground">{description}</p>}
        </div>
        {aside && <div className="shrink-0 text-right">{aside}</div>}
      </figcaption>
      {empty ? (
        <div className="mt-4 flex min-h-36 flex-1 flex-col items-center justify-center gap-2.5 rounded-xl border border-dashed bg-muted/30 px-4 py-8 text-center">
          <span className="grid size-10 place-items-center rounded-xl bg-muted text-muted-foreground" aria-hidden>
            <BarChart3 className="size-5" />
          </span>
          <p className="max-w-64 text-sm text-muted-foreground">{empty}</p>
        </div>
      ) : (
        <div className="mt-4 min-w-0 flex-1">{children}</div>
      )}
      {table && !empty && table.rows.length > 0 && (
        <details className="group/table mt-3 border-t pt-1">
          <summary className="tap flex cursor-pointer list-none items-center gap-1.5 rounded-lg text-xs font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
            <Table2 className="size-3.5" aria-hidden />
            Show as table
            <ChevronDown className="size-3.5 transition-transform group-open/table:rotate-180" aria-hidden />
          </summary>
          <div className="mb-1 max-h-64 overflow-auto rounded-xl bg-muted/40 px-3 py-1" tabIndex={0} role="region" aria-label={`${title}: table`}>
            <table className="w-full text-xs tabular-nums">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  {table.headers.map((h) => (
                    <th key={h} scope="col" className="py-2 pr-3 font-medium">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map((r, i) => (
                  <tr key={i} className="border-b last:border-0">
                    {r.map((c, j) => (
                      <td key={j} className="py-1.5 pr-3">
                        {c}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </figure>
  );
}

/** One track: each first check is a dot, the rolling score is a line. Stage changes are marked. */
export function TrendChart({
  points,
  color,
  stageChanges,
  threshold,
}: {
  points: Array<{ date: string; overall: number; rolling: number }>;
  color: string;
  stageChanges: Array<{ date: string; label: string }>;
  threshold: number | null;
}) {
  const data = points.map((p, i) => ({ i, ...p }));
  const markers = stageChanges
    .map((s) => ({ ...s, i: data.find((d) => d.date >= s.date)?.i }))
    .filter((m): m is { date: string; label: string; i: number } => m.i != null && m.i > 0);
  const gradId = `trend-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <div className="h-56" role="img" aria-label="Score trend chart">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 14, right: 8, left: -24, bottom: 0 }}>
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.22} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          {grid}
          <XAxis dataKey="i" type="number" domain={[0, Math.max(1, data.length - 1)]} {...axis} tickFormatter={(i: number) => (data[i] ? shortDate(data[i].date) : "")} allowDecimals={false} minTickGap={24} />
          <YAxis domain={[0, 10]} ticks={[0, 2, 4, 6, 8, 10]} {...axis} />
          <Tooltip
            {...tooltipStyle}
            labelFormatter={(i) => (data[Number(i)] ? shortDate(data[Number(i)].date) : "")}
            formatter={(v, n) => [Number(v).toFixed(1), n === "rolling" ? "Rolling score" : "Score"]}
          />
          <ReferenceLine y={9} stroke="var(--muted-foreground)" strokeDasharray="4 4" label={{ value: "C2", position: "insideTopLeft", ...refLabel }} />
          {threshold != null && (
            <ReferenceLine y={threshold} stroke="var(--flame)" strokeDasharray="4 4" label={{ value: `Move up ${threshold}`, position: "insideBottomLeft", ...refLabel }} />
          )}
          {markers.map((m) => (
            <ReferenceLine key={m.date} x={m.i} stroke="var(--foreground)" strokeOpacity={0.35} label={{ value: m.label, position: "top", ...refLabel }} />
          ))}
          <Area dataKey="rolling" type="monotone" stroke="none" fill={`url(#${gradId})`} tooltipType="none" legendType="none" activeDot={false} isAnimationActive={false} />
          <Scatter dataKey="overall" name="overall" fill={color} fillOpacity={0.55} stroke="var(--card)" strokeWidth={2} r={4} isAnimationActive={false} />
          <Line dataKey="rolling" name="rolling" type="monotone" stroke={color} strokeWidth={2.5} strokeLinecap="round" dot={false} activeDot={{ r: 5, fill: color, stroke: "var(--card)", strokeWidth: 2 }} isAnimationActive={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SubScoreChart({
  rows,
  weakest,
  color,
}: {
  rows: Array<{ key: string; current: number | null; previous: number | null }>;
  weakest: string | null;
  color: string;
}) {
  const data = rows.map((r) => ({ name: r.key[0].toUpperCase() + r.key.slice(1) + (r.key === weakest ? " ●" : ""), current: r.current, previous: r.previous }));
  return (
    <div className="h-52" role="img" aria-label="Sub-scores, last 30 days against the 30 before">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -24, bottom: 0 }} barGap={3} barCategoryGap="24%">
          {grid}
          <XAxis dataKey="name" {...axis} />
          <YAxis domain={[0, 10]} ticks={[0, 5, 10]} {...axis} />
          <Tooltip {...tooltipStyle} formatter={(v) => (v == null ? "–" : Number(v).toFixed(1))} />
          <Legend {...legendProps} />
          <Bar dataKey="previous" name="30 days before" fill="var(--muted-foreground)" fillOpacity={0.4} radius={[5, 5, 0, 0]} maxBarSize={28} />
          <Bar dataKey="current" name="Last 30 days" fill={color} radius={[5, 5, 0, 0]} maxBarSize={28} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function WeeklyStackedBars({ data }: { data: Array<Record<string, number | string>> }) {
  const present = CHART_TRACKS.filter((t) => data.some((d) => Number(d[t.key] ?? 0) > 0));
  return (
    <div className="h-60" role="img" aria-label="Minutes per week by track">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }} barCategoryGap="22%">
          {grid}
          <XAxis dataKey="week" {...axis} tickFormatter={(w: string) => shortDate(w)} minTickGap={16} />
          <YAxis {...axis} />
          <Tooltip {...tooltipStyle} labelFormatter={(w) => `Week of ${shortDate(String(w))}`} formatter={(v, n) => [`${v} min`, n]} />
          <Legend {...legendProps} />
          {present.map((t, i) => (
            <Bar
              key={t.key}
              dataKey={t.key}
              name={t.label}
              stackId="m"
              fill={t.color}
              stroke="var(--card)"
              strokeWidth={1}
              radius={i === present.length - 1 ? [5, 5, 0, 0] : 0}
              maxBarSize={44}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SimpleBars({
  data,
  dataKey,
  name,
  color,
  unit = "",
  horizontal = false,
  compareKey,
  compareName,
}: {
  data: Array<Record<string, number | string>>;
  dataKey: string;
  name: string;
  color: string;
  unit?: string;
  horizontal?: boolean;
  compareKey?: string;
  compareName?: string;
}) {
  return (
    <div className={horizontal ? "h-64" : "h-48"} role="img" aria-label={name}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout={horizontal ? "vertical" : "horizontal"} margin={{ top: 8, right: 12, left: horizontal ? 8 : -16, bottom: 0 }} barGap={2}>
          <CartesianGrid stroke={gridStroke} vertical={horizontal} horizontal={!horizontal} />
          {horizontal ? (
            <>
              <XAxis type="number" {...axis} allowDecimals={false} />
              <YAxis type="category" dataKey="name" {...axis} width={104} tick={{ fill: "var(--foreground)", fontSize: 12 }} />
            </>
          ) : (
            <>
              <XAxis dataKey="name" {...axis} minTickGap={12} />
              <YAxis {...axis} allowDecimals={false} />
            </>
          )}
          <Tooltip {...tooltipStyle} formatter={(v, n) => [`${v}${unit}`, n]} />
          {compareKey && <Legend {...legendProps} />}
          {compareKey && <Bar dataKey={compareKey} name={compareName} fill="var(--muted-foreground)" fillOpacity={0.4} radius={horizontal ? [0, 5, 5, 0] : [5, 5, 0, 0]} maxBarSize={horizontal ? 14 : 40} />}
          <Bar dataKey={dataKey} name={name} fill={color} radius={horizontal ? [0, 5, 5, 0] : [5, 5, 0, 0]} maxBarSize={horizontal ? 14 : 40} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function WpmChart({ data }: { data: Array<{ date: string; wpm: number }> }) {
  const d = data.map((x, i) => ({ i, ...x }));
  return (
    <div className="h-48" role="img" aria-label="Words per minute over time">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={d} margin={{ top: 12, right: 8, left: -16, bottom: 0 }}>
          {grid}
          <XAxis dataKey="i" type="number" domain={[0, Math.max(1, d.length - 1)]} {...axis} tickFormatter={(i: number) => (d[i] ? shortDate(d[i].date) : "")} allowDecimals={false} minTickGap={24} />
          <YAxis {...axis} domain={[60, 200]} />
          <Tooltip {...tooltipStyle} labelFormatter={(i) => (d[Number(i)] ? shortDate(d[Number(i)].date) : "")} formatter={(v) => [`${v} wpm`, "Speed"]} />
          <ReferenceLine y={120} stroke="var(--muted-foreground)" strokeDasharray="4 4" label={{ value: "120", position: "insideBottomLeft", ...refLabel }} />
          <ReferenceLine y={150} stroke="var(--muted-foreground)" strokeDasharray="4 4" label={{ value: "150", position: "insideBottomLeft", ...refLabel }} />
          <Line dataKey="wpm" type="monotone" stroke="var(--speaking)" strokeWidth={2.5} strokeLinecap="round" dot={{ r: 4, fill: "var(--speaking)", stroke: "var(--card)", strokeWidth: 2 }} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

const IELTS_SERIES = [
  { key: "listening", label: "Listening", color: "var(--listening)" },
  { key: "reading", label: "Reading", color: "var(--reading)" },
  { key: "writing", label: "Writing", color: "var(--writing)" },
  { key: "speaking", label: "Speaking", color: "var(--speaking)" },
] as const;

export function IeltsChart({ data, target }: { data: Array<Record<string, number | string>>; target: number }) {
  return (
    <div className="h-56" role="img" aria-label="IELTS band history per section">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 12, right: 8, left: -24, bottom: 0 }}>
          {grid}
          <XAxis dataKey="date" {...axis} tickFormatter={(x: string) => shortDate(x)} minTickGap={16} />
          <YAxis domain={[4, 9]} ticks={[4, 5, 6, 7, 8, 9]} {...axis} />
          <Tooltip {...tooltipStyle} labelFormatter={(x) => shortDate(String(x))} formatter={(v, n) => [Number(v).toFixed(1), n]} />
          <Legend {...legendProps} />
          <ReferenceLine y={target} stroke="var(--flame)" strokeDasharray="4 4" label={{ value: `Target ${target}`, position: "insideBottomLeft", ...refLabel }} />
          {IELTS_SERIES.map((s) => (
            <Line key={s.key} dataKey={s.key} name={s.label} stroke={s.color} strokeWidth={2.5} strokeLinecap="round" dot={{ r: 4, fill: s.color, stroke: "var(--card)", strokeWidth: 2 }} isAnimationActive={false} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Calendar heatmap of minutes per day: one hue, light to dark. */
export function Heatmap({ cells }: { cells: Array<{ date: string; minutes: number; level: number }> }) {
  // Pad to start on Monday so rows are weekdays.
  const first = cells[0]?.date;
  const pad = first ? (new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7 : 0;
  const all = [...Array.from({ length: pad }, () => null), ...cells];
  const weeks: Array<typeof all> = [];
  for (let i = 0; i < all.length; i += 7) weeks.push(all.slice(i, i + 7));
  const empty = "color-mix(in oklch, var(--foreground) 7%, transparent)";
  // One hue in both themes: the flame at four strengths over the card (never mixed toward another hue).
  const fill = [empty, "color-mix(in oklch, var(--flame) 30%, transparent)", "color-mix(in oklch, var(--flame) 54%, transparent)", "color-mix(in oklch, var(--flame) 78%, transparent)", "var(--flame)"];
  const last = cells[cells.length - 1]?.date;
  // A month name sits above the first week that holds days of that month.
  const months = weeks.map((w, i) => {
    const d = w.find((c) => c)?.date;
    const prev = i > 0 ? weeks[i - 1].find((c) => c)?.date : undefined;
    return d && (!prev || prev.slice(0, 7) !== d.slice(0, 7)) ? shortDate(d).split(" ")[0] : "";
  });
  return (
    <div className="max-w-xl">
      <div className="flex gap-[3px] pl-7 text-[10px] leading-none text-muted-foreground" aria-hidden>
        {months.map((m, i) => (
          <span key={i} className="h-3.5 min-w-0 flex-1 whitespace-nowrap">
            {m}
          </span>
        ))}
      </div>
      <div className="flex gap-[3px]">
        <div className="mr-px grid w-6 shrink-0 grid-rows-7 gap-[3px] text-[10px] leading-none text-muted-foreground" aria-hidden>
          {["Mon", "", "Wed", "", "Fri", "", "Sun"].map((d, i) => (
            <span key={i} className="flex items-center">
              {d}
            </span>
          ))}
        </div>
        <div className="flex min-w-0 flex-1 gap-[3px]" role="grid" aria-label="Minutes per day">
          {weeks.map((w, i) => (
            <div key={i} className="grid min-w-0 flex-1 grid-rows-7 gap-[3px]" role="row">
              {w.map((c, j) =>
                c ? (
                  <div
                    key={j}
                    role="gridcell"
                    title={`${shortDate(c.date)}: ${c.minutes} min`}
                    aria-label={`${shortDate(c.date)}: ${c.minutes} minutes`}
                    className={cn("aspect-square w-full rounded-[4px]", c.date === last && "outline-[1.5px] outline-offset-1 outline-foreground/55")}
                    style={{ background: fill[c.level] }}
                  />
                ) : (
                  <div key={j} className="aspect-square w-full" aria-hidden />
                ),
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 pl-7 text-xs text-muted-foreground" aria-hidden>
        <span className="flex items-center gap-1.5">
          Less
          {fill.map((f) => (
            <span key={f} className="size-3 rounded-[3px]" style={{ background: f }} />
          ))}
          More
        </span>
        <span>Stronger color means more of your daily budget.</span>
      </div>
    </div>
  );
}
