import { INSTALL_DISMISS_DAYS } from "./pwa.config";

export function installDismissed(until: number, now: number) { return until > now; }
export function dismissalUntil(now: number) { return now + INSTALL_DISMISS_DAYS * 24 * 60 * 60 * 1000; }
export function isIosSafari(ua: string, touchPoints: number) {
  return (/iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && touchPoints > 1)) && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
}
export function workerAllowed(production: boolean, hostname: string, framed: boolean, search: string, delegatedHostname = "") {
  const host = hostname.toLowerCase();
  const first = host.split(".")[0] ?? "";
  const lovableHost = /\.(lovable\.app|gpt-eng\.com|gptengineer\.run)$/.test(host);
  return production && !framed && !new URLSearchParams(search).has("sw") && host !== delegatedHostname &&
    !(lovableHost && (/^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(first) || /^project--.+-dev$/.test(first))) &&
    !/(^|\.)(lovableproject\.com|lovableproject-dev\.com|beta\.lovable\.dev)$/.test(host);
}

// These predicates are serialized into the generated worker: keep them closure-free.
export function cacheNavigation({ url, request, sameOrigin }: { url: URL; request: { mode: string }; sameOrigin: boolean }) {
  return sameOrigin && request.mode === "navigate" && !url.search && /^\/(?:workspace\/?|settings\/?|projects\/?|albums\/?|invitations\/?|studio\/?|plan\/?|help\/?|tutorials\/?)?$/.test(url.pathname);
}
export function cacheStaticAsset({ url, sameOrigin }: { url: URL; sameOrigin: boolean }) {
  return sameOrigin && !url.search && /^\/assets\/[^/]+-[A-Za-z0-9_-]{8,}\.(?:js|css|woff2)$/.test(url.pathname);
}