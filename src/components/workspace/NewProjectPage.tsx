import { useEffect, useRef, useState, type DragEvent, type FormEvent, type KeyboardEvent, type MouseEvent } from "react";
import { useNavigate } from "@tanstack/react-router";
import { format, parseISO } from "date-fns";
import { ArrowLeft, CalendarIcon, ImagePlus, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Calendar } from "@/components/ui/calendar";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useIsMobile } from "@/hooks/use-mobile";
import { canCreate, coverError, formatBytes, hasTyped, projectTitle, tidyName, type NewProjectKind } from "@/lib/new-project";
import { cn } from "@/lib/utils";

import { AppShell } from "./AppShell";
import { useWorkspace } from "./WorkspaceStore";

type Config = { title: string; subtitle: string; button: string; caption: string };
const CONFIG: Record<NewProjectKind, Config> = {
  album: { title: "New album", subtitle: "Add the couple and the wedding date. You can upload photos next.", button: "Create album", caption: "Preview of your album cover" },
  invitation: { title: "New invitation", subtitle: "Add the couple and the wedding date to start your invitation.", button: "Create invitation", caption: "Preview of your invitation cover" },
  liveShare: { title: "New live share", subtitle: "Add the couple and the wedding date. Guests will share photos by QR.", button: "Create live share", caption: "Preview of your live share cover" },
};

const input = "h-[52px] w-full rounded-[14px] border border-[#E4DBCD] bg-home-surface px-4 text-base text-home-ink placeholder:text-[#A89E90] outline-hidden transition-shadow focus:border-home-bronze focus:ring-3 focus:ring-home-bronze/15 aria-invalid:border-[#B4533C] disabled:opacity-50";
const label = "mb-2 block text-[13px] font-medium text-[#6B6358]";
const primary = "inline-flex h-[52px] items-center justify-center gap-2 rounded-[14px] bg-home-bronze px-6 text-base font-semibold text-white hover:bg-[#7A5C34] disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-home-bronze";

