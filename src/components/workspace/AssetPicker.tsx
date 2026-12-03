import { useRef, useState } from "react";
import { Check, FileText, Film, Upload } from "lucide-react";

import { filterMedia, mediaCategories, type MediaAsset, type MediaCategory } from "@/lib/workspace-model";
import { cn } from "@/lib/utils";

import { Btn, Chip, Modal, SearchField } from "./kit";
import { useWorkspace } from "./WorkspaceStore";

export function AssetThumb({ asset, className }: { asset: MediaAsset; className?: string }) {
  if (asset.kind === "image") return <img src={asset.url} alt="" loading="lazy" className={cn("size-full object-cover", className)} />;
  const Icon = asset.kind === "video" ? Film : FileText;
  return (
    <span className={cn("grid size-full place-items-center bg-cream text-accent-text", className)}>
      <Icon aria-hidden="true" className="size-7" strokeWidth={1.4} />
    </span>
  );
}

/** Pick an existing file from the Media Library (or add one) without re-uploading. Reusable by any product. */
export function AssetPicker({ open, onOpenChange, onPick, category, title = "Choose from Media Library", multiple }: { open: boolean; onOpenChange: (open: boolean) => void; onPick: (assets: MediaAsset[]) => void; category?: MediaCategory; title?: string; multiple?: boolean }) {
  const { media, addMedia, now } = useWorkspace();
  const [cat, setCat] = useState<MediaCategory | "">(category ?? "");
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const input = useRef<HTMLInputElement>(null);
  const list = filterMedia(media, { category: cat, q, kind: "", days: 0, folder: "" }, now).filter((a) => a.status !== "failed");

  const toggle = (asset: MediaAsset) => {
    if (!multiple) {
      onPick([asset]);
      onOpenChange(false);
      return;
    }
    setPicked((ids) => (ids.includes(asset.id) ? ids.filter((id) => id !== asset.id) : [...ids, asset.id]));
  };

  return (
    <Modal
      open={open}
      onOpenChange={(next) => { onOpenChange(next); if (!next) setPicked([]); }}
      title={title}
      description="Use a file you already have. Nothing is uploaded twice."
      className="max-w-2xl"
      footer={
        <>
          <Btn variant="secondary" onClick={() => input.current?.click()}><Upload aria-hidden="true" />Upload new</Btn>
          {multiple ? <Btn disabled={!picked.length} onClick={() => { onPick(media.filter((a) => picked.includes(a.id))); setPicked([]); onOpenChange(false); }}>Use {picked.length || ""} selected</Btn> : null}
        </>
      }
    >
      <div className="space-y-3">
        <SearchField value={q} onChange={setQ} placeholder="Search files" label="Search files" />
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          <Chip active={!cat} onClick={() => setCat("")}>All</Chip>
          {mediaCategories.map((c) => <Chip key={c} active={cat === c} onClick={() => setCat(c)}>{c}</Chip>)}
        </div>
        {list.length ? (
          <ul className="grid max-h-[46vh] grid-cols-3 gap-3 overflow-y-auto sm:grid-cols-4">
            {list.map((asset) => {
              const on = picked.includes(asset.id);
              return (
                <li key={asset.id}>
                  <button type="button" aria-pressed={multiple ? on : undefined} onClick={() => toggle(asset)} className={cn("group block w-full text-left focus-visible:outline-2 focus-visible:outline-ring", "rounded-xl")}>
                    <span className={cn("relative block aspect-square overflow-hidden rounded-xl border", on ? "border-primary ring-2 ring-primary ring-offset-2 ring-offset-panel" : "border-border group-hover:border-border-strong")}>
                      <AssetThumb asset={asset} />
                      {on ? <span className="absolute right-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-primary text-primary-foreground"><Check aria-hidden="true" className="size-3.5" /></span> : null}
                    </span>
                    <span className="mt-1 block truncate text-[11px] text-text-secondary">{asset.name}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="py-10 text-center text-sm text-text-secondary">No files here yet. Upload one to use it.</p>
        )}
      </div>
      <input
        ref={input}
        type="file"
        multiple={Boolean(multiple)}
        accept="image/*,video/*"
        className="sr-only"
        aria-label="Upload a new file"
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          event.target.value = "";
          if (!files.length) return;
          const added = addMedia(files, cat || category || "Other", "");
          if (!multiple) {
            onPick(added.slice(0, 1));
            onOpenChange(false);
          } else setPicked((ids) => [...ids, ...added.map((a) => a.id)]);
        }}
      />
    </Modal>
  );
}
