import { describe, expect, it } from "vitest";

import {
  activeFilterCount,
  emptyFilters,
  filterTemplates,
  filtersFromSearch,
  filtersToSearch,
  isBuilt,
  sortTemplates,
  templateById,
  templates,
  templatesFor,
  type TemplateFilters,
} from "@/lib/invitation/catalogue";
import {
  canPublish,
  countdown,
  duplicateEvent,
  fitText,
  formatInviteDate,
  formatInviteTime,
  newInvitation,
  publishChecklist,
  resetWording,
  resolveInvite,
  setWording,
  switchTemplate,
  videoTimeline,
} from "@/lib/invitation/model";
import { suggestWording } from "@/lib/invitation/wording";
import { emptyDetails } from "@/lib/workspace-model";

const f = (patch: Partial<TemplateFilters>): TemplateFilters => ({ ...emptyFilters, ...patch });
const names = (list: { name: string }[]) => list.map((t) => t.name);
const tpl = (id: string) => {
  const t = templateById(id);
  if (!t) throw new Error(`missing ${id}`);
  return t;
};
const studio = { name: "Lumen Studio", instagram: "", portfolio: "" };
const project = { partner1: "Aisha", partner2: "Fahad", date: "2026-12-20", details: { ...emptyDetails, venue: "Le Méridien, Kochi", functions: [] } };

describe("Template catalogue", () => {
  it("has exactly 30 website, 40 card and 20 video templates", () => {
    expect(templatesFor("website")).toHaveLength(30);
    expect(templatesFor("card")).toHaveLength(40);
    expect(templatesFor("video")).toHaveLength(20);
    expect(templates).toHaveLength(90);
  });

  it("prefixes ids by format and never repeats one", () => {
    const ids = templates.map((t) => t.id);
    expect(new Set(ids).size).toBe(90);
    for (const t of templates) expect(t.id.startsWith({ website: "web-", card: "card-", video: "video-" }[t.format])).toBe(true);
  });

  it("only built templates can be chosen; the first batch has 10", () => {
    expect(templates.filter(isBuilt)).toHaveLength(10);
    expect(isBuilt(tpl("card-noor"))).toBe(true);
    expect(isBuilt(tpl("card-velvet"))).toBe(false);
  });

  it("built templates differ in layout, not just colour", () => {
    const built = templates.filter(isBuilt);
    expect(new Set(built.map((t) => t.recipe.layout)).size).toBe(built.length);
  });
});

describe("Template search", () => {
  const search = (q: string, format = "card" as const) => names(filterTemplates(templatesFor(format), f({ q })));

  it("matches cultural style, colour and keywords", () => {
    expect(search("Nikah")).toEqual(expect.arrayContaining(["Noor", "Bismillah", "Nikah Gold", "Crescent", "Elegant Nikah"]));
    expect(search("Kerala wedding")).toContain("Kerala Heritage");
    expect(search("gold")).toContain("Royal Gold");
    expect(search("floral")).toContain("Rose Garden");
    expect(search("minimal")).toContain("Clean White");
  });

  it("finds designs that work without a couple photo", () => {
    const list = filterTemplates(templatesFor("card"), f({ q: "without couple photo" }));
    expect(list.length).toBeGreaterThan(0);
    expect(list.every((t) => t.photo !== "Couple photo required")).toBe(true);
  });

  it("finds cinematic openings", () => {
    expect(names(filterTemplates(templatesFor("website"), f({ q: "cinematic opening" })))).toEqual(expect.arrayContaining(["Noir Luxe", "Grand Reveal"]));
  });
});

describe("Template filters", () => {
  it("combines groups with AND and values within a group with OR", () => {
    const list = filterTemplates(templatesFor("card"), f({ style: ["Islamic"], colour: ["Black"] }));
    expect(names(list)).toEqual(["Crescent"]);
    const either = filterTemplates(templatesFor("card"), f({ culture: ["Muslim/Nikah", "Hindu"] }));
    expect(either.every((t) => t.cultures.includes("Muslim/Nikah") || t.cultures.includes("Hindu"))).toBe(true);
  });

  it("counts active filters", () => {
    expect(activeFilterCount(f({ style: ["Luxury", "Royal"], photo: ["Illustration"] }))).toBe(3);
  });

  it("shows an empty result rather than guessing", () => {
    expect(filterTemplates(templatesFor("video"), f({ q: "zzzz" }))).toEqual([]);
  });

  it("recommended puts ready templates first, then ones matching the wedding's tags", () => {
    const sorted = sortTemplates(templatesFor("card"), "recommended", ["Nikah"]);
    expect(sorted.slice(0, 5).every(isBuilt)).toBe(true);
    expect(sorted[0]?.name).toBe("Noor");
  });

  it("survives a round trip through the URL", () => {
    const filters = f({ q: "gold", style: ["Luxury", "Royal"], sort: "az" });
    expect(filtersFromSearch(filtersToSearch(filters))).toEqual(filters);
    expect(filtersFromSearch({ style: "Luxury,Nonsense" }).style).toEqual(["Luxury"]);
  });
});

