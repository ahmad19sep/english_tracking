/**
 * The only way a `?next=` value becomes a redirect target. Accepts same-origin paths only.
 * Rejects protocol-relative URLs ("//x"), backslashes ("/\\x" is resolved off-site by browsers)
 * and control characters (tabs and newlines are stripped by URL parsers). Returns the
 * re-serialized path, never the raw input.
 */
export function safeNext(value: unknown, fallback = "/today"): string {
  const n = typeof value === "string" ? value : "";
  if (!n.startsWith("/") || n.startsWith("//") || /[\\\u0000-\u001f\u007f]/.test(n)) return fallback;
  try {
    const u = new URL(n, "http://same.invalid");
    if (u.origin !== "http://same.invalid") return fallback;
    return u.pathname + u.search + u.hash;
  } catch {
    return fallback;
  }
}
