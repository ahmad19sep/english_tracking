"use client";

import {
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

/** Fixed stack order of the track hues, validated for CVD separation (DECISIONS D-023). */
export const CHART_TRACKS = [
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

const axis = { stroke: "var(--muted-foreground)", fontSize: 11, tickLine: false, axisLine: false } as const;
const grid = <CartesianGrid stroke="var(--border)" strokeDasharray="0" vertical={false} />;
const tooltipStyle = {
  contentStyle: {
    background: "var(--popover)",
    border: "1px solid var(--border)",
    borderRadius: 12,
    color: "var(--popover-foreground)",
    fontSize: 12,
    boxShadow: "0 4px 20px rgb(0 0 0 / 0.08)",
  },
  labelStyle: { color: "var(--muted-foreground)", marginBottom: 4 },
  itemStyle: { color: "var(--popover-foreground)", padding: 0 },
  cursor: { stroke: "var(--muted-foreground)", strokeWidth: 1, strokeDasharray: "3 3", fill: "var(--muted)", fillOpacity: 0.4 },
};
const legendStyle = { fontSize: 12, color: "var(--foreground)", paddingTop: 8 };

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
}: {
  title: string;
  description?: React.ReactNode;
  table?: { headers: string[]; rows: Array<Array<string | number>> };
  children: React.ReactNode;
  className?: string;
  empty?: string | null;
}) {
  return (
    <figure className={cn("rounded-2xl border bg-card p-4", className)}>
      <figcaption>
        <p className="font-medium">{title}</p>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </figcaption>
      {empty ? <p className="mt-4 rounded-xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">{empty}</p> : <div className="mt-3">{children}</div>}
      {table && !empty && table.rows.length > 0 && (
        <details className="mt-2">
          <summary className="tap flex cursor-pointer items-center text-xs text-muted-foreground">Show as table</summary>
          <div className="mt-2 max-h-64 overflow-auto">
            <table className="w-full text-xs tabular-nums">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  {table.headers.map((h) => (
                    <th key={h} className="py-1.5 pr-3 font-medium">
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
  return (
    <div className="h-56" role="img" aria-label="Score trend chart">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 12, right: 8, left: -24, bottom: 0 }}>
          {grid}
          <XAxis dataKey="i" type="number" domain={[0, Math.max(1, data.length - 1)]} {...axis} tickFormatter={(i: number) => (data[i] ? shortDate(data[i].date) : "")} allowDecimals={false} minTickGap={24} />
          <YAxis domain={[0, 10]} ticks={[0, 2, 4, 6, 8, 10]} {...axis} />
          <Tooltip
            {...tooltipStyle}
            labelFormatter={(i) => (data[Number(i)] ? shortDate(data[Number(i)].date) : "")}
            formatter={(v, n) => [Number(v).toFixed(1), n === "rolling" ? "Rolling score" : "Score"]}
          />
          <ReferenceLine y={9} stroke="var(--muted-foreground)" strokeDasharray="4 4" label={{ value: "C2", position: "insideTopLeft", fontSize: 10, fill: "var(--muted-foreground)" }} />
          {threshold != null && (
            <ReferenceLine y={threshold} stroke="var(--flame)" strokeDasharray="4 4" label={{ value: `Move up ${threshold}`, position: "insideBottomLeft", fontSize: 10, fill: "var(--muted-foreground)" }} />
          )}
          {markers.map((m) => (
            <ReferenceLine key={m.date} x={m.i} stroke="var(--foreground)" strokeOpacity={0.35} label={{ value: m.label, position: "top", fontSize: 10, fill: "var(--muted-foreground)" }} />
          ))}
          <Scatter dataKey="overall" name="overall" fill={color} stroke="var(--card)" strokeWidth={2} r={4} isAnimationActive={false} />
          <Line dataKey="rolling" name="rolling" type="monotone" stroke={color} strokeWidth={2} dot={false} isAnimationActive={false} />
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
        <BarChart data={data} margin={{ top: 8, right: 8, left: -24, bottom: 0 }} barGap={2}>
          {grid}
          <XAxis dataKey="name" {...axis} />
          <YAxis domain={[0, 10]} ticks={[0, 5, 10]} {...axis} />
          <Tooltip {...tooltipStyle} formatter={(v) => (v == null ? "–" : Number(v).toFixed(1))} />
          <Legend wrapperStyle={legendStyle} />
          <Bar dataKey="previous" name="30 days before" fill="var(--muted-foreground)" fillOpacity={0.45} radius={[4, 4, 0, 0]} />
          <Bar dataKey="current" name="Last 30 days" fill={color} radius={[4, 4, 0, 0]} />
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
        <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
          {grid}
          <XAxis dataKey="week" {...axis} tickFormatter={(w: string) => shortDate(w)} minTickGap={16} />
          <YAxis {...axis} />
          <Tooltip {...tooltipStyle} labelFormatter={(w) => `Week of ${shortDate(String(w))}`} formatter={(v, n) => [`${v} min`, n]} />
          <Legend wrapperStyle={legendStyle} />
          {present.map((t, i) => (
            <Bar
              key={t.key}
              dataKey={t.key}
              name={t.label}
              stackId="m"
              fill={t.color}
              stroke="var(--card)"
              strokeWidth={1}
              radius={i === present.length - 1 ? [4, 4, 0, 0] : 0}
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
          <CartesianGrid stroke="var(--border)" vertical={horizontal} horizontal={!horizontal} />
          {horizontal ? (
            <>
              <XAxis type="number" {...axis} allowDecimals={false} />
              <YAxis type="category" dataKey="name" {...axis} width={110} />
            </>
          ) : (
            <>
              <XAxis dataKey="name" {...axis} minTickGap={12} />
              <YAxis {...axis} allowDecimals={false} />
            </>
          )}
          <Tooltip {...tooltipStyle} formatter={(v, n) => [`${v}${unit}`, n]} />
          {compareKey && <Legend wrapperStyle={legendStyle} />}
          {compareKey && <Bar dataKey={compareKey} name={compareName} fill="var(--muted-foreground)" fillOpacity={0.45} radius={horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]} />}
          <Bar dataKey={dataKey} name={name} fill={color} radius={horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]} />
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
          <ReferenceLine y={120} stroke="var(--muted-foreground)" strokeDasharray="4 4" label={{ value: "120", position: "insideLeft", fontSize: 10, fill: "var(--muted-foreground)" }} />
          <ReferenceLine y={150} stroke="var(--muted-foreground)" strokeDasharray="4 4" label={{ value: "150", position: "insideLeft", fontSize: 10, fill: "var(--muted-foreground)" }} />
          <Line dataKey="wpm" type="monotone" stroke="var(--speaking)" strokeWidth={2} dot={{ r: 4, fill: "var(--speaking)", stroke: "var(--card)", strokeWidth: 2 }} isAnimationActive={false} />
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
          <Legend wrapperStyle={legendStyle} />
          <ReferenceLine y={target} stroke="var(--flame)" strokeDasharray="4 4" label={{ value: `Target ${target}`, position: "insideBottomLeft", fontSize: 10, fill: "var(--muted-foreground)" }} />
          {IELTS_SERIES.map((s) => (
            <Line key={s.key} dataKey={s.key} name={s.label} stroke={s.color} strokeWidth={2} dot={{ r: 4, fill: s.color, stroke: "var(--card)", strokeWidth: 2 }} isAnimationActive={false} />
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
  const fill = ["var(--muted)", "color-mix(in oklch, var(--flame) 28%, var(--muted))", "color-mix(in oklch, var(--flame) 52%, var(--muted))", "color-mix(in oklch, var(--flame) 76%, var(--muted))", "var(--flame)"];
  return (
    <div>
      <div className="flex gap-[3px] overflow-x-auto pb-1" role="grid" aria-label="Minutes per day">
        {weeks.map((w, i) => (
          <div key={i} className="grid grid-rows-7 gap-[3px]" role="row">
            {w.map((c, j) =>
              c ? (
                <div
                  key={j}
                  role="gridcell"
                  title={`${shortDate(c.date)}: ${c.minutes} min`}
                  aria-label={`${shortDate(c.date)}: ${c.minutes} minutes`}
                  className="size-3.5 rounded-[3px]"
                  style={{ background: fill[c.level] }}
                />
              ) : (
                <div key={j} className="size-3.5" aria-hidden />
              ),
            )}
          </div>
        ))}
      </div>
      <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground" aria-hidden>
        Less
        {fill.map((f) => (
          <span key={f} className="size-3 rounded-[3px]" style={{ background: f }} />
        ))}
        More (of your daily budget)
      </div>
    </div>
  );
}
