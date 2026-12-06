/** Draws any invitation (website, card or video) inside a realistic frame, for the library, editor and thumbnails. */
import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { useStudioIdentity } from "@/components/StudioIdentity";
import { inviteStudio } from "@/lib/studio-identity";
import { useWorkspace } from "@/components/workspace/WorkspaceStore";
import type { TemplateMeta } from "@/lib/invitation/catalogue";
import { resolveInvite, type Invitation } from "@/lib/invitation/model";
import type { Project } from "@/lib/workspace-model";
import { cn } from "@/lib/utils";

import { CardRender, CARD_H, CARD_W } from "./render/CardRender";
import { Artboard, RenderProvider, useRender, useRenderCtx, type SelectTarget } from "./render/common";
import { useTimeline, useVideoClock, VideoControls, VideoFrame, VIDEO_H, VIDEO_W } from "./render/VideoRender";
import { WebsiteRender, type Device, type SiteMode } from "./render/WebsiteRender";

export type { Device } from "./render/WebsiteRender";

export type PreviewProps = {
  project: Pick<Project, "partner1" | "partner2" | "date" | "details" | "studio">;
  inv: Invitation;
  template: TemplateMeta;
  mode: SiteMode;
  device: Device;
  replayKey?: number;
  selected?: SelectTarget | null;
  onSelect?: (target: SelectTarget) => void;
  /** Thumbnails: draw one still video frame at this time. */
  stillAt?: number;
  className?: string;
};

/** Scales a fixed-width design to the box width; height fills the box. */
function FitWidth({ width, children }: { width: number; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ scale: 0, h: 0 });
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const scale = el.clientWidth / width;
      setSize({ scale, h: scale ? el.clientHeight / scale : 0 });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);
  return (
    <div ref={box} className="relative size-full overflow-hidden">
      <div style={{ width, height: size.h, transform: `scale(${size.scale})`, transformOrigin: "0 0", visibility: size.scale ? "visible" : "hidden" }} className="absolute left-0 top-0">
        {children}
      </div>
    </div>
  );
}

function BrowserFrame({ children, url }: { children: ReactNode; url: string }) {
  return (
    <div className="flex size-full flex-col overflow-hidden rounded-xl border border-border bg-panel shadow-card">
      <div className="flex h-9 shrink-0 items-center gap-3 border-b border-border px-3">
        <span className="flex gap-1.5" aria-hidden="true">{[0, 1, 2].map((i) => <span key={i} className="size-2.5 rounded-full bg-border-strong" />)}</span>
        <span className="min-w-0 flex-1 truncate rounded-full bg-background px-3 py-1 text-center text-[11px] text-text-muted">{url}</span>
      </div>
      <div className="min-h-0 flex-1">{children}</div>
    </div>
  );
}

function PhoneFrame({ children, w, h }: { children: ReactNode; w: number; h: number }) {
  return (
    <Artboard width={w + 24} height={h + 24}>
      <div className="size-full rounded-[44px] bg-foreground p-3 shadow-card">
        <div className="relative size-full overflow-hidden rounded-[34px]">{children}</div>
      </div>
    </Artboard>
  );
}

/** Lives inside RenderProvider: plays the timeline, or draws one still frame for thumbnails. */
function VideoInner({ autoplay, stillAt }: { autoplay: boolean; stillAt?: number }) {
  const ctx = useRender();
  const { duration, entries } = useTimeline(ctx);
  const clock = useVideoClock(duration, { autoplay: autoplay && stillAt === undefined, loop: true });
  const t = stillAt !== undefined ? (entries.find((e) => e.id === "names")?.start ?? 0) + stillAt : clock.t;
  return (
    <div className="flex size-full flex-col items-center gap-3">
      <div className="min-h-0 w-full flex-1">
        <Artboard width={VIDEO_W} height={VIDEO_H}>
          <div className="overflow-hidden rounded-[28px] shadow-card" style={{ width: VIDEO_W, height: VIDEO_H }}>
            <VideoFrame t={t} />
          </div>
        </Artboard>
      </div>
      {stillAt === undefined ? <VideoControls clock={clock} duration={duration} /> : null}
    </div>
  );
}

export function InvitePreview({ project, inv, template, mode, device, replayKey = 0, selected = null, onSelect, stillAt, className }: PreviewProps) {
  const { media } = useWorkspace();
  const { forProject } = useStudioIdentity();
  const projectIdentity = forProject(project);
  const studio = useMemo(() => inviteStudio(inv, projectIdentity), [inv, projectIdentity]);
  const data = useMemo(
    () => resolveInvite(project, inv, template, studio, (id) => media.find((m) => m.id === id && m.status === "ready")?.url),
    [project, inv, template, studio, media],
  );
  const ctx = useRenderCtx({ data, inv, template, selected, ...(onSelect ? { onSelect } : {}) });
  const slug = `${data.partner1}-${data.partner2}`.toLowerCase().replace(/[^a-z0-9]+/g, "-");

  let body: ReactNode;
  if (template.format === "card") {
    body = (
      <Artboard width={CARD_W} height={CARD_H} label={mode === "static" ? `${template.name} card preview` : undefined}>
        <div className="shadow-[0_24px_60px_-28px_rgba(41,39,34,.45)]"><CardRender /></div>
      </Artboard>
    );
  } else if (template.format === "video") {
    body = <VideoInner key={replayKey} autoplay={mode !== "static"} {...(stillAt !== undefined ? { stillAt } : {})} />;
  } else if (device === "mobile" || mode === "static") {
    body = mode === "static" ? (
      <FitWidth width={device === "mobile" ? 390 : 1280}><WebsiteRender mode="static" device={device} /></FitWidth>
    ) : (
      <PhoneFrame w={390} h={844}><WebsiteRender mode={mode} device="mobile" replayKey={replayKey} /></PhoneFrame>
    );
  } else {
    body = (
      <BrowserFrame url={`${slug}.dreamshooter.com · demo preview`}>
        <FitWidth width={1280}><WebsiteRender mode={mode} device="desktop" replayKey={replayKey} /></FitWidth>
      </BrowserFrame>
    );
  }

  return (
    <RenderProvider value={ctx}>
      <div className={cn("size-full", className)}>{body}</div>
    </RenderProvider>
  );
}
