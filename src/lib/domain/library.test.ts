import { describe, expect, it } from "vitest";
import { markGlossary, readingWpm, scoreQuiz, shuffleWords } from "./library";

describe("markGlossary", () => {
  it("marks each phrase once, at its first occurrence, case-insensitively", () => {
    const segs = markGlossary(
      ["Scope creep is quiet. Scope Creep grows.", "Teams that meet a deadline relax."],
      ["scope creep", "meet a deadline"],
    );
    expect(segs[0]).toEqual([{ text: "Scope creep", gloss: 0 }, { text: " is quiet. Scope Creep grows." }]);
    expect(segs[1]).toEqual([{ text: "Teams that " }, { text: "meet a deadline", gloss: 1 }, { text: " relax." }]);
  });
  it("prefers whole words and never overlaps", () => {
    const segs = markGlossary(["The cost overrun and the cost."], ["cost", "cost overrun"]);
    expect(segs[0].filter((s) => s.gloss != null).map((s) => s.text)).toEqual(["cost overrun", "cost"]);
    const inner = markGlossary(["Recovery takes time."], ["cover"]);
    expect(inner[0]).toEqual([{ text: "Recovery takes time." }]);
  });
  it("keeps the text intact", () => {
    const p = ["A, b; c. Meet a deadline!"];
    expect(markGlossary(p, ["meet a deadline"])[0].map((s) => s.text).join("")).toBe(p[0]);
  });
});

describe("shuffleWords", () => {
  it("is deterministic, keeps every word, and changes the order", () => {
    const s = "Not only did the client approve the budget, but they extended it.";
    const a = shuffleWords(s, "sp-1");
    expect(shuffleWords(s, "sp-1")).toEqual(a);
    expect([...a].sort()).toEqual(s.split(" ").sort());
    expect(a.join(" ")).not.toBe(s);
  });
});

describe("quiz helpers", () => {
  it("scores answers", () => {
    expect(scoreQuiz([{ answer: "a" }, { answer: "b" }, { answer: "c" }], ["a", "x", null])).toBe(1);
  });
  it("reading speed", () => {
    expect(readingWpm(600, 180)).toBe(200);
    expect(readingWpm(600, 10)).toBeNull();
  });
});
