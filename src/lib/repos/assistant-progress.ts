/**
 * Assistant progress kept on this device, per signed-in person: watched tutorials and how many
 * visits have shown the launcher's "Help" label. Shaped like tutorial_progress(user_id,
 * tutorial_id, watched) so a backend can replace it later.
 */
const key = (user: string, what: string) => `dreamshooter.assistant.${what}.${user || "anon"}`;

function readJson<T>(k: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(k);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function writeJson(k: string, value: unknown): void {
  try { localStorage.setItem(k, JSON.stringify(value)); } catch { /* private browsing */ }
}

export const assistantProgress = {
  watched(user: string): Set<string> {
    const list = readJson<unknown>(key(user, "watched"), []);
    return new Set(Array.isArray(list) ? list.filter((x): x is string => typeof x === "string") : []);
  },
  setWatched(user: string, tutorialId: string, watched: boolean): Set<string> {
    const next = assistantProgress.watched(user);
    if (watched) next.add(tutorialId); else next.delete(tutorialId);
    writeJson(key(user, "watched"), [...next]);
    return next;
  },
  /** Counts one visit per browser session and returns the total. */
  countVisit(user: string): number {
    const sessionKey = key(user, "visit-counted");
    let visits = Number(readJson<unknown>(key(user, "visits"), 0)) || 0;
    try {
      if (!sessionStorage.getItem(sessionKey)) {
        visits += 1;
        writeJson(key(user, "visits"), visits);
        sessionStorage.setItem(sessionKey, "1");
      }
    } catch { /* storage unavailable */ }
    return visits;
  },
};
