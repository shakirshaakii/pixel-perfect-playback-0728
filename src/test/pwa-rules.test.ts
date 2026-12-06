import { describe, expect, it } from "vitest";
import { cacheNavigation, cacheStaticAsset, dismissalUntil, installDismissed, isIosSafari, workerAllowed } from "@/lib/pwa-policy";

describe("PWA safeguards", () => {
  it("suppresses dismissed installs for exactly 14 days", () => {
    const now = 1_000;
    expect(dismissalUntil(now)).toBe(now + 14 * 24 * 60 * 60 * 1000);
    expect(installDismissed(dismissalUntil(now), now + 14 * 24 * 60 * 60 * 1000 - 1)).toBe(true);
    expect(installDismissed(dismissalUntil(now), now + 14 * 24 * 60 * 60 * 1000)).toBe(false);
  });
  it("never registers in development or an iframe", () => {
    expect(workerAllowed(false, "studio.example.com", false, "")).toBe(false);
    expect(workerAllowed(true, "studio.example.com", true, "")).toBe(false);
  });
  it("blocks every Lovable preview family and the delegated host", () => {
    for (const host of ["id-preview--abc.lovable.app", "preview-2--abc.lovable.app", "preview--abc.gpt-eng.com", "project--abc-dev.gptengineer.run", "lovableproject.com", "abc.lovableproject-dev.com", "beta.lovable.dev", "abc.beta.lovable.dev"]) {
      expect(workerAllowed(true, host, false, "")).toBe(false);
    }
    expect(workerAllowed(true, "studio.example.com", false, "", "studio.example.com")).toBe(false);
  });
  it("permits published sites and honours the kill switch", () => {
    expect(workerAllowed(true, "pixel-perfect-playback-0728.lovable.app", false, "")).toBe(true);
    expect(workerAllowed(true, "preview-v2--shop.example.com", false, "")).toBe(true);
    expect(workerAllowed(true, "studio.example.com", false, "?sw=off")).toBe(false);
  });
  it("caches approved shell navigations, not API, private, analytics or OAuth requests", () => {
    const navigation = (path: string, sameOrigin = true) => cacheNavigation({ url: new URL(path, "https://studio.example.com"), request: { mode: "navigate" }, sameOrigin });
    expect(navigation("/workspace")).toBe(true);
    for (const path of ["/api/public/client", "/uploads/file", "/downloads/file", "/media", "/analytics", "/~oauth", "/album/private", "/workspace?token=secret", "/settings?section=about"]) expect(navigation(path)).toBe(false);
    expect(navigation("/workspace", false)).toBe(false);
    expect(cacheNavigation({ url: new URL("https://studio.example.com/workspace"), request: { mode: "cors" }, sameOrigin: true })).toBe(false);
  });
  it("caches only same-origin hashed code and fonts, never images or signed URLs", () => {
    const asset = (path: string, sameOrigin = true) => cacheStaticAsset({ url: new URL(path, "https://studio.example.com"), sameOrigin });
    expect(asset("/assets/app-abcdefgh.js")).toBe(true);
    expect(asset("/assets/app-abcdefgh.css")).toBe(true);
    expect(asset("/assets/font-abcdefgh.woff2")).toBe(true);
    for (const path of ["/assets/photo-abcdefgh.jpg", "/assets/app.js", "/assets/app-abcdefgh.js?signature=secret", "/files/private.js", "/api/client"]) expect(asset(path)).toBe(false);
    expect(asset("/assets/app-abcdefgh.js", false)).toBe(false);
  });
  it("offers the manual guide on iOS Safari only", () => {
    expect(isIosSafari("iPhone AppleWebKit Version/18 Mobile Safari/604.1", 5)).toBe(true);
    expect(isIosSafari("Macintosh AppleWebKit Version/18 Safari/604.1", 5)).toBe(true);
    expect(isIosSafari("iPhone CriOS/130 Mobile Safari/604.1", 5)).toBe(false);
    expect(isIosSafari("Macintosh Version/18 Safari/604.1", 0)).toBe(false);
  });
});