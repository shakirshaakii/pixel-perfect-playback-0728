import { useEffect, useRef, useState, type ReactNode } from "react";
import { Video } from "lucide-react";

import type { QueueItem } from "@/lib/upload-queue";
import { cn } from "@/lib/utils";

/**
 * Windowed list: only the rows in view (plus a few) are in the DOM, so 1,000+ files stay light.
 * Rows have a fixed height; the list scrolls inside its own box.
 */
export function VirtualList<T>({ items, rowHeight, maxHeight, render, getKey, className, label }: { items: T[]; rowHeight: number; maxHeight: number; render: (item: T) => ReactNode; getKey: (item: T) => string; className?: string; label?: string }) {
  const [top, setTop] = useState(0);
  const height = Math.min(maxHeight, items.length * rowHeight);
  const first = Math.max(0, Math.floor(top / rowHeight) - 4);
  const last = Math.min(items.length, Math.ceil((top + height) / rowHeight) + 4);
  return (
    <div className={cn("overflow-y-auto", className)} style={{ height }} onScroll={(e) => setTop(e.currentTarget.scrollTop)} aria-label={label} role={label ? "region" : undefined} tabIndex={label ? 0 : undefined}>
      <ul style={{ height: items.length * rowHeight, position: "relative" }}>
        {items.slice(first, last).map((item, i) => (
          <li key={getKey(item)} style={{ position: "absolute", top: (first + i) * rowHeight, left: 0, right: 0, height: rowHeight }}>
            {render(item)}
          </li>
        ))}
      </ul>
    </div>
  );
}

// Small canvas thumbnails, made once per file and only when a row is shown.
const thumbs = new Map<string, string>();

async function makeThumb(url: string, size: number): Promise<string | null> {
  try {
    const blob = await (await fetch(url)).blob();
    const bitmap = await createImageBitmap(blob);
    const scale = size / Math.min(bitmap.width, bitmap.height);
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const w = bitmap.width * scale;
    const h = bitmap.height * scale;
    ctx.drawImage(bitmap, (size - w) / 2, (size - h) / 2, w, h);
    bitmap.close();
    const out = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.7));
    return out ? URL.createObjectURL(out) : null;
  } catch {
    return null;
  }
}

export function Thumb({ item, size = 40, className }: { item: QueueItem; size?: number; className?: string }) {
  const key = `${item.id}:${size}`;
  const [src, setSrc] = useState(() => thumbs.get(key) ?? null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    if (src || !item.url || !item.type.startsWith("image/")) return;
    void makeThumb(item.url, size * 2).then((made) => {
      if (!made) return;
      if (thumbs.size > 400) {
        const oldest = thumbs.keys().next().value;
        if (oldest) {
          URL.revokeObjectURL(thumbs.get(oldest) ?? "");
          thumbs.delete(oldest);
        }
      }
      thumbs.set(key, made);
      if (alive.current) setSrc(made);
    });
    return () => {
      alive.current = false;
    };
  }, [item.url, item.type, key, size, src]);
  return (
    <span className={cn("grid shrink-0 place-items-center overflow-hidden rounded-lg bg-cream text-text-secondary", className)} style={{ width: size, height: size }}>
      {src ? <img src={src} alt="" width={size} height={size} className="size-full object-cover" /> : item.type.startsWith("video/") ? <Video aria-hidden="true" className="size-4" /> : null}
    </span>
  );
}
