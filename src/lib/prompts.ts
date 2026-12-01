import { PROMPT_TEMPLATES, type PromptKind } from "../../content/prompts";
import { fillTemplate } from "@/lib/domain/text";

export type Provider = "chatgpt" | "claude";

export const PROVIDERS: Record<Provider, { name: string; url: string }> = {
  chatgpt: { name: "ChatGPT", url: "https://chatgpt.com/" },
  claude: { name: "Claude", url: "https://claude.ai/new" },
};

/** Both sites accept an unofficial ?q= prefill. Use it only for short prompts; the clipboard always works. */
export function providerUrl(provider: Provider, prompt: string): string {
  const base = PROVIDERS[provider].url;
  const encoded = encodeURIComponent(prompt);
  return encoded.length < 1500 ? `${base}?q=${encoded}` : base;
}

export function buildPrompt(kind: PromptKind, vars: Record<string, string | number | null | undefined>): string {
  return fillTemplate(PROMPT_TEMPLATES[kind], { variant: "American", ...vars });
}

export function templateFor(kind: PromptKind): string {
  return PROMPT_TEMPLATES[kind];
}
