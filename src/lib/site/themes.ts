/**
 * Website colour sets (exact values from the owner's brief), "Your colour" with contrast
 * safety, and the one-time colour step. Pure rules only; the renderer reads config.theme.colours.
 */
import { siteTemplateById } from "./catalogue";
import { templateConfig, type WebsiteConfig } from "./config";

export type SiteColours = WebsiteConfig["theme"]["colours"];
export type WebsiteTheme = { id: string; name: string; colours: SiteColours };

/** ink = text, soft = secondary text. */
export const websiteThemes: WebsiteTheme[] = [
  { id: "ivory-champagne", name: "Ivory & Champagne", colours: { bg: "#FAF8F4", surface: "#FFFFFF", ink: "#302B27", soft: "#82776B", accent: "#B89B68" } },
  { id: "minimal-black", name: "Minimal Black", colours: { bg: "#FFFFFF", surface: "#F7F7F7", ink: "#171717", soft: "#777777", accent: "#252525" } },
  { id: "warm-earth", name: "Warm Earth", colours: { bg: "#F5EFE7", surface: "#E9DED1", ink: "#3D3028", soft: "#887365", accent: "#A56F50" } },
  { id: "sage-cream", name: "Sage & Cream", colours: { bg: "#F5F6F0", surface: "#FFFFFF", ink: "#303A32", soft: "#7D897E", accent: "#71836F" } },
  { id: "midnight-gold", name: "Midnight & Gold", colours: { bg: "#151515", surface: "#222222", ink: "#F7F2E8", soft: "#B9B0A2", accent: "#C7A66A" } },
];

export const MIN_CONTRAST = 4.5;

/** "#abc", "abc", "#AABBCC" → "#AABBCC"; anything else → null. */
export function normaliseHex(input: string): string | null {
  const raw = input.trim().replace(/^#/, "");
  const full = /^[0-9a-f]{3}$/i.test(raw) ? raw.split("").map((c) => c + c).join("") : raw;
  return /^[0-9a-f]{6}$/i.test(full) ? `#${full.toUpperCase()}` : null;
}

function rgb(hex: string): [number, number, number] {
  const n = parseInt((normaliseHex(hex) ?? "#000000").slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function toHex([r, g, b]: [number, number, number]): string {
  return `#${[r, g, b].map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}

/** WCAG relative luminance. */
export function luminance(hex: string): number {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio, 1 to 21. */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/** Text on a filled button of this colour: dark or light, whichever reads better. */
export function buttonTextOn(hex: string): string {
  return contrast(hex, "#FFFFFF") >= contrast(hex, "#171717") ? "#FFFFFF" : "#171717";
}

/**
 * The accent itself when it reads at 4.5:1 on both backgrounds; otherwise the nearest shade
 * (towards black on light sites, white on dark ones) that does.
 */
export function readableAccent(hex: string, bg: string, surface: string): string {
  const target: [number, number, number] = luminance(bg) > 0.4 ? [0, 0, 0] : [255, 255, 255];
  const from = rgb(hex);
  for (let step = 0; step <= 20; step++) {
    const t = step / 20;
    const mixed = toHex([0, 1, 2].map((i) => from[i]! + (target[i]! - from[i]!) * t) as [number, number, number]);
    if (contrast(mixed, bg) >= MIN_CONTRAST && contrast(mixed, surface) >= MIN_CONTRAST) return mixed;
  }
  return toHex(target);
}

export type CustomAccent = { colours: SiteColours; chosen: string; used: string; adjusted: boolean };

/** "Your colour": only the accent changes; it is deepened (or lightened) when it would be hard to read. */
export function customAccent(base: SiteColours, input: string): CustomAccent | null {
  const chosen = normaliseHex(input);
  if (!chosen) return null;
  const used = readableAccent(chosen, base.bg, base.surface);
  return { colours: { ...base, accent: used }, chosen, used, adjusted: used !== chosen };
}

/** The template's own colours, for the "Original" tile. */
export function originalColours(templateId: string, fallback: SiteColours): SiteColours {
  const template = siteTemplateById(templateId);
  return template ? { ...templateConfig(template).theme.colours } : { ...fallback };
}

function withTheme(config: WebsiteConfig, colours: SiteColours, palette: string | null): WebsiteConfig {
  const { palette: _old, ...theme } = config.theme;
  return { ...config, theme: { ...theme, colours: { ...colours }, ...(palette ? { palette } : {}) } };
}

/** Apply a colour set, "original" (template colours) or keep the layout untouched otherwise. */
export function applyPalette(config: WebsiteConfig, id: string, original: SiteColours): WebsiteConfig {
  if (id === "original") return withTheme(config, original, null);
  const theme = websiteThemes.find((t) => t.id === id);
  return theme ? withTheme(config, theme.colours, theme.id) : config;
}

/** Apply "Your colour" on top of the current backgrounds and text. */
export function applyCustomAccent(config: WebsiteConfig, input: string): WebsiteConfig {
  const result = customAccent(config.theme.colours, input);
  return result ? withTheme(config, result.colours, "custom") : config;
}

export function activePalette(config: WebsiteConfig): string {
  return config.theme.palette ?? "original";
}

/** The colour step shows only on new websites, once. */
export function needsColourStep(config: WebsiteConfig): boolean {
  return config.theme.colourStepDone === false;
}

export function finishColourStep(config: WebsiteConfig): WebsiteConfig {
  return { ...config, theme: { ...config.theme, colourStepDone: true } };
}
