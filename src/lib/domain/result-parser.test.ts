import { describe, expect, it } from "vitest";
import { findScoreInText, normalizeCategory, parseResult } from "./result-parser";

const BLOCK = `{"v":1,"overall":6.5,"criteria":{"task":7,"coherence":6.5,"vocabulary":6,"grammar":6},"ielts_band":6.5,"cefr":"B2","mistakes":[{"category":"articles","wrong":"I went to market","right":"I went to the market","why":"A specific place needs 'the'."}],"upgrades":[{"from":"a very big problem","to":"a pressing issue"}],"focus_next":"Check every singular noun for an article."}`;

function ok(text: string) {
  const r = parseResult(text);
  if (!r.ok) throw new Error(`expected ok, got: ${r.reason}`);
  return r.result;
}

describe("parseResult: messy real-world replies", () => {
  it("1. clean block with text before it", () => {
    const r = ok(`Great work overall.\n\n===ASCEND RESULT===\n${BLOCK}\n===END RESULT===`);
    expect(r.overall).toBe(6.5);
    expect(r.criteria).toEqual({ task: 7, coherence: 6.5, vocabulary: 6, grammar: 6 });
    expect(r.ielts_band).toBe(6.5);
    expect(r.cefr).toBe("B2");
    expect(r.mistakes).toHaveLength(1);
    expect(r.mistakes[0]).toMatchObject({ category: "articles", right: "I went to the market" });
    expect(r.upgrades).toEqual([{ from: "a very big problem", to: "a pressing issue" }]);
    expect(r.focus_next).toMatch(/article/);
  });

  it("2. inside a ```json code fence (ChatGPT style)", () => {
    const r = ok("Here is your result:\n```json\n===ASCEND RESULT===\n" + BLOCK + "\n===END RESULT===\n```\n");
    expect(r.overall).toBe(6.5);
  });

  it("3. markers outside the fence, JSON inside", () => {
    const r = ok("===ASCEND RESULT===\n```\n" + BLOCK + "\n```\n===END RESULT===");
    expect(r.overall).toBe(6.5);
  });

  it("4. smart quotes used as JSON delimiters", () => {
    const smart = BLOCK.replace(/"/g, "“").replace(/“(\s*[,}\]:])/g, "”$1");
    const r = ok(`===ASCEND RESULT===\n${smart}\n===END RESULT===`);
    expect(r.overall).toBe(6.5);
    expect(r.mistakes[0].category).toBe("articles");
  });

  it("5. numbers sent as strings, including '7/10'", () => {
    const r = ok(
      `===ASCEND RESULT===\n{"overall":"7.0","criteria":{"task":"7/10","coherence":"7","vocabulary":"6.5","grammar":"7.5"},"ielts_band":"7","cefr":"c1"}\n===END RESULT===`,
    );
    expect(r.overall).toBe(7);
    expect(r.criteria.task).toBe(7);
    expect(r.ielts_band).toBe(7);
    expect(r.cefr).toBe("C1");
    expect(r.mistakes).toEqual([]);
  });

  it("6. optional fields missing", () => {
    const r = ok(`===ASCEND RESULT===\n{"overall":5}\n===END RESULT===`);
    expect(r).toMatchObject({ overall: 5, criteria: {}, bands: {}, ielts_band: null, cefr: null, mistakes: [], upgrades: [], focus_next: null });
  });

  it("7. scores out of range are clamped and rounded to 0.5", () => {
    const r = ok(`===ASCEND RESULT===\n{"overall":6.3,"criteria":{"task":11,"grammar":-1,"vocabulary":6.74}}\n===END RESULT===`);
    expect(r.overall).toBe(6.5);
    expect(r.criteria).toEqual({ task: 10, grammar: 0, vocabulary: 6.5 });
  });

  it("8. no END marker and trailing chatter", () => {
    const r = ok(`blah\n===ASCEND RESULT===\n${BLOCK}\nLet me know if you want another task!`);
    expect(r.overall).toBe(6.5);
  });

  it("9. markdown escaping from a copied rendered reply (focus\\_next, bold markers)", () => {
    const escaped = BLOCK.replace(/focus_next/g, "focus\\_next").replace(/ielts_band/g, "ielts\\_band");
    const r = ok(`**===ASCEND RESULT===**\n${escaped}\n**===END RESULT===**`);
    expect(r.overall).toBe(6.5);
    expect(r.ielts_band).toBe(6.5);
    expect(r.focus_next).toMatch(/article/);
  });

  it("10. the pasted text also contains the empty template block: the last block wins", () => {
    const template = `===ASCEND RESULT===\n{"v":1,"overall":0,"criteria":{"task":0,"coherence":0,"vocabulary":0,"grammar":0},"ielts_band":0,"cefr":"","mistakes":[{"category":"","wrong":"","right":"","why":""}],"upgrades":[{"from":"","to":""}],"focus_next":""}\n===END RESULT===`;
    const r = ok(`${template}\n\n...feedback...\n\n===ASCEND RESULT===\n${BLOCK}\n===END RESULT===`);
    expect(r.overall).toBe(6.5);
    expect(r.mistakes).toHaveLength(1);
  });

  it("11. pretty-printed multi-line JSON with trailing commas and CRLF", () => {
    const pretty = `===ASCEND RESULT===\r\n{\r\n  "overall": 8,\r\n  "criteria": {"fluency": 8, "vocabulary": 8.5, "grammar": 7.5,},\r\n  "mistakes": [],\r\n}\r\n===END RESULT===`;
    const r = ok(pretty);
    expect(r.overall).toBe(8);
    expect(r.criteria).toEqual({ fluency: 8, vocabulary: 8.5, grammar: 7.5 });
  });

  it("12. unknown and aliased mistake categories are normalized", () => {
    const r = ok(
      `===ASCEND RESULT===\n{"overall":6,"mistakes":[{"category":"Word Choice","wrong":"do a mistake","right":"make a mistake","why":"collocation"},{"category":"Subject verb agreement","wrong":"he go","right":"he goes"},{"category":"vibes","wrong":"x y","right":"x z"},{"category":"tense","wrong":"","right":"ignored"}]}\n===END RESULT===`,
    );
    expect(r.mistakes.map((m) => m.category)).toEqual(["word_choice", "agreement", "other"]);
  });

  it("13. marker with spaces and a different app name still works", () => {
    const r = ok(`=== MYAPP RESULT ===\n${BLOCK}\n=== END RESULT ===`);
    expect(r.overall).toBe(6.5);
  });

  it("14. no markers at all but a JSON object with overall", () => {
    const r = ok(`Result: ${BLOCK}`);
    expect(r.overall).toBe(6.5);
  });

  it("15. curly apostrophes inside strings do not break parsing", () => {
    const r = ok(
      `===ASCEND RESULT===\n{"overall":7,"mistakes":[{"category":"articles","wrong":"in hospital","right":"in the hospital","why":"American English uses ‘the’ here."}]}\n===END RESULT===`,
    );
    expect(r.mistakes[0].why).toContain("the");
  });

  it("16. alternative key names for mistakes and upgrades", () => {
    const r = ok(
      `===ASCEND RESULT===\n{"overall":7,"mistakes":[{"type":"tense","original":"I am working here since 2019","correction":"I have been working here since 2019","rule":"Use present perfect with since."}],"upgrades":[{"original":"very important","better":"crucial"}]}\n===END RESULT===`,
    );
    expect(r.mistakes[0]).toMatchObject({ category: "tense", wrong: "I am working here since 2019" });
    expect(r.upgrades[0]).toEqual({ from: "very important", to: "crucial" });
  });
});

describe("parseResult: IELTS bands", () => {
  it("17. per-criterion bands from Task 1/2 checks", () => {
    const r = ok(`===ASCEND RESULT===
{"overall":7,"criteria":{"task":7,"coherence":7,"vocabulary":7,"grammar":7},"bands":{"task":7,"coherence":"6.5","vocabulary":7.3,"grammar":0},"ielts_band":7}
===END RESULT===`);
    expect(r.bands).toEqual({ task: 7, coherence: 6.5, vocabulary: 7.5 });
    expect(r.ielts_band).toBe(7);
  });
});

describe("parseResult: failures fall back to a score found in text", () => {
  it("broken JSON → prefill from 'Overall: 6.5'", () => {
    const r = parseResult(`Overall: 6.5\n===ASCEND RESULT===\n{"overall": oops\n===END RESULT===`);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.prefillScore).toBe(6.5);
  });
  it("no block → prefill from '7.5/10'", () => {
    const r = parseResult(`I would give this 7.5/10. Good job.`);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.prefillScore).toBe(7.5);
  });
  it("empty → no prefill", () => {
    const r = parseResult("   ");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.prefillScore).toBeNull();
  });
  it("findScoreInText variants", () => {
    expect(findScoreInText("**Overall score:** 8")).toBe(8);
    expect(findScoreInText("Overall – 5,5")).toBe(5.5);
    expect(findScoreInText("Score: 6.3")).toBe(6.5);
    expect(findScoreInText("nothing here")).toBeNull();
  });
  it("normalizeCategory", () => {
    expect(normalizeCategory("Sentence Structure")).toBe("sentence_structure");
    expect(normalizeCategory(undefined)).toBe("other");
  });
});

describe("parseResult: real replies", () => {
  it("a real Claude reply to the writing_general prompt (tests/fixtures/claude-reply-writing.md)", async () => {
    const { readFileSync } = await import("node:fs");
    const text = readFileSync("tests/fixtures/claude-reply-writing.md", "utf8");
    const r = ok(text);
    expect(r.overall).toBeGreaterThanOrEqual(0);
    expect(Object.keys(r.criteria).sort()).toEqual(["coherence", "grammar", "task", "vocabulary"]);
    expect(r.mistakes.length).toBeGreaterThanOrEqual(3);
    expect(r.upgrades.length).toBeGreaterThanOrEqual(3);
    expect(r.focus_next).toBeTruthy();
  });
});
