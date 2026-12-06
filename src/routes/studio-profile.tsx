import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ImagePlus, MessageSquareText, Palette, Store, X } from "lucide-react";

import { AppShell, crumbLink, SaveStatus } from "@/components/workspace/AppShell";
import { AssetPicker } from "@/components/workspace/AssetPicker";
import { Card, Chip, Field, inputStyles, textareaStyles } from "@/components/workspace/kit";
import { useWorkspace } from "@/components/workspace/WorkspaceStore";
import { pageHead } from "@/lib/seo";
import { fontPresets, initialsOf, languages, sampleCovers, studioCurrencies, studioTimezones, watermarkPositions, type StudioProfile } from "@/lib/workspace-model";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/studio-profile")({
  head: () => pageHead("Studio Profile", "Your studio’s details, brand and default messages, used as defaults everywhere."),
  component: StudioProfilePage,
});

type Tab = "studio" | "brand" | "messages";
const tabs: { id: Tab; name: string; icon: typeof Store }[] = [
  { id: "studio", name: "Studio", icon: Store },
  { id: "brand", name: "Brand", icon: Palette },
  { id: "messages", name: "Messages", icon: MessageSquareText },
];

function Text({ k, label, placeholder, type = "text" }: { k: keyof StudioProfile; label: string; placeholder?: string; type?: string }) {
  const { profile, updateProfile } = useWorkspace();
  const value = profile[k];
  return (
    <Field label={label}>
      <input type={type} className={inputStyles} value={typeof value === "string" ? value : ""} placeholder={placeholder} onChange={(e) => updateProfile({ [k]: e.target.value } as Partial<StudioProfile>)} />
    </Field>
  );
}

function Area({ k, label }: { k: keyof StudioProfile; label: string }) {
  const { profile, updateProfile } = useWorkspace();
  const value = profile[k];
  return (
    <Field label={label}>
      <textarea className={cn(textareaStyles, "min-h-16")} rows={2} value={typeof value === "string" ? value : ""} onChange={(e) => updateProfile({ [k]: e.target.value } as Partial<StudioProfile>)} />
    </Field>
  );
}

function PreviewCard() {
  const { profile, media } = useWorkspace();
  const logo = media.find((a) => a.id === profile.logoId);
  const font = fontPresets.find((f) => f.id === profile.fontPreset) ?? fontPresets[0];
  const pos = { "bottom-right": "bottom-3 right-3", "bottom-left": "bottom-3 left-3", "bottom-center": "bottom-3 left-1/2 -translate-x-1/2", center: "top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" }[profile.watermarkPosition];
  const mark = logo ? <img src={logo.url} alt="" className="h-9 w-9 rounded-full object-cover" /> : <span className="grid size-9 place-items-center rounded-full border border-current text-[10px] tracking-[0.2em]">{initialsOf(profile.name)}</span>;
  return (
    <Card className="overflow-hidden">
      <div className="relative aspect-[4/5] w-full">
        <img src={sampleCovers.ceremony} alt="Sample gallery cover" className="size-full object-cover" />
        <div className="absolute inset-0 bg-[linear-gradient(to_top,rgba(20,18,15,0.65),transparent_55%)]" />
        <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 p-6 text-center text-white">
          <span className="h-px w-10" style={{ background: profile.primaryColor }} />
          <p className="text-[30px] leading-tight" style={{ fontFamily: font?.display }}>Aisha &amp; Fahad</p>
          <p className="text-[10px] uppercase tracking-[0.3em] opacity-80">20 December 2026</p>
          {profile.logoPlacement === "bottom" ? <div className="mt-2">{mark}</div> : null}
        </div>
        <span className={cn("absolute font-display italic text-white/80 drop-shadow", pos)} style={{ fontSize: profile.watermarkSize * 0.6 }}>{profile.name}</span>
        {profile.logoPlacement === "top" ? <div className="absolute left-1/2 top-5 -translate-x-1/2 text-white">{mark}</div> : null}
      </div>
      <div className="flex items-center justify-between gap-3 p-4">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-foreground">{profile.name}</p>
          <p className="truncate text-xs text-text-secondary">{profile.instagram || profile.website}</p>
        </div>
        <div className="flex gap-1.5">
          <span className="size-5 rounded-full border border-border" style={{ background: profile.primaryColor }} />
          <span className="size-5 rounded-full border border-border" style={{ background: profile.secondaryColor }} />
        </div>
      </div>
    </Card>
  );
}

