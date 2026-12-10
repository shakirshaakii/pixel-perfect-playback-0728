import { describe, expect, it } from "vitest";
import { chatDestination, helpFor, supportMailto } from "@/lib/help.config";
import { TUTORIALS, TUTORIAL_SECTIONS } from "@/lib/tutorials.config";

describe("help & support", () => {
  it("chat routes to Contact Support without a provider", () => {
    expect(chatDestination(null)).toEqual({ kind: "support" });
    expect(chatDestination("https://chat.example")).toEqual({ kind: "external", url: "https://chat.example" });
  });
  it("support forms are not connected without an address", () => {
    expect(supportMailto(null, "problem", { name: "", email: "", message: "x" })).toBeNull();
    expect(supportMailto("s@x.com", "problem", { name: "A", email: "a@b.c", message: "x" })).toMatch(/^mailto:s@x\.com\?subject=Problem%20report/);
  });
  it("never invents tutorial videos", () => {
    // No video is recorded yet, so no duration or chapter time may be shown.
    expect(TUTORIALS.every((t) => t.videoUrl === null && t.durationSec === null && t.chapters.every((c) => c.at === null))).toBe(true);
    expect(TUTORIALS.every((t) => TUTORIAL_SECTIONS.some((s) => s.id === t.section))).toBe(true);
  });
  it("each page gets one help entry", () => {
    expect(helpFor("/settings")?.title).toBe("Settings");
    expect(helpFor("/workspace")?.title).toBe("Home");
    expect(helpFor("/nowhere")).toBeNull();
  });
});
