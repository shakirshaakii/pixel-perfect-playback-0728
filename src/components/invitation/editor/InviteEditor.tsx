/**
 * Steps 2 and 3 of the Invitation Studio, one shell for every format:
 * top bar · tool rail · ~400px panel · live preview (Desktop/Mobile, fullscreen, replay).
 * On phones: preview on top, a chip row of tools and a bottom sheet with three heights.
 */
import { useEffect, useState, type ComponentType } from "react";
import { CalendarDays, Check, CircleAlert, ClipboardList, ImageIcon, LayoutTemplate, Palette, Sparkles, Type, Users } from "lucide-react";
import { toast } from "sonner";

import { SaveStatus } from "@/components/workspace/AppShell";
import { emptyFilters, formatInfo, templateById, type TemplateFilters, type ToolId } from "@/lib/invitation/catalogue";
import { canPublish, invitationTitle, publishChecklist, switchTemplate } from "@/lib/invitation/model";
import { slotLabels } from "@/lib/invitation/wording";
import { coupleName } from "@/lib/workspace-model";
import { cn } from "@/lib/utils";

import { InvitePreview, type Device } from "../InvitePreview";
import { DeviceToggle, FullscreenPreview, StudioTopBar } from "../StudioChrome";
import { TemplateLibrary } from "../TemplateLibrary";
import { useEditor } from "./EditorContext";
import { DesignTool, DetailsTool, EventsTool, PhotosTool, WordingTool } from "./tools";
import { RsvpPreview, RsvpProvider, RsvpTool } from "../rsvp/RsvpTool";

const toolMeta: Record<ToolId, { label: string; icon: ComponentType<{ className?: string; strokeWidth?: number; "aria-hidden"?: boolean }> }> = {
  details: { label: "Details", icon: ClipboardList },
  events: { label: "Events", icon: CalendarDays },
  wording: { label: "Wording", icon: Type },
  photos: { label: "Photos", icon: ImageIcon },
  design: { label: "Design", icon: Palette },
  extras: { label: "Extras", icon: Sparkles },
  rsvp: { label: "RSVP", icon: Users },
};

const dataToDetails = new Set(["partner1", "partner2", "date", "venue", "time", "address", "surname1", "surname2", "parents", "monogram"]);

function useIsPhone(): boolean {
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    const q = window.matchMedia("(max-width: 767px)");
    const update = () => setPhone(q.matches);
    update();
    q.addEventListener("change", update);
    return () => q.removeEventListener("change", update);
  }, []);
  return phone;
}

function ToolPanel({ tool, onChangeTemplate }: { tool: ToolId; onChangeTemplate: () => void }) {
  if (tool === "rsvp") return <RsvpTool />;
  if (tool === "details") return <DetailsTool />;
  if (tool === "events") return <EventsTool />;
  if (tool === "wording") return <WordingTool />;
  if (tool === "photos") return <PhotosTool />;
  if (tool === "design") return <DesignTool onChangeTemplate={onChangeTemplate} />;
  return null;
}

function PublishPanel() {
  const { inv, template, shared } = useEditor();
  const items = publishChecklist(shared, inv, template);
  const ready = canPublish(items);
  return (
    <div>
      <section className="border-b border-border px-5 py-5">
        <h3 className="text-[13px] font-medium text-foreground">Before you publish</h3>
        <p className="mt-1 text-xs leading-5 text-text-muted">Only names, date and venue are required. Optional gaps never block you.</p>
        <ul className="mt-4 space-y-2">
          {items.map((item) => (
            <li key={item.id} className="grid grid-cols-[20px_minmax(0,1fr)] gap-2 text-[13px]">
              {item.ok ? <Check aria-hidden="true" className="mt-0.5 size-4 text-status-complete" /> : <CircleAlert aria-hidden="true" className={cn("mt-0.5 size-4", item.required ? "text-status-failed" : "text-text-muted")} />}
              <span className="min-w-0">
                <span className="text-foreground">{item.label}</span>
                {item.required ? null : <span className="text-text-muted"> · optional</span>}
                {item.ok ? null : <span className="block text-xs text-text-muted">{item.hint}</span>}
              </span>
            </li>
          ))}
        </ul>
      </section>
      <section className="px-5 py-5">
        <h3 className="text-[13px] font-medium text-foreground">{template.format === "card" ? "Download and share" : "Publish your link"}</h3>
        <p className="mt-2 rounded-xl border border-dashed border-border-strong bg-background p-3 text-[13px] leading-5 text-text-secondary">
          {template.format === "card"
            ? "PNG and PDF downloads arrive in the next update. Your card is saved as a draft and you can keep editing it."
            : `Publishing a ${formatInfo[template.format].noun} link isn’t switched on yet. Your draft is saved; nothing has been sent to guests.`}
        </p>
        <p className="mt-3 text-xs text-text-muted">{ready ? "Everything required is in place." : "Fill the required items above first."}</p>
      </section>
    </div>
  );
}

