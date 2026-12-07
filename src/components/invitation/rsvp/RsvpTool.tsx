import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { rsvpDemoRepo } from "@/lib/repos/demo/rsvp";
import type { Sandbox, Settings } from "@/lib/rsvp/model";
import { coupleName } from "@/lib/workspace-model";
import { useEditor } from "../editor/EditorContext";
import { AccessPanel, Dashboard } from "./Dashboard";
import { GuestForm } from "./GuestForm";
import { SettingsPanel } from "./SettingsPanel";
import { CopyButton, DemoNote, ErrorNotice, Loading, demoLink } from "./shared";
type State = { data: Sandbox | null; draft: Settings | null; setDraft: (s: Settings | null) => void; error: string; refresh: () => Promise<void> };
const Context = createContext<State | null>(null);
function useRsvp() { const ctx = useContext(Context); if (!ctx) throw new Error("RSVP provider missing"); return ctx; }
export function RsvpProvider({ active, children }: { active: boolean; children: ReactNode }) {
  const { inv, shared } = useEditor(); const [data, setData] = useState<Sandbox | null>(null), [draft, setDraft] = useState<Settings | null>(null), [error, setError] = useState("");
  const refresh = useCallback(async () => { try { setData(await rsvpDemoRepo.load(inv.id)); setError(""); } catch (e) { setError(e instanceof Error ? e.message : "RSVP could not be loaded."); } }, [inv.id]);
  const eventsKey = JSON.stringify(shared.details.functions.filter(e => !e.hidden).map(e => ({ id: e.id, name: e.name })));
  const title = coupleName(shared);
  useEffect(() => { if (!active) return; const changed = () => void refresh(); window.addEventListener("storage", changed); window.addEventListener("dreamshooter-demo-change", changed); return () => { window.removeEventListener("storage", changed); window.removeEventListener("dreamshooter-demo-change", changed); }; }, [active, refresh]);
  useEffect(() => { if (!active) return; let live = true; void rsvpDemoRepo.initialise(inv.id, title, shared.date, JSON.parse(eventsKey) as { id: string; name: string }[], { palette: inv.design.palette, typePair: inv.design.typePair }).then(data => { if (live) { setData(data); setError(""); } }, e => { if (live) setError(e instanceof Error ? e.message : "RSVP could not be loaded."); }); return () => { live = false; }; }, [active, inv.id, title, shared.date, eventsKey, inv.design.palette, inv.design.typePair]);
  return <Context.Provider value={{ data, draft, setDraft, error, refresh }}>{children}</Context.Provider>;
}
export function RsvpTool() {
  const { data, setDraft, error, refresh } = useRsvp(); const [tab, setTab] = useState("builder");
  if (error) return <div className="p-4"><ErrorNotice error={error} retry={() => void refresh()} /></div>;
  if (!data) return <Loading />;
  return <div><DemoNote /><nav aria-label="RSVP sections" className="flex flex-wrap gap-2 border-b border-border p-3">{[["builder", "Builder"], ["responses", "Responses"], ["access", "Couple access"], ["history", "History"]].map(([id, label]) => <Button key={id} variant="outline" size="sm" aria-pressed={tab === id} onClick={() => setTab(id ?? "builder")}>{label}</Button>)}</nav>
    {tab === "builder" ? <SettingsPanel settings={data.settings} onDraft={setDraft} save={async s => { await rsvpDemoRepo.saveSettings(data.invitationId, s); setDraft(null); await refresh(); }} /> : tab === "access" ? <AccessPanel data={data} refresh={refresh} /> : tab === "history" ? <ul className="space-y-4 p-5 text-xs">{data.log.length ? [...data.log].reverse().map((l, i) => <li key={i} className="border-b border-border pb-3"><p>{l.text}</p><time className="text-text-secondary">{new Date(l.at).toLocaleString()}</time></li>) : <li>No RSVP changes yet.</li>}</ul> : <div className="p-4"><Dashboard data={data} refresh={refresh} /></div>}
  </div>;
}
export function RsvpPreview() {
  const { data, draft, error, refresh } = useRsvp();
  if (error) return <ErrorNotice error={error} retry={() => void refresh()} />;
  if (!data) return <Loading />;
  const settings = draft ?? data.settings;
  const view = { invitationId: data.invitationId, title: data.title, theme: data.theme ?? { palette: "ivory-gold", typePair: "cormorant" }, settings: { ...settings, enabled: true, mode: "open" as const }, availability: Object.fromEntries(settings.events.map(e => [e.id, e.capacity])), guest: null, response: null, wishes: [] };
  return <div className="h-full overflow-y-auto"><div className="mx-auto mb-5 flex max-w-lg flex-wrap items-center justify-between gap-2 text-xs text-text-secondary"><span>Guest-form preview · Demo{!settings.enabled ? " · RSVP disabled" : ""}</span><div className="flex flex-wrap gap-2"><CopyButton value={demoLink(data.invitationId, "guest")} label="Copy Demo link" /><Button variant="outline" asChild><a href={demoLink(data.invitationId, "guest")} target="_blank" rel="noreferrer"><ExternalLink />Open Demo form</a></Button></div></div><GuestForm view={view} preview /></div>;
}