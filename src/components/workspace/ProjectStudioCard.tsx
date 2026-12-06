import { useState } from "react";
import { ImagePlus, RefreshCw, Store } from "lucide-react";

import { useStudioIdentity } from "@/components/StudioIdentity";
import { applyCollected, missingIdentity, needsSavePrompt, profileUpdateAvailable, type CollectedIdentity } from "@/lib/studio-identity";
import type { Project } from "@/lib/workspace-model";

import { AssetPicker } from "./AssetPicker";
import { Btn, Card, Drawer, Field, inputStyles } from "./kit";
import { SavePrompt } from "./SavePrompt";
import { useWorkspace } from "./WorkspaceStore";

/** The studio this project's drafts show, with per-project edits and an explicit profile update. */
export function ProjectStudioCard({ project }: { project: Project }) {
  const { profile, media, updateProfile, updateProject } = useWorkspace();
  const { live, forProject } = useStudioIdentity();
  const shown = forProject(project);
  const [editing, setEditing] = useState(false);
  const [picker, setPicker] = useState(false);
  const [prompt, setPrompt] = useState(false);
  const shownLogoId = media.find((m) => m.url === shown.logoUrl)?.id ?? null;
  const [form, setForm] = useState<CollectedIdentity>({ name: "", instagram: "", logoId: null });
  const missing = missingIdentity(shown, ["name"]);
  const update = profileUpdateAvailable(project, live);
  const logoOf = (id: string | null) => media.find((m) => m.id === id)?.url;

  const open = () => { setForm({ name: shown.name === "Your studio" ? "" : shown.name, instagram: shown.instagram, logoId: shownLogoId }); setEditing(true); };
  const commit = (choice: "profile" | "project") => {
    const res = applyCollected(choice, shown, form, logoOf(form.logoId));
    if (res.profilePatch) updateProfile(res.profilePatch);
    updateProject(project.id, (p) => ({ ...p, studio: res.studio, updatedAt: Date.now() }));
    setEditing(false);
  };
  const done = () => {
    if (needsSavePrompt(profile, form)) setPrompt(true);
    else commit("project");
  };

  return (
    <Card className="mb-8 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 p-4 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:p-5">
      <span className="grid size-11 place-items-center overflow-hidden rounded-full bg-selected text-accent-text">
        {shown.logoUrl ? <img src={shown.logoUrl} alt="" className="size-full object-cover" /> : <Store aria-hidden="true" className="size-5" strokeWidth={1.5} />}
      </span>
      <div className="min-w-0">
        <p className="text-xs text-text-muted">Studio on this project</p>
        <p className="truncate text-sm font-medium text-foreground">{missing.length ? "Add your studio name" : shown.name}{shown.instagram ? <span className="font-normal text-text-secondary"> · {shown.instagram}</span> : null}</p>
        {missing.length ? <p className="text-[13px] text-text-secondary">Albums show it in the closing credits.</p> : update ? <p className="text-[13px] text-text-secondary">My Studio Profile has changed since this project started.</p> : null}
      </div>
      <div className="col-span-2 flex flex-wrap gap-2 sm:col-span-1">
        {update ? <Btn size="sm" variant="secondary" onClick={() => updateProject(project.id, (p) => ({ ...p, studio: live, updatedAt: Date.now() }))}><RefreshCw aria-hidden="true" />Apply updated studio profile</Btn> : null}
        <Btn size="sm" variant={missing.length ? "primary" : "ghost"} onClick={open}>{missing.length ? "Add details" : "Edit for this project"}</Btn>
      </div>

      <Drawer open={editing} onOpenChange={setEditing} title="Studio on this project" description="Drafts of this project use these details. Published versions keep their own.">
        <div className="space-y-4">
          <Field label="Studio name"><input className={inputStyles} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Instagram"><input className={inputStyles} value={form.instagram} placeholder="@yourstudio" onChange={(e) => setForm({ ...form, instagram: e.target.value })} /></Field>
          <div>
            <span className="mb-1.5 block text-xs font-medium text-text-secondary">Logo</span>
            <button type="button" onClick={() => setPicker(true)} aria-label={form.logoId ? "Change logo" : "Choose logo"} className="grid size-20 place-items-center overflow-hidden rounded-xl border border-dashed border-border-strong bg-panel text-text-secondary hover:bg-selected focus-visible:outline-2 focus-visible:outline-ring">
              {logoOf(form.logoId) ? <img src={logoOf(form.logoId)} alt="" className="size-full object-cover" /> : <ImagePlus aria-hidden="true" className="size-5" />}
            </button>
          </div>
          <Btn className="w-full" disabled={!form.name.trim()} onClick={done}>Done</Btn>
        </div>
      </Drawer>
      <AssetPicker open={picker} onOpenChange={setPicker} category="Studio Logos" title="Studio logo" onPick={([a]) => { if (a) setForm((f) => ({ ...f, logoId: a.id })); }} />
      <SavePrompt open={prompt} onOpenChange={setPrompt} onChoose={commit} />
    </Card>
  );
}
