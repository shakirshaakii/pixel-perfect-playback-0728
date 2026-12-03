import { describe, expect, it } from "vitest";
import {
  createExperience, hasUnpublishedChanges, openingFrame, publishVersion, selectPhotos, shouldAutoOpen, slideOrder, timeline, type StudioPhoto,
} from "@/lib/experience-model";
import { openingTemplates } from "@/lib/studio-presets";

const photos: StudioPhoto[] = Array.from({ length: 10 }, (_, i) => ({
  id: `p${i}`, url: "", event: i < 5 ? "Haldi" : "Reception", quality: 50 + i * 5, moment: i % 3 === 0 ? "vows" : null, group: i % 2 ? "family" : "couple", favourite: false,
}));
const ctx = { names: "Aisha & Rahul", date: "2026-02-14", events: ["Haldi", "Reception"] };

describe("experience rules", () => {
  it("every opening ends on the fully revealed cover before 10 seconds", () => {
    for (const t of openingTemplates) {
      for (const v of ["soft", "classic", "bold"] as const) {
        const f = openingFrame(t.id, 9.6, v);
        expect(f.coverOpacity).toBe(1);
        expect(f.coverScale).toBeCloseTo(1);
        expect(f.coverBlur).toBe(0);
        expect(f.coverClip).toEqual([0, 0, 0, 0]);
        expect(f.curtainOpen).toBe(1);
        expect(f.light).toBe(0);
        expect(f.monogram).toBe(0);
      }
    }
  });
  it("opening lasts exactly 10 seconds", () => {
    expect(timeline(createExperience(photos, ctx), 4).opening).toBe(10);
  });
  it("by-event selection keeps only chosen events", () => {
    const c = createExperience(photos, ctx);
    const ids = selectPhotos(photos, { ...c.slideshow, mode: "event", events: ["Reception"] });
    expect(ids).toEqual(["p5", "p6", "p7", "p8", "p9"]);
  });
  it("slideshow order drops deleted photos", () => {
    const c = createExperience(photos, ctx);
    c.slideshow.order = ["p1", "gone", "p2"];
    expect(slideOrder(c, photos)).toEqual(["p1", "p2"]);
  });
  it("published versions are immutable snapshots", () => {
    const c = createExperience(photos, ctx);
    const v = publishVersion([], c, new Date(0));
    c.opening.message = "changed";
    expect(v[0]?.config.opening.message).not.toBe("changed");
    expect(hasUnpublishedChanges(v, c)).toBe(true);
    expect(publishVersion(v, c, new Date(0))[1]?.version).toBe(2);
  });
  it("opening auto-opens only for the first visits", () => {
    expect(shouldAutoOpen(0, 1)).toBe(true);
    expect(shouldAutoOpen(1, 1)).toBe(false);
  });
});
