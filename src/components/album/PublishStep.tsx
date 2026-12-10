import { findTemplate } from "@/lib/build-presets";
import { HelpIcon } from "@/components/assistant/HelpIcon";
import { useEffect, useRef, useState } from "react";
import { CalendarClock, CircleCheck, CircleX, Globe, Link2, Loader2 } from "lucide-react";
import { LimitNotice } from "@/components/plan/LimitNotice";

import { ShareActions } from "@/components/album/ShareActions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import {
  MAX_LINK_MONTHS,
  MIN_LINK_MONTHS,
  SUBDOMAIN_ROOT,
  buildPages,
  completeUploads,
  coverUpload,
  formatAlbumDate,
  formatDuration,
  linkExpiry,
  normalizeSubdomain,
  publishedUrl,
  subdomainStatus,
  type AlbumDraft,
  type StepError,
} from "@/lib/album-model";
import { liveVersion, slideOrder, timeline, type ExperienceConfig } from "@/lib/experience-model";
import { effectiveExperience, isV2 } from "@/lib/experience/model";
import { findTrack, openingTemplates, slideStyles } from "@/lib/studio-presets";
import { studioPhotos } from "@/components/album/experience/ExperienceStudio";

const clock = (seconds: number) => {
  const v = Math.max(0, Math.round(seconds));
  return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, "0")}`;
};

function experienceRows(draft: AlbumDraft): [string, string][] {
  const x: ExperienceConfig | null = draft.experience;
  if (!x) return [["Experience", "Not set up yet"]];
  const live = liveVersion(draft.experienceVersions);
  if (isV2(x)) {
    const e = effectiveExperience(x);
    const slides = slideOrder(x, studioPhotos(draft)).length;
    const clips = x.audio?.clips ?? [];
    return [
      ["Experience", e.enabled ? `${e.template.name} · about ${clock(timeline(x, slides).total)}` : "Off · guests open the gallery"],
      ["Slideshow", `${slides} photos`],
      ["Sound", clips.length ? `${clips.filter((c) => c.lane === "music").length} music · ${clips.filter((c) => c.lane === "voice").length} voice clips` : "No audio"],
      ["Published", live ? `v${live.version}${JSON.stringify(live.config) === JSON.stringify(x) ? "" : " · newer draft not published"}` : "Not published"],
    ];
  }
  const music = x.sound.mode === "none" ? "No audio" : x.sound.customUrl ? x.sound.customName : findTrack(x.sound.trackId)?.title ?? "—";
  return [
    ["Opening", openingTemplates.find((t) => t.id === x.opening.templateId)?.name ?? "—"],
    ["Slideshow", `${slideStyles.find((s) => s.id === x.slideshow.styleId)?.name ?? "—"} · ${slideOrder(x, studioPhotos(draft)).length} photos`],
    ["Music", music],
    ["Experience", live ? `v${live.version} live` : "Not published"],
  ];
}

type PublishStepProps = {
  draft: AlbumDraft;
  update: (patch: Partial<AlbumDraft>) => void;
  error: StepError | null;
  onNotice: (message: string) => void;
  onPublish: () => void;
};

const CHECK_MS = 600;

export function PublishStep({ draft, update, error, onNotice, onPublish }: PublishStepProps) {
  const [checking, setChecking] = useState(false);
  const [checkResult, setCheckResult] = useState<"" | "available" | "taken" | "invalid">("");
  const timer = useRef<number | null>(null);
  const domainError = error?.field === "domain" ? error.message : "";
  const name = normalizeSubdomain(draft.subdomain);
  const url = publishedUrl(draft);
  const expiry = linkExpiry(new Date(), draft.linkMonths);
  const cover = coverUpload(draft);

  useEffect(() => () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
  }, []);

  const check = () => {
    setChecking(true);
    setCheckResult("");
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      const status = subdomainStatus(name);
      setChecking(false);
      setCheckResult(status);
      update({ checkedSubdomain: status === "available" ? name : "" });
    }, CHECK_MS);
  };

  const summary: [string, string][] = [
    ["Date", formatAlbumDate(draft.date)],
    ["Photos", `${completeUploads(draft).length} · ${buildPages(draft).length} pages`],
    ["Template", draft.build ? findTemplate(draft.build.templateId).name : "Ivory"],
    ...experienceRows(draft),
    ["Link active", `${formatDuration(draft.linkMonths)} · until ${formatAlbumDate(expiry.toISOString().slice(0, 10))}`],
  ];

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-8">
        <LimitNotice kind="publish" />
        <div>
          <h2 className="font-display text-[28px] leading-tight text-foreground">Share it with the world</h2>
          <p className="mt-1 text-sm leading-6 text-text-secondary">Choose a link, how long it stays open, and how you’ll send it.</p>
        </div>

        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h3 id="duration-label" className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <CalendarClock aria-hidden="true" className="size-4 text-accent-text" /> Link duration
            </h3>
            <span className="text-sm font-semibold tabular-nums text-accent-text">{formatDuration(draft.linkMonths)}</span>
          </div>
          <Slider
            aria-labelledby="duration-label"
            min={MIN_LINK_MONTHS}
            max={MAX_LINK_MONTHS}
            step={1}
            value={[draft.linkMonths]}
            onValueChange={(value) => update({ linkMonths: value[0] ?? draft.linkMonths })}
          />
          <div className="flex justify-between text-[11px] text-text-muted">
            <span>1 month</span>
            <span>1 year max</span>
          </div>
        </section>

        <section className="space-y-4">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Globe aria-hidden="true" className="size-4 text-accent-text" /> Album address
          </h3>
          <div className="inline-flex rounded-lg border border-border bg-panel p-1" role="group" aria-label="Choose address type">
            {([
              ["subdomain", "Free subdomain"],
              ["custom", "Own domain"],
            ] as const).map(([mode, label]) => (
              <Button
                key={mode}
                type="button"
                variant="ghost"
                aria-pressed={draft.domainMode === mode}
                onClick={() => update({ domainMode: mode })}
                className={`h-9 rounded-md px-3 text-xs sm:px-4 sm:text-sm ${
                  draft.domainMode === mode ? "bg-selected font-semibold text-foreground hover:bg-selected" : "text-text-secondary"
                }`}
              >
                {label}
              </Button>
            ))}
          </div>

          {draft.domainMode === "subdomain" ? (
            <div className="space-y-2">
              <div className="flex items-center gap-1"><label htmlFor="subdomain" className="block text-sm font-semibold text-foreground">Subdomain</label><HelpIcon helpKey="domain" /></div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="flex h-11 min-w-0 flex-1 items-center rounded-md border border-border bg-panel focus-within:ring-2 focus-within:ring-primary">
                  <input
                    id="subdomain"
                    value={draft.subdomain}
                    onChange={(event) => {
                      setCheckResult("");
                      update({ subdomain: event.target.value.replace(/\s+/g, "-").toLocaleLowerCase(), checkedSubdomain: "" });
                    }}
                    autoComplete="off"
                    aria-invalid={Boolean(domainError)}
                    className="h-full min-w-0 flex-1 bg-transparent px-3.5 text-sm outline-hidden"
                  />
                  <span className="shrink-0 pr-3.5 text-sm text-text-secondary">.{SUBDOMAIN_ROOT}</span>
                </div>
                <Button type="button" variant="outline" onClick={check} disabled={checking || !name} className="h-11 rounded-md px-4 text-sm">
                  {checking ? <Loader2 aria-hidden="true" className="size-4 animate-spin" /> : null}
                  Check availability
                </Button>
              </div>
              <div aria-live="polite" className="min-h-5 text-xs">
                {checkResult === "available" ? (
                  <p className="flex items-center gap-1.5 text-status-complete"><CircleCheck aria-hidden="true" className="size-3.5" />{name}.{SUBDOMAIN_ROOT} is available.</p>
                ) : checkResult === "taken" ? (
                  <p className="flex items-center gap-1.5 text-status-failed"><CircleX aria-hidden="true" className="size-3.5" />{name}.{SUBDOMAIN_ROOT} is taken. Try another name.</p>
                ) : checkResult === "invalid" ? (
                  <p className="flex items-center gap-1.5 text-status-failed"><CircleX aria-hidden="true" className="size-3.5" />Use 3–30 letters, numbers or hyphens.</p>
                ) : domainError ? (
                  <p role="alert" className="text-status-failed">{domainError}</p>
                ) : (
                  <p className="text-text-secondary">Free with every album.</p>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <label htmlFor="custom-domain" className="block text-sm font-semibold text-foreground">Your domain</label>
              <Input
                id="custom-domain"
                value={draft.customDomain}
                onChange={(event) => update({ customDomain: event.target.value.trim() })}
                placeholder="photos.yourstudio.com"
                autoComplete="off"
                aria-invalid={Boolean(domainError)}
                className="h-11 rounded-md border-border bg-panel px-3.5 text-sm focus-visible:ring-primary"
              />
              {domainError ? (
                <p role="alert" className="text-xs text-status-failed">{domainError}</p>
              ) : (
                <p className="text-xs leading-5 text-text-secondary">
                  At your domain provider, add a CNAME record pointing to <span className="font-semibold text-foreground">albums.{SUBDOMAIN_ROOT}</span>.
                </p>
              )}
            </div>
          )}
        </section>

        <section className="space-y-4">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Link2 aria-hidden="true" className="size-4 text-accent-text" /> Share
          </h3>
          <ShareActions url={url} title={draft.title.trim()} onNotice={onNotice} />
        </section>

        {draft.experience && draft.experience.enabled !== false ? (
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-foreground">Experience for guests</h3>
            <label className="flex flex-wrap items-center gap-3 text-sm text-foreground">
              Open the experience automatically for the first
              <select
                aria-label="Auto-open visits"
                value={draft.experience.guest.autoOpenVisits}
                onChange={(event) => {
                  const x = draft.experience;
                  if (x) update({ experience: { ...x, guest: { ...x.guest, autoOpenVisits: Number(event.target.value) } } });
                }}
                className="h-9 rounded-md border border-border bg-panel px-2 text-sm"
              >
                {[1, 2, 3, 5, 10].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
              visit{draft.experience.guest.autoOpenVisits === 1 ? "" : "s"}
            </label>
            <p className="text-xs text-text-secondary">After that, guests open the gallery directly. Changes reach guests the next time you publish the experience.</p>
          </section>
        ) : null}
      </div>

      <aside className="h-fit overflow-hidden rounded-xl border border-border bg-panel lg:sticky lg:top-6">
        {cover ? <img src={cover.url} alt={`Cover of ${draft.title}`} className="aspect-[1.62/1] w-full object-cover" /> : null}
        <div className="p-4 sm:p-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-accent-text">Summary</p>
          <p className="mt-1 truncate font-display text-[27px] leading-tight text-foreground">{draft.title}</p>
          <p className="mt-1 truncate text-xs text-text-secondary">{url.replace("https://", "")}</p>
          <dl className="mt-4 space-y-2 border-t border-border pt-4 text-xs">
            {summary.map(([label, value]) => (
              <div key={label} className="grid grid-cols-[88px_minmax(0,1fr)] gap-2">
                <dt className="text-text-secondary">{label}</dt>
                <dd className="truncate font-medium text-foreground">{value}</dd>
              </div>
            ))}
          </dl>
          <Button type="button" onClick={onPublish} className="mt-6 h-11 w-full rounded-md text-sm font-semibold shadow-none">
            Publish album
          </Button>
        </div>
      </aside>
    </div>
  );
}
