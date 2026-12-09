/**
 * Upload Manager queue: chunked, parallel, pausable uploads with retry.
 * Pure functions only; the store moves bytes through repos.uploads.send() and runs verification.
 * Until a backend exists that transport is a simulation (src/lib/repos/demo/uploads.ts).
 */
export type QueueStatus = "queued" | "uploading" | "paused" | "verifying" | "complete" | "failed" | "cancelled";

export type QueueItem = {
  id: string;
  projectId: string;
  event: string;
  name: string;
  size: number;
  type: string;
  url: string;
  isSample: boolean;
  status: QueueStatus;
  sent: number;
  attempts: number;
  error?: string;
  /** Earliest time (ms) an automatic retry may start; set by fail() for backoff. */
  retryAt?: number;
  width?: number;
  height?: number;
};

export const CHUNK_BYTES = 512 * 1024;
export const PARALLEL = 5;
export const MAX_AUTO_RETRIES = 3;
/** Progress repaints at most this often (about 4 per second) so 1,000 files never re-render on every chunk. */
export const PROGRESS_FLUSH_MS = 250;

/** Wait before automatic retry number `attempt` (0-based): 1s, 2s, 4s. */
export function backoffMs(attempt: number): number {
  return 1000 * 2 ** Math.max(0, attempt);
}

export function isSupportedType(type: string): boolean {
  return type.startsWith("image/") || type.startsWith("video/");
}

/** Which queued files may start now: at most `parallel` move at once, none while offline. */
export function startable(items: QueueItem[], opts: { online: boolean; parallel?: number; now?: number }): string[] {
  if (!opts.online) return [];
  const free = (opts.parallel ?? PARALLEL) - items.filter((item) => item.status === "uploading").length;
  const now = opts.now ?? Infinity;
  return items.filter((item) => item.status === "queued" && (item.retryAt ?? 0) <= now).slice(0, Math.max(0, free)).map((item) => item.id);
}

/** Next moment a backed-off retry becomes startable, or null. */
export function nextRetryAt(items: QueueItem[], now: number): number | null {
  let next: number | null = null;
  for (const item of items) if (item.status === "queued" && item.retryAt && item.retryAt > now && (next === null || item.retryAt < next)) next = item.retryAt;
  return next;
}

export function markUploading(items: QueueItem[], ids: string[]): QueueItem[] {
  return items.map((item) => (ids.includes(item.id) && item.status === "queued" ? { ...item, status: "uploading" as const } : item));
}

export function progress(items: QueueItem[], id: string, sent: number): QueueItem[] {
  return items.map((item) => (item.id === id && item.status === "uploading" ? { ...item, sent: Math.min(item.size, Math.max(item.sent, sent)) } : item));
}

/** All bytes arrived; the file still has to be verified before it counts. */
export function sent(items: QueueItem[], id: string): QueueItem[] {
  return items.map((item) => (item.id === id && item.status === "uploading" ? { ...item, sent: item.size, status: "verifying" as const } : item));
}

/** A transfer stopped without failing (went offline): it waits in the queue and resumes from the last whole chunk. */
export function interrupt(items: QueueItem[], id: string): QueueItem[] {
  return items.map((item) => (item.id === id && item.status === "uploading" ? { ...item, status: "queued" as const, sent: resumeOffset(item.sent) } : item));
}

/** A dropped transfer is retried automatically up to MAX_AUTO_RETRIES times, then shown as failed. */
export function fail(items: QueueItem[], id: string, error: string, retryable: boolean, now = 0): QueueItem[] {
  return items.map((item) => {
    if (item.id !== id || item.status !== "uploading") return item;
    if (retryable && item.attempts < MAX_AUTO_RETRIES) return { ...item, status: "queued" as const, sent: resumeOffset(item.sent), attempts: item.attempts + 1, retryAt: now + backoffMs(item.attempts) };
    return { ...item, status: "failed" as const, error: retryable ? `${error}. Tried ${item.attempts + 1} times.` : error };
  });
}

/** After a reload nothing is moving: unfinished transfers wait as paused, checks run again. */
export function restoreAfterReload(items: QueueItem[]): QueueItem[] {
  return items.map((item) => (item.status === "uploading" || item.status === "queued" ? { ...item, status: "paused" as const, sent: resumeOffset(item.sent) } : item));
}

/** Resume point after a pause or a dropped connection: the last fully confirmed chunk. */
export function resumeOffset(sent: number): number {
  return Math.floor(sent / CHUNK_BYTES) * CHUNK_BYTES;
}

export function pause(items: QueueItem[], id?: string): QueueItem[] {
  return items.map((item) => ((!id || item.id === id) && (item.status === "uploading" || item.status === "queued") ? { ...item, status: "paused" as const, sent: resumeOffset(item.sent) } : item));
}

export function resume(items: QueueItem[], id?: string): QueueItem[] {
  return items.map((item) => ((!id || item.id === id) && item.status === "paused" ? { ...item, status: "queued" as const } : item));
}

