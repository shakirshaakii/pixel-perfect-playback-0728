import { describe, expect, it } from "vitest";

import * as Q from "@/lib/upload-queue";
import { samplePhotos } from "@/lib/album-model";
import { decodeFileUrls, encodeFileUrls } from "@/lib/repos/demo/local-store";
import { isFlakyDemoFile } from "@/lib/repos/demo/uploads";
import {
  albumDraftFromProject,
  archiveProject,
  canCreateEvent,
  changeWeddingDate,
  duplicateProject,
  filterProjects,
  greeting,
  newEventProject,
  recentWorks,
  restoreProject,
  sampleProjects,
  searchWorkspace,
  sortProjects,
  type Project,
} from "@/lib/workspace-model";

const NOW = 1_800_000_000_000;
const none = { q: "", category: "", status: "", tag: "" };

describe("Home", () => {
  it("greets by time of day", () => {
    expect(greeting(8)).toBe("Good morning");
    expect(greeting(14)).toBe("Good afternoon");
    expect(greeting(20)).toBe("Good evening");
    expect(greeting(2)).toBe("Good evening");
  });
  it("Recent Works shows at most 4, newest edit first, never archived", () => {
    const list = recentWorks([...sampleProjects(NOW), ...sampleProjects(NOW).map((p) => ({ ...p, id: `${p.id}-2` }))]);
    expect(list.length).toBe(4);
    expect(list.every((p) => p.status !== "Archived")).toBe(true);
    expect(list[0]!.updatedAt).toBeGreaterThanOrEqual(list[1]!.updatedAt);
  });
});

describe("Project Library", () => {
  const projects = sampleProjects(NOW);
  it("hides archived projects unless filtered by Archived", () => {
    expect(filterProjects(projects, none).some((p) => p.status === "Archived")).toBe(false);
    expect(filterProjects(projects, { ...none, status: "Archived" }).map((p) => p.id)).toEqual(["nila-arun"]);
  });
  it("filters by category, tag and search text", () => {
    expect(filterProjects(projects, { ...none, category: "Engagement" }).map((p) => p.id)).toEqual(["meera-dev"]);
    expect(filterProjects(projects, { ...none, tag: "Kerala" }).length).toBe(3);
    expect(filterProjects(projects, { ...none, q: "aisha" }).map((p) => p.id)).toEqual(["aisha-fahad"]);
  });
  it("sorts A–Z by couple name", () => {
    expect(sortProjects(filterProjects(projects, none), "az").map((p) => p.partner1)).toEqual(["Aisha", "Hana", "Meera", "Riya", "Sara"]);
  });
  it("archive then restore returns the previous status", () => {
    const published = projects.find((p) => p.status === "Published")!;
    const archived = archiveProject(published, NOW);
    expect(archived.status).toBe("Archived");
    expect(restoreProject(archived, NOW).status).toBe("Published");
  });
  it("a duplicate is never published and has no published versions", () => {
    const p: Project = { ...projects.find((x) => x.status === "Published")!, album: null };
    const copy = duplicateProject(p, "copy", NOW);
    expect(copy.status).not.toBe("Published");
    expect(copy.id).toBe("copy");
  });
});

describe("Global search", () => {
  it("groups couples, events and files", () => {
    const hits = searchWorkspace("nikah", sampleProjects(NOW), []);
    expect(hits.some((h) => h.group === "Events" && h.projectId === "aisha-fahad")).toBe(true);
    expect(searchWorkspace("", sampleProjects(NOW), [])).toEqual([]);
  });
});

