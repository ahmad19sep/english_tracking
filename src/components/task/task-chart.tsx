"use client";

import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { ChartData } from "@/content/schemas";

const COLORS = ["var(--writing)", "var(--flame)", "var(--vocabulary)", "var(--listening)", "var(--reading)", "var(--grammar)", "var(--speaking)", "var(--client)"];

/** Draws the IELTS Academic Task 1 chart from seed data. */
export function TaskChart({ chart }: { chart: ChartData }) {
  const rows = chart.categories.map((c, i) => ({
    name: c,
    ...Object.fromEntries(chart.series.map((s) => [s.name, s.values[i]])),
  }));
  const unit = chart.unit ? ` ${chart.unit}` : "";
  const axis = { stroke: "var(--muted-foreground)", fontSize: 12 };
  const tooltip = (
    <Tooltip
      formatter={(v) => `${v}${unit}`}
      contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 12, color: "var(--popover-foreground)" }}
    />
  );
  return (
    <figure className="surface p-4 sm:p-6">
      <figcaption className="mb-4 text-center font-heading text-lg leading-snug font-medium text-balance">{chart.title}</figcaption>
      <div className="h-72 w-full" role="img" aria-label={`${chart.kind} chart: ${chart.title}`}>
        <ResponsiveContainer width="100%" height="100%">
          {chart.kind === "pie" ? (
            <PieChart>
              <Pie
                data={chart.categories.map((c, i) => ({ name: c, value: chart.series[0].values[i] }))}
                dataKey="value"
                nameKey="name"
                outerRadius="75%"
                label={({ name, value }) => `${name}: ${value}${chart.unit === "%" ? "%" : ""}`}
                labelLine={false}
                fontSize={11}
              >
                {chart.categories.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} stroke="var(--card)" />
                ))}
              </Pie>
              {tooltip}
            </PieChart>
          ) : chart.kind === "line" ? (
            <LineChart data={rows} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="name" {...axis} />
              <YAxis {...axis} label={chart.yLabel ? { value: chart.yLabel, angle: -90, position: "insideLeft", fontSize: 11, fill: "var(--muted-foreground)" } : undefined} />
              {tooltip}
              <Legend wrapperStyle={{ fontSize: 12 }} />
              {chart.series.map((s, i) => (
                <Line key={s.name} type="monotone" dataKey={s.name} stroke={COLORS[i % COLORS.length]} strokeWidth={2.5} dot={{ r: 3 }} />
              ))}
            </LineChart>
          ) : (
            <BarChart data={rows} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="name" {...axis} />
              <YAxis {...axis} label={chart.yLabel ? { value: chart.yLabel, angle: -90, position: "insideLeft", fontSize: 11, fill: "var(--muted-foreground)" } : undefined} />
              {tooltip}
              <Legend wrapperStyle={{ fontSize: 12 }} />
              {chart.series.map((s, i) => (
                <Bar key={s.name} dataKey={s.name} fill={COLORS[i % COLORS.length]} radius={[4, 4, 0, 0]} />
              ))}
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
      {chart.unit && <p className="mt-2 text-center text-xs text-muted-foreground">Unit: {chart.unit}</p>}
    </figure>
  );
}
