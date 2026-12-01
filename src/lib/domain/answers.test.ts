import { describe, expect, it } from "vitest";
import { GRAMMAR } from "@/content";
import { clozeFront, isCorrectAnswer, looksSame, normalizeAnswer } from "./answers";

describe("auto-marking", () => {
  it("normalizes case, apostrophes, spaces and trailing punctuation", () => {
    expect(normalizeAnswer("  She HAS been   working here.  ")).toBe("she has been working here");
    expect(normalizeAnswer("It’s fine!")).toBe("it's fine");
  });
  it("accepts the key and listed alternatives only", () => {
    expect(isCorrectAnswer("has worked", "has been working", ["has worked"])).toBe(true);
    expect(isCorrectAnswer("Has been working.", "has been working")).toBe(true);
    expect(isCorrectAnswer("worked", "has been working", ["has worked"])).toBe(false);
    expect(isCorrectAnswer("", "x")).toBe(false);
  });
  it("every grammar item's own answer marks as correct", () => {
    for (const u of GRAMMAR) for (const item of u.items) expect(isCorrectAnswer(item.answer, item.answer, item.accept), item.id).toBe(true);
  });
  it("no 'correct the error' item is already correct as written", () => {
    for (const u of GRAMMAR)
      for (const item of u.items.filter((i) => i.kind === "correct"))
        expect(isCorrectAnswer(item.prompt, item.answer, item.accept), item.id).toBe(false);
  });
  it("looksSame ignores punctuation", () => {
    expect(looksSame("I went to the market.", "i went to the market")).toBe(true);
    expect(looksSame("I went to market", "I went to the market")).toBe(false);
  });
  it("clozeFront", () => {
    expect(clozeFront("We need to ____ the issue.", "address an issue")).toEqual({ text: "We need to ____ the issue.", isCloze: true });
    expect(clozeFront(null, "address an issue").isCloze).toBe(false);
  });
});
