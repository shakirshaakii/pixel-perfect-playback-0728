/**
 * ⚠️ UPLOAD SIMULATION — NOTHING IS UPLOADED.
 *
 * This fakes a network transfer so the Upload Manager can be tested end to end:
 * the speed drifts like a real connection, a few transfers drop part-way and are
 * retried, and some files keep failing until the photographer presses Retry.
 * Files stay in this browser. Replace this module's send() with a real transport
 * (resumable / chunked upload to your storage) when a backend is connected.
 */
import type { SendResult } from "../types";
import type { QueueItem } from "@/lib/upload-queue";

const MB = 1024 * 1024;
const STEP_MS = 200;
/** Chance that any single attempt drops part-way (it is retried automatically). */
const RANDOM_DROP_CHANCE = 0.06;
/** About one file in five is "flaky": its first three attempts fail, so it ends up in Failed until retried by hand. */
const FLAKY_EVERY = 5;
const FLAKY_FAILED_ATTEMPTS = 3;

const network = { bytesPerSecond: 9 * MB, changedAt: 0, active: 0 };

/** Shared, drifting bandwidth: 2–16 MB/s, with an occasional slow patch. */
function bandwidth(now: number): number {
  if (now - network.changedAt > 1000) {
    network.changedAt = now;
    const slowPatch = Math.random() < 0.08;
    const drift = slowPatch ? 0.35 : 0.8 + Math.random() * 0.4;
    network.bytesPerSecond = Math.min(16 * MB, Math.max(2 * MB, network.bytesPerSecond * drift + (slowPatch ? 0 : 0.4 * MB)));
  }
  return network.bytesPerSecond;
}

function hash(text: string): number {
  let h = 2166136261;
  for (const ch of text) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

/** Deterministic per file name, so the same file behaves the same on every try. */
export function isFlakyDemoFile(name: string): boolean {
  return hash(`ds8:${name}`) % FLAKY_EVERY === 0;
}

export function simulateSend(item: QueueItem, opts: { offset: number; signal: AbortSignal; onProgress: (sent: number) => void }): Promise<SendResult> {
  return new Promise((resolve) => {
    let sent = opts.offset;
    const failThisAttempt = isFlakyDemoFile(item.name) && item.attempts < FLAKY_FAILED_ATTEMPTS;
    const dropAt = failThisAttempt
      ? opts.offset + (item.size - opts.offset) * (0.3 + Math.random() * 0.5)
      : Math.random() < RANDOM_DROP_CHANCE
        ? opts.offset + (item.size - opts.offset) * Math.random()
        : Number.POSITIVE_INFINITY;
    network.active += 1;
    let last = performance.now();

    const finish = (result: SendResult) => {
      window.clearInterval(timer);
      network.active = Math.max(0, network.active - 1);
      opts.signal.removeEventListener("abort", onAbort);
      resolve(result);
    };
    const onAbort = () => finish({ ok: false, aborted: true });
    opts.signal.addEventListener("abort", onAbort);

    const timer = window.setInterval(() => {
      const now = performance.now();
      const share = bandwidth(now) / Math.max(1, network.active);
      sent = Math.min(item.size, sent + (share * (now - last)) / 1000);
      last = now;
      if (sent >= dropAt) {
        opts.onProgress(Math.floor(dropAt));
        finish({ ok: false, error: `Connection dropped at ${Math.round((dropAt / item.size) * 100)}%`, retryable: true });
        return;
      }
      opts.onProgress(sent);
      if (sent >= item.size) finish({ ok: true });
    }, STEP_MS);
  });
}
