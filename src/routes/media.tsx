import { useRef, useState, type DragEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { FolderPlus, ImageOff, MoreHorizontal, Upload } from "lucide-react";
import { LimitNotice } from "@/components/plan/LimitNotice";

import { AppShell, crumbLink } from "@/components/workspace/AppShell";
import { AssetThumb } from "@/components/workspace/AssetPicker";
import { Btn, Card, Chip, ConfirmModal, EmptyState, Field, Modal, SearchField, inputStyles } from "@/components/workspace/kit";
import { useWorkspace } from "@/components/workspace/WorkspaceStore";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { compact, num, str } from "@/lib/search-params";
import { pageHead } from "@/lib/seo";
import { filterMedia, formatBytes, formatShortDate, mediaCategories, type MediaAsset } from "@/lib/workspace-model";
import { cn } from "@/lib/utils";

type MediaSearch = { q?: string; category?: string; kind?: string; days?: number; folder?: string };

export const Route = createFileRoute("/media")({
  validateSearch: (search: Record<string, unknown>): MediaSearch =>
    compact({
      q: str(search["q"]),
      category: str(search["category"]),
      kind: str(search["kind"]),
      days: num(search["days"]),
      folder: str(search["folder"]),
    }),
  head: () => pageHead("Media Library", "Logos, watermarks, wedding photos, videos and documents, reusable in every product."),
  component: MediaLibrary,
});

const kinds = [{ id: "", name: "All types" }, { id: "image", name: "Images" }, { id: "video", name: "Videos" }, { id: "document", name: "Documents" }];
const ranges = [{ id: 0, name: "Any date" }, { id: 7, name: "Last 7 days" }, { id: 30, name: "Last 30 days" }];
const item = "min-h-11 cursor-pointer rounded-xl px-3 text-sm focus:bg-selected";

function MediaLibrary() {
  const raw = Route.useSearch();
  const search = { q: raw.q ?? "", category: raw.category ?? "", kind: raw.kind ?? "", days: raw.days ?? 0, folder: raw.folder ?? "" };
  const navigate = Route.useNavigate();
  const { media, now, addMedia, renameAsset, replaceAsset, moveAsset, deleteAsset, createFolder, extraFolders } = useWorkspace();
  const set = (patch: MediaSearch) => void navigate({ to: ".", search: (prev) => compact({ ...search, ...prev, ...patch } as Required<MediaSearch>), replace: true });
  const category = mediaCategories.find((c) => c === search.category);
  const list = filterMedia(media, search, now);
  const folders = [...new Set([...media.filter((a) => !category || a.category === category).map((a) => a.folder).filter(Boolean), ...extraFolders])].sort();
  const input = useRef<HTMLInputElement>(null);
  const replaceInput = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const [preview, setPreview] = useState<MediaAsset | null>(null);
  const [rename, setRename] = useState<{ asset: MediaAsset; name: string } | null>(null);
  const [del, setDel] = useState<MediaAsset | null>(null);
  const [replacing, setReplacing] = useState<string | null>(null);
  const [folderModal, setFolderModal] = useState(false);
  const [folderName, setFolderName] = useState("");

  const upload = (files: File[]) => {
    if (files.length) addMedia(files, category ?? (files[0]?.type.startsWith("video/") ? "Videos" : "Other"), search.folder);
  };
  const drop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDrag(false);
    upload(Array.from(e.dataTransfer.files));
  };

  return (
    <AppShell crumbs={[<Link key="w" to="/workspace" className={crumbLink}>Home</Link>, "Media Library"]}>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-[40px] leading-tight text-foreground">Media Library</h1>
          <p className="mt-1 text-sm text-text-secondary">One home for every file. Any product can reuse these without uploading again.</p>
        </div>
        <div className="flex gap-2">
          <Btn variant="secondary" onClick={() => setFolderModal(true)}><FolderPlus aria-hidden="true" />New folder</Btn>
          <Btn onClick={() => input.current?.click()}><Upload aria-hidden="true" />Upload</Btn>
        </div>
      </div>

      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        <Chip active={!category} onClick={() => set({ category: "", folder: "" })}>All</Chip>
        {mediaCategories.map((c) => <Chip key={c} active={category === c} onClick={() => set({ category: c, folder: "" })}>{c}</Chip>)}
      </div>
      <div className="mb-6 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto_auto]">
        <SearchField value={search.q} onChange={(q) => set({ q })} placeholder="Search files" label="Search files" />
        <select aria-label="File type" className={cn(inputStyles, "rounded-full sm:w-36")} value={search.kind} onChange={(e) => set({ kind: e.target.value })}>{kinds.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}</select>
        <select aria-label="Date added" className={cn(inputStyles, "rounded-full sm:w-36")} value={search.days} onChange={(e) => set({ days: Number(e.target.value) })}>{ranges.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select>
        <select aria-label="Folder" className={cn(inputStyles, "rounded-full sm:w-44")} value={search.folder} onChange={(e) => set({ folder: e.target.value })}>
          <option value="">All folders</option>
          {folders.map((f) => <option key={f} value={f}>{f}</option>)}
        </select>
      </div>

      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={drop}
        className={cn("rounded-card transition-colors", drag && "bg-selected outline-2 outline-dashed outline-primary")}
      >
        {list.length ? (
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {list.map((asset) => (
              <li key={asset.id}>
                <Card className="group overflow-hidden">
                  <button type="button" onClick={() => setPreview(asset)} className="relative block aspect-square w-full focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring" aria-label={`Preview ${asset.name}`}>
                    {asset.status === "failed" ? <span className="grid size-full place-items-center bg-cream text-status-failed"><ImageOff aria-hidden="true" className="size-6" /></span> : <AssetThumb asset={asset} />}
                    {asset.status === "processing" ? <span className="absolute inset-x-0 bottom-0 bg-panel/90 py-1 text-center text-[11px] text-status-processing">Processing…</span> : null}
                    {asset.isSample ? <span className="absolute left-2 top-2 rounded-full bg-panel/90 px-2 py-0.5 text-[10px] text-text-secondary">Sample</span> : null}
                  </button>
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-1 p-2.5 pl-3">
                    <div className="min-w-0">
                      <p className="truncate text-[13px] text-foreground">{asset.name}</p>
                      <p className="truncate text-[11px] text-text-muted">{formatBytes(asset.size)}{asset.width ? ` · ${asset.width}×${asset.height}` : ""} · {formatShortDate(new Date(asset.createdAt).toISOString().slice(0, 10))}</p>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger className="grid size-10 place-items-center rounded-full text-text-secondary hover:bg-selected focus-visible:outline-2 focus-visible:outline-ring" aria-label={`Actions for ${asset.name}`}><MoreHorizontal aria-hidden="true" className="size-4" /></DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="ds-glass w-52 rounded-2xl border-border p-2 text-foreground">
                        <DropdownMenuItem className={item} onSelect={() => setPreview(asset)}>Preview</DropdownMenuItem>
                        <DropdownMenuItem className={item} onSelect={() => setRename({ asset, name: asset.name })}>Rename</DropdownMenuItem>
                        <DropdownMenuItem className={item} onSelect={() => { setReplacing(asset.id); replaceInput.current?.click(); }}>Replace</DropdownMenuItem>
                        <DropdownMenuSub>
                          <DropdownMenuSubTrigger className={item}>Move to folder</DropdownMenuSubTrigger>
                          <DropdownMenuSubContent className="ds-glass rounded-2xl border-border p-2 text-foreground">
                            <DropdownMenuItem className={item} onSelect={() => moveAsset(asset.id, "")}>No folder</DropdownMenuItem>
                            {folders.map((f) => <DropdownMenuItem key={f} className={item} onSelect={() => moveAsset(asset.id, f)}>{f}</DropdownMenuItem>)}
                          </DropdownMenuSubContent>
                        </DropdownMenuSub>
                        <DropdownMenuSeparator className="bg-border" />
                        <DropdownMenuItem className={cn(item, "text-status-failed focus:text-status-failed")} onSelect={() => setDel(asset)}>Delete</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState icon={Upload} title={media.length ? "No files match" : "Your library is empty"} body={media.length ? "Try another category, type or date." : "Drop files here, or upload your logo and watermark first."} action={<Btn onClick={() => input.current?.click()}>Upload files</Btn>} />
        )}
      </div>
      <LimitNotice kind="upload" className="mt-4" />
      <p className="mt-4 text-xs text-text-muted">Drag files anywhere on the grid to add them{category ? ` to ${category}` : ""}. Files stay on this device until accounts arrive.</p>

      <input ref={input} type="file" multiple className="sr-only" aria-label="Upload files" onChange={(e) => { upload(Array.from(e.target.files ?? [])); e.target.value = ""; }} />
      <input ref={replaceInput} type="file" className="sr-only" aria-label="Replace file" onChange={(e) => { const file = e.target.files?.[0]; if (file && replacing) replaceAsset(replacing, file); setReplacing(null); e.target.value = ""; }} />

      <Modal open={preview !== null} onOpenChange={(o) => { if (!o) setPreview(null); }} title={preview?.name ?? ""} description={preview ? `${preview.category}${preview.folder ? ` · ${preview.folder}` : ""} · ${formatBytes(preview.size)}${preview.width ? ` · ${preview.width}×${preview.height}` : ""}` : ""} className="max-w-3xl">
        {preview ? (
          preview.kind === "image" ? <img src={preview.url} alt={preview.name} className="max-h-[65vh] w-full rounded-xl object-contain" /> :
          preview.kind === "video" ? <video src={preview.url} controls className="max-h-[65vh] w-full rounded-xl" /> :
          <a href={preview.url} download={preview.name} className="text-sm text-accent-text underline">Download {preview.name}</a>
        ) : null}
      </Modal>
      <Modal open={rename !== null} onOpenChange={(o) => { if (!o) setRename(null); }} title="Rename file" footer={<><Btn variant="secondary" onClick={() => setRename(null)}>Cancel</Btn><Btn disabled={!rename?.name.trim()} onClick={() => { if (rename) renameAsset(rename.asset.id, rename.name.trim()); setRename(null); }}>Save</Btn></>}>
        {rename ? <Field label="File name"><input className={inputStyles} value={rename.name} onChange={(e) => setRename({ ...rename, name: e.target.value })} autoFocus /></Field> : null}
      </Modal>
      <Modal open={folderModal} onOpenChange={setFolderModal} title="New folder" {...(category ? { description: `Inside ${category}` } : {})} footer={<><Btn variant="secondary" onClick={() => setFolderModal(false)}>Cancel</Btn><Btn disabled={!folderName.trim()} onClick={() => { createFolder(folderName.trim()); set({ folder: folderName.trim() }); setFolderName(""); setFolderModal(false); }}>Create</Btn></>}>
        <Field label="Folder name"><input className={inputStyles} value={folderName} onChange={(e) => setFolderName(e.target.value)} placeholder="Aisha & Fahad" autoFocus /></Field>
      </Modal>
      <ConfirmModal open={del !== null} onOpenChange={(o) => { if (!o) setDel(null); }} title={`Delete ${del?.name ?? "file"}?`} description="It disappears from the library and won’t be offered in pickers any more." confirmLabel="Delete file" onConfirm={() => { if (del) deleteAsset(del.id); }} />
    </AppShell>
  );
}
