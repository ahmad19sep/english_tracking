import { describe, expect, it } from "vitest";
import type { ClientPhrase, VocabItem } from "@/content/schemas";
import { buildWordCatalog, filterWordCatalog, wordCatalogFacets } from "./word-catalog";

const vocab = [
  {
    id: "follow-through",
    category: "client",
    stage: 2,
    phrase: "follow through",
    pos: "phrasal verb",
    meaning: "to finish something you promised to do",
    ipa: "/ˈfɑloʊ θru/",
    collocations: ["follow through on a promise", "follow through quickly", "fail to follow through"],
    examples: ["I will follow through by Friday.", "She followed through on the plan."],
    cloze: "Please ____ on the action items.",
    clozeAnswer: "follow through",
    register: "business",
    commonMistake: "Do not omit 'through.'",
    tags: ["projects", "reliability"],
  },
  {
    id: "counterargument",
    category: "academic",
    stage: 3,
    phrase: "counterargument",
    pos: "noun",
    meaning: "an argument against another argument",
    ipa: "/ˈkaʊntərˌɑrɡjəmənt/",
    collocations: ["address a counterargument", "strong counterargument", "present a counterargument"],
    examples: ["The essay addresses a counterargument.", "Her counterargument was convincing."],
    cloze: "A strong essay addresses a ____.",
    clozeAnswer: "counterargument",
    register: "academic",
    commonMistake: "Use one word, not 'counter argument.'",
    tags: ["essays", "argument"],
  },
] satisfies VocabItem[];

const phrases = [
  {
    id: "client-circle-back",
    situation: "closing-and-following-up",
    phrase: "Let me circle back tomorrow.",
    tone: "warm",
    example: "Let me circle back tomorrow after I speak with the design team.",
  },
] satisfies ClientPhrase[];

describe("word catalog", () => {
  it("normalizes both content types and sorts phrases alphabetically", () => {
    const entries = buildWordCatalog(vocab, phrases);

    expect(entries.map((entry) => entry.phrase)).toEqual([
      "counterargument",
      "follow through",
      "Let me circle back tomorrow.",
    ]);
    expect(entries[2]).toMatchObject({
      kind: "client_phrase",
      category: "client",
      stage: null,
      register: null,
      tags: ["closing-and-following-up"],
    });
  });

  it("searches useful fields case-insensitively and trims the query", () => {
    const entries = buildWordCatalog(vocab, phrases);

    expect(filterWordCatalog(entries, { query: "  DESIGN TEAM " }).map((entry) => entry.id)).toEqual([
      "client-circle-back",
    ]);
    expect(filterWordCatalog(entries, { query: "PROMISED TO DO" }).map((entry) => entry.id)).toEqual([
      "follow-through",
    ]);
    expect(filterWordCatalog(entries, { query: "strong counterargument" }).map((entry) => entry.id)).toEqual([
      "counterargument",
    ]);
  });

  it("combines category, stage, tag, and register filters with AND semantics", () => {
    const entries = buildWordCatalog(vocab, phrases);

    expect(
      filterWordCatalog(entries, {
        category: "client",
        stage: 2,
        tag: " PROJECTS ",
        register: "business",
      }).map((entry) => entry.id),
    ).toEqual(["follow-through"]);
  });

  it("uses a client phrase situation as its tag and excludes unstaged items from stage filters", () => {
    const entries = buildWordCatalog(vocab, phrases);

    expect(filterWordCatalog(entries, { category: "client", tag: "closing-and-following-up" }).map((entry) => entry.id)).toEqual([
      "client-circle-back",
    ]);
    expect(filterWordCatalog(entries, { category: "client", stage: 2 }).map((entry) => entry.id)).toEqual([
      "follow-through",
    ]);
    expect(filterWordCatalog(entries, { category: "client", register: "business" }).map((entry) => entry.id)).toEqual([
      "follow-through",
    ]);
  });

  it("returns deterministic facet values with combined client counts", () => {
    const facets = wordCatalogFacets(buildWordCatalog(vocab, phrases));

    expect(facets.categories).toEqual([
      { value: "academic", count: 1 },
      { value: "client", count: 2 },
    ]);
    expect(facets.stages).toEqual([
      { value: 2, count: 1 },
      { value: 3, count: 1 },
    ]);
    expect(facets.registers).toEqual([
      { value: "academic", count: 1 },
      { value: "business", count: 1 },
    ]);
    expect(facets.tags.map((tag) => tag.value)).toEqual([
      "argument",
      "closing-and-following-up",
      "essays",
      "projects",
      "reliability",
    ]);
  });
});
