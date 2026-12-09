import { describe, expect, it } from "vitest";

import {
  comboKey,
  emptySiteFilters,
  filterSiteTemplates,
  siteCategories,
  siteFiltersFromSearch,
  siteFiltersToSearch,
  siteTemplates,
  sortSiteTemplates,
  structureKey,
  templatesInCategory,
  type SiteFilters,
} from "@/lib/site/catalogue";
import { galleryVariants, heroVariants, navVariants, sitePalettes, siteTypePairs } from "@/lib/site/dna";

const names = {
  business: ["Atelier", "Maison Lumière", "The Studio House", "Gilded Frame", "Heritage Studio", "Cinema House", "Aperture & Vow", "Classic Portrait Co.", "Modern Collective", "Editorial Studio", "Destination Atelier", "Minimal Studio", "Royal Lens", "Evergreen Studio"],
  portfolio: ["Gallery Noir", "Fullscreen Story", "Masonry Light", "Horizontal Reel", "Editorial Grid", "Cinematic Frames", "Quiet Grid", "Wedding Journal", "Stacked Stories", "Contact Sheet", "Split Showcase", "Slow Scroll", "Polaroid Wall", "Panorama"],
  "one-page": ["Single Frame", "The Scroll", "Pocket Studio", "Ivory One", "Dark Reel", "Soft Focus", "Bold Type", "Golden Hour", "Snapshot", "Clean Slate"],
  brand: ["The Photographer", "Behind the Lens", "Signature", "My Story", "Portrait of a Photographer", "Lens & Soul", "The Journey", "Crafted by Hand", "Light Chaser", "Quiet Eye"],
} as const;
const prefix = { business: "biz-", portfolio: "port-", "one-page": "one-", brand: "brand-" } as const;
const f = (over: Partial<SiteFilters>): SiteFilters => ({ ...emptySiteFilters, ...over });

describe("website catalogue", () => {
  it("has exactly the 48 named templates in four categories (14/14/10/10)", () => {
    expect(siteTemplates).toHaveLength(48);
    for (const c of siteCategories) expect(templatesInCategory(c.id).map((t) => t.name)).toEqual(names[c.id]);
  });

  it("prefixes ids by category and keeps them unique", () => {
    for (const t of siteTemplates) expect(t.id.startsWith(prefix[t.category])).toBe(true);
    expect(new Set(siteTemplates.map((t) => t.id)).size).toBe(48);
  });

  it("never repeats hero + navigation + gallery within a category", () => {
    for (const c of siteCategories) {
      const keys = templatesInCategory(c.id).map(comboKey);
      expect(new Set(keys).size).toBe(keys.length);
    }
  });

  it("never makes a template by only changing colours or fonts", () => {
    const keys = siteTemplates.map(structureKey);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("uses every reusable variant: 12 heroes, 8 navigations, 10 galleries", () => {
    expect(heroVariants).toHaveLength(12);
    expect(navVariants).toHaveLength(8);
    expect(galleryVariants).toHaveLength(10);
    expect(new Set(siteTemplates.map((t) => t.dna.hero)).size).toBe(12);
    expect(new Set(siteTemplates.map((t) => t.dna.nav)).size).toBe(8);
    expect(new Set(siteTemplates.map((t) => t.dna.gallery)).size).toBe(10);
  });

  it("only refers to palettes and type pairings that exist", () => {
    for (const t of siteTemplates) {
      expect(sitePalettes.some((p) => p.id === t.dna.palette)).toBe(true);
      expect(siteTypePairs.some((p) => p.id === t.dna.type)).toBe(true);
    }
  });

  it("keeps each category's own structure", () => {
    for (const t of templatesInCategory("business")) expect(t.pages).toEqual(["Home", "About", "Services", "Portfolio", "Contact"]);
    for (const t of templatesInCategory("brand")) expect(t.sections).toEqual(expect.arrayContaining(["about", "journey", "philosophy", "portfolio", "awards"]));
    for (const t of siteTemplates) {
      expect(t.sections[0]).toBe("hero");
      expect(t.sections.at(-1)).toBe("contact");
      for (const s of t.sections) expect(t.supported).toContain(s);
    }
    expect(templatesInCategory("one-page").some((t) => t.dna.nav === "sidebar")).toBe(false);
  });

  it("lists only built templates, so every displayed template can be used", () => {
    for (const cat of ["business", "portfolio", "one-page", "brand"] as const) expect(templatesInCategory(cat).every((t) => t.built)).toBe(true);
  });
});

describe("website library search and filters", () => {
  it("searches name, style, hero type, gallery type and colour", () => {
    expect(filterSiteTemplates(siteTemplates, f({ q: "maison" })).map((t) => t.name)).toEqual(["Maison Lumière"]);
    expect(filterSiteTemplates(siteTemplates, f({ q: "polaroid" })).map((t) => t.name).sort()).toEqual(["Heritage Studio", "Polaroid Wall", "Snapshot", "Crafted by Hand"].sort());
    expect(filterSiteTemplates(siteTemplates, f({ q: "video" })).every((t) => ["video", "letterbox"].includes(t.dna.hero))).toBe(true);
    expect(filterSiteTemplates(siteTemplates, f({ q: "dark cinematic" })).length).toBeGreaterThan(0);
  });

  it("combines filters: any value within a group, every group must match", () => {
    const dark = filterSiteTemplates(siteTemplates, f({ colour: ["Dark"] }));
    expect(dark.every((t) => t.colour === "Dark")).toBe(true);
    const both = filterSiteTemplates(siteTemplates, f({ colour: ["Dark"], hero: ["Video"] }));
    expect(both.every((t) => t.colour === "Dark" && ["video", "letterbox"].includes(t.dna.hero))).toBe(true);
    const either = filterSiteTemplates(siteTemplates, f({ gallery: ["Masonry", "Grid"] }));
    expect(either.length).toBeGreaterThan(filterSiteTemplates(siteTemplates, f({ gallery: ["Masonry"] })).length);
  });

  it("sorts A–Z and newest", () => {
    const az = sortSiteTemplates(templatesInCategory("business"), "az").map((t) => t.name);
    expect(az).toEqual([...az].sort((a, b) => a.localeCompare(b)));
    const newest = sortSiteTemplates(siteTemplates, "newest");
    expect(newest[0]!.added).toBeGreaterThan(newest.at(-1)!.added);
  });

  it("round-trips filters through the URL and drops unknown values", () => {
    const filters = f({ q: "gold", style: ["Luxury"], hero: ["Split"], colour: ["Warm"], sort: "az" });
    expect(siteFiltersFromSearch(siteFiltersToSearch(filters))).toEqual(filters);
    expect(siteFiltersFromSearch({ style: "Luxury,Nope", sort: "weird" })).toEqual(f({ style: ["Luxury"] }));
  });
});
