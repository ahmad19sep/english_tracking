import { describe, expect, it } from "vitest";
import { ACCENT, GRAMMAR } from "@/content";
import { accentUnitForWeek, chooseGrammarUnit } from "./weekly-units";

describe("grammar unit of the week", () => {
  it("the most frequent mistake category of last week picks the unit", () => {
    expect(chooseGrammarUnit(GRAMMAR, { articles: 5, tense: 2 }, [], 3).id).toBe("gu-articles");
    expect(chooseGrammarUnit(GRAMMAR, { collocation: 4, articles: 1 }, [], 0).categories).toContain("collocation");
  });
  it("among matching units, the least recently studied wins", () => {
    // tense is covered by tense-aspect, conditionals and reported speech
    const first = chooseGrammarUnit(GRAMMAR, { tense: 3 }, [], 0);
    const second = chooseGrammarUnit(GRAMMAR, { tense: 3 }, [first.id], 0);
    expect(second.id).not.toBe(first.id);
    expect(second.categories).toContain("tense");
  });
  it("with no mistakes, goes in order and skips recent units", () => {
    expect(chooseGrammarUnit(GRAMMAR, {}, [], 0).order).toBe(1);
    expect(chooseGrammarUnit(GRAMMAR, {}, ["gu-articles"], 0).id).not.toBe("gu-articles");
  });
  it("sound of the week cycles through the accent units", () => {
    expect(accentUnitForWeek(ACCENT, 0).order).toBe(1);
    expect(accentUnitForWeek(ACCENT, 16).order).toBe(1);
    expect(accentUnitForWeek(ACCENT, 17).order).toBe(2);
  });
});
