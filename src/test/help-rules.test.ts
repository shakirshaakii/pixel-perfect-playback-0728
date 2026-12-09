import { describe, expect, it } from "vitest";
import { chatDestination, helpFor, supportMailto } from "@/lib/help.config";
import { TUTORIAL_GROUPS } from "@/lib/tutorials.config";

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
    const all = TUTORIAL_GROUPS.flatMap((g) => g.tutorials);
    expect(all.every((t) => t.videoUrl === null && t.durationLabel === null)).toBe(true);
    expect(TUTORIAL_GROUPS.map((g) => g.title)).toEqual(["Getting Started", "Albums", "Invitations", "Live Share", "Websites", "Business Management"]);
  });
  it("each page gets one help entry", () => {
    expect(helpFor("/settings")?.title).toBe("Settings");
    expect(helpFor("/workspace")?.title).toBe("Home");
    expect(helpFor("/nowhere")).toBeNull();
  });
});
