import { useRef, useState, type FormEvent } from "react";
import { useNavigate } from "@tanstack/react-router";
import { format, parseISO } from "date-fns";
import { ArrowLeft, CalendarIcon, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Calendar } from "@/components/ui/calendar";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useIsMobile } from "@/hooks/use-mobile";
import { canCreate, hasTyped, tidyName, type NewProjectKind } from "@/lib/new-project";
import { cn } from "@/lib/utils";

import { AppShell } from "./AppShell";
import { useWorkspace } from "./WorkspaceStore";

type Config = { title: string; subtitle: string; button: string; noun: string };
const CONFIG: Record<NewProjectKind, Config> = {
  album: { title: "New album", subtitle: "Add the couple and the wedding date.", button: "Create album", noun: "album" },
  invitation: { title: "New invitation", subtitle: "Add the couple and the wedding date to start your invitation.", button: "Create invitation", noun: "invitation" },
  liveShare: { title: "New live share", subtitle: "Add the couple and the wedding date for guest photo sharing.", button: "Create live share", noun: "live share" },
};

const input = "h-[52px] w-full rounded-[14px] border border-[#E4DBCD] bg-home-surface px-4 text-base text-home-ink placeholder:text-[#A89E90] outline-hidden transition-shadow focus:border-home-bronze focus:ring-3 focus:ring-home-bronze/15 focus-visible:border-home-bronze focus-visible:ring-3 focus-visible:ring-home-bronze/15 aria-invalid:border-[#B4533C]";
const label = "mb-2 block text-[13px] font-medium text-[#6B6358]";
const primary = "inline-flex h-[52px] items-center justify-center gap-2 rounded-[14px] bg-home-bronze px-6 text-base font-semibold text-white hover:bg-[#7A5C34] disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-home-bronze";
const textLink = "inline-flex min-h-11 items-center gap-1.5 text-sm text-[#7A7165] hover:text-[#2B2620] focus-visible:outline-2 focus-visible:outline-home-bronze";

