/** Which data layer this browser uses: Lovable Cloud (default) or the local Demo mode for testing. */
export type BackendChoice = "cloud" | "demo";
const KEY = "dreamshooter.backend";

export function readBackendChoice(): BackendChoice {
  if (typeof window === "undefined") return "cloud";
  try {
    return window.localStorage.getItem(KEY) === "demo" ? "demo" : "cloud";
  } catch {
    return "cloud";
  }
}

/** Switches and reloads, so every repository starts fresh. */
export function switchBackend(choice: BackendChoice): void {
  window.localStorage.setItem(KEY, choice);
  window.location.assign("/");
}
