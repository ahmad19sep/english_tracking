import type { ChartData, ClientScenario, SpeakingPrompt, WritingPrompt } from "@/content/schemas";

/** The chart as a plain table, so the external AI can check the learner's numbers. */
export function chartAsText(c: ChartData): string {
  const unit = c.unit ? ` (${c.unit})` : "";
  if (c.kind === "pie") {
    return `Pie chart data${unit}:\n${c.categories.map((cat, i) => `- ${cat}: ${c.series[0].values[i]}`).join("\n")}`;
  }
  const header = ["", ...c.categories].join(" | ");
  const rows = c.series.map((s) => [s.name, ...s.values].join(" | "));
  return `${c.kind === "line" ? "Line graph" : "Bar chart"} data${unit}:\n${header}\n${rows.join("\n")}`;
}

export function writingTaskText(w: WritingPrompt): string {
  return w.chart ? `${w.prompt}\n\n${chartAsText(w.chart)}` : w.prompt;
}

export function speakingTaskText(s: SpeakingPrompt): string {
  const card = s.cueCard
    ? `${s.cueCard.topic}\nYou should say:\n${s.cueCard.bullets.map((b) => `- ${b}`).join("\n")}\n${s.cueCard.closing}`
    : "";
  const q = (list: string[]) => list.map((x, i) => `${i + 1}. ${x}`).join("\n");
  switch (s.type) {
    case "part2":
      return `Part 2 cue card:\n${card}${s.questions.length ? `\nRounding-off questions:\n${q(s.questions)}` : ""}`;
    case "mock":
      return `Part 1:\n${q(s.questions)}\n\nPart 2 cue card:\n${card}\n\nPart 3:\n${q(s.followUp)}`;
    case "retell":
      return `${s.instructions}\nGuide questions:\n${q(s.questions)}`;
    default:
      return `${s.instructions}\nQuestions:\n${q(s.questions)}`;
  }
}

export function scenarioVars(sc: ClientScenario) {
  return {
    scenario_context: sc.context,
    scenario_goal: sc.goal,
    client_personality: sc.clientPersonality,
    difficulty: sc.difficulty,
    useful_phrases: sc.usefulPhrases.join("; "),
  };
}
