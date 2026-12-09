import { describe, expect, it } from "vitest";

import { siteTemplates } from "@/lib/site/catalogue";
import { sampleSiteContent } from "@/lib/site/sample-content";
import {
  commit, copyName, historyOf, isUntouched, redo, reusableDraft, REUSE_DRAFT_MS, suggestedWebsiteName,
  toggleSection, undo, websiteConfig, type Website,
} from "@/lib/site/websites";

const template = siteTemplates.find((t) => t.name === "Atelier")!;
const at = (ms: number) => new Date(ms).toISOString();
function site(over: Partial<Website> = {}): Website {
  return { id: "w1", name: "Lumen", templateId: template.id, category: template.category, config: websiteConfig(template, sampleSiteContent()), customAccent: null, status: "draft", slug: null, publishedAt: null, createdAt: at(1_000_000), updatedAt: at(1_000_000), ...over };
}

describe("creating websites", () => {
  it("prefills the name from the studio profile, else from the template", () => {
    expect(suggestedWebsiteName("  Lumen  Studio ", template)).toBe("Lumen Studio");
    expect(suggestedWebsiteName("", template)).toBe("Atelier website");
  });

  it("reuses an untouched draft from the same template made within the last minute", () => {
    const fresh = site();
    expect(reusableDraft([fresh], template.id, 1_000_000 + 30_000)?.id).toBe("w1");
    expect(reusableDraft([fresh], template.id, 1_000_000 + REUSE_DRAFT_MS)).toBeNull();
    expect(reusableDraft([fresh], "other-template", 1_000_000 + 1000)).toBeNull();
    expect(reusableDraft([site({ updatedAt: at(1_000_500) })], template.id, 1_000_000 + 1000)).toBeNull();
    expect(isUntouched(site({ status: "published" }))).toBe(false);
  });

  it("copies the template, so editing a website never changes the template or another website", () => {
    const a = websiteConfig(template, sampleSiteContent());
    a.content.hero.heading = "Changed";
    expect(websiteConfig(template, sampleSiteContent()).content.hero.heading).not.toBe("Changed");
  });

  it("names duplicates without clashing", () => {
    expect(copyName("Lumen", ["Lumen"])).toBe("Lumen (copy)");
    expect(copyName("Lumen", ["Lumen", "Lumen (copy)"])).toBe("Lumen (copy 2)");
  });
});

describe("editing websites", () => {
  it("undoes and redoes edits in order", () => {
    let h = historyOf(1);
    h = commit(h, 2);
    h = commit(h, 3);
    h = undo(h);
    expect(h.present).toBe(2);
    h = redo(h);
    expect(h.present).toBe(3);
    h = commit(undo(h), 9);
    expect(h.future).toEqual([]);
  });

  it("hides and shows sections, but never the opening or footer", () => {
    const config = site().config;
    expect(toggleSection(config, "about", false).sections.find((s) => s.id === "about")?.visible).toBe(false);
    expect(toggleSection(config, "hero", false).sections.find((s) => s.id === "hero")?.visible).toBe(true);
    expect(toggleSection(config, "footer", false).sections.find((s) => s.id === "footer")?.visible).toBe(true);
  });
});