function ChangeTemplate({ onClose }: { onClose: () => void }) {
  const { inv, setInv, project, shared, template } = useEditor();
  const [filters, setFilters] = useState<TemplateFilters>(emptyFilters);
  const [picked, setPicked] = useState<string>(template.id);
  const apply = () => {
    const next = templateById(picked);
    if (!next) return;
    const { invitation, notShown } = switchTemplate(inv, next, Date.now());
    setInv(() => invitation);
    if (notShown.length) toast(`Not shown in this template: ${notShown.map((s) => slotLabels[s]).join(", ")}. It’s still saved.`);
    else toast.success(`Now using ${next.name}`);
    onClose();
  };
  return (
    <div role="dialog" aria-modal="true" aria-label="Change template" className="fixed inset-0 z-[60] flex flex-col bg-invite-canvas">
      <StudioTopBar title={coupleName(shared)} date={shared.date} status={inv.status} step={1} onBack={onClose} backLabel="Cancel" onContinue={apply} continueLabel="Apply" continueDisabled={picked === template.id} />
      <TemplateLibrary format={inv.format} project={{ ...shared, id: project.id, ...(project.studio ? { studio: project.studio } : {}) }} filters={filters} onFilters={setFilters} selectedId={picked} onSelect={setPicked} current={inv} weddingTags={project.tags} />
    </div>
  );
}

export function InviteEditor({ step, onBack, onStep }: { step: 2 | 3; onBack: () => void; onStep: (step: 2 | 3) => void }) {
  const ed = useEditor();
  const { inv, template, shared, tool, setTool, selected, select, project } = ed;
  // Same studio the invitation list shows: this project's snapshot, not the live profile.
  const previewProject = { ...shared, ...(project.studio ? { studio: project.studio } : {}) };
  const phone = useIsPhone();
  const [device, setDevice] = useState<Device>("desktop");
  const [replay, setReplay] = useState(0);
  const [full, setFull] = useState(false);
  const [changing, setChanging] = useState(false);
  const [sheet, setSheet] = useState<0 | 1 | 2>(0);
  const tools: ToolId[] = [...template.tools, "rsvp"];

  // Keyboard undo/redo.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) ed.redo();
        else ed.undo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ed]);

  const onSelect = (target: Parameters<NonNullable<React.ComponentProps<typeof InvitePreview>["onSelect"]>>[0]) => {
    select(target);
    if (target.kind === "photo") setTool("photos");
    else if (target.kind === "slot") setTool(dataToDetails.has(target.id) && tools.includes("details") && !inv.wording[target.id] ? "details" : "wording");
    if (phone) setSheet(1);
  };

  const preview = (dev: Device, key: number, interactive: boolean) => (
    tool === "rsvp" && step === 2 ? <RsvpPreview /> : <InvitePreview project={previewProject} inv={inv} template={template} mode="interactive" device={dev} replayKey={key} {...(interactive ? { selected, onSelect } : {})} />
  );

  const title = `${coupleName(shared)} · ${invitationTitle(inv)}`;
  const topBar = (
    <StudioTopBar
      title={title}
      date={shared.date}
      status={inv.status}
      step={step}
      onBack={step === 3 ? () => onStep(2) : onBack}
      backLabel={step === 3 ? "Back to Customise" : "Back to invitations"}
      undo={{ run: ed.undo, can: ed.canUndo }}
      redo={{ run: ed.redo, can: ed.canRedo }}
      onPreview={() => setFull(true)}
      {...(step === 2 ? { onContinue: () => onStep(3) } : { onContinue: () => undefined, continueLabel: template.format === "card" ? "Download" : "Publish", continueDisabled: true })}
      saveStatus={<SaveStatus />}
    />
  );

  const panel = step === 3 ? <PublishPanel /> : <ToolPanel tool={tool} onChangeTemplate={() => setChanging(true)} />;
  const previewBar = (
    <div className="flex h-14 shrink-0 items-center justify-between gap-2 px-4">
      <button type="button" onClick={() => setChanging(true)} className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border bg-panel px-3 text-[13px] text-foreground hover:bg-selected focus-visible:outline-2 focus-visible:outline-ring">
        <LayoutTemplate aria-hidden="true" className="size-4" /> Change template
      </button>
      <DeviceToggle device={device} onChange={setDevice} onReplay={() => setReplay((n) => n + 1)} onFullscreen={() => setFull(true)} showDevice={template.format === "website"} />
    </div>
  );

  return (
    <RsvpProvider active={tool === "rsvp" && step === 2}><div className="fixed inset-0 z-50 flex flex-col bg-invite-canvas text-foreground">
      {topBar}
      {phone ? (
        <main className="relative flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 p-3" onClick={() => select(null)}>{preview("mobile", replay, step === 2)}</div>
          {step === 2 ? (
            <nav aria-label="Tools" className="flex shrink-0 gap-2 overflow-x-auto border-t border-border bg-panel px-3 py-2.5">
              {tools.map((id) => {
                const T = toolMeta[id];
                return (
                  <button key={id} type="button" aria-pressed={tool === id && sheet > 0} onClick={() => { setTool(id); setSheet(1); }} className={cn("inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[13px]", tool === id && sheet > 0 ? "border-primary bg-selected text-foreground" : "border-border text-text-secondary")}>
                    <T.icon aria-hidden={true} className="size-4" strokeWidth={1.5} /> {T.label}
                  </button>
                );
              })}
              <button type="button" onClick={() => setChanging(true)} className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border border-border px-3.5 text-[13px] text-text-secondary"><LayoutTemplate aria-hidden="true" className="size-4" /> Template</button>
            </nav>
          ) : (
            <div className="max-h-[55%] shrink-0 overflow-y-auto border-t border-border bg-panel">{panel}</div>
          )}
          {step === 2 && sheet > 0 ? (
            <div role="dialog" aria-label={toolMeta[tool].label} className={cn("absolute inset-x-0 bottom-0 z-10 flex flex-col rounded-t-2xl border-t border-border bg-panel shadow-glass transition-[height] duration-200 motion-reduce:transition-none", sheet === 1 ? "h-[52%]" : "h-[90%]")}>
              <div className="flex shrink-0 items-center justify-between px-4 pt-2">
                <button type="button" aria-label={sheet === 1 ? "Expand panel" : "Shrink panel"} onClick={() => setSheet(sheet === 1 ? 2 : 1)} className="grid min-h-10 flex-1 place-items-center">
                  <span aria-hidden="true" className="h-1 w-10 rounded-full bg-border-strong" />
                </button>
                <button type="button" onClick={() => setSheet(0)} className="min-h-10 rounded-full bg-primary px-4 text-[13px] font-medium text-primary-foreground">Done</button>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto pb-6">{panel}</div>
            </div>
          ) : null}
        </main>
      ) : (
        <main className={cn("grid min-h-0 flex-1", step === 2 ? "grid-cols-[76px_400px_minmax(0,1fr)]" : "grid-cols-[400px_minmax(0,1fr)]")}>
          {step === 2 ? (
            <nav aria-label="Tools" className="flex flex-col gap-1 border-r border-border bg-panel py-3">
              {tools.map((id) => {
                const T = toolMeta[id];
                const on = tool === id;
                return (
                  <button key={id} type="button" aria-pressed={on} onClick={() => setTool(id)} className={cn("mx-2 flex min-h-14 flex-col items-center justify-center gap-1 rounded-lg text-[11px] focus-visible:outline-2 focus-visible:outline-ring", on ? "bg-selected text-foreground" : "text-text-secondary hover:text-foreground")}>
                    <T.icon aria-hidden={true} className={cn("size-5", on && "text-accent-text")} strokeWidth={1.5} />
                    {T.label}
                  </button>
                );
              })}
            </nav>
          ) : null}
          <aside aria-label={step === 3 ? "Publish" : toolMeta[tool].label} className="min-h-0 overflow-y-auto border-r border-border bg-panel">
            <div className="border-b border-border px-5 py-4">
              <p className="font-display text-[26px] leading-none text-foreground">{step === 3 ? "Publish" : toolMeta[tool].label}</p>
            </div>
            {panel}
          </aside>
          <section aria-label="Live preview" className="flex min-h-0 flex-col" onClick={() => select(null)}>
            <div onClick={(e) => e.stopPropagation()}>{previewBar}</div>
            <div className="min-h-0 flex-1 px-6 pb-6">{preview(device, replay, step === 2)}</div>
          </section>
        </main>
      )}
      <FullscreenPreview open={full} onClose={() => setFull(false)} title={title} showDevice={template.format === "website"} render={(dev, key) => preview(dev, key, false)} />
      {changing ? <ChangeTemplate onClose={() => setChanging(false)} /> : null}
    </div></RsvpProvider>
  );
}
