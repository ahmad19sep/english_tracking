import { describe, expect, it } from "vitest";
import { safeNext } from "./safe-next";

describe("safeNext: no open redirects", () => {
  it("keeps same-origin paths", () => {
    expect(safeNext("/today")).toBe("/today");
    expect(safeNext("/task/abc?x=1#y")).toBe("/task/abc?x=1#y");
    expect(safeNext("/auth/update-password")).toBe("/auth/update-password");
  });
  it("rejects everything that a browser could resolve off-site", () => {
    for (const bad of [
      "//evil.example",
      "/\\evil.example",
      "/\\/evil.example",
      "/\t/evil.example",
      "/\n/evil.example",
      "/\r\n//evil.example",
      "https://evil.example",
      "javascript:alert(1)",
      "evil.example",
      "",
      null,
      undefined,
      42,
    ]) {
      expect(safeNext(bad), JSON.stringify(bad)).toBe("/today");
    }
  });
  it("an encoded backslash stays a harmless literal path on this site", () => {
    const r = safeNext("/%5Cevil.example");
    expect(new URL(r, "https://ascend.example").origin).toBe("https://ascend.example");
  });
  it("uses the given fallback", () => {
    expect(safeNext("//x", "/onboarding")).toBe("/onboarding");
  });
});