describe("Dates, times and countdown", () => {
  it("writes the date in numbers or words with the weekday", () => {
    expect(formatInviteDate("2026-12-20", "numbers")).toBe("Sunday, 20 December 2026");
    expect(formatInviteDate("2026-12-20", "words")).toBe("Sunday, the twentieth of December, two thousand twenty-six");
    expect(formatInviteDate("2026-03-01", "words")).toBe("Sunday, the first of March, two thousand twenty-six");
  });

  it("writes the time in numbers or words", () => {
    expect(formatInviteTime("17:00", "numbers")).toBe("5:00 PM");
    expect(formatInviteTime("16:00", "words")).toBe("at four o'clock in the afternoon");
    expect(formatInviteTime("", "numbers")).toBe("");
  });

  it("never counts down below zero", () => {
    expect(countdown(1_000, 5_000)).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 0, past: true });
    expect(countdown(90_061_000, 0)).toEqual({ days: 1, hours: 1, minutes: 1, seconds: 1, past: false });
  });
});

describe("Shared details and wording", () => {
  it("fills names, date and venue from the wedding and uses template wording", () => {
    const t = tpl("card-royal-gold");
    const data = resolveInvite(project, newInvitation("p", t, "i", 0), t, studio, () => undefined);
    expect(data.text.partner1).toBe("Aisha");
    expect(data.text.venue).toBe("Le Méridien, Kochi");
    expect(data.text.intro).toBe("Together with their families");
    expect(data.text.monogram).toBe("AF");
  });

  it("uses sample names until the couple is named", () => {
    const t = tpl("card-clean-white");
    const data = resolveInvite({ ...project, partner1: "", partner2: "" }, newInvitation("p", t, "i", 0), t, studio, () => undefined);
    expect(data.sample).toBe(true);
    expect(data.text.partner1).toBe("Aisha");
  });

  it("a format's own wording wins over the shared details, and reset returns to them", () => {
    const t = tpl("card-royal-gold");
    const own = setWording(newInvitation("p", t, "i", 0), "venue", "The Lawn");
    expect(resolveInvite(project, own, t, studio, () => undefined).text.venue).toBe("The Lawn");
    expect(resolveInvite(project, resetWording(own, "venue"), t, studio, () => undefined).text.venue).toBe("Le Méridien, Kochi");
  });

  it("switching template keeps wording and reports lines the new one doesn't show", () => {
    const noor = tpl("card-noor");
    const clean = tpl("card-clean-white");
    const inv = setWording(newInvitation("p", noor, "i", 0), "blessing", "Bismillah");
    const { invitation, notShown } = switchTemplate(inv, clean, 1);
    expect(invitation.templateId).toBe(clean.id);
    expect(invitation.wording.blessing?.["en"]).toBe("Bismillah");
    expect(notShown).toEqual(["blessing"]);
    expect(clean.palettes).toContain(invitation.design.palette);
  });

  it("suggests phrases in English and never machine-translates", () => {
    expect(suggestWording("invite", "faith", "en")[0]).toBe("request the pleasure of your company at their Nikah");
    expect(suggestWording("invite", "classic", "ml")).toEqual([]);
  });

  it("duplicates an event right after the original", () => {
    const list = [{ id: "a", name: "Nikah", date: "", time: "", venue: "" }, { id: "b", name: "Walima", date: "", time: "", venue: "" }];
    expect(duplicateEvent(list, "a", "c").map((e) => e.name)).toEqual(["Nikah", "Nikah (copy)", "Walima"]);
  });
});

describe("Card text fitting", () => {
  it("keeps short text full size, shrinks long text, flags overflow below 60%", () => {
    expect(fitText("Aisha", 9)).toEqual({ scale: 1, overflow: false });
    expect(fitText("Muhammed Ali", 9).scale).toBeCloseTo(0.75);
    expect(fitText("Muhammed Abdul Rahman", 9)).toEqual({ scale: 0.6, overflow: true });
  });
});

describe("Video timeline", () => {
  it("repeats the events scene per event, up to four", () => {
    const { entries, duration } = videoTimeline(["opening", "names", "date", "events", "venue", "closing"], [], 6);
    expect(entries.filter((e) => e.id === "events")).toHaveLength(4);
    expect(duration).toBe(3.5 + 4.5 + 3.5 + 12 + 3.5 + 3.5);
  });

  it("skips events when there are none and scenes the photographer hid", () => {
    const { entries } = videoTimeline(["opening", "names", "events", "closing"], ["closing"], 0);
    expect(entries.map((e) => e.id)).toEqual(["opening", "names"]);
  });

  it("lands between 20 and 40 seconds for a typical wedding", () => {
    const { duration } = videoTimeline(["opening", "names", "date", "events", "venue", "closing"], [], 3);
    expect(duration).toBeGreaterThanOrEqual(20);
    expect(duration).toBeLessThanOrEqual(40);
  });
});

describe("Publish checklist", () => {
  it("requires names, date and venue; optional gaps never block", () => {
    const t = tpl("web-ivory-elegance");
    const inv = newInvitation("p", t, "i", 0);
    expect(canPublish(publishChecklist(project, inv, t))).toBe(true);
    expect(canPublish(publishChecklist({ ...project, details: { ...project.details, venue: "" } }, inv, t))).toBe(false);
  });
});
