import { workerAllowed, cacheNavigation } from "./pwa-policy";

/** Only this module can register the generated app-shell worker. */
export async function registerAppWorker(onWaiting: (refresh: () => void) => void) {
  if (!("serviceWorker" in navigator)) return;
  const allowed = workerAllowed(import.meta.env.PROD, location.hostname, window.self !== window.top, location.search);
  const registrations = await navigator.serviceWorker.getRegistrations();
  const matching = registrations.filter((r) => [r.active, r.waiting, r.installing].some((w) => w && new URL(w.scriptURL).pathname === "/sw.js"));
  if (!allowed) {
    await Promise.allSettled(matching.map((r) => r.unregister()));
    return;
  }
  const { Workbox } = await import("workbox-window");
  const wb = new Workbox("/sw.js");
  let refreshRequested = false;
  wb.addEventListener("waiting", () => onWaiting(() => { refreshRequested = true; wb.messageSkipWaiting(); }));
  wb.addEventListener("controlling", () => { if (refreshRequested) location.reload(); });
  const registration = await wb.register();
  if (registration && cacheNavigation({ url: new URL(location.href), request: { mode: "navigate" }, sameOrigin: true })) {
    // TanStack has no built index.html: prime only an approved shell navigation.
    try {
      const cache = await caches.open(`workbox-runtime-${registration.scope}`);
      if (!(await cache.match(location.pathname))) await cache.add(location.pathname);
    } catch { /* NetworkFirst will populate it on the next visit. */ }
  }
}