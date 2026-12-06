/** Project downloads: which files a project has, where each goes in the ZIP, and how ZIPs are split. Pure rules only. */
import { eventList } from "@/lib/album-model";
import type { QueueItem } from "@/lib/upload-queue";
import type { Project } from "@/lib/workspace-model";

/** Largest ZIP part before a new part starts. Change here only. */
export const ZIP_PART_BYTES = 2 * 1024 ** 3;

export type ProjectFile = { id: string; name: string; url: string; event: string; size: number | null; isSample: boolean };

/**
 * Verified uploads keep the event they were uploaded to. Album photos that came from
 * elsewhere use the album's event order (same round-robin as the album pages).
 */
export function projectFiles(project: Project, queue: QueueItem[]): ProjectFile[] {
  const out: ProjectFile[] = [];
  const seen = new Set<string>();
  for (const q of queue) {
    if (q.projectId !== project.id || q.status !== "complete" || seen.has(q.id)) continue;
    seen.add(q.id);
    out.push({ id: q.id, name: q.name, url: q.url, event: q.event || "Wedding", size: q.size || null, isSample: q.isSample });
  }
  const album = project.album;
  if (album) {
    const events = eventList(album);
    let index = 0;
    for (const u of album.uploads) {
      if (u.status !== "complete" || seen.has(u.id)) continue;
      seen.add(u.id);
      const event = events.length ? events[index % events.length] ?? "Wedding" : "Wedding";
      index += 1;
      out.push({ id: u.id, name: u.name, url: u.url, event, size: null, isSample: u.isSample });
    }
  }
  return out;
}

export function filesByEvent(files: ProjectFile[]): { event: string; files: ProjectFile[] }[] {
  const groups: { event: string; files: ProjectFile[] }[] = [];
  for (const f of files) {
    const g = groups.find((x) => x.event === f.event);
    if (g) g.files.push(f);
    else groups.push({ event: f.event, files: [f] });
  }
  return groups;
}

const clean = (s: string) => s.replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_").trim() || "Untitled";

/** "Event/file.jpg" for each file, with duplicate names numbered so nothing is overwritten. */
export function zipPaths(files: ProjectFile[]): Map<string, string> {
  const used = new Set<string>();
  const out = new Map<string, string>();
  for (const f of files) {
    const folder = clean(f.event);
    const name = clean(f.name);
    const dot = name.lastIndexOf(".");
    const [base, ext] = dot > 0 ? [name.slice(0, dot), name.slice(dot)] : [name, ""];
    let path = `${folder}/${name}`;
    for (let n = 2; used.has(path.toLocaleLowerCase()); n += 1) path = `${folder}/${base} (${n})${ext}`;
    used.add(path.toLocaleLowerCase());
    out.set(f.id, path);
  }
  return out;
}

/** True when adding `next` bytes to a part already holding `current` bytes must start a new part. */
export function startsNewPart(current: number, next: number, limit = ZIP_PART_BYTES): boolean {
  return current > 0 && current + next > limit;
}

export function zipName(couple: string, part: number, parts: number | null, retry = false): string {
  const base = clean(couple).replace(/\s+/g, "-");
  return `${base}${retry ? "-retry" : ""}${parts === null || parts > 1 || part > 1 ? `-part-${part}` : ""}.zip`;
}
