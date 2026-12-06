import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ImagePlus, Plug, Store, X } from "lucide-react";

import { AppShell, crumbLink, SaveStatus } from "@/components/workspace/AppShell";
import { AssetPicker } from "@/components/workspace/AssetPicker";
import { Card, Field, inputStyles } from "@/components/workspace/kit";
import { useWorkspace } from "@/components/workspace/WorkspaceStore";
import { availableIntegrations } from "@/lib/integrations";
import { compact, str } from "@/lib/search-params";
import { pageHead } from "@/lib/seo";
import type { MediaCategory, StudioProfile } from "@/lib/workspace-model";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/studio")({
  validateSearch: (s: Record<string, unknown>): { tab?: string } => compact({ tab: str(s["tab"]) }),
  head: () => pageHead("My Studio Profile", "Your studio name, Instagram, logo, watermark and brand colour, used to prefill new work."),
  component: StudioPage,
});

/** Old fields still saved on the profile, and the product screen that edits each one. */
const movedFields = [
  { fields: "Biography, services, portfolio, address", where: "Website builder → site content (when a website template is set up)" },
  { fields: "Phone, email, website shown to guests", where: "Album → Build → Gallery settings" },
  { fields: "Welcome, closing and invitation messages", where: "Album Experience and Invitation editor wording" },
  { fields: "Timezone and currency", where: "Settings → Region" },
];

function Text({ k, label, placeholder, hint, type = "text" }: { k: "name" | "instagram" | "whatsapp"; label: string; placeholder?: string; hint?: string; type?: string }) {
  const { profile, updateProfile } = useWorkspace();
  return (
    <Field label={label} {...(hint ? { hint } : {})}>
      <input type={type} className={inputStyles} value={profile[k]} placeholder={placeholder} onChange={(e) => updateProfile({ [k]: e.target.value } as Partial<StudioProfile>)} />
    </Field>
  );
}

function ImageSlot({ id, label, onPick, onClear }: { id: string | null; label: string; onPick: () => void; onClear: () => void }) {
  const { media } = useWorkspace();
  const asset = media.find((a) => a.id === id);
  return (
    <div>
      <span className="mb-1.5 block text-xs font-medium text-text-secondary">{label}</span>
      <div className="relative w-fit">
        <button type="button" onClick={onPick} aria-label={asset ? `Change ${label.toLowerCase()}` : `Choose ${label.toLowerCase()}`} className="grid size-20 place-items-center overflow-hidden rounded-xl border border-dashed border-border-strong bg-panel text-text-secondary hover:bg-selected focus-visible:outline-2 focus-visible:outline-ring">
          {asset ? <img src={asset.url} alt="" className="size-full object-cover" /> : <ImagePlus aria-hidden="true" className="size-5" />}
        </button>
        {asset ? <button type="button" onClick={onClear} aria-label={`Remove ${label.toLowerCase()}`} className="absolute -right-2 -top-2 grid size-7 place-items-center rounded-full border border-border bg-panel text-text-secondary"><X aria-hidden="true" className="size-3.5" /></button> : null}
      </div>
    </div>
  );
}

function StudioPage() {
  const { tab } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { profile, updateProfile } = useWorkspace();
  const [picker, setPicker] = useState<null | "logo" | "watermark">(null);
  const current = tab === "integrations" ? "integrations" : "identity";
  const integrations = availableIntegrations();
  const tabs = [{ id: "identity", name: "Identity", icon: Store }, { id: "integrations", name: "Integrations", icon: Plug }] as const;
  const category: MediaCategory = picker === "watermark" ? "Watermarks" : "Studio Logos";

  return (
    <AppShell crumbs={[<Link key="w" to="/workspace" className={crumbLink}>Home</Link>, "My Studio Profile"]}>
      <div className="mb-6 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-[40px] leading-tight text-foreground">My Studio Profile</h1>
          <p className="mt-1 text-sm text-text-secondary">Optional. New albums and invitations start with these details; each project can use its own.</p>
        </div>
        <SaveStatus />
      </div>
      <div role="tablist" aria-label="Profile sections" className="mb-5 flex gap-2">
        {tabs.map(({ id, name, icon: Icon }) => (
          <button key={id} type="button" role="tab" aria-selected={current === id} onClick={() => void navigate({ to: ".", search: id === "identity" ? {} : { tab: id }, replace: true })} className={cn("flex min-h-11 items-center gap-2 rounded-full px-4 text-sm focus-visible:outline-2 focus-visible:outline-ring", current === id ? "bg-selected font-medium text-foreground" : "text-text-secondary hover:bg-selected/60")}>
            <Icon aria-hidden="true" className="size-4" strokeWidth={1.6} />{name}
          </button>
        ))}
      </div>

      {current === "identity" ? (
        <div className="grid max-w-4xl gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
          <Card className="space-y-5 p-5 sm:p-6">
            <Text k="name" label="Studio name" />
            <div className="grid gap-4 sm:grid-cols-2">
              <Text k="instagram" label="Instagram" placeholder="@yourstudio or instagram.com/yourstudio" />
              <Text k="whatsapp" label="WhatsApp number" type="tel" placeholder="+91 98470 12345" hint="Saved as a contact number only. It doesn’t connect WhatsApp Business." />
            </div>
            <div className="flex flex-wrap gap-6">
              <ImageSlot id={profile.logoId} label="Logo" onPick={() => setPicker("logo")} onClear={() => updateProfile({ logoId: null })} />
              <ImageSlot id={profile.watermarkId} label="Watermark" onPick={() => setPicker("watermark")} onClear={() => updateProfile({ watermarkId: null })} />
            </div>
            <Field label="Brand colour">
              <span className="flex items-center gap-3">
                <input type="color" value={profile.primaryColor} onChange={(e) => updateProfile({ primaryColor: e.target.value })} aria-label="Brand colour picker" className="h-11 w-14 shrink-0 cursor-pointer rounded-xl border border-border bg-panel p-1" />
                <input className={inputStyles} value={profile.primaryColor} onChange={(e) => updateProfile({ primaryColor: e.target.value })} />
              </span>
            </Field>
          </Card>
          <aside className="space-y-3 text-[13px] text-text-secondary">
            <p className="font-medium text-foreground">Edited where they’re used</p>
            <p>Your earlier details are still saved and still used. They’re now changed inside each product:</p>
            <ul className="space-y-2">{movedFields.map((m) => <li key={m.fields}><span className="text-foreground">{m.fields}</span><br />{m.where}</li>)}</ul>
            <p>Published albums and invitations keep the details they went live with.</p>
          </aside>
        </div>
      ) : (
        <Card className="max-w-3xl p-6">
          {integrations.length === 0 ? (
            <div className="py-6 text-center">
              <Plug aria-hidden="true" className="mx-auto size-6 text-text-muted" strokeWidth={1.4} />
              <p className="mt-3 text-sm font-medium text-foreground">No integrations available yet.</p>
              <p className="mx-auto mt-1 max-w-md text-[13px] text-text-secondary">Nothing here can reach your other accounts. A WhatsApp number saved on your profile is a contact, not a WhatsApp Business connection.</p>
            </div>
          ) : null}
        </Card>
      )}

      <AssetPicker
        open={picker !== null}
        onOpenChange={(open) => { if (!open) setPicker(null); }}
        category={category}
        title={picker === "watermark" ? "Watermark" : "Studio logo"}
        onPick={([asset]) => {
          if (!asset) return;
          if (picker === "watermark") updateProfile({ watermarkId: asset.id });
          else updateProfile({ logoId: asset.id });
        }}
      />
    </AppShell>
  );
}
