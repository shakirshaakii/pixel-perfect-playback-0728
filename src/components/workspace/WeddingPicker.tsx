import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Plus } from "lucide-react";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { eventDateLabel } from "@/lib/home-model";
import { canCreateEvent, coupleName, sortProjects, type Project } from "@/lib/workspace-model";
import { cn } from "@/lib/utils";

import { Btn, inputStyles } from "./kit";
import { useWorkspace } from "./WorkspaceStore";

export type PickerProduct = "album" | "invitation";

/** Where each product opens for a wedding. Album: Gallery Builder once it exists, else its upload step. */
export function useOpenProduct() {
  const navigate = useNavigate();
  return (product: PickerProduct, project: Pick<Project, "id" | "album">) => {
    if (product === "invitation") return void navigate({ to: "/workspace/event/$id/invite", params: { id: project.id } });
    if (project.album) return void navigate({ to: "/workspace/event/$id/album", params: { id: project.id } });
    return void navigate({ to: "/workspace/event/$id/album/upload", params: { id: project.id } });
  };
}

/** Pick an existing wedding or create one (two names + date) with the same create-event logic, then open the product. */
export function WeddingPickerPanel({ product, onDone }: { product: PickerProduct; onDone?: () => void }) {
  const { projects, createEvent } = useWorkspace();
  const open = useOpenProduct();
  const [q, setQ] = useState("");
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ partner1: "", partner2: "", date: "" });
  const [tried, setTried] = useState(false);
  const weddings = useMemo(() => {
    const needle = q.trim().toLocaleLowerCase();
    return sortProjects(projects.filter((p) => p.status !== "Archived"), "edited").filter((p) => !needle || coupleName(p).toLocaleLowerCase().includes(needle)).slice(0, 6);
  }, [projects, q]);
  const ok = canCreateEvent(form);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setTried(true);
    if (!ok) return;
    const id = createEvent(form);
    onDone?.();
    open(product, { id, album: null });
  };

  return (
    <div>
      {creating ? (
        <form onSubmit={submit} noValidate className="grid gap-2.5 p-1">
          <p className="text-sm font-medium text-foreground">New wedding</p>
          <div className="grid grid-cols-2 gap-2">
            <input aria-label="Partner 1" placeholder="Partner 1" className={inputStyles} value={form.partner1} onChange={(e) => setForm({ ...form, partner1: e.target.value })} autoFocus aria-invalid={tried && !form.partner1.trim()} />
            <input aria-label="Partner 2" placeholder="Partner 2" className={inputStyles} value={form.partner2} onChange={(e) => setForm({ ...form, partner2: e.target.value })} aria-invalid={tried && !form.partner2.trim()} />
          </div>
          <input aria-label="Wedding date" type="date" className={inputStyles} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          {tried && !ok ? <p role="alert" className="text-xs text-status-failed">Add both names to create the wedding.</p> : null}
          <div className="flex gap-2">
            <Btn type="submit" className="flex-1">Create and open</Btn>
            <Btn type="button" variant="ghost" onClick={() => setCreating(false)}>Back</Btn>
          </div>
        </form>
      ) : (
        <>
          <input type="search" aria-label="Find a wedding" placeholder="Find a wedding" value={q} onChange={(e) => setQ(e.target.value)} className={cn(inputStyles, "h-10")} />
          <ul className="mt-2 grid max-h-64 gap-0.5 overflow-y-auto" aria-label="Weddings">
            {weddings.map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => { onDone?.(); open(product, p); }} className="flex min-h-11 w-full flex-col justify-center rounded-xl px-3 py-1.5 text-left hover:bg-selected focus-visible:outline-2 focus-visible:outline-ring">
                  <span className="truncate text-sm text-foreground">{coupleName(p)}</span>
                  <span className="text-xs text-text-secondary">{eventDateLabel(p)}</span>
                </button>
              </li>
            ))}
            {!weddings.length ? <li className="px-3 py-4 text-center text-sm text-text-secondary">{q ? "No wedding with that name." : "No weddings yet."}</li> : null}
          </ul>
          <button type="button" onClick={() => setCreating(true)} className="mt-1 flex min-h-11 w-full items-center gap-2 rounded-xl border-t border-border px-3 pt-1 text-sm text-accent-text hover:bg-selected focus-visible:outline-2 focus-visible:outline-ring">
            <Plus aria-hidden="true" className="size-4" /> New wedding
          </button>
        </>
      )}
    </div>
  );
}

export function WeddingPicker({ product, children, label }: { product: PickerProduct; children: ReactNode; label: string }) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent align="start" aria-label={label} className="ds-glass w-80 rounded-2xl border-border p-3 text-foreground">
        <p className="px-1 pb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">{label}</p>
        <WeddingPickerPanel product={product} onDone={() => setOpen(false)} />
      </PopoverContent>
    </Popover>
  );
}
