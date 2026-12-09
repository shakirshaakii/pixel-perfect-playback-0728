import { describe, expect, it } from "vitest";
import { siteTemplates } from "@/lib/site/catalogue";
import { templateConfig, visibleSections } from "@/lib/site/config";
import { samplePhotoUrl } from "@/lib/site/sample-content";

describe("website template foundation", () => {
  it("provides a complete serialisable config for every existing template in all four categories", () => {
    const configs = siteTemplates.map((t) => templateConfig(t));
    expect(configs).toHaveLength(48);
    expect(new Set(configs.map((c) => c.category)).size).toBe(4);
    for (const config of configs) {
      expect(JSON.parse(JSON.stringify(config))).toEqual(config);
      expect(config.sections.map((s) => s.type)).toEqual(expect.arrayContaining(["hero", "about", "services", "portfolio", "reviews", "process", "contact", "footer"]));
      expect(config.sections.at(-1)?.type).toBe("footer");
      expect(config.navigation.every((n) => config.pages.some((p) => p.id === n.pageId))).toBe(true);
    }
  });

  it("copies content, section order and design instead of sharing mutable template data", () => {
    const template = siteTemplates.find((t) => t.name === "Gilded Frame");
    if (!template) throw new Error("Missing Gilded Frame");
    const draft = templateConfig(template);
    draft.content.hero.heading = "Our new headline";
    draft.dna.hero = "split-left";
    draft.sections.splice(0, 1);
    const next = templateConfig(template);
    expect(next.content.hero.heading).toBe("Wedding stories, told honestly");
    expect(next.dna.hero).toBe("framed");
    expect(next.theme.colours.bg).toBe("#121110");
    expect(next.sections[0]?.type).toBe("hero");
  });

  it("renders only the selected page's sections and honours hidden sections", () => {
    const template = siteTemplates.find((t) => t.name === "Atelier");
    if (!template) throw new Error("Missing Atelier");
    const config = templateConfig(template);
    expect(visibleSections(config, "services").map((s) => s.type)).toEqual(["services", "process", "footer"]);
    const service = config.sections.find((s) => s.type === "services");
    if (!service) throw new Error("Missing services section");
    service.visible = false;
    expect(visibleSections(config, "services").map((s) => s.type)).toEqual(["process", "footer"]);
  });

  it("uses section anchors for One-Page templates instead of dead page destinations", () => {
    const template = siteTemplates.find((t) => t.name === "Single Frame");
    if (!template) throw new Error("Missing Single Frame");
    const config = templateConfig(template);
    expect(config.pages.map((p) => p.id)).toEqual(["home"]);
    expect(config.navigation.map((n) => n.sectionId)).toEqual(["about", "services", "portfolio", "contact"]);
  });

  it("uses existing project assets, not hotlinked photos or empty wedding slots", () => {
    for (const kind of ["couple", "ceremony", "reception", "details", "venue"] as const) {
      expect(samplePhotoUrl(kind, 0)).toMatch(/^\/__l5e\/assets-v1\//);
    }
    expect(samplePhotoUrl("couple", 0)).not.toBe(samplePhotoUrl("couple", 1));
  });
});