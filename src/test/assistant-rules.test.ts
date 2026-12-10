import { describe, expect, it } from "vitest";

import { HELP_ARTICLES } from "@/lib/assistant/articles";
import { askAssistant, matchArticles, shouldOfferEscalation, suggestionsFor } from "@/lib/assistant/assistant";
import { visibleSteps, TOURS } from "@/lib/assistant/tours";
import { HELP_KEYS, ROUTE_TUTORIALS, routeKeyFor, tutorialById, tutorialsForRoute, groupedTutorials, progressLabel, TUTORIALS } from "@/lib/tutorials.config";
import { launcherHiddenOn } from "@/components/assistant/AssistantLauncher";

describe("tutorials for this page", () => {
  it("maps routes, including album steps, to page keys", () => {
    expect(routeKeyFor("/workspace")).toBe("home");
    expect(routeKeyFor("/albums")).toBe("albums");
    expect(routeKeyFor("/workspace/event/e1/album/upload")).toBe("upload");
    expect(routeKeyFor("/workspace/event/e1/album", "?step=build")).toBe("build");
    expect(routeKeyFor("/workspace/event/e1/album/", "?step=experience")).toBe("experience");
    expect(routeKeyFor("/workspace/event/e1/album", "?step=publish")).toBe("publish");
    expect(routeKeyFor("/workspace/event/e1/invite/i1")).toBe("invitations");
    expect(routeKeyFor("/business/clients")).toBe("business");
    expect(routeKeyFor("/nowhere")).toBe("other");
  });
  it("every page shows 3 to 5 real tutorials", () => {
    for (const ids of Object.values(ROUTE_TUTORIALS)) {
      expect(ids.length).toBeGreaterThanOrEqual(3);
      expect(ids.length).toBeLessThanOrEqual(5);
      expect(ids.every((id) => tutorialById(id) !== null)).toBe(true);
    }
    expect(tutorialsForRoute("build").map((t) => t.id)).toContain("bd-cover");
  });
  it("inline ? icons point at existing tutorials", () => {
    for (const id of Object.values(HELP_KEYS)) expect(tutorialById(id)).not.toBeNull();
  });
  it("search filters all tutorials and progress counts watched ones", () => {
    expect(groupedTutorials("watermark").flatMap((g) => g.tutorials).map((t) => t.id)).toEqual(["bd-watermark"]);
    expect(progressLabel(new Set(["gs-tour", "bd-cover", "unknown"]))).toBe(`2 of ${TUTORIALS.length} watched`);
  });
});

describe("Ask", () => {
  it("answers from the matching help article", () => {
    expect(matchArticles("How do I change the cover?", "build")[0]?.id).toBe("cover");
    expect(matchArticles("How does face search work?", "build")[0]?.id).toBe("faces");
    expect(matchArticles("add a watermark", "home")[0]?.id).toBe("watermark");
    expect(matchArticles("turn on dark mode", "settings")[0]?.id).toBe("appearance");
  });
  it("every suggested question finds an article", () => {
    const paths = ["/workspace", "/albums", "/website", "/business", "/settings", "/analytics", "/invitations", "/studio"];
    for (const p of paths) for (const q of suggestionsFor(p)) expect(matchArticles(q, routeKeyFor(p)).length, q).toBeGreaterThan(0);
    for (const q of suggestionsFor("/workspace/event/e/album", "?step=build")) expect(matchArticles(q, "build").length, q).toBeGreaterThan(0);
  });
  it("links the tutorial and tool, and says so when nothing matches", async () => {
    const a = await askAssistant("How do I book a shoot?", { path: "/business" });
    expect(a.article?.id).toBe("calendar");
    expect(a.tutorial?.id).toBe("biz-booking");
    expect(a.toolPath).toBe("/business/calendar");
    const none = await askAssistant("zzqx", { path: "/workspace" });
    expect(none.noMatch).toBe(true);
  });
  it("offers the other routes after a No or two answers with no article", () => {
    expect(shouldOfferEscalation(0, 0)).toBe(false);
    expect(shouldOfferEscalation(0, 1)).toBe(false);
    expect(shouldOfferEscalation(0, 2)).toBe(true);
    expect(shouldOfferEscalation(1, 0)).toBe(true);
  });
  it("articles link only to tutorials that exist", () => {
    for (const a of HELP_ARTICLES) if (a.tutorialId) expect(tutorialById(a.tutorialId), a.id).not.toBeNull();
  });
});

describe("tours and launcher", () => {
  it("skips steps whose element is not on screen", () => {
    const shown = visibleSteps(TOURS["workspace"]!, (sel) => sel.includes("Help") || sel.includes("Notifications"));
    expect(shown.map((s) => s.step.title)).toEqual(["Notifications", "Help"]);
  });
  it("tutorials with tours point at real tours", () => {
    for (const t of TUTORIALS) if (t.tourId) expect(TOURS[t.tourId], t.id).toBeDefined();
  });
  it("hides on full-screen previews only", () => {
    expect(launcherHiddenOn("/website/w1/preview")).toBe(true);
    expect(launcherHiddenOn("/workspace")).toBe(false);
    expect(launcherHiddenOn("/website/w1/edit")).toBe(false);
  });
});
