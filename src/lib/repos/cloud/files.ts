/**
 * CLOUD FILE STORE — every file read and write for Cloud mode goes through here.
 * Bytes live in the private "media" bucket under <studioId>/…; rows store "dsstore:<path>"
 * tokens and are turned back into signed URLs that expire after SIGNED_URL_SECONDS.
 * To change storage provider, replace this module only.
 */
import { supabase } from "@/integrations/supabase/client";

export const BUCKET = "media";
export const SIGNED_URL_SECONDS = 60 * 60;
const TOKEN = "dsstore:";

const pathByUrl = new Map<string, string>();
const pending = new Map<string, Promise<{ ok: true } | { ok: false; error: string }>>();
let sequence = 0;

export function safeName(name: string): string {
  return name.replace(/[^A-Za-z0-9._-]+/g, "-").slice(-80) || "file";
}

/** Starts a private upload right away and returns a URL the browser can show immediately. */
export function keepCloudFile(studioId: string, file: Blob, name: string): string {
  sequence += 1;
  const path = `${studioId}/${Date.now().toString(36)}-${sequence}-${safeName(name)}`;
  const url = URL.createObjectURL(file);
  pathByUrl.set(url, path);
  pending.set(
    url,
    supabase.storage
      .from(BUCKET)
      .upload(path, file, { contentType: file.type || "application/octet-stream", upsert: false })
      .then(({ error }) => (error ? { ok: false as const, error: error.message } : { ok: true as const })),
  );
  return url;
}

/** Resolves once the file behind a URL is stored (used by the upload queue). */
export function uploadFinished(url: string) {
  return pending.get(url) ?? Promise.resolve({ ok: true as const });
}

export function releaseCloudFile(url: string): void {
  const path = pathByUrl.get(url);
  if (!path) return;
  pathByUrl.delete(url);
  pending.delete(url);
  if (url.startsWith("blob:")) URL.revokeObjectURL(url);
  void supabase.storage.from(BUCKET).remove([path]);
}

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

/** Before saving: browser and signed URLs become storage tokens. */
export function encodeStored<T>(value: T): T {
  return mapStrings(value, (text) => {
    const path = pathByUrl.get(text);
    return path ? `${TOKEN}${path}` : text;
  }) as T;
}

/** After loading: storage tokens become fresh signed, expiring URLs (one batch request). */
export async function decodeStored<T>(value: T): Promise<T> {
  const paths = new Set<string>();
  mapStrings(value, (text) => {
    if (text.startsWith(TOKEN)) paths.add(text.slice(TOKEN.length));
    return text;
  });
  const urlByPath = new Map<string, string>();
  if (paths.size) {
    const { data } = await supabase.storage.from(BUCKET).createSignedUrls([...paths], SIGNED_URL_SECONDS);
    for (const row of data ?? []) {
      if (row.path && row.signedUrl) {
        urlByPath.set(row.path, row.signedUrl);
        pathByUrl.set(row.signedUrl, row.path);
      }
    }
  }
  return mapStrings(value, (text) => (text.startsWith(TOKEN) ? (urlByPath.get(text.slice(TOKEN.length)) ?? "") : text)) as T;
}

/** The stored bytes for a file URL, read through storage when the file is in the bucket. */
export async function readCloudFile(url: string, signal: AbortSignal): Promise<Blob> {
  const path = pathByUrl.get(url);
  if (path && !url.startsWith("blob:")) {
    const { data, error } = await supabase.storage.from(BUCKET).download(path);
    if (error || !data) throw new Error("File unavailable");
    return data;
  }
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`File unavailable (${res.status})`);
  return res.blob();
}