describe("Event flow", () => {
  it("Create needs both names", () => {
    expect(canCreateEvent({ partner1: "Aisha", partner2: " " })).toBe(false);
    expect(canCreateEvent({ partner1: "Aisha", partner2: "Fahad" })).toBe(true);
  });
  it("changing the wedding date updates the album date but not its design", () => {
    const p = newEventProject({ partner1: "Aisha", partner2: "Fahad", date: "2026-12-20" }, "e1", NOW);
    const withAlbum = { ...p, album: albumDraftFromProject(p, []) };
    const designed = { ...withAlbum, album: { ...withAlbum.album, layout: "grid" as const } };
    const moved = changeWeddingDate(designed, "2027-01-05", NOW);
    expect(moved.date).toBe("2027-01-05");
    expect(moved.album?.date).toBe("2027-01-05");
    expect(moved.album?.layout).toBe("grid");
  });
  it("the Gallery Builder opens with names, date, events and verified files filled in", () => {
    const p = { ...newEventProject({ partner1: "Aisha", partner2: "Fahad", date: "2026-12-20" }, "e1", NOW), upload: { mode: "multiple" as const, events: ["Mehendi", "Nikah"] } };
    const draft = albumDraftFromProject(p, [{ id: "q1", name: "a.jpg", url: "blob:a", isSample: false }]);
    expect(draft.title).toBe("Aisha & Fahad");
    expect(draft.date).toBe("2026-12-20");
    expect(draft.eventMode).toBe("Multiple events");
    expect(draft.events).toEqual(["Mehendi", "Nikah"]);
    expect(draft.uploads.map((u) => [u.id, u.status])).toEqual([["q1", "complete"]]);
    expect(albumDraftFromProject({ ...p, album: draft }, [{ id: "q1", name: "a.jpg", url: "blob:a", isSample: false }]).uploads.length).toBe(1);
  });
});