export function NewProjectPage({ kind }: { kind: NewProjectKind }) {
  const cfg = CONFIG[kind];
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const { createEvent } = useWorkspace();
  const [f, setF] = useState({ partner1: "", partner2: "", date: "", dateUndecided: false });
  const [touched, setTouched] = useState({ partner1: false, partner2: false });
  const [dateOpen, setDateOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  const refs = { partner1: useRef<HTMLInputElement>(null), partner2: useRef<HTMLInputElement>(null), date: useRef<HTMLButtonElement>(null) };

  const ok = canCreate(f);
  const dateObj = f.date ? parseISO(f.date) : undefined;

  const leave = () => {
    if (hasTyped(f)) setConfirm(true);
    else void navigate({ to: "/workspace" });
  };

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    if (busy.current) return;
    if (!ok) {
      setTouched({ partner1: true, partner2: true });
      if (!f.partner1.trim()) refs.partner1.current?.focus();
      else if (!f.partner2.trim()) refs.partner2.current?.focus();
      else refs.date.current?.focus();
      return;
    }
    busy.current = true;
    setSaving(true);
    try {
      const id = createEvent({ partner1: tidyName(f.partner1), partner2: tidyName(f.partner2), date: f.dateUndecided ? "" : f.date });
      if (kind === "album") void navigate({ to: "/workspace/event/$id/album/upload", params: { id } });
      else if (kind === "invitation") void navigate({ to: "/workspace/event/$id/invite", params: { id } });
      else {
        toast("Wedding created. Live Share QR setup is coming soon.");
        void navigate({ to: "/workspace/event/$id", params: { id } });
      }
    } catch {
      toast.error(`Couldn't create the ${cfg.noun}. Please try again.`);
      busy.current = false;
      setSaving(false);
    }
  };

  const nameErr = (k: "partner1" | "partner2") => touched[k] && !f[k].trim();

  const calendar = (
    <Calendar mode="single" selected={dateObj} {...(dateObj ? { defaultMonth: dateObj } : {})} onSelect={(d) => { setF((s) => ({ ...s, date: d ? format(d, "yyyy-MM-dd") : "" })); setDateOpen(false); }} initialFocus className="pointer-events-auto p-3" />
  );
  const dateTrigger = (
    <button ref={refs.date} type="button" id="np-date" disabled={f.dateUndecided} onClick={() => setDateOpen(true)}
      className={cn(input, "flex items-center gap-3 text-left disabled:cursor-not-allowed disabled:border-[#EDE6DA] disabled:bg-[#F6F2EB]", !dateObj && "text-[#A89E90]")}>
      <CalendarIcon aria-hidden="true" className="size-4 shrink-0 text-home-bronze" />
      {f.dateUndecided ? null : dateObj ? format(dateObj, "d MMM yyyy") : "Pick a date"}
    </button>
  );

  return (
    <AppShell title={cfg.title} contentClassName="max-w-[592px] px-4 pt-12 sm:px-4 sm:pt-12 animate-in fade-in duration-150 motion-reduce:animate-none">
      <div className="pb-32 md:pb-10">
        <div className="flex items-center justify-between">
          <button type="button" onClick={leave} className={textLink}><ArrowLeft aria-hidden="true" className="size-4" />Back to Home</button>
          <button type="button" onClick={leave} className={cn(textLink, "md:hidden")}>Cancel</button>
        </div>
        <h1 className="mt-6 font-display text-[32px] font-medium leading-tight text-[#2B2620] md:text-[44px]">{cfg.title}</h1>
        <p className="mt-2 text-base text-[#7A7165]">{cfg.subtitle}</p>

        <form onSubmit={submit} noValidate className="mt-8 rounded-[20px] border border-[#ECE5DA] bg-home-surface p-5 shadow-[0_1px_2px_rgba(60,40,20,0.04)] md:p-8">
          <div className="grid gap-6">
            <div className="grid gap-6 md:grid-cols-2 md:gap-4">
              {(["partner1", "partner2"] as const).map((k, i) => (
                <div key={k}>
                  <label htmlFor={`np-${k}`} className={label}>Partner {i + 1}</label>
                  <input ref={refs[k]} id={`np-${k}`} autoFocus={i === 0} className={input} placeholder={i === 0 ? "e.g. Shahna" : "e.g. Shihab"} value={f[k]}
                    onChange={(e) => setF((s) => ({ ...s, [k]: e.target.value }))} onBlur={() => setTouched((t) => ({ ...t, [k]: true }))}
                    aria-invalid={nameErr(k)} aria-describedby={`np-${k}-err`} />
                  <p id={`np-${k}-err`} aria-live="polite" className="mt-1.5 text-[13px] text-[#B4533C] empty:mt-0">{nameErr(k) ? "Please add a name" : ""}</p>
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
              <label className="mt-3 inline-flex min-h-11 cursor-pointer items-center gap-2.5 text-sm text-[#6B6358]">
                <input type="checkbox" className="size-[18px] accent-[#8A6A3E]" checked={f.dateUndecided}
                  onChange={(e) => { const on = e.target.checked; setF((s) => ({ ...s, dateUndecided: on, date: on ? "" : s.date })); }} />
                Date not decided yet
              </label>
            </div>
          </div>

          <div className="fixed inset-x-0 bottom-0 z-30 bg-home-surface px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgba(60,40,20,0.08)] md:static md:mt-2 md:flex md:items-center md:justify-between md:bg-transparent md:p-0 md:shadow-none">
            <button type="submit" aria-disabled={!ok} disabled={saving} className={cn(primary, "w-full md:w-auto", !ok && "opacity-45")}>
              {saving ? <Loader2 aria-hidden="true" className="size-4 animate-spin motion-reduce:animate-none" /> : null}{saving ? "Creating…" : cfg.button}
            </button>
            <button type="button" onClick={leave} className="hidden min-h-11 px-3 text-sm text-[#7A7165] hover:text-[#2B2620] md:inline-flex md:items-center">Cancel</button>
          </div>
        </form>
      </div>

      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard this {cfg.noun}?</AlertDialogTitle>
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
