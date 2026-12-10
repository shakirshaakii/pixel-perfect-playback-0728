import { describe, expect, it } from "vitest";

import { siteTemplates } from "@/lib/site/catalogue";
import { visibleSections } from "@/lib/site/config";
import { sampleSiteContent } from "@/lib/site/sample-content";
import {
  addSection, commit, deleteSection, duplicateSection, historyOf, HISTORY_LIMIT, moveSection, moveSectionTo, pageSectionsOf,
  sectionContent, setSectionContent, setSectionVariant, websiteConfig,
} from "@/lib/site/websites";

const template = siteTemplates.find((t) => t.name === "Atelier")!;
const fresh = () => websiteConfig(template, sampleSiteContent());
const ids = (c: ReturnType<typeof fresh>) => pageSectionsOf(c, "home").map((s) => s.id);

describe("editing sections", () => {
  it("moves a section but keeps the opening first and the footer last", () => {
    const c = fresh();
    const before = ids(c);
    const second = before[1]!;
    const moved = moveSection(c, "home", second, 1);
    expect(ids(moved)[2]).toBe(second);
    expect(ids(moveSection(c, "home", second, -1))).toEqual(before);
    expect(ids(moveSectionTo(c, "home", second, 999)).at(-2)).toBe(second);
    expect(ids(moveSectionTo(c, "home", "hero", 3))).toEqual(before);
    expect(ids(moveSectionTo(c, "home", second, 999)).at(-1)).toBe("footer");
  });

  it("duplicates a section right after the original with its own words", () => {
    const c = fresh();
    const r = duplicateSection(c, "about");
    expect(r.id).toBe("about-2");
    const list = ids(r.config);
    expect(list[list.indexOf("about") + 1]).toBe("about-2");
    const edited = setSectionContent(r.config, "about-2", { bio: "Second words" });
    expect(sectionContent(edited, "about-2").bio).toBe("Second words");
    expect(sectionContent(edited, "about").bio).toBe(c.content.bio);
    expect(duplicateSection(c, "hero").id).toBeNull();
  });

  it("deletes a section from every page and the menu, never the opening or footer", () => {
    const c = fresh();
    const d = deleteSection(c, "about");
    expect(d.sections.some((s) => s.id === "about")).toBe(false);
    expect(d.pages.every((p) => !p.sections.includes("about"))).toBe(true);
    expect(d.navigation.some((n) => n.sectionId === "about")).toBe(false);
    expect(deleteSection(c, "hero")).toBe(c);
    expect(deleteSection(c, "footer")).toBe(c);
  });

  it("adds only supported sections, after the chosen one and before the footer", () => {
    const c = fresh();
    const r = addSection(c, "home", "philosophy", "footer");
    expect(r.id).not.toBeNull();
    const list = ids(r.config);
    expect(list.at(-1)).toBe("footer");
    expect(list.at(-2)).toBe(r.id);
    expect(visibleSections(r.config, "home").some((s) => s.id === r.id)).toBe(true);
    expect(addSection(c, "home", "reviews", "about").id).toBeNull();
  });

  it("accepts only layouts the renderer draws", () => {
    const c = fresh();
    expect(setSectionVariant(c, "contact", "centered").sections.find((s) => s.id === "contact")?.variant).toBe("centered");
    expect(setSectionVariant(c, "contact", "made-up")).toBe(c);
  });

  it("keeps at least 100 undo steps", () => {
    let h = historyOf(0);
    for (let i = 1; i <= 150; i++) h = commit(h, i);
    expect(HISTORY_LIMIT).toBeGreaterThanOrEqual(100);
    expect(h.past).toHaveLength(HISTORY_LIMIT);
  });
});