export function cancel(items: QueueItem[], id?: string): QueueItem[] {
  return items.map((item) => ((!id || item.id === id) && ["queued", "uploading", "paused"].includes(item.status) ? { ...item, status: "cancelled" as const } : item));
}

export function retry(items: QueueItem[], id?: string): QueueItem[] {
  return items.map((item) => {
    if ((id && item.id !== id) || (item.status !== "failed" && item.status !== "cancelled")) return item;
    const { error, retryAt, ...rest } = item;
    void error;
    void retryAt;
    return { ...rest, status: "queued" as const, sent: 0, attempts: 0 };
  });
}

export function remove(items: QueueItem[], id: string): QueueItem[] {
  return items.filter((item) => item.id !== id);
}

/** Only a verified file counts as complete; a failed check becomes an error with a reason. */
export function markVerified(items: QueueItem[], id: string, result: { ok: true; width?: number; height?: number } | { ok: false; error: string }): QueueItem[] {
  return items.map((item) => {
    if (item.id !== id || item.status !== "verifying") return item;
    if (!result.ok) return { ...item, status: "failed" as const, error: result.error };
    const next: QueueItem = { ...item, status: "complete" };
    if (result.width) next.width = result.width;
    if (result.height) next.height = result.height;
    return next;
  });
}

export function moveToEvent(items: QueueItem[], id: string, event: string): QueueItem[] {
  return items.map((item) => (item.id === id ? { ...item, event } : item));
}

export type QueueStats = {
  total: number;
  complete: number;
  failed: number;
  remaining: number;
  paused: number;
  totalBytes: number;
  sentBytes: number;
  percent: number;
  /** "idle" nothing queued · "active" moving · "paused" all held · "verifying" checking files · "done" all verified · "partial" finished with failures */
  phase: "idle" | "active" | "paused" | "verifying" | "done" | "partial";
};

export function stats(items: QueueItem[]): QueueStats {
  const live = items.filter((item) => item.status !== "cancelled");
  const count = (status: QueueStatus) => live.filter((item) => item.status === status).length;
  const complete = count("complete");
  const failed = count("failed");
  const paused = count("paused");
  const moving = count("queued") + count("uploading");
  const verifying = count("verifying");
  const totalBytes = live.reduce((sum, item) => sum + item.size, 0);
  const sentBytes = live.reduce((sum, item) => sum + (item.status === "failed" ? 0 : item.sent), 0);
  let phase: QueueStats["phase"] = "idle";
  if (!live.length) phase = "idle";
  else if (moving) phase = "active";
  else if (verifying) phase = "verifying";
  else if (paused) phase = "paused";
  else if (failed) phase = "partial";
  else phase = "done";
  return {
    total: live.length,
    complete,
    failed,
    paused,
    remaining: live.length - complete - failed,
    totalBytes,
    sentBytes,
    percent: totalBytes ? Math.round((sentBytes / totalBytes) * 100) : 0,
    phase,
  };
}

export function secondsLeft(s: QueueStats, bytesPerSecond: number): number {
  if (bytesPerSecond <= 0) return 0;
  return Math.ceil((s.totalBytes - s.sentBytes) / bytesPerSecond);
}

export function formatEta(seconds: number): string {
  if (seconds <= 0) return "a moment";
  if (seconds < 60) return `${seconds}s left`;
  const minutes = Math.ceil(seconds / 60);
  return `${minutes} min left`;
}

/** Apply many buffered progress values in one pass (one re-render per flush). */
export function progressMany(items: QueueItem[], sentById: Map<string, number>): QueueItem[] {
  if (!sentById.size) return items;
  return items.map((item) => {
    const value = sentById.get(item.id);
    return value === undefined || item.status !== "uploading" ? item : { ...item, sent: Math.min(item.size, Math.max(item.sent, value)) };
  });
}

/** What the upload page and tray list: only files that still need something. Completed files are never listed. */
export function reviewLists(items: QueueItem[]): { attention: QueueItem[]; remaining: QueueItem[] } {
  const attention: QueueItem[] = [];
  const remaining: QueueItem[] = [];
  for (const item of items) {
    if (item.status === "failed") attention.push(item);
    else if (item.status === "queued" || item.status === "uploading" || item.status === "paused" || item.status === "verifying") remaining.push(item);
  }
  return { attention, remaining };
}

/** Verified file counts per event, in the order the events are given. */
export function completeByEvent(items: QueueItem[], events: string[]): { event: string; count: number }[] {
  return events.map((event) => ({ event, count: items.filter((item) => item.event === event && item.status === "complete").length }));
}

/** Short, plain reason for a failed file. */
export function shortReason(error: string | undefined): string {
  const e = (error ?? "").toLowerCase();
  if (/too large|limit/.test(e)) return error ?? "Too large";
  if (/unsupported|format|type/.test(e)) return "Unsupported format";
  if (/corrupt|could not be opened|couldn.t be opened|decode|unreadable/.test(e)) return "Corrupted file";
  if (/network|connection|offline|dropped|tried/.test(e)) return "Network error";
  return error || "Upload failed";
}

/** Numbers with thousands separators: 1,000. */
export function formatCount(n: number): string {
  return n.toLocaleString("en-US");
}