function Preview({ names, date, cover, focus, onFocus, compact }: { names: string; date: string; cover: string | null; focus: { x: number; y: number }; onFocus?: (f: { x: number; y: number }) => void; compact?: boolean }) {
  const pick = (e: MouseEvent<HTMLDivElement>) => {
    if (!cover || !onFocus) return;
    const r = e.currentTarget.getBoundingClientRect();
    onFocus({ x: Math.round(((e.clientX - r.left) / r.width) * 100), y: Math.round(((e.clientY - r.top) / r.height) * 100) });
  };
  return (
    <div onClick={pick} title={cover && onFocus ? "Click to choose the photo's focus point" : undefined}
      className={cn("relative overflow-hidden rounded-[14px] ring-1 ring-inset ring-home-line", compact ? "h-[160px]" : "aspect-[4/5]", cover ? "cursor-crosshair" : "bg-linear-to-b from-[#F3EADB] to-[#EADFCB]")}>
      {cover ? (<><img src={cover} alt="" className="absolute inset-0 size-full object-cover" style={{ objectPosition: `${focus.x}% ${focus.y}%` }} /><div className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-black/55 to-transparent" /></>) : null}
      <div className={cn("absolute inset-x-0 bottom-0 p-6 text-center", cover ? "text-white" : "text-home-ink")}>
        <p key={names} className={cn("font-display font-medium leading-tight animate-in fade-in duration-150 motion-reduce:animate-none", compact ? "text-2xl" : "text-[32px]", !names && "opacity-35")}>{names || "Shahna & Shihab"}</p>
        <p className={cn("mt-2 text-[13px] uppercase tracking-[0.12em]", cover ? "text-white/90" : "text-home-ink-muted")}>{date}</p>
      </div>
    </div>
  );
}

export function NewProjectPage({ kind }: { kind: NewProjectKind }) {
  const cfg = CONFIG[kind];
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const { createEvent, addMedia, updateProject } = useWorkspace();
  const [f, setF] = useState({ partner1: "", partner2: "", date: "", dateUndecided: false });
  const [touched, setTouched] = useState({ partner1: false, partner2: false });
  const [file, setFile] = useState<File | null>(null);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [fileErr, setFileErr] = useState<string | null>(null);
  const [focus, setFocus] = useState({ x: 50, y: 50 });
  const [drag, setDrag] = useState(false);
  const [dateOpen, setDateOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const busy = useRef(false);

  useEffect(() => () => { if (coverUrl) URL.revokeObjectURL(coverUrl); }, [coverUrl]);

  const ok = canCreate(f);
  const names = projectTitle(f.partner1, f.partner2);
  const dateObj = f.date ? parseISO(f.date) : undefined;
  const dateLine = f.dateUndecided ? "Date to be set" : dateObj ? format(dateObj, "d MMMM yyyy") : "Wedding date";

  const choose = (picked: File | undefined) => {
    if (!picked) return;
    const err = coverError(picked);
    setFileErr(err);
    if (err) return;
    setFile(picked);
    setFocus({ x: 50, y: 50 });
    setCoverUrl(URL.createObjectURL(picked));
  };
  const removeCover = () => { setFile(null); setCoverUrl(null); setFileErr(null); };
  const onDrop = (e: DragEvent<HTMLDivElement>) => { e.preventDefault(); setDrag(false); choose(e.dataTransfer.files[0]); };
  const dropKey = (e: KeyboardEvent<HTMLDivElement>) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fileRef.current?.click(); } };

  const leave = () => {
    if (hasTyped({ ...f, hasCover: !!file })) setConfirm(true);
    else void navigate({ to: "/workspace" });
  };

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    setTouched({ partner1: true, partner2: true });
    if (!ok || busy.current) return;
    busy.current = true;
    setSaving(true);
    try {
      const id = createEvent({ partner1: tidyName(f.partner1), partner2: tidyName(f.partner2), date: f.dateUndecided ? "" : f.date });
      if (file) {
        try {
          const [asset] = addMedia([file], "Wedding Photos", names);
          if (!asset) throw new Error("no asset");
          updateProject(id, (p) => ({ ...p, cover: asset.url }));
        } catch {
          toast("Project created. Cover photo couldn't be uploaded, add it later.");
        }
      }
      if (kind === "album") void navigate({ to: "/workspace/event/$id/album/upload", params: { id } });
      else if (kind === "invitation") void navigate({ to: "/workspace/event/$id/invite", params: { id } });
      else {
        toast("Wedding created. Live Share QR setup is coming soon.");
        void navigate({ to: "/workspace/event/$id", params: { id } });
      }
    } catch {
      toast.error("Couldn't create the project. Please try again.");
      busy.current = false;
      setSaving(false);
    }
  };

  const nameErr = (k: "partner1" | "partner2") => touched[k] && !f[k].trim();

  const calendar = (
    <Calendar mode="single" selected={dateObj} {...(dateObj ? { defaultMonth: dateObj } : {})} onSelect={(d) => { setF({ ...f, date: d ? format(d, "yyyy-MM-dd") : "" }); setDateOpen(false); }} initialFocus className="pointer-events-auto p-3" />
  );
  const dateTrigger = (
    <button type="button" id="np-date" disabled={f.dateUndecided} onClick={() => setDateOpen(true)} className={cn(input, "flex items-center gap-3 text-left", !dateObj && "text-[#A89E90]")}>
      <CalendarIcon aria-hidden="true" className="size-4 text-home-bronze" />
      {dateObj ? format(dateObj, "d MMM yyyy") : "Pick a date"}
    </button>
  );

  return (
    <AppShell title={cfg.title} contentClassName="mx-auto w-full max-w-[1120px] animate-in fade-in duration-150 motion-reduce:animate-none">
      <div className="px-4 pb-32 pt-4 md:px-10 md:pb-10 md:pt-10">
        <div className="flex items-center justify-between">
          <button type="button" onClick={leave} className="inline-flex min-h-11 items-center gap-1.5 text-sm text-home-ink-muted hover:text-home-ink focus-visible:outline-2 focus-visible:outline-home-bronze">
            <ArrowLeft aria-hidden="true" className="size-4" />{isMobile ? "Back" : "Back to Home"}
          </button>
          <button type="button" onClick={leave} className="min-h-11 text-sm text-home-ink-muted hover:text-home-ink md:hidden">Cancel</button>
        </div>
        <h1 className="mt-4 font-display text-[32px] font-medium leading-tight text-home-ink md:mt-6 md:text-[44px]">{cfg.title}</h1>
        <p className="mt-2 text-base text-home-ink-muted">{cfg.subtitle}</p>

        <div className="mx-auto mt-8 grid max-w-[640px] gap-8 lg:mt-10 lg:max-w-none lg:grid-cols-12 lg:gap-12">
          <aside className="lg:order-2 lg:col-span-5" aria-label="Live preview">
            <div className="rounded-[20px] border border-home-line bg-home-surface p-3 shadow-home-card lg:sticky lg:top-24">
              <div className="md:hidden"><Preview compact names={names} date={dateLine} cover={coverUrl} focus={focus} /></div>
              <div className="hidden md:block"><Preview names={names} date={dateLine} cover={coverUrl} focus={focus} onFocus={setFocus} /></div>
              <p className="px-1 pb-1 pt-3 text-[13px] text-home-ink-muted">{cfg.caption}{coverUrl ? " · click the photo to set its focus" : ""}</p>
            </div>
          </aside>

          <form onSubmit={submit} noValidate className="rounded-[20px] border border-home-line bg-home-surface p-5 shadow-home-card md:p-8 lg:order-1 lg:col-span-7">
            <div className="grid gap-6">
              <div className="grid gap-6 sm:grid-cols-2">
                {(["partner1", "partner2"] as const).map((k, i) => (
                  <div key={k}>
                    <label htmlFor={`np-${k}`} className={label}>Partner {i + 1}</label>
                    <input id={`np-${k}`} autoFocus={i === 0} className={input} placeholder={i === 0 ? "e.g. Shahna" : "e.g. Shihab"} value={f[k]}
                      onChange={(e) => setF({ ...f, [k]: e.target.value })} onBlur={() => setTouched((t) => ({ ...t, [k]: true }))}
                      aria-invalid={nameErr(k)} aria-describedby={nameErr(k) ? `np-${k}-err` : undefined} />
                    <p id={`np-${k}-err`} aria-live="polite" className="mt-1.5 min-h-0 text-[13px] text-[#B4533C]">{nameErr(k) ? "Please add a name" : ""}</p>
                  </div>
                ))}
              </div>

              <div>
                <label htmlFor="np-date" className={label}>Wedding date</label>
                {isMobile ? (
                  <>
                    {dateTrigger}
                    <Drawer open={dateOpen} onOpenChange={setDateOpen}>
                      <DrawerContent className="items-center pb-[env(safe-area-inset-bottom)]"><DrawerTitle className="pt-4 text-base">Wedding date</DrawerTitle>{calendar}</DrawerContent>
                    </Drawer>
                  </>
                ) : (
                  <Popover open={dateOpen} onOpenChange={setDateOpen}>
                    <PopoverTrigger asChild>{dateTrigger}</PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">{calendar}</PopoverContent>
                  </Popover>
                )}
                <label className="mt-3 inline-flex min-h-11 cursor-pointer items-center gap-2.5 text-sm text-home-ink">
                  <input type="checkbox" className="size-4 accent-[#8A6A3E]" checked={f.dateUndecided} onChange={(e) => setF({ ...f, dateUndecided: e.target.checked })} />
                  Date not decided yet
                </label>
              </div>

              <div>
                <span id="np-cover-label" className={label}>Cover photo (optional)</span>
                <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => { choose(e.target.files?.[0]); e.target.value = ""; }} />
                {file && coverUrl ? (
                  <div className="flex items-center gap-4 rounded-[14px] border border-home-line p-3">
                    <img src={coverUrl} alt="" className="size-14 shrink-0 rounded-[10px] object-cover" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-home-ink">{file.name}</p>
                      <p className="text-[13px] text-home-ink-muted">{formatBytes(file.size)}</p>
                    </div>
                    <button type="button" onClick={() => fileRef.current?.click()} className="min-h-11 px-1 text-sm font-medium text-home-bronze hover:underline">Replace</button>
                    <button type="button" onClick={removeCover} className="min-h-11 px-1 text-sm text-home-ink-muted hover:text-home-ink hover:underline">Remove</button>
                  </div>
                ) : (
                  <div role="button" tabIndex={0} aria-labelledby="np-cover-label" aria-describedby="np-cover-hint" onClick={() => fileRef.current?.click()} onKeyDown={dropKey}
                    onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={onDrop}
                    className={cn("flex h-[120px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[14px] border-[1.5px] border-dashed text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-home-bronze", drag ? "border-home-bronze bg-home-bronze-soft" : "border-home-line-hover bg-home-row-hover hover:border-home-bronze hover:bg-home-bronze-soft")}>
                    <ImagePlus aria-hidden="true" className="size-[22px] text-home-bronze" strokeWidth={1.5} />
                    <span className="text-sm text-home-ink">Drag a photo here or click to choose</span>
                    <span id="np-cover-hint" className="text-[13px] text-home-ink-muted">JPG, PNG or WebP, up to 10 MB</span>
                  </div>
                )}
                <p aria-live="polite" className="mt-1.5 text-[13px] text-[#B4533C]">{fileErr ?? ""}</p>
              </div>

              <div className="fixed inset-x-0 bottom-0 z-30 bg-home-surface px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgba(60,40,20,0.08)] md:static md:flex md:items-center md:justify-between md:bg-transparent md:p-0 md:shadow-none">
                <button type="submit" disabled={!ok || saving} className={cn(primary, "w-full md:w-auto")}>
                  {saving ? <Loader2 aria-hidden="true" className="size-4 animate-spin" /> : null}{saving ? "Creating…" : cfg.button}
                </button>
                <button type="button" onClick={leave} className="hidden min-h-11 px-3 text-sm text-home-ink-muted hover:text-home-ink md:inline-flex md:items-center">Cancel</button>
              </div>
            </div>
          </form>
        </div>
      </div>

      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard this project?</AlertDialogTitle>
            <AlertDialogDescription>What you've typed won't be saved.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep editing</AlertDialogCancel>
            <AlertDialogAction onClick={() => void navigate({ to: "/workspace" })}>Discard</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppShell>
  );
}

