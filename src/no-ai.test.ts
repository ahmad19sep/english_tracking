import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/** Product rule 1: no AI inside the app. No AI packages, no AI API calls, no AI keys. */
const AI_PACKAGES = /^(openai|@anthropic-ai\/.*|ai|@ai-sdk\/.*|@google\/generative-ai|@google\/genai|cohere-ai|@mistralai\/.*|langchain|@langchain\/.*|replicate|groq-sdk|together-ai|@huggingface\/.*|ollama|assemblyai|@deepgram\/.*|elevenlabs)$/;
const AI_ENDPOINTS = /api\.openai\.com|api\.anthropic\.com|generativelanguage\.googleapis\.com|api\.cohere|api\.mistral\.ai|api\.groq\.com|api-inference\.huggingface|api\.deepgram\.com|api\.assemblyai/;
const AI_KEYS = /OPENAI_API_KEY|ANTHROPIC_API_KEY|GEMINI_API_KEY|GOOGLE_API_KEY|COHERE_API_KEY|MISTRAL_API_KEY|GROQ_API_KEY/;

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : /\.(ts|tsx|js|mjs)$/.test(f) ? [p] : [];
  });
}

describe("no AI inside the app", () => {
  it("package.json has no AI package", () => {
    const pkg = JSON.parse(readFileSync("package.json", "utf8"));
    const deps = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
    expect(deps.filter((d) => AI_PACKAGES.test(d))).toEqual([]);
  });
  it("the app's code calls no AI endpoint and reads no AI key", () => {
    const offenders = [...files("src"), ...files("content"), ...files("public")].filter((f) => {
      if (f.endsWith("no-ai.test.ts")) return false;
      const s = readFileSync(f, "utf8");
      return AI_ENDPOINTS.test(s) || AI_KEYS.test(s);
    });
    expect(offenders).toEqual([]);
  });
  it("the only AI sites are links the learner opens in a new tab", () => {
    const s = readFileSync("src/lib/prompts.ts", "utf8");
    expect(s).toContain('url: "https://chatgpt.com/"');
    expect(s).toContain('url: "https://claude.ai/new"');
    const env = readFileSync(".env.example", "utf8");
    expect(env).not.toMatch(AI_KEYS);
  });
});
