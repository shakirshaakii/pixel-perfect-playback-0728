import { describe, expect, it } from "vitest";
import {
  createExperience,
  publishVersion,
  slideOrder,
  timeline,
  type StudioPhoto,
} from "@/lib/experience-model";
import {
  applyTemplate,
  createRedesign,
  effectiveExperience,
  eventBoundaries,
  isCustomised,
  migrateExperience,
  safeContact,
  secondsPerPhoto,
  setSection,
  audioEnvelope,
} from "@/lib/experience/model";
import { experienceTemplates } from "@/lib/experience/catalogue";
import { licensedTracks } from "@/lib/experience/tracks.config";
const ctx = { names: "Aisha & Rahul", date: "2026-12-07", events: ["Ceremony", "Reception"] };
const photos = (count: number): StudioPhoto[] =>
  Array.from({ length: count }, (_, i) => ({
    id: `p${i}`,
    url: "",
    event: i < Math.floor(count / 2) ? "Ceremony" : "Reception",
    quality: i % 100,
    moment: null,
    group: "couple",
    favourite: false,
  }));
const draft = (count = 20) => createRedesign(createExperience(photos(count), ctx));
describe("Experience redesign rules", () => {
  it("offers exactly 15 templates and the nine specified built recipes", () => {
    expect(experienceTemplates).toHaveLength(15);
    expect(experienceTemplates.filter((t) => t.built).map((t) => t.name)).toEqual([
      "Golden Reveal",
      "Luxury Editorial",
      "Cinematic Romance",
      "Ivory Elegance",
      "Modern Minimal",
      "Film Memories",
      "Floral Grace",
      "Black Tie",
      "Golden Frames",
    ]);
    expect(
      new Set(experienceTemplates.filter((t) => t.built).map((t) => t.intro.designId)).size,
    ).toBe(9);
  });
  it("applying each built template preserves project photos, events, names and dates", () => {
    const p = photos(20);
    const project = { ...ctx, photos: p };
    const before = JSON.stringify(project);
    for (const template of experienceTemplates.filter((t) => t.built)) {
      const result = applyTemplate(draft(), template.id);
      expect(result.templateId).toBe(template.id);
      expect(slideOrder(result, p)).toEqual(p.map((x) => x.id));
      expect(JSON.stringify(project)).toBe(before);
    }
  });
  it("a coming-soon recipe cannot be applied", () => {
    const c = draft();
    expect(applyTemplate(c, "royal-heritage")).toBe(c);
  });
  it("untouched drafts do not require confirmation and customised drafts do", () => {
    const c = draft();
    expect(isCustomised(c)).toBe(false);
    expect(isCustomised(applyTemplate(c, "luxury-editorial"))).toBe(false);
    expect(isCustomised(setSection(c, "intro", { position: "bottom" }))).toBe(true);
  });
  it("Golden Frames defaults to the portfolio showcase and Black Tie to a website card", () => {
    expect(effectiveExperience(applyTemplate(draft(), "golden-frames")).outro.fields).toContain("portfolio");
    expect(effectiveExperience(applyTemplate(draft(), "black-tie")).outro.fields).toContain("website");
  });
  it("keeps personalised wording and contact by default, and clears on replace everything", () => {
    const c = setSection(
      {
        ...draft(),
        displayText: { welcomeMessage: "مرحبا", namesText: "عائشة ورحيم", dateText: "Today" },
      },
      "outro",
      { website: "https://studio.example", phone: "+919876543210" },
    );
    const keep = applyTemplate(c, "black-tie");
    expect(keep.displayText).toEqual(c.displayText);
    expect(effectiveExperience(keep).outro.website).toBe("https://studio.example");
    const replace = applyTemplate(c, "black-tie", false);
    expect(replace.displayText).toEqual({ welcomeMessage: null, namesText: null, dateText: null });
    expect(replace.overrides.outro).toEqual({});
  });
  it("editing one section leaves all other section overrides unchanged", () => {
    const c = draft();
    const next = setSection(c, "slideshow", { transitionFamily: "parallax" });
    expect(next.overrides.intro).toBe(c.overrides.intro);
    expect(next.overrides.music).toBe(c.overrides.music);
    expect(next.overrides.outro).toBe(c.overrides.outro);
    expect(next.displayText).toBe(c.displayText);
    expect(next.overrides.slideshow.transitionFamily).toBe("parallax");
  });
  it("all eligible photos follow Builder order and exclude hidden and private", () => {
    const p = photos(20);
    const first = p[0];
    const second = p[1];
    if (!first || !second) throw new Error("fixture missing");
    first.hidden = true;
    second.private = true;
    expect(slideOrder(draft(), p)).toEqual(p.slice(2).map((x) => x.id));
  });
  it("20 photos use template seconds; 300 and 1,000 use the 2.5 second floor and remain all-photo by default", () => {
    for (const count of [20, 300, 1000]) {
      const c = draft(count);
      expect(slideOrder(c, photos(count))).toHaveLength(count);
      expect(secondsPerPhoto(c, count)).toBe(count === 20 ? 3.5 : 2.5);
      expect(timeline(c, count).total).toBe(count === 20 ? 88 : count * 2.5 + 18);
    }
  });
  it("shortens to about five minutes before reaching the floor", () => {
    expect(timeline(draft(100), 100).total).toBe(300);
    expect(secondsPerPhoto(draft(100), 100)).toBe(2.82);
  });
  it("highlights use favourites, otherwise evenly spaced including both ends", () => {
    const p = photos(1000);
    const c = setSection(draft(1000), "slideshow", { highlights: true });
    const order = slideOrder(c, p);
    expect(order).toHaveLength(112);
    expect(order[0]).toBe("p0");
    expect(order.at(-1)).toBe("p999");
    const photo = p[37];
    if (!photo) throw new Error("fixture missing");
    photo.favourite = true;
    expect(slideOrder(c, p)).toEqual(["p37"]);
  });
  it("event ticks sit at the actual boundaries for 20, 300 and 1,000 photos", () => {
    for (const n of [20, 300, 1000]) {
      const p = photos(n);
      const c = draft(n);
      const seconds = secondsPerPhoto(c, n);
      expect(eventBoundaries(slideOrder(c, p), p, 10, seconds)).toEqual([
        { event: "Ceremony", time: 10, index: 0 },
        { event: "Reception", time: 10 + Math.floor(n / 2) * seconds, index: Math.floor(n / 2) },
      ]);
    }
  });
  it("None removes only the corresponding timed section", () => {
    expect(timeline(setSection(draft(), "intro", { designId: "none" }), 20).opening).toBe(0);
    expect(timeline(setSection(draft(), "outro", { designId: "none" }), 20).outro).toBe(0);
    expect(timeline(draft(), 20)).toEqual({ opening: 10, slideshow: 70, outro: 8, total: 88 });
  });
  it("migration retains legacy fields without mutating published versions", () => {
    const legacy = createExperience(photos(20), ctx);
    legacy.opening.message = "Personal message";
    legacy.sound.voiceUrl = "dsfile:voice";
    legacy.outro.website = "https://studio.example";
    const snapshots = publishVersion([], legacy, new Date(0));
    const before = JSON.stringify(snapshots);
    const converted = migrateExperience(legacy, ctx);
    expect(converted.opening).toBe(legacy.opening);
    expect(converted.slideshow).toBe(legacy.slideshow);
    expect(effectiveExperience(converted).music.voiceUrl).toBe("dsfile:voice");
    expect(converted.displayText.welcomeMessage).toBe("Personal message");
    expect(JSON.stringify(snapshots)).toBe(before);
    expect(snapshots[0]?.config.version).toBeUndefined();
  });
  it("legacy publications retain their original selection and timing", () => {
    const legacy = createExperience(photos(20), ctx);
    legacy.slideshow.order = ["p10", "p1"];
    legacy.slideshow.paceId = "emotional";
    expect(slideOrder(legacy, photos(20))).toEqual(["p10", "p1"]);
    expect(timeline(legacy, 2)).toEqual({ opening: 10, slideshow: 11, outro: 8, total: 29 });
  });
  it("published V2 edits remain drafts until explicit publish", () => {
    const c = draft();
    const versions = publishVersion([], c, new Date(0));
    const changed = setSection(c, "intro", { designId: "floral" });
    expect(versions[0]?.config.overrides?.intro.designId).toBeUndefined();
    expect(
      publishVersion(versions, changed, new Date(1))[1]?.config.overrides?.intro.designId,
    ).toBe("floral");
  });
  it("never offers generated or unlicensed catalogue music", () => {
    expect(licensedTracks).toEqual([]);
    expect(
      effectiveExperience(migrateExperience(createExperience(photos(20), ctx), ctx)).music.trackId,
    ).toBe("");
  });
  it("validates contact protocols and creates WhatsApp and telephone links", () => {
    expect(safeContact("javascript:alert(1)", "website")).toBeNull();
    expect(safeContact("data:text/html,hello", "website")).toBeNull();
    expect(safeContact("+91 98765 43210", "whatsapp")).toBe("https://wa.me/919876543210");
    expect(safeContact("+91 98765 43210", "phone")).toBe("tel:+919876543210");
    expect(safeContact("@studio.name", "instagram")).toBe("https://www.instagram.com/studio.name/");
  });
  it("audio fades use timeline position when seeking", () => {
    expect(audioEnvelope(0, 100, true, true)).toBe(0);
    expect(audioEnvelope(1, 100, true, true)).toBe(0.5);
    expect(audioEnvelope(99, 100, true, true)).toBe(0.5);
    expect(audioEnvelope(100, 100, true, true)).toBe(0);
  });
});
