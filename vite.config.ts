// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { execSync } from "node:child_process";
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { VitePWA } from "vite-plugin-pwa";
import { CACHE_VERSION } from "./src/lib/pwa.config";
import { cacheNavigation, cacheStaticAsset } from "./src/lib/pwa-policy";

/** App version shown in Settings → About: short commit + build date. */
function appVersion(): string {
  let commit = "local";
  try {
    commit = execSync("git rev-parse --short HEAD", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  } catch {
    /* not a git checkout */
  }
  return `${new Date().toISOString().slice(0, 10)} · ${commit}`;
}

export default defineConfig({
  vite: {
    define: { __APP_VERSION__: JSON.stringify(appVersion()) },
    plugins: [VitePWA({
      strategies: "generateSW", outDir: "dist/client", filename: "sw.js",
      manifest: false, injectRegister: null, registerType: "autoUpdate",
      devOptions: { enabled: false },
      // autoUpdate overwrites skipWaiting during option resolution; restore the
      // user-controlled update policy immediately before generateSW.
      integration: { beforeBuildServiceWorker: (options) => { options.workbox.skipWaiting = false; } },
      workbox: {
        cacheId: `dreamshooter-${CACHE_VERSION}`, navigateFallback: null,
        skipWaiting: false, clientsClaim: true, cleanupOutdatedCaches: true,
        globPatterns: ["assets/**/*.{js,css,woff2}"],
        runtimeCaching: [
          { urlPattern: cacheNavigation, handler: "NetworkFirst" },
          { urlPattern: cacheStaticAsset, handler: "CacheFirst" },
        ],
      },
    })],
  },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
