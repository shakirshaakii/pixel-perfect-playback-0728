import { describe, expect, it } from "vitest";

import { emptyDraft, validateStep } from "@/lib/album-model";
import {
  HISTORY_LIMIT,
  createBuildState,
  isBuildReady,
  mergePeople,
  movePhotosToEvent,
  pushHistory,
  reorderPhotos,
  undoHistory,
} from "@/lib/build-model";

const photos = Array.from({ length: 9 }, (_, index) => ({ id: `p${index}`, name: `p${index}.jpg`, url: `u${index}` }));

describe("Build rules", () => {
  it("is ready by default: first photo as cover and the Ivory template", () => {
    const state = createBuildState({ photos, events: ["Wedding"], title: "Aisha & Rahul" });
    expect(state.cover.photoId).toBe("p0");
    expect(state.templateId).toBe("ivory");
    expect(state.typography.lockupId).toBe("en-1");
    expect(isBuildReady(state)).toBe(true);
    expect(validateStep(2, { ...emptyDraft, build: state })).toBeNull();
  });

  it("is not ready without a cover", () => {
    const state = createBuildState({ photos, events: ["Wedding"], title: "" });
    expect(isBuildReady({ ...state, cover: { ...state.cover, photoId: "" } })).toBe(false);
    expect(validateStep(2, emptyDraft)?.field).toBe("build");
  });

  it("puts emotional moments first: first kiss, rings, vows, tears, laughter", () => {
    const state = createBuildState({ photos, events: ["Wedding"], title: "" });
    const order = reorderPhotos(state.photos, "emotional", null).map((photo) => photo.moment).filter(Boolean);
    expect(order).toEqual(["first kiss", "rings", "vows", "tears", "laughter"]);
  });

  it("reorders only the chosen event and leaves other events in place", () => {
    const state = createBuildState({ photos, events: ["Haldi", "Reception"], title: "" });
    const result = reorderPhotos(state.photos, "quality", "Haldi");
    result.forEach((photo, index) => expect(photo.event).toBe(state.photos[index]!.event));
    const reception = (list: typeof result) => list.filter((photo) => photo.event === "Reception").map((photo) => photo.id);
    expect(reception(result)).toEqual(reception(state.photos));
  });

  it("moves a whole selection to another event", () => {
    const state = createBuildState({ photos, events: ["Haldi", "Reception"], title: "" });
    const moved = movePhotosToEvent(state.photos, ["p0", "p2"], "Reception");
    expect(moved.filter((photo) => ["p0", "p2"].includes(photo.id)).every((photo) => photo.event === "Reception")).toBe(true);
  });

  it("merges people into the first one picked", () => {
    const state = createBuildState({ photos, events: ["Wedding"], title: "" });
    const [a, b] = state.people;
    const merged = mergePeople(state.people, [a!.id, b!.id]);
    expect(merged).toHaveLength(state.people.length - 1);
    expect(merged.find((person) => person.id === a!.id)!.faces).toHaveLength(a!.faces.length + b!.faces.length);
  });

  it("keeps at most 50 undo steps", () => {
    let history = { past: [] as number[], future: [] as number[] };
    for (let value = 0; value < 70; value += 1) history = pushHistory(history, value, false);
    expect(history.past).toHaveLength(HISTORY_LIMIT);
    expect(undoHistory(history, 70)?.value).toBe(69);
  });
});
