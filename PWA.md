# Dreamshooter installable app

## Replace placeholder icons

Overwrite these real, opaque PNGs in `public/` with the same names:

| File | Size |
| --- | --- |
| icon-192.png | 192 × 192 |
| icon-512.png | 512 × 512 |
| icon-512-maskable.png | 512 × 512 |
| apple-touch-icon.png | 180 × 180 |
| favicon-48.png | 48 × 48 |

Keep maskable artwork inside the central 80% (at least 10% margin on every side); its background must fill the entire square. The temporary navy/gold artwork is not a final designer logo.

All paths originate in `ICON_PATHS` in `src/lib/pwa.config.ts`. Overwriting these files requires no path or UI changes. Bump `CACHE_VERSION` in that file, then publish. If changing manifest metadata or file names, regenerate the static manifest with:

```sh
bun -e 'import {manifest} from "./src/lib/pwa.config.ts"; await Bun.write("public/manifest.webmanifest", JSON.stringify(manifest,null,2)+"\n");'
```

## Implementation

TanStack Start has no index.html; head links are in `src/routes/__root.tsx`. VitePWA generates `dist/client/sw.js`; there is no handwritten worker. The wrapper registers only on a published top-level site, never development or Lovable previews. `?sw=off` unregisters matching app workers.

Only hashed JS/CSS/fonts are precached. Approved shell pages without query strings use NetworkFirst; hashed code/fonts use CacheFirst. API, media, uploads, downloads, analytics, OAuth, signed/query URLs and cross-origin requests have no caching rule. Old precaches are cleaned on activation; the runtime bucket is stable across releases, with hashed assets changing URL. TanStack shell fallback is the cached requested page, not a nonexistent built index.html. Initial registration primes an approved current page only.

The browser's install event is retained; dismissing it suppresses controls for 14 days using device-only repository storage. Installed/standalone users see no install controls. iOS Safari opens a user-requested Share → Add to Home Screen guide. No automatic install prompt is shown. A waiting worker produces a persistent update toast; Refresh is the only code path that requests skipWaiting and reloads. VitePWA's autoUpdate preset is explicitly overridden with `skipWaiting: false` to preserve that choice.

## Published verification required

The editor intentionally cannot validate offline shell caching. After publishing, check manifest/icons, browser install prompt and appinstalled state, iOS home-screen behaviour, a second deployment's waiting-worker Refresh toast, and Lighthouse installation checks. Browser/platform installation policy and real iOS installation cannot be guaranteed by simulated events. Lighthouse has not been run against this unpublished change.

There are no offline capability claims; uploads, AI and publishing still need an internet connection. No builder or business action was changed. Installed devices can retain manifest metadata until reinstallation.

## Delivery checks and changed files

13 targeted tests passed (PWA safeguards, existing routing and Settings rules). Browser checks verified manifest/icon HTTP 200 responses, a prevented install event, persistent 14-day dismissal, standalone hiding, appinstalled hiding, iOS Safari guidance, no mobile horizontal overflow, no runtime errors, and zero development service-worker registrations. Install events and iOS device identity were simulated in Chromium; they are not real-device installation tests. Workbox successfully generated a validation worker using the same cache predicates, with no warnings and no `client/` URLs. Production `dist/client/sw.js`, cross-deployment update behaviour and Lighthouse remain unverified until publication.

Changed files: `src/lib/pwa.config.ts`, `src/lib/pwa-policy.ts`, `src/lib/pwa-registration.ts`, `src/lib/repos/install-preferences.ts`, `src/components/workspace/PwaInstall.tsx`, `src/components/workspace/AppShell.tsx`, `src/routes/__root.tsx` (head and shared provider only), `src/routes/settings.tsx` (About install entry only), `src/test/pwa-rules.test.ts`, `vite.config.ts`, `package.json`, `bun.lock`, `AGENTS.md`, `roadmap.md`, this document, `public/manifest.webmanifest` and the five PNG files above. No data, business logic or builder internals changed.