function LogoSlot({ id, onPick, onClear, label }: { id: string | null; onPick: () => void; onClear?: () => void; label: string }) {
  const { media } = useWorkspace();
  const asset = media.find((a) => a.id === id);
  return (
    <div className="relative">
      <button type="button" onClick={onPick} aria-label={asset ? `Change ${label}` : `Choose ${label}`} className="grid size-20 place-items-center overflow-hidden rounded-xl border border-dashed border-border-strong bg-panel text-text-secondary hover:bg-selected focus-visible:outline-2 focus-visible:outline-ring">
        {asset ? <img src={asset.url} alt="" className="size-full object-cover" /> : <ImagePlus aria-hidden="true" className="size-5" />}
      </button>
      {asset && onClear ? <button type="button" onClick={onClear} aria-label={`Remove ${label}`} className="absolute -right-2 -top-2 grid size-7 place-items-center rounded-full border border-border bg-panel text-text-secondary"><X aria-hidden="true" className="size-3.5" /></button> : null}
    </div>
  );
}

function StudioProfilePage() {
  const { profile, updateProfile } = useWorkspace();
  const [tab, setTab] = useState<Tab>("studio");
  const [picker, setPicker] = useState<null | "main" | "alt">(null);

  return (
    <AppShell crumbs={[<Link key="w" to="/workspace" className={crumbLink}>Workspace</Link>, "Studio Profile"]}>
      <div className="mb-6 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-[40px] leading-tight text-foreground">Studio Profile</h1>
          <p className="mt-1 text-sm text-text-secondary">Defaults for every new album, experience, invitation and live event. Each project can override them.</p>
        </div>
        <SaveStatus />
      </div>
      <div className="grid gap-6 lg:grid-cols-[180px_minmax(0,1fr)_300px]">
        <nav aria-label="Profile sections" role="tablist" className="flex gap-2 overflow-x-auto lg:flex-col">
          {tabs.map(({ id, name, icon: Icon }) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={cn("flex min-h-11 shrink-0 items-center gap-3 rounded-full px-4 text-sm focus-visible:outline-2 focus-visible:outline-ring", tab === id ? "bg-selected font-medium text-foreground" : "text-text-secondary hover:bg-selected/60")}>
              <Icon aria-hidden="true" className="size-4" strokeWidth={1.6} />{name}
            </button>
          ))}
        </nav>

        <Card className="ds-enter p-5 sm:p-6" key={tab}>
          {tab === "studio" ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-end gap-4">
                <div><span className="mb-1.5 block text-xs font-medium text-text-secondary">Logo</span><LogoSlot id={profile.logoId} label="logo" onPick={() => setPicker("main")} onClear={() => updateProfile({ logoId: null })} /></div>
                <div>
                  <span className="mb-1.5 block text-xs font-medium text-text-secondary">Alternate logos</span>
                  <div className="flex gap-2">
                    {profile.altLogoIds.map((id) => <LogoSlot key={id} id={id} label="alternate logo" onPick={() => setPicker("alt")} onClear={() => updateProfile({ altLogoIds: profile.altLogoIds.filter((x) => x !== id) })} />)}
                    {profile.altLogoIds.length < 3 ? <LogoSlot id={null} label="alternate logo" onPick={() => setPicker("alt")} /> : null}
                  </div>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Text k="name" label="Studio name" />
                <Text k="photographer" label="Photographer" />
              </div>
              <Area k="description" label="Description" />
              <div className="grid gap-4 sm:grid-cols-3">
                <Text k="phone" label="Phone" type="tel" />
                <Text k="email" label="Email" type="email" />
                <Text k="website" label="Website" />
                <Text k="instagram" label="Instagram" placeholder="@yourstudio" />
                <Text k="otherSocials" label="Other socials" placeholder="Facebook, YouTube…" />
                <Text k="portfolio" label="Portfolio link" />
              </div>
              <Text k="address" label="Address" />
            </div>
          ) : null}
          {tab === "brand" ? (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                {(["primaryColor", "secondaryColor"] as const).map((k) => (
                  <Field key={k} label={k === "primaryColor" ? "Primary colour" : "Secondary colour"}>
                    <span className="flex items-center gap-3">
                      <input type="color" value={profile[k]} onChange={(e) => updateProfile({ [k]: e.target.value })} className="h-11 w-14 shrink-0 cursor-pointer rounded-xl border border-border bg-panel p-1" aria-label={k === "primaryColor" ? "Primary colour picker" : "Secondary colour picker"} />
                      <input className={inputStyles} value={profile[k]} onChange={(e) => updateProfile({ [k]: e.target.value })} />
                    </span>
                  </Field>
                ))}
              </div>
              <div>
                <span className="mb-1.5 block text-xs font-medium text-text-secondary">Font preset</span>
                <div className="grid grid-cols-3 gap-3">
                  {fontPresets.map((f) => (
                    <button key={f.id} type="button" aria-pressed={profile.fontPreset === f.id} onClick={() => updateProfile({ fontPreset: f.id })} className={cn("rounded-xl border bg-panel p-3 text-left focus-visible:outline-2 focus-visible:outline-ring", profile.fontPreset === f.id ? "border-primary ring-2 ring-primary ring-offset-2 ring-offset-panel" : "border-border hover:border-border-strong")}>
                      <span className="block truncate text-[22px] leading-tight" style={{ fontFamily: f.display }}>Aa</span>
                      <span className="text-xs text-text-secondary">{f.name}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={`Watermark size · ${profile.watermarkSize}`}>
                  <input type="range" min={12} max={48} value={profile.watermarkSize} onChange={(e) => updateProfile({ watermarkSize: Number(e.target.value) })} className="h-11 w-full accent-[var(--primary)]" />
                </Field>
                <Field label="Language">
                  <select className={inputStyles} value={profile.language} onChange={(e) => updateProfile({ language: e.target.value })}>
                    {languages.map((l) => <option key={l}>{l}</option>)}
                  </select>
                </Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Studio timezone" hint="Times are saved in UTC and shown in this timezone.">
                  <select className={inputStyles} value={profile.timezone} onChange={(e) => updateProfile({ timezone: e.target.value })}>
                    {studioTimezones.map((z) => <option key={z} value={z}>{z.replace("_", " ")}</option>)}
                  </select>
                </Field>
                <Field label="Currency" hint="Used for every price and payment.">
                  <select className={inputStyles} value={profile.currency} onChange={(e) => updateProfile({ currency: e.target.value })}>
                    {studioCurrencies.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </Field>
              </div>
              <div>
                <span className="mb-1.5 block text-xs font-medium text-text-secondary">Watermark position</span>
                <div className="flex flex-wrap gap-2">{watermarkPositions.map((p) => <Chip key={p.id} active={profile.watermarkPosition === p.id} onClick={() => updateProfile({ watermarkPosition: p.id })}>{p.name}</Chip>)}</div>
              </div>
              <div>
                <span className="mb-1.5 block text-xs font-medium text-text-secondary">Default logo placement</span>
                <div className="flex flex-wrap gap-2">{(["top", "bottom", "hidden"] as const).map((p) => <Chip key={p} active={profile.logoPlacement === p} onClick={() => updateProfile({ logoPlacement: p })}>{p === "top" ? "Top" : p === "bottom" ? "Bottom" : "Hidden"}</Chip>)}</div>
              </div>
            </div>
          ) : null}
          {tab === "messages" ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <Area k="welcomeMessage" label="Default welcome message" />
              <Area k="closingMessage" label="Closing message" />
              <Area k="invitationSignature" label="Invitation signature" />
              <Area k="photographerIntro" label="Photographer intro" />
              <div className="sm:col-span-2"><Area k="contactInfo" label="Default contact info" /></div>
            </div>
          ) : null}
        </Card>

        <aside aria-label="Live preview" className="space-y-3">
          <PreviewCard />
          <p className="text-xs leading-5 text-text-muted">Changes apply to new work and drafts. Published albums keep what guests already see until you choose to update them.</p>
        </aside>
      </div>
      <AssetPicker
        open={picker !== null}
        onOpenChange={(open) => { if (!open) setPicker(null); }}
        category="Studio Logos"
        title={picker === "alt" ? "Alternate logo" : "Studio logo"}
        onPick={([asset]) => {
          if (!asset) return;
          if (picker === "alt") updateProfile({ altLogoIds: [...new Set([...profile.altLogoIds, asset.id])] });
          else updateProfile({ logoId: asset.id });
        }}
      />
    </AppShell>
  );
}
