/**
 * DEMO STORAGE — saves JSON in this browser's localStorage so demo data survives reloads.
 * File URLs (blob:…) can't survive a reload, so they are stored as "dsfile:<id>" tokens and
 * turned back into fresh URLs from the demo file store (files.ts) when read.
 */
import { toast } from "sonner";

import { fileIdForUrl, filesReady, urlForFileId } from "./files";

const PREFIX = "dreamshooter.demo.v1.";
const TOKEN = "dsfile:";
let warnedFull = false;

function mapStrings(value: unknown, fn: (text: string) => string): unknown {
  if (typeof value === "string") return fn(value);
  if (Array.isArray(value)) return value.map((entry) => mapStrings(entry, fn));
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) out[key] = mapStrings(entry, fn);
    return out;
  }
  return value;
}

export function encodeFileUrls<T>(value: T, idFor: (url: string) => string | undefined = fileIdForUrl): T {
  return mapStrings(value, (text) => {
    if (!text.startsWith("blob:")) return text;
    const id = idFor(text);
    return id ? `${TOKEN}${id}` : text;
  }) as T;
}

export function decodeFileUrls<T>(value: T, urlFor: (id: string) => string | undefined = urlForFileId): T {
  return mapStrings(value, (text) => (text.startsWith(TOKEN) ? (urlFor(text.slice(TOKEN.length)) ?? "") : text)) as T;
}

export async function readJson<T>(key: string): Promise<T | undefined> {
  if (typeof window === "undefined") return undefined;
  await filesReady();
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    return raw === null ? undefined : decodeFileUrls(JSON.parse(raw) as T);
  } catch {
    return undefined;
  }
}

export async function writeJson(key: string, value: unknown): Promise<void> {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(encodeFileUrls(value)));
  } catch {
    if (!warnedFull) {
      warnedFull = true;
      toast.error("This browser’s demo storage is full, so the latest changes weren’t saved. Reset demo data from the Demo mode badge to free space.");
    }
  }
}

export function clearAllJson(): void {
  if (typeof window === "undefined") return;
  for (const key of Object.keys(window.localStorage)) if (key.startsWith(PREFIX)) window.localStorage.removeItem(key);
}

/** Demo submissions must fail visibly rather than claiming a save after a quota error. */
export async function writeStrictJson(key: string, value: unknown): Promise<void> {
  if (typeof window === "undefined") throw new Error("Demo storage is available only in this browser.");
  const encoded = JSON.stringify(encodeFileUrls(value));
  window.localStorage.setItem(PREFIX + key, encoded);
  if (window.localStorage.getItem(PREFIX + key) !== encoded) throw new Error("Your response could not be saved. Please try again.");
  window.dispatchEvent(new Event("dreamshooter-demo-change"));
}
