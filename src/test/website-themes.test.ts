import { describe, expect, it } from "vitest";

import { siteTemplates } from "@/lib/site/catalogue";
import { sampleSiteContent } from "@/lib/site/sample-content";
import {
  activePalette, applyCustomAccent, applyPalette, contrast, customAccent, finishColourStep, needsColourStep,
  normaliseHex, originalColours, websiteThemes, MIN_CONTRAST,
} from "@/lib/site/themes";
import { autoWebsiteName, websiteConfig } from "@/lib/site/websites";

const template = siteTemplates.find((t) => t.name === "Atelier")!;
const fresh = () => websiteConfig(template, sampleSiteContent());

describe("automatic website names", () => {
  it("uses the studio name, else the template name, and numbers repeats", () => {
    expect(autoWebsiteName("Lumen Studio", template, [])).toBe("Lumen Studio website");
    expect(autoWebsiteName("", template, [])).toBe("Atelier website");
    expect(autoWebsiteName("Lumen", template, ["Lumen website"])).toBe("Lumen website 2");
    expect(autoWebsiteName("Lumen", template, ["Lumen website", "lumen website 2"])).toBe("Lumen website 3");
  });
});

describe("colour sets", () => {
  it("has the five sets with the owner's exact values", () => {
    expect(websiteThemes.map((t) => t.name)).toEqual(["Ivory & Champagne", "Minimal Black", "Warm Earth", "Sage & Cream", "Midnight & Gold"]);
    expect(websiteThemes[4]!.colours).toEqual({ bg: "#151515", surface: "#222222", ink: "#F7F2E8", soft: "#B9B0A2", accent: "#C7A66A" });
  });

  it("applies a set to the whole site and Original restores the template's colours", () => {
    const original = originalColours(template.id, fresh().theme.colours);
    const dark = applyPalette(fresh(), "midnight-gold", original);
    expect(dark.theme.colours.bg).toBe("#151515");
    expect(activePalette(dark)).toBe("midnight-gold");
    expect(dark.sections).toEqual(fresh().sections);
    const back = applyPalette(dark, "original", original);
    expect(back.theme.colours).toEqual(original);
    expect(activePalette(back)).toBe("original");
  });
});

describe("your colour", () => {
  it("reads HEX loosely and rejects anything else", () => {
    expect(normaliseHex("8a6a3e")).toBe("#8A6A3E");
    expect(normaliseHex("#abc")).toBe("#AABBCC");
    expect(normaliseHex("bronze")).toBeNull();
  });

  it("changes only the accent and keeps it readable at 4.5:1", () => {
    const base = websiteThemes[0]!.colours;
    const pale = customAccent(base, "#F5E6A8")!;
    expect(pale.adjusted).toBe(true);
    expect(contrast(pale.used, base.bg)).toBeGreaterThanOrEqual(MIN_CONTRAST);
    expect(contrast(pale.used, base.surface)).toBeGreaterThanOrEqual(MIN_CONTRAST);
    expect({ ...pale.colours, accent: base.accent }).toEqual(base);
    const strong = customAccent(base, "#5A3E1B")!;
    expect(strong.adjusted).toBe(false);
    expect(strong.used).toBe("#5A3E1B");
    expect(activePalette(applyCustomAccent(fresh(), "#5A3E1B"))).toBe("custom");
  });
});

describe("colour step", () => {
  it("shows once on new websites only", () => {
    const config = fresh();
    expect(needsColourStep(config)).toBe(true);
    expect(needsColourStep(finishColourStep(config))).toBe(false);
    const older = fresh();
    delete older.theme.colourStepDone;
    expect(needsColourStep(older)).toBe(false);
  });
});
