import { describe, expect, it } from "vitest";
import { directionOf, LANGUAGES } from "@/lib/i18n";
import { LEGAL_PAGES, privacyRequestLink } from "@/lib/legal.config";
import { normalizePreferences, resolveTheme } from "@/lib/preferences";

describe("settings rules", () => {
  it("offers only languages with a translation file", () => {
    expect(LANGUAGES.map((l) => l.code)).toEqual(["en"]);
    expect(normalizePreferences({ language: "ar" }, ["en"]).language).toBe("en");
  });
  it("Arabic and Urdu lay out right to left", () => {
    expect(directionOf("ar")).toBe("rtl");
    expect(directionOf("ur")).toBe("rtl");
    expect(directionOf("en")).toBe("ltr");
  });
  it("System theme follows the device", () => {
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("light", true)).toBe("light");
    expect(normalizePreferences({ theme: "neon" as never }, ["en"]).theme).toBe("system");
  });
  it("legal pages hold no invented text", () => {
    expect(LEGAL_PAGES).toHaveLength(5);
    expect(LEGAL_PAGES.every((p) => p.body === null)).toBe(true);
  });
  it("privacy requests are not connected without an address", () => {
    expect(privacyRequestLink(null, { type: "Delete my data", name: "", email: "a@b.c", details: "" })).toBeNull();
    expect(privacyRequestLink("p@x.com", { type: "Delete my data", name: "A", email: "a@b.c", details: "" })).toMatch(/^mailto:p@x\.com\?subject=Privacy%20request/);
  });
});
