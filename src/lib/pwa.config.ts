/** Stable file names: replace the PNG bytes without changing application code. */
export const ICON_PATHS = {
  small: "/icon-192.png",
  large: "/icon-512.png",
  maskable: "/icon-512-maskable.png",
  apple: "/apple-touch-icon.png",
  favicon: "/favicon-48.png",
} as const;
export const CACHE_VERSION = "1";
export const INSTALL_DISMISS_DAYS = 14;
export const PWA_THEME = "#072557";
export const PWA_BACKGROUND = "#FAFAF2";
export const manifest = {
  id: "/", name: "Dreamshooter", short_name: "Dreamshooter", start_url: "/", scope: "/",
  display: "standalone", background_color: PWA_BACKGROUND, theme_color: PWA_THEME,
  icons: [
    { src: ICON_PATHS.small, sizes: "192x192", type: "image/png", purpose: "any" },
    { src: ICON_PATHS.large, sizes: "512x512", type: "image/png", purpose: "any" },
    { src: ICON_PATHS.maskable, sizes: "512x512", type: "image/png", purpose: "maskable" },
  ],
};