describe("Upload Manager", () => {
  const file = (id: string, size = 2 * Q.CHUNK_BYTES): Q.QueueItem => ({ id, projectId: "p", event: "Wedding", name: `${id}.jpg`, size, type: "image/jpeg", url: "", isSample: false, status: "queued", sent: 0, attempts: 0 });
  it("uploads at most 5 files in parallel", () => {
    const items = ["a", "b", "c", "d", "e", "f"].map((id) => file(id));
    expect(Q.startable(items, { online: true })).toEqual(["a", "b", "c", "d", "e"]);
    const moving = Q.markUploading(items, ["a", "b", "c", "d", "e"]);
    expect(Q.startable(moving, { online: true })).toEqual([]);
  });
  it("never shows success before a file is verified", () => {
    const sent = Q.sent(Q.markUploading([file("a")], ["a"]), "a");
    expect(sent[0]!.status).toBe("verifying");
    expect(Q.stats(sent).phase).toBe("verifying");
    expect(Q.stats(Q.markVerified(sent, "a", { ok: true })).phase).toBe("done");
    const bad = Q.markVerified(sent, "a", { ok: false, error: "broken" });
    expect(Q.stats(bad).phase).toBe("partial");
  });
  it("waits while offline and continues from the last whole chunk once back online", () => {
    const moving = Q.progress(Q.markUploading([file("a", 4 * Q.CHUNK_BYTES)], ["a"]), "a", 1.5 * Q.CHUNK_BYTES);
    expect(Q.startable([file("b")], { online: false })).toEqual([]);
    const waiting = Q.interrupt(moving, "a");
    expect(waiting[0]!.status).toBe("queued");
    expect(waiting[0]!.sent).toBe(Q.CHUNK_BYTES);
    expect(Q.startable(waiting, { online: true })).toEqual(["a"]);
  });
  it("pause resumes from the last whole chunk; retry starts a failed file again", () => {
    const moving = Q.progress(Q.markUploading([file("a", 4 * Q.CHUNK_BYTES)], ["a"]), "a", 1.5 * Q.CHUNK_BYTES);
    const paused = Q.pause(moving);
    expect(paused[0]!.status).toBe("paused");
    expect(paused[0]!.sent).toBe(Q.CHUNK_BYTES);
    expect(Q.resume(paused)[0]!.status).toBe("queued");
    const failed: Q.QueueItem[] = [{ ...file("b"), status: "failed", error: "x", sent: 10 }];
    const retried = Q.retry(failed);
    expect(retried[0]!.status).toBe("queued");
    expect(retried[0]!.sent).toBe(0);
    expect(retried[0]!.attempts).toBe(0);
  });
  it("automatic retries wait 1s, 2s, then 4s before starting again", () => {
    let items = Q.markUploading([file("a")], ["a"]);
    items = Q.fail(items, "a", "Connection dropped", true, 10_000);
    expect(items[0]!.retryAt).toBe(11_000);
    expect(Q.startable(items, { online: true, now: 10_500 })).toEqual([]);
    expect(Q.nextRetryAt(items, 10_500)).toBe(11_000);
    expect(Q.startable(items, { online: true, now: 11_000 })).toEqual(["a"]);
    items = Q.fail(Q.markUploading(items, ["a"]), "a", "Connection dropped", true, 20_000);
    expect(items[0]!.retryAt).toBe(22_000);
    items = Q.fail(Q.markUploading(items, ["a"]), "a", "Connection dropped", true, 30_000);
    expect(items[0]!.retryAt).toBe(34_000);
  });
  it("review lists never include completed files and put failed files in Needs attention", () => {
    const items: Q.QueueItem[] = [{ ...file("a"), status: "complete" }, { ...file("b"), status: "failed", error: "Connection dropped. Tried 4 times." }, { ...file("c"), status: "uploading" }, file("d"), { ...file("e"), status: "cancelled" }];
    const { attention, remaining } = Q.reviewLists(items);
    expect(attention.map((i) => i.id)).toEqual(["b"]);
    expect(remaining.map((i) => i.id)).toEqual(["c", "d"]);
    expect(Q.shortReason(attention[0]!.error)).toBe("Network error");
    expect(Q.completeByEvent([{ ...file("x"), status: "complete", event: "Nikah" }, { ...file("y"), event: "Nikah" }], ["Mehendi", "Nikah"])).toEqual([{ event: "Mehendi", count: 0 }, { event: "Nikah", count: 1 }]);
    expect(Q.formatCount(1000)).toBe("1,000");
  });
  it("buffered progress is applied in one pass", () => {
    const moving = Q.markUploading([file("a"), file("b")], ["a", "b"]);
    const next = Q.progressMany(moving, new Map([["a", 100], ["b", 200]]));
    expect(next.map((i) => i.sent)).toEqual([100, 200]);
  });
  it("a dropped transfer retries by itself three times, then shows as failed with a reason", () => {
    let items = Q.markUploading([file("a")], ["a"]);
    for (let attempt = 0; attempt < Q.MAX_AUTO_RETRIES; attempt += 1) {
      items = Q.fail(items, "a", "Connection dropped", true);
      expect(items[0]!.status).toBe("queued");
      items = Q.markUploading(items, ["a"]);
    }
    items = Q.fail(items, "a", "Connection dropped", true);
    expect(items[0]!.status).toBe("failed");
    expect(items[0]!.error).toContain("Connection dropped");
    expect(Q.fail(Q.markUploading([file("b")], ["b"]), "b", "Too large", false)[0]!.status).toBe("failed");
  });
  it("after a reload unfinished uploads wait as paused instead of restarting", () => {
    const moving = Q.progress(Q.markUploading([file("a", 4 * Q.CHUNK_BYTES), file("b")], ["a"]), "a", 2.2 * Q.CHUNK_BYTES);
    const restored = Q.restoreAfterReload(moving);
    expect(restored.map((i) => i.status)).toEqual(["paused", "paused"]);
    expect(restored[0]!.sent).toBe(2 * Q.CHUNK_BYTES);
  });
  it("only photos and videos are accepted", () => {
    expect(Q.isSupportedType("image/heic")).toBe(true);
    expect(Q.isSupportedType("video/mp4")).toBe(true);
    expect(Q.isSupportedType("application/pdf")).toBe(false);
  });
});

describe("Demo storage", () => {
  it("saves picked-file links as tokens and turns them back into working links after a reload", () => {
    const project = { cover: "blob:http://x/1", album: { photos: [{ url: "blob:http://x/1" }, { url: "https://cdn/a.jpg" }] } };
    const stored = encodeFileUrls(project, (url) => (url === "blob:http://x/1" ? "f1" : undefined));
    expect(stored.cover).toBe("dsfile:f1");
    expect(stored.album.photos[1]!.url).toBe("https://cdn/a.jpg");
    const restored = decodeFileUrls(stored, (id) => (id === "f1" ? "blob:http://y/9" : undefined));
    expect(restored.cover).toBe("blob:http://y/9");
    expect(restored.album.photos[0]!.url).toBe("blob:http://y/9");
  });
  it("one of the three sample photos is a flaky file, so failure and retry can be tested", () => {
    expect(samplePhotos.filter((p) => isFlakyDemoFile(p.name)).length).toBe(1);
  });
});
