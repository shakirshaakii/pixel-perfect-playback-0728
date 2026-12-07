import { useEffect, useState } from "react";
import { AlertTriangle, Check, Copy, Eye, QrCode, Rocket } from "lucide-react";
import { QRCodeCanvas } from "qrcode.react";

import { checklist, hasUnpublishedChanges, liveVersion, smartScore, type ExperienceConfig, type PublishedVersion } from "@/lib/experience-model";
import { buttonLabels, portfolios } from "@/lib/studio-presets";
import { Chip, DarkPopover, Label, Segmented, Toggle, WriteButton } from "./controls";
import { useStudio } from "./StudioContext";

const urlOk = (v: string) => !v || /^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(v.trim());
const instaOk = (v: string) => !v || /^(@[\w.]{1,30}|(https?:\/\/)?(www\.)?instagram\.com\/[\w.]+\/?)$/i.test(v.trim());

export function StepOutro() {
  const { config, photos, ctx, set } = useStudio();
  const o = config.outro;
  const patch = (p: Partial<ExperienceConfig["outro"]>, key?: string) => set((c) => ({ ...c, outro: { ...c.outro, ...p, visited: true } }), key);
  useEffect(() => { if (!o.visited) patch({}); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const ranked = [...photos].sort((a, b) => smartScore(b) - smartScore(a));
  const picks = o.picks.length ? o.picks : ranked.slice(0, 4).map((p) => p.id);
  const swap = (slot: number) => {
    const used = new Set(picks);
    const next = ranked.find((p) => !used.has(p.id));
    if (!next) return;
    patch({ picks: picks.map((id, i) => (i === slot ? next.id : id)) });
  };

  return (
    <div className="grid gap-3 max-md:gap-2">
      <Toggle label="Show a photographer signature after the slideshow" on={o.enabled} onChange={(enabled) => patch({ enabled })} />
      {o.enabled ? (
        <>
          <div>
            <Label>Portfolio</Label>
            <Segmented label="Portfolio source" value={o.source} options={[{ id: "dreamshooter", name: "Dreamshooter" }, { id: "external", name: "External link" }, { id: "none", name: "None" }]} onChange={(source) => patch({ source })} />
          </div>
          {o.source === "dreamshooter" ? (
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
              <select aria-label="Portfolio" value={o.portfolioId} onChange={(e) => patch({ portfolioId: e.target.value })} className="h-9 rounded-lg border border-border bg-panel px-2 text-sm text-foreground">
                {portfolios.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <div className="flex gap-1">
                {picks.map((id, i) => {
                  const p = photos.find((x) => x.id === id);
                  return (
                    <button key={`${id}-${i}`} type="button" title="Swap photo" aria-label={`Swap highlight ${i + 1}`} onClick={() => swap(i)} className="size-9 overflow-hidden rounded-md border border-border hover:border-[#D9B26F]">
                      {p ? <img src={p.url} alt="" className="size-full object-cover" /> : null}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
          {o.source === "external" ? (
            <div className="grid grid-cols-2 gap-2">
              {([["website", "Website", "lumenstudio.in", urlOk], ["instagram", "Instagram", "@lumen.studio", instaOk]] as const).map(([field, label, ph, ok]) => (
                <label key={field} className="grid gap-1 text-[11px] text-text-muted">
                  {label}
                  <input value={o[field]} placeholder={ph} onChange={(e) => patch({ [field]: e.target.value }, field)} aria-invalid={!ok(o[field])} className={`h-9 rounded-lg border bg-transparent px-2.5 text-sm text-foreground outline-hidden ${ok(o[field]) ? "border-border focus:border-[#D9B26F]" : "border-red-400"}`} />
                  {!ok(o[field]) ? <span className="text-red-300">Check this link</span> : null}
                </label>
              ))}
            </div>
          ) : null}
          <div>
            <Label aside={<WriteButton names={ctx.names} onPick={(message) => patch({ message })} />}>Closing line</Label>
            <input value={o.message} maxLength={80} onChange={(e) => patch({ message: e.target.value }, "outro-message")} aria-label="Closing line" className="h-9 w-full rounded-lg border border-border bg-transparent px-3 text-sm text-foreground outline-hidden focus:border-[#D9B26F]" />
          </div>
          <div>
            <Label>Contact</Label>
            <div className="flex flex-wrap gap-1.5 max-md:flex-nowrap max-md:overflow-x-auto max-md:pb-0.5">
              {(["instagram", "website", "phone", "email"] as const).map((k) => (
                <Chip key={k} active={o.show[k]} onClick={() => patch({ show: { ...o.show, [k]: !o.show[k] } })}>{k[0]!.toUpperCase() + k.slice(1)}</Chip>
              ))}
            </div>
          </div>
          {o.source !== "none" ? (
            <div>
              <Label>Button</Label>
              <div className="flex flex-wrap gap-1.5 max-md:flex-nowrap max-md:overflow-x-auto max-md:pb-0.5">{buttonLabels.map((b) => <Chip key={b} active={o.buttonLabel === b} onClick={() => patch({ buttonLabel: b })}>{b}</Chip>)}</div>
            </div>
          ) : null}
        </>
      ) : <p className="text-xs text-text-muted">The experience ends on the last photo and opens the gallery.</p>}
    </div>
  );
}

type GuestKey = Exclude<keyof ExperienceConfig["guest"], "autoOpenVisits" | "navigation">;
const guestToggles: { id: GuestKey; name: string }[] = [
  { id: "skipIntro", name: "Skip Intro" }, { id: "replay", name: "Replay" }, { id: "soundControl", name: "Sound control" },
  { id: "fullscreen", name: "Fullscreen" }, { id: "autoEnter", name: "Auto-enter gallery" }, { id: "allowSkip", name: "Skip to gallery" },
];

export function StepPublish({ versions, link, onPublish, onGuest }: { versions: PublishedVersion[]; link: string; onPublish: () => void; onGuest: () => void }) {
  const { config, photos, set, goStep, notify } = useStudio();
  const items = checklist(config, photos);
  const live = liveVersion(versions);
  const changed = hasUnpublishedChanges(versions, config);
  const [copied, setCopied] = useState(false);
  const g = config.guest;
  const patch = (p: Partial<ExperienceConfig["guest"]>) => set((c) => ({ ...c, guest: { ...c.guest, ...p } }));

  return (
    <div className="grid gap-3 max-md:gap-2">
      <div>
        <Label>Checklist</Label>
        <div className="grid grid-cols-2 gap-1.5">
          {items.map((i) => (
            <button key={i.label} type="button" onClick={() => goStep(i.step)} className={`grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left ${i.ok ? "border-border" : "border-amber-400/60"}`}>
              {i.ok ? <Check aria-hidden="true" className="size-4 rounded-full bg-emerald-500 p-0.5 text-white" /> : <AlertTriangle aria-hidden="true" className="size-4 text-amber-300" />}
              <span className="min-w-0">
                <span className="block text-xs text-foreground">{i.label}</span>
                <span className="block truncate text-[10px] text-text-muted">{i.ok ? i.hint : `Fix: ${i.hint}`}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
      <div>
        <Label>Guest controls</Label>
        <div className="grid grid-cols-2 gap-1.5">{guestToggles.map((t) => <Toggle key={t.id} label={t.name} on={g[t.id]} onChange={(v) => patch({ [t.id]: v })} />)}</div>
      </div>
      <div className="flex items-center gap-2 text-xs text-text-secondary">
        <span>Open automatically for the first</span>
        <select aria-label="Auto-open visits" value={g.autoOpenVisits} onChange={(e) => patch({ autoOpenVisits: Number(e.target.value) })} className="h-7 rounded-md border border-border bg-panel px-1.5 text-foreground">
          {[1, 2, 3, 5, 10].map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
        <span>visits</span>
      </div>

      <button type="button" onClick={onPublish} disabled={!changed} className="flex h-11 items-center justify-center gap-2 rounded-lg bg-[#D9B26F] text-sm font-semibold text-[#1a1408] hover:bg-[#E3C58F] disabled:opacity-60">
        <Rocket aria-hidden="true" className="size-4" />
        {!live ? "Publish" : changed ? `Update to v${versions.length + 1}` : `v${live.version} is live`}
      </button>

      {live ? (
        <div className="grid gap-2 rounded-lg border border-border p-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-xs text-foreground">{link}</span>
            <span className="shrink-0 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-300">v{live.version} live</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <button type="button" onClick={() => { void navigator.clipboard?.writeText(link).catch(() => undefined); setCopied(true); notify("Link copied."); }} className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-border text-xs text-text-secondary"><Copy className="size-3" /> {copied ? "Copied" : "Copy"}</button>
            <DarkPopover trigger={<button type="button" className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-border text-xs text-text-secondary"><QrCode className="size-3" /> QR code</button>}>
              <div className="grid place-items-center rounded-md bg-white p-3"><QRCodeCanvas value={link} size={160} marginSize={1} aria-label="QR code for the experience link" /></div>
            </DarkPopover>
            <button type="button" onClick={onGuest} className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-border text-xs text-text-secondary"><Eye className="size-3" /> As guest</button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
