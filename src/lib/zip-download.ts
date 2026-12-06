/** Browser ZIP builder: fetches each file through the files repo, streams it into a ZIP, splits by size. */
import { downloadZip } from "client-zip";

import { startsNewPart, zipPaths, ZIP_PART_BYTES, type ProjectFile } from "@/lib/project-files";

export type ZipProgress = { done: number; total: number; bytes: number; part: number };
export type ZipResult = { saved: number; failed: ProjectFile[]; parts: number; aborted: boolean };

export async function buildZips(files: ProjectFile[], opts: {
  read: (url: string, signal: AbortSignal) => Promise<Blob>;
  save: (blob: Blob, name: string) => void;
  name: (part: number) => string;
  onProgress: (p: ZipProgress) => void;
  signal: AbortSignal;
  partBytes?: number;
}): Promise<ZipResult> {
  const paths = zipPaths(files);
  const limit = opts.partBytes ?? ZIP_PART_BYTES;
  const failed: ProjectFile[] = [];
  let part: { name: string; input: Blob; lastModified: Date }[] = [];
  let partSize = 0;
  let parts = 0;
  let saved = 0;
  let bytes = 0;
  let done = 0;

  const flush = async () => {
    if (!part.length) return;
    parts += 1;
    const blob = await downloadZip(part).blob();
    opts.save(blob, opts.name(parts));
    saved += part.length;
    part = [];
    partSize = 0;
  };

  for (const f of files) {
    if (opts.signal.aborted) return { saved, failed, parts, aborted: true };
    try {
      const blob = await opts.read(f.url, opts.signal);
      if (startsNewPart(partSize, blob.size, limit)) await flush();
      part.push({ name: paths.get(f.id) ?? f.name, input: blob, lastModified: new Date() });
      partSize += blob.size;
      bytes += blob.size;
    } catch {
      if (opts.signal.aborted) return { saved, failed, parts, aborted: true };
      failed.push(f);
    }
    done += 1;
    opts.onProgress({ done, total: files.length, bytes, part: parts + 1 });
  }
  await flush();
  return { saved, failed, parts, aborted: false };
}
