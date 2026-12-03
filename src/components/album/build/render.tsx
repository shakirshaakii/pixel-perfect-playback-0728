import { useEffect, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { Download, Heart, Lock, Play, Star } from "lucide-react";

import { useStudio } from "@/components/StudioIdentity";
import { formatAlbumDate } from "@/lib/album-model";
import { findLockup, findPalette, findTemplate, type FrameId, type Lockup } from "@/lib/build-presets";
import { findPhoto, formatDuration, livePhotos, type AlbumVideo, type BuildPhoto, type BuildState } from "@/lib/build-model";
import { loadGoogleFont } from "@/lib/font-loader";
import { cn } from "@/lib/utils";

type LockupStyle = {
  color: string;
  accent: string;
  size?: number;
  letterSpacing?: number | null;
  shadow?: boolean;
  outline?: boolean;
  align?: "left" | "center" | "right";
  fontFamily?: string | null;
};

export function LockupView({
  lockup,
  names,
  date,
  base = 44,
  style,
}: {
  lockup: Lockup;
  names: [string, string];
  date: string;
  base?: number;
  style: LockupStyle;
}) {
  const font = style.fontFamily ?? lockup.font;
  useEffect(() => {
    loadGoogleFont(font);
    loadGoogleFont(lockup.accentFont);
  }, [font, lockup.accentFont]);

  const size = base * lockup.scale * (style.size ?? 1);
  const tracking = lockup.rtl ? 0 : (style.letterSpacing ?? lockup.tracking);
  const text: CSSProperties = {
    fontFamily: `"${font}", "Cormorant Garamond", serif`,
    color: style.color,
    letterSpacing: lockup.rtl ? 0 : `${Math.min(tracking, 0.08)}em`,
    textShadow: style.shadow ? "0 2px 14px rgba(0,0,0,0.35)" : undefined,
    WebkitTextStroke: style.outline ? `1px ${style.accent}` : undefined,
    lineHeight: 1.05,
  };
  const small: CSSProperties = {
    fontFamily: `"${lockup.accentFont}", "Manrope", sans-serif`,
    color: style.color,
    letterSpacing: lockup.rtl ? 0 : `${tracking}em`,
    fontSize: Math.max(9, size * 0.24),
    textTransform: lockup.rtl ? undefined : "uppercase",
    opacity: 0.9,
  };
  const amp = <span style={{ color: style.accent, fontFamily: `"${lockup.accentFont}", serif`, fontStyle: "italic" }}>&amp;</span>;
  const [a, b] = names;
  const align = style.align ?? "center";
  const wrap = cn("flex flex-col gap-[0.35em]", align === "left" ? "items-start text-left" : align === "right" ? "items-end text-right" : "items-center text-center");
  const line = <span aria-hidden="true" className="block h-px w-12" style={{ background: style.accent }} />;

  let body: ReactNode;
  switch (lockup.layout) {
    case "ampersand":
      body = (
        <>
          <span style={{ ...text, fontSize: size }}>{a} {b ? <>{amp} {b}</> : null}</span>
          <span style={small}>{date}</span>
        </>
      );
      break;
    case "script-caps":
      body = (
        <>
          <span style={{ ...text, fontSize: size * 1.1 }}>{a}{b ? <> {amp} {b}</> : null}</span>
          <span style={small}>{lockup.word}</span>
        </>
      );
      break;
    case "date-stack":
      body = (
        <>
          <span style={{ ...text, fontSize: size }}>{a}{b ? <> {amp} {b}</> : null}</span>
          {line}
          <span style={{ ...small, fontSize: size * 0.3 }}>{date}</span>
        </>
      );
      break;
    case "stacked":
      body = (
        <>
          <span style={{ ...text, fontSize: size }}>{a}</span>
          {b ? <span style={{ fontSize: size * 0.6 }}>{amp}</span> : null}
          {b ? <span style={{ ...text, fontSize: size }}>{b}</span> : null}
          <span style={small}>{lockup.word}</span>
        </>
      );
      break;
    case "monogram":
      body = (
        <>
          <span className="flex items-center justify-center rounded-full border" style={{ ...text, borderColor: style.accent, width: size * 1.9, height: size * 1.9, fontSize: size * 0.8 }}>
            {a.charAt(0)}{b ? <span style={{ color: style.accent, margin: "0 0.08em" }}>|</span> : null}{b.charAt(0)}
          </span>
          <span style={small}>{a}{b ? ` & ${b}` : ""}</span>
        </>
      );
      break;
    case "framed":
      body = (
        <span className="flex flex-col items-center gap-[0.3em] border px-[0.8em] py-[0.5em]" style={{ borderColor: style.accent }}>
          <span style={small}>{lockup.word}</span>
          <span style={{ ...text, fontSize: size }}>{a}{b ? <> {amp} {b}</> : null}</span>
        </span>
      );
      break;
    case "hairline":
      body = (
        <>
          <span style={small}>{lockup.word}</span>
          {line}
          <span style={{ ...text, fontSize: size * 0.8, letterSpacing: lockup.rtl ? 0 : `${tracking}em`, textTransform: lockup.rtl ? undefined : "uppercase" }}>{a}{b ? ` & ${b}` : ""}</span>
          {line}
        </>
      );
      break;
    case "inline":
      body = <span style={{ ...text, fontSize: size * 0.85 }}>{a}{b ? <> {amp} {b}</> : null} <span style={{ color: style.accent }}>·</span> <span style={{ fontSize: "0.5em" }}>{date}</span></span>;
      break;
    case "arch":
      body = (
        <>
          <span aria-hidden="true" style={{ color: style.accent, fontSize: size * 0.5 }}>❦</span>
          <span style={{ ...text, fontSize: size }}>{a}{b ? <> {amp} {b}</> : null}</span>
          <span style={small}>{lockup.word}</span>
        </>
      );
      break;
    default:
      body = (
        <>
          <span className="rounded-full border px-[0.9em] py-[0.25em]" style={{ ...small, borderColor: style.accent }}>{lockup.word}</span>
          <span style={{ ...text, fontSize: size }}>{a}{b ? <> {amp} {b}</> : null}</span>
        </>
      );
  }

  return (
    <div dir={lockup.rtl ? "rtl" : "ltr"} className={wrap}>
      {body}
    </div>
  );
}

/** Physical album-style frame around a photo. */
export function Framed({ frameId, accent, children, className }: { frameId: FrameId; accent: string; children: ReactNode; className?: string }) {
  if (frameId === "none") return <div className={cn("overflow-hidden", className)}>{children}</div>;
  if (frameId === "heritage") {
    return (
      <div className={cn("p-[6px] shadow-md", className)} style={{ background: `linear-gradient(135deg, #E6CF9A, ${accent}, #8C6A2E, #E6CF9A)` }}>
        <div className="size-full border-2 border-[#FBF3DF] p-[3px]" style={{ background: "#FBF3DF" }}>
          <div className="size-full overflow-hidden">{children}</div>
        </div>
      </div>
    );
  }
  if (frameId === "thin-gold") {
    return (
      <div className={cn("relative overflow-hidden", className)}>
        {children}
        <span aria-hidden="true" className="pointer-events-none absolute inset-2 border" style={{ borderColor: accent }} />
      </div>
    );
  }
  if (frameId === "floral") {
    const corner = "pointer-events-none absolute text-lg leading-none";
    return (
      <div className={cn("relative border p-2", className)} style={{ borderColor: accent, background: "#FFFDF8" }}>
        <div className="size-full overflow-hidden">{children}</div>
        <span aria-hidden="true" className={cn(corner, "-left-1 -top-2")} style={{ color: accent }}>❦</span>
        <span aria-hidden="true" className={cn(corner, "-right-1 -top-2 -scale-x-100")} style={{ color: accent }}>❦</span>
        <span aria-hidden="true" className={cn(corner, "-bottom-2 -left-1 -scale-y-100")} style={{ color: accent }}>❦</span>
        <span aria-hidden="true" className={cn(corner, "-bottom-2 -right-1 -scale-100")} style={{ color: accent }}>❦</span>
      </div>
    );
  }
  if (frameId === "polaroid") {
    return (
      <div className={cn("bg-white p-2 pb-7 shadow-md", className)}>
        <div className="size-full overflow-hidden">{children}</div>
      </div>
    );
  }
  if (frameId === "mat") {
    return (
      <div className={cn("bg-[#F4EFE6] p-4 shadow-sm", className)}>
        <div className="size-full overflow-hidden shadow-[inset_0_0_0_1px_rgba(0,0,0,0.12)]">{children}</div>
      </div>
    );
  }
  return (
    <div className={cn("bg-white p-1.5 shadow-sm", className)}>
      <div className="size-full overflow-hidden">{children}</div>
    </div>
  );
}

const positions = [
  "left-2 top-2", "left-1/2 top-2 -translate-x-1/2", "right-2 top-2",
  "left-2 top-1/2 -translate-y-1/2", "left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2", "right-2 top-1/2 -translate-y-1/2",
  "bottom-2 left-2", "bottom-2 left-1/2 -translate-x-1/2", "bottom-2 right-2",
];

export function WatermarkMark({ watermark, scale = 1 }: { watermark: BuildState["watermark"]; scale?: number }) {
  const size = watermark.size * scale;
  const studioProfile = useStudio();
  const common: CSSProperties = { opacity: watermark.opacity / 100, color: "#FFFFFF", textShadow: "0 1px 4px rgba(0,0,0,0.4)" };
  let mark: ReactNode;
  if (watermark.mode === "logo" && watermark.logoUrl) {
    mark = <img src={watermark.logoUrl} alt="" style={{ height: size * 1.6, opacity: watermark.opacity / 100 }} className="w-auto object-contain" />;
  } else {
    const text = watermark.text || studioProfile.name;
    const id = watermark.styleId;
    if (id === "caps") mark = <span style={{ ...common, fontSize: size * 0.6, letterSpacing: "0.35em", fontFamily: "Manrope, sans-serif", textTransform: "uppercase" }}>{text}</span>;
    else if (id === "script") mark = <span style={{ ...common, fontSize: size * 1.2, fontFamily: '"Great Vibes", cursive' }}>{text}</span>;
    else if (id === "boxed") mark = <span className="border px-2 py-0.5" style={{ ...common, fontSize: size * 0.55, letterSpacing: "0.2em", borderColor: "currentColor", textTransform: "uppercase" }}>{text}</span>;
    else if (id === "circle") mark = <span className="flex items-center justify-center rounded-full border" style={{ ...common, width: size * 2.2, height: size * 2.2, fontSize: size * 0.7, fontFamily: '"Cinzel", serif', borderColor: "currentColor" }}>{text.split(/\s+/).map((word) => word.charAt(0)).join("").slice(0, 2)}</span>;
    else if (id === "line") mark = <span className="flex items-center gap-1.5" style={{ ...common, fontSize: size * 0.55, letterSpacing: "0.25em", textTransform: "uppercase" }}><span className="h-px w-4 bg-current" />{text}<span className="h-px w-4 bg-current" /></span>;
    else mark = <span style={{ ...common, fontSize: size * 0.9, fontFamily: '"Cormorant Garamond", serif', fontStyle: "italic" }}>{text}</span>;
  }
  return <span className={cn("pointer-events-none absolute whitespace-nowrap", positions[watermark.position] ?? positions[8])}>{mark}</span>;
}

export function watermarkApplies(state: BuildState, photoId: string): boolean {
  const mark = state.watermark;
  if (!mark.enabled) return false;
  if (mark.applyTo === "all") return true;
  if (mark.applyTo === "one") return mark.photoIds[0] === photoId;
  return mark.photoIds.includes(photoId);
}

export function videoThumb(state: BuildState, video: AlbumVideo): { url: string; position: string } {
  const photos = livePhotos(state);
  if (video.thumb.kind === "gallery") {
    const photo = findPhoto(state, video.thumb.photoId) ?? photos[0];
    return { url: photo?.url ?? "", position: "50% 50%" };
  }
  const ratio = video.duration ? video.thumb.time / video.duration : 0;
  const photo = photos[Math.min(photos.length - 1, Math.floor(ratio * photos.length))] ?? photos[0];
  return { url: photo?.url ?? "", position: `${Math.round(ratio * 100)}% 40%` };
}

export function VideoTile({ state, video, names, date, narrow }: { state: BuildState; video: AlbumVideo; names: [string, string]; date: string; narrow?: boolean }) {
  const thumb = videoThumb(state, video);
  const template = findTemplate(state.templateId);
  const accent = state.customize.brandColor ?? template.accent;
  return (
    <div className="relative size-full">
      {thumb.url ? <img src={thumb.url} alt={`${video.name} thumbnail`} className="size-full object-cover" style={{ objectPosition: thumb.position }} /> : null}
      <div className="absolute inset-0 bg-black/25" />
      {video.overlayLockupId ? (
        <div className="absolute inset-0 flex items-center justify-center p-2">
          <LockupView lockup={findLockup(video.overlayLockupId)} names={names} date={date} base={narrow ? 16 : 20} style={{ color: "#FFFFFF", accent, shadow: true }} />
        </div>
      ) : (
        <span className="absolute inset-0 flex items-center justify-center">
          <span className="flex size-10 items-center justify-center rounded-full bg-white/85 text-black"><Play aria-hidden="true" className="ml-0.5 size-4" fill="currentColor" /></span>
        </span>
      )}
      <span className="absolute bottom-1.5 right-1.5 rounded bg-black/60 px-1.5 py-0.5 text-[10px] text-white">{formatDuration(video.duration)}</span>
    </div>
  );
}

function PhotoTile({ state, photo, className, narrow }: { state: BuildState; photo: BuildPhoto; className?: string; narrow: boolean }) {
  return (
    <div className={cn("relative overflow-hidden", className)} style={{ borderRadius: findTemplate(state.templateId).radius / 2 }}>
      <img src={photo.url} alt={`${photo.event} photo`} loading="lazy" className="size-full object-cover" style={{ objectPosition: "50% 30%" }} />
      {watermarkApplies(state, photo.id) ? <WatermarkMark watermark={state.watermark} scale={narrow ? 0.6 : 0.8} /> : null}
    </div>
  );
}

function PhotoGrid({ state, photos, narrow }: { state: BuildState; photos: BuildPhoto[]; narrow: boolean }) {
  const gap = state.customize.spacing;
  if (state.gridStyle === "masonry") {
    return (
      <div style={{ columnGap: gap, columns: narrow ? 2 : 3 }}>
        {photos.map((photo, index) => (
          <div key={photo.id} style={{ marginBottom: gap, breakInside: "avoid" }}>
            <PhotoTile state={state} photo={photo} narrow={narrow} className={index % 3 === 0 ? "aspect-[3/4]" : index % 3 === 1 ? "aspect-square" : "aspect-[4/5]"} />
          </div>
        ))}
      </div>
    );
  }
  if (state.gridStyle === "story") {
    return (
      <div className="grid grid-cols-2" style={{ gap }}>
        {photos.map((photo, index) => (
          <PhotoTile key={photo.id} state={state} photo={photo} narrow={narrow} className={index % 3 === 0 ? "col-span-2 aspect-[16/9]" : "aspect-[4/5]"} />
        ))}
      </div>
    );
  }
  if (state.gridStyle === "large") {
    return (
      <div className={cn("grid", narrow ? "grid-cols-1" : "grid-cols-2")} style={{ gap }}>
        {photos.map((photo) => <PhotoTile key={photo.id} state={state} photo={photo} narrow={narrow} className="aspect-[4/3]" />)}
      </div>
    );
  }
  return (
    <div className={cn("grid", narrow ? "grid-cols-2" : "grid-cols-3")} style={{ gap }}>
      {photos.map((photo) => <PhotoTile key={photo.id} state={state} photo={photo} narrow={narrow} className="aspect-square" />)}
    </div>
  );
}

/** The album as couples and guests will see it, rendered from the Build state. */
export type AlbumRenderProps = {
  state: BuildState;
  names: [string, string];
  date: string;
  events: string[];
  narrow?: boolean;
  /** "cover" renders the cover section alone, large. */
  only?: "cover" | undefined;
  /** When set, clicking the cover photo reports the clicked point in percent. */
  onCoverClick?: ((x: number, y: number) => void) | undefined;
};

export function AlbumRender({ state, names, date, events, narrow = false, only, onCoverClick }: AlbumRenderProps) {
  const base = findTemplate(state.templateId);
  const studioProfile = useStudio();
  const palette = findPalette(state.customize.paletteId);
  const template = palette ? { ...base, ...palette, id: base.id, name: base.name } : base;
  const accent = state.customize.brandColor ?? template.accent;
  const display = state.customize.fontFamily ?? template.displayFont;
  const lockup = findLockup(state.typography.lockupId);
  const cover = findPhoto(state, state.cover.photoId);
  const dateLabel = formatAlbumDate(date);
  const highlights = state.videos.filter((video) => video.highlighted);
  const story = findPhoto(state, state.story.photoId);
  const people = state.people.filter((person) => !person.trashed);

  useEffect(() => {
    loadGoogleFont(display);
    loadGoogleFont(template.bodyFont);
  }, [display, template.bodyFont]);

  const typo = state.typography;
  const lockupStyle: LockupStyle = { ...typo, accent };
  const focalClick = onCoverClick
    ? (event: MouseEvent<HTMLElement>) => {
        const rect = event.currentTarget.getBoundingClientRect();
        onCoverClick(Math.round(((event.clientX - rect.left) / rect.width) * 100), Math.round(((event.clientY - rect.top) / rect.height) * 100));
      }
    : undefined;
  const coverImg = cover ? (
    <img
      onClick={focalClick}
      data-focal-target={onCoverClick ? "true" : undefined}
      src={cover.url}
      alt={`${names.join(" & ")} cover`}
      className={cn("size-full object-cover", onCoverClick && "cursor-crosshair")}
      style={{ objectPosition: `${state.cover.focalX}% ${state.cover.focalY}%`, transform: `scale(${state.cover.zoom})`, transformOrigin: `${state.cover.focalX}% ${state.cover.focalY}%` }}
    />
  ) : (
    <div className="ds-skeleton size-full" />
  );
  const overlay = <div className="absolute inset-0" style={{ background: `rgba(0,0,0,${state.cover.overlay / 100})` }} />;
  const layout = state.cover.layout;
  const coverHeight = narrow ? 520 : 560;
  const pad = narrow ? 16 : 32;

  const lockupDark = { ...lockupStyle, color: template.text, shadow: false };
  let coverSection: ReactNode;
  if (layout === "frame") {
    coverSection = (
      <section style={{ padding: pad }}>
        <div className="relative border p-3" style={{ borderColor: accent }}>
          <div className="relative" style={{ height: coverHeight - pad * 2 }}>
            {coverImg}
            {overlay}
            <div className="absolute inset-0 flex items-center justify-center p-8">
              <LockupView lockup={lockup} names={names} date={dateLabel} base={narrow ? 32 : 50} style={lockupStyle} />
            </div>
          </div>
        </div>
      </section>
    );
  } else if (layout === "stripe") {
    coverSection = (
      <section>
        <div className="relative" style={{ height: coverHeight }}>
          {coverImg}
          <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 py-6" style={{ background: `${template.bg}E6` }}>
            <LockupView lockup={lockup} names={names} date={dateLabel} base={narrow ? 30 : 44} style={lockupDark} />
          </div>
        </div>
      </section>
    );
  } else if (layout === "divider") {
    coverSection = (
      <section style={{ padding: pad }}>
        <div className="relative overflow-hidden" style={{ height: coverHeight * 0.62 }}>{coverImg}</div>
        <div className="mx-auto my-6 h-px w-24" style={{ background: accent }} />
        <LockupView lockup={lockup} names={names} date={dateLabel} base={narrow ? 30 : 44} style={lockupDark} />
      </section>
    );
  } else if (layout === "minimal") {
    coverSection = (
      <section className="text-center" style={{ padding: `${pad * 2}px ${pad}px` }}>
        <LockupView lockup={lockup} names={names} date={dateLabel} base={narrow ? 30 : 46} style={lockupDark} />
        <div className="relative mx-auto mt-8 aspect-[3/2] max-w-xl overflow-hidden">{coverImg}</div>
      </section>
    );
  } else if (layout === "split") {
    coverSection = (
      <section className={cn("grid items-center", narrow ? "grid-cols-1" : "grid-cols-2")} style={{ gap: pad, padding: pad, minHeight: narrow ? undefined : coverHeight }}>
        <Framed frameId={state.frameId} accent={accent} className={narrow ? "aspect-[4/5]" : "aspect-[4/5] max-h-[500px]"}>{coverImg}</Framed>
        <div className="py-6">
          <LockupView lockup={lockup} names={names} date={dateLabel} base={narrow ? 34 : 48} style={lockupDark} />
        </div>
      </section>
    );
  } else {
    const inset = layout !== "full";
    const align = layout === "left" ? "items-end justify-start" : "items-center justify-center";
    coverSection = (
      <section style={{ padding: inset ? pad / 2 : 0 }}>
        <Framed frameId={inset ? state.frameId : "none"} accent={accent} className="relative" >
          <div className="relative" style={{ height: coverHeight }}>
            {coverImg}
            {overlay}
            <div className={cn("absolute inset-0 flex p-8", align)}>
              <LockupView lockup={lockup} names={names} date={dateLabel} base={narrow ? 34 : 54} style={{ ...lockupStyle, align: layout === "left" ? "left" : typo.align }} />
            </div>
          </div>
        </Framed>
      </section>
    );
  }

  return (
    <div className="min-h-full" style={{ background: template.bg, color: template.text, fontFamily: `"${template.bodyFont}", Manrope, sans-serif` }}>
      <div data-section="cover">{coverSection}</div>
      {only === "cover" ? null : (
      <>
      <div data-section="story" />
      {state.story.enabled && state.story.text.trim() ? (
        <section className={cn("mx-auto grid max-w-3xl items-center", narrow ? "grid-cols-1" : "grid-cols-[2fr_3fr]")} style={{ gap: pad, padding: pad }}>
          {story ? <Framed frameId={state.frameId} accent={accent} className="aspect-[4/5]"><img src={story.url} alt="Our love story" className="size-full object-cover" /></Framed> : null}
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em]" style={{ color: accent }}>Our love story</p>
            <p className="mt-3 text-xl leading-snug" style={{ fontFamily: `"${display}", serif` }}>{state.story.text}</p>
          </div>
        </section>
      ) : null}

      <section className="mx-auto max-w-2xl text-center" style={{ padding: pad }}>
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em]" style={{ color: accent }}>{state.settings.category}</p>
        <h2 className={narrow ? "mt-2 text-3xl" : "mt-2 text-4xl"} style={{ fontFamily: `"${display}", serif` }}>{names[0]}{names[1] ? ` & ${names[1]}` : ""}</h2>
        <p className="mt-2 text-sm" style={{ color: template.muted }}>{dateLabel} · {events.join(" · ")}</p>
        {state.description.enabled && state.description.text.trim() ? <p className="mt-4 text-sm leading-6" style={{ color: template.muted }}>{state.description.text}</p> : null}
      </section>

      {highlights.length ? (
        <section data-section="highlights" style={{ padding: `0 ${pad}px ${pad}px` }}>
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.22em]" style={{ color: accent }}>Highlights</p>
          <div className="flex gap-4 overflow-x-auto pb-3">
            {highlights.map((video) => (
              <Framed key={video.id} frameId={state.frameId} accent={accent} className={cn("shrink-0", narrow ? "w-56" : "w-72")}>
                <div className="aspect-video"><VideoTile state={state} video={video} names={names} date={dateLabel} narrow={narrow} /></div>
              </Framed>
            ))}
          </div>
        </section>
      ) : null}

      {state.settings.faceSearch && people.length ? (
        <section style={{ padding: `0 ${pad}px ${pad}px` }}>
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.22em]" style={{ color: accent }}>Find your photos</p>
          <div className="flex gap-3 overflow-x-auto pb-2">
            {people.slice(0, 8).map((person) => {
              const face = person.faces.find((entry) => entry.id === person.profileFaceId) ?? person.faces[0];
              const photo = face ? findPhoto(state, face.photoId) : undefined;
              return (
                <span key={person.id} className="flex w-14 shrink-0 flex-col items-center gap-1">
                  <span className="size-12 overflow-hidden rounded-full border" style={{ borderColor: accent }}>
                    {photo && face ? <img src={photo.url} alt="" className="size-full scale-[2.2] object-cover" style={{ objectPosition: `${face.x}% ${face.y}%`, transformOrigin: `${face.x}% ${face.y}%` }} /> : null}
                  </span>
                  <span className="w-full truncate text-center text-[10px]" style={{ color: template.muted }}>{person.name}</span>
                </span>
              );
            })}
          </div>
        </section>
      ) : null}

      <div data-section="gallery" />
      {events.map((event) => {
        const photos = livePhotos(state, event).filter((photo) => photo.id !== cover?.id || events.length > 1);
        if (!photos.length) return null;
        return (
          <section key={event} style={{ padding: `${pad / 2}px ${pad}px ${pad}px` }}>
            <div className="mb-4 flex items-baseline justify-between gap-3">
              <h3 className="text-2xl" style={{ fontFamily: `"${display}", serif` }}>{event}</h3>
              <span className="text-xs" style={{ color: template.muted }}>{photos.length} photos</span>
            </div>
            <PhotoGrid state={state} photos={photos} narrow={narrow} />
          </section>
        );
      })}

      {state.review.enabled ? (
        <section style={{ padding: pad }}>
          <div
            className={cn("mx-auto max-w-md text-center", state.review.style === "card" && "rounded-2xl p-6 shadow-sm", state.review.style === "classic" && "border-y py-6")}
            style={{ background: state.review.style === "card" ? template.surface : undefined, borderColor: accent }}
          >
            <p className="text-lg" style={{ fontFamily: `"${display}", serif` }}>How did we do?</p>
            <div className="mt-3 flex justify-center gap-1.5" aria-label="Star rating">
              {[0, 1, 2, 3, 4].map((index) => (
                <Star key={index} aria-hidden="true" className={state.review.style === "minimal" ? "size-4" : "size-6"} strokeWidth={1.4} style={{ color: accent }} fill={index < 5 ? accent : "none"} />
              ))}
            </div>
            {state.review.style !== "minimal" ? <p className="mt-2 text-xs" style={{ color: template.muted }}>Leave a few words for {studioProfile.name}</p> : null}
          </div>
        </section>
      ) : null}

      <footer className="border-t text-center" style={{ borderColor: `${template.muted}33`, padding: pad }}>
        {state.customize.logoUrl ? <img src={state.customize.logoUrl} alt={`${studioProfile.name} logo`} className="mx-auto mb-2 h-10 w-auto object-contain" /> : null}
        <p className="text-sm font-semibold">{studioProfile.name}</p>
        <p className="mt-1 text-xs" style={{ color: template.muted }}>
          {[state.settings.instagram, state.settings.phone, state.settings.email].filter(Boolean).join(" · ")}
        </p>
        <div className="mt-3 flex flex-wrap justify-center gap-4 text-[11px]" style={{ color: template.muted }}>
          {state.privacy.allowFavourites ? <span className="inline-flex items-center gap-1"><Heart aria-hidden="true" className="size-3.5" strokeWidth={1.6} />Favourites</span> : null}
          {state.privacy.allowDownloads ? <span className="inline-flex items-center gap-1"><Download aria-hidden="true" className="size-3.5" strokeWidth={1.6} />Downloads</span> : null}
          {state.privacy.pinEnabled ? <span className="inline-flex items-center gap-1"><Lock aria-hidden="true" className="size-3.5" strokeWidth={1.6} />PIN protected</span> : null}
        </div>
      </footer>
      </>
      )}
    </div>
  );
}
