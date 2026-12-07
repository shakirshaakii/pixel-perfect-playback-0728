import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useStudio } from "@/components/StudioIdentity";
import { formatAlbumDate } from "@/lib/album-model";
import {
  slideOrder,
  timeline,
  type ExperienceConfig,
  type StudioContext,
  type StudioPhoto,
} from "@/lib/experience-model";
import {
  effectiveExperience,
  safeContact,
  secondsPerPhoto,
  withFocalPoints,
  type IntroSettings,
} from "@/lib/experience/model";
import { loadGoogleFont } from "@/lib/font-loader";
import type { FontPair, TransitionFamily } from "@/lib/experience/template-types";

const families: Record<FontPair, string> = {
  classic: "Cormorant Garamond",
  editorial: "Playfair Display",
  modern: "Inter",
  romantic: "Cormorant Garamond",
};
const clamp = (n: number) => Math.max(0, Math.min(1, n));
function Photo({
  photo,
  onFail,
  className = "",
  onShape,
}: {
  photo: StudioPhoto | undefined;
  onFail: (id: string) => void;
  className?: string;
  onShape?: (portrait: boolean) => void;
}) {
  if (!photo) return <div className="exp-photo-empty" />;
  return (
    <div className={`exp-photo ${className}`}>
      <img
        src={photo.url}
        alt=""
        className="exp-backdrop"
        aria-hidden="true"
        onError={(e) => {
          e.currentTarget.style.visibility = "hidden";
        }}
      />
      <img
        src={photo.url}
        alt=""
        className="exp-original"
        draggable={false}
        onError={() => onFail(photo.id)}
        onLoad={(e) => onShape?.(e.currentTarget.naturalHeight > e.currentTarget.naturalWidth)}
        style={{ objectPosition: `${photo.focalX ?? 50}% ${photo.focalY ?? 50}%` }}
      />
    </div>
  );
}
function BotanicalLines() {
  return (
    <svg className="exp-botanical" viewBox="0 0 600 400" fill="none" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="1.2">
        <path d="M35 380Q80 260 36 40M30 350Q90 320 50 290M40 280Q0 245 33 220M38 220Q100 175 45 150M35 130Q0 100 35 70M565 380Q520 260 564 40M570 350Q510 320 550 290M560 280Q600 245 567 220M562 220Q500 175 555 150M565 130Q600 100 565 70" />
        <ellipse cx="36" cy="42" rx="16" ry="25" />
        <ellipse cx="564" cy="42" rx="16" ry="25" />
      </g>
    </svg>
  );
}
function Intro({
  config,
  ctx,
  photo,
  time,
  onFail,
  reduced,
}: {
  config: ExperienceConfig;
  ctx: StudioContext;
  photo: StudioPhoto | undefined;
  time: number;
  onFail: (id: string) => void;
  reduced: boolean;
}) {
  const e = effectiveExperience(config);
  const studio = useStudio();
  const i = e.intro;
  const text = e.displayText;
  const names = text.namesText ?? ctx.names;
  const welcome =
    text.welcomeMessage ??
    (ctx.names ? `Welcome to the wedding of ${ctx.names}` : "Welcome to our wedding story");
  const date = text.dateText ?? (ctx.date ? formatAlbumDate(ctx.date) : "");
  const studioName = text.studioName ?? studio.name;
  const reveal = reduced ? 1 : clamp((time - (i.designId === "monogram" ? 3.5 : 0.6)) / 2.5);
  const end = clamp(time / 9.5);
  const initials = names
    .split(/\s*[&و]\s*|\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((v) => v[0])
    .join("");
  const font = families[i.fontPairing];
  const photoStyles: CSSProperties = {
    opacity: i.designId === "minimal" ? 0.22 + 0.3 * reveal : 0.18 + 0.82 * reveal,
    transform: reduced ? undefined : `scale(${1.08 - 0.08 * end})`,
    ...(i.designId === "editorial" ? { clipPath: `inset(0 ${(1 - end) * 38}% 0 0)` } : {}),
    ...(i.designId === "cinematic" ? { filter: `blur(${(1 - reveal) * 8}px)` } : {}),
  };
  return (
    <div className={`exp-intro exp-intro-${i.designId}`} data-intro={i.designId}>
      <div className="exp-intro-photo" style={photoStyles}>
        <Photo photo={photo} onFail={onFail} />
      </div>
      <div className="exp-photo-shade" />
      {i.designId === "golden" ? (
        <div
          className="exp-sparks"
          style={{ opacity: reduced ? 0.4 : Math.sin(clamp(time / 10) * Math.PI) }}
          aria-hidden="true"
        >
          {Array.from({ length: 22 }, (_, n) => (
            <i
              key={n}
              style={{
                left: `${(n * 47) % 100}%`,
                top: `${(n * 31) % 100}%`,
                transform: `translateY(${-time * ((n % 4) + 2)}px)`,
              }}
            />
          ))}
        </div>
      ) : null}
      {i.designId === "floral" ? <BotanicalLines /> : null}
      {i.designId === "spotlight" ? (
        <div
          className="exp-spotlight"
          style={{ transform: `translateX(${reduced ? 0 : -30 + 30 * end}%)` }}
        />
      ) : null}
      {i.designId === "frames" ? (
        <div
          className="exp-gold-frame"
          style={{ clipPath: `inset(0 ${reduced ? 0 : (1 - reveal) * 100}% 0 0)` }}
        />
      ) : null}
      {i.designId === "film" ? (
        <>
          <div className="exp-grain" />
          <div className="exp-film-bars" />
          <span className="exp-film-number">01 / THE WEDDING</span>
        </>
      ) : null}
      {i.designId === "monogram" && time < 5 ? (
        <div
          className="exp-monogram"
          style={{
            opacity: reduced ? 0 : clamp(time / 1.5) * (1 - clamp((time - 3) / 2)),
            fontFamily: font,
          }}
        >
          {initials}
        </div>
      ) : null}
      <div
        className={`exp-title exp-position-${i.position}`}
        style={{ opacity: reveal, transform: `translateY(${reduced ? 0 : (1 - reveal) * 18}px)` }}
      >
        {i.show.logo && studio.logoUrl ? (
          <img
            className="exp-logo"
            src={studio.logoUrl}
            alt={studioName}
            data-content-field="logo"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
        ) : null}
        {i.designId === "editorial" ? <span className="exp-eyebrow">THE WEDDING STORY</span> : null}
        {i.show.names && names ? (
          <h2
            dir="auto"
            data-content-field="names"
            className={`exp-names ${names.length > 45 ? "exp-long-names" : ""}`}
            style={{ fontFamily: font }}
          >
            {names}
          </h2>
        ) : null}
        {i.show.date && date ? (
          <p dir="auto" className="exp-date" data-content-field="date">
            {date}
          </p>
        ) : null}
        {i.show.message && welcome ? (
          <p dir="auto" className="exp-welcome" data-content-field="welcome">
            {welcome}
          </p>
        ) : null}
        {i.show.studio && studioName ? (
          <span dir="auto" className="exp-studio-name" data-content-field="studio">
            {studioName}
          </span>
        ) : null}
      </div>
    </div>
  );
}
function transition(kind: TransitionFamily, p: number, reduced: boolean): CSSProperties {
  if (reduced) return { opacity: p };
  switch (kind) {
    case "slide":
      return { transform: `translateX(${(1 - p) * 100}%)` };
    case "blur":
      return { opacity: p, filter: `blur(${(1 - p) * 10}px)` };
    case "parallax":
      return { opacity: p, transform: `translateX(${(1 - p) * 16}%)` };
    default:
      return { opacity: p };
  }
}
export function RedesignFrame({
  config,
  photos,
  ctx,
  time,
  className = "",
  onExplore,
  children,
  reduced = false,
}: {
  config: ExperienceConfig;
  photos: StudioPhoto[];
  ctx: StudioContext;
  time: number;
  className?: string | undefined;
  onExplore?: (() => void) | undefined;
  children?: ReactNode;
  reduced?: boolean;
}) {
  const e = effectiveExperience(config);
  const [failed, setFailed] = useState<Set<string>>(() => new Set());
  const [shapes, setShapes] = useState<Record<string, boolean>>({});
  const focused = useMemo(() => withFocalPoints(photos, config.focal), [photos, config.focal]);
  const byId = useMemo(() => new Map(focused.map((p) => [p.id, p])), [focused]);
  const order = useMemo(() => slideOrder(config, photos), [config, photos]);
  const t = timeline(config, order.length);
  const sec = secondsPerPhoto(config, order.length);
  const index = Math.min(
    Math.max(0, order.length - 1),
    Math.floor(Math.max(0, time - t.opening) / sec),
  );
  const working = (at: number): StudioPhoto | undefined => {
    const id = order[at];
    if (id && !failed.has(id)) return byId.get(id);
    return order
      .slice(at + 1)
      .concat(order.slice(0, at))
      .map((v) => byId.get(v))
      .find((p) => p && !failed.has(p.id));
  };
  const current = working(index);
  const previous = working(Math.max(0, index - 1));
  const cover = !failed.has(e.intro.coverId) ? byId.get(e.intro.coverId) ?? working(0) : working(0);
  const font = families[e.intro.fontPairing];
  const studio = useStudio();
  useEffect(() => {
    loadGoogleFont(font);
  }, [font]);
  useEffect(() => {
    const preload = [working(index + 1), working(index + 2)].filter(Boolean);
    for (const photo of preload) {
      if (photo) {
        const img = new Image();
        img.onload = () => {
          const portrait = img.naturalHeight > img.naturalWidth;
          setShapes((prev) => prev[photo.id] === portrait ? prev : { ...prev, [photo.id]: portrait });
        };
        img.src = photo.url;
      }
    }
  }, [index, photos, order, failed]); // eslint-disable-line react-hooks/exhaustive-deps
  const onFail = (id: string) =>
    setFailed((prev) => {
      if (prev.has(id)) return prev;
      return new Set([...prev, id]);
    });
  const inIntro = t.opening > 0 && time < t.opening;
  const inOutro = t.outro > 0 && time >= t.opening + t.slideshow;
  const local = Math.max(0, time - t.opening - index * sec);
  const p = clamp(local / 0.9);
  const next = working(index + 1);
  const pair =
    e.slideshow.styleId === "pairs" &&
    current &&
    next &&
    current.id !== next.id &&
    shapes[current.id] &&
    shapes[next.id];
  const stage = (photo: StudioPhoto | undefined) => (
    <Photo
      photo={photo}
      onFail={onFail}
      onShape={(portrait) => {
        if (photo)
          setShapes((prev) =>
            prev[photo.id] === portrait ? prev : { ...prev, [photo.id]: portrait },
          );
      }}
    />
  );
  const fields = e.outro.fields;
  const outro = e.outro;
  const name = e.displayText.namesText ?? ctx.names;
  const studioName = e.displayText.studioName ?? studio.name;
  const portfolio = (
    outro.picks.length
      ? outro.picks.map((id) => byId.get(id)).filter((p): p is StudioPhoto => Boolean(p))
      : [...photos].sort((a, b) => b.quality - a.quality)
  )
    .filter((p) => !p.hidden && !p.private && !failed.has(p.id))
    .slice(0, 4);
  const links = fields.flatMap((field) => {
    if (!["website", "instagram", "phone", "whatsapp"].includes(field)) return [];
    const kind = field as "website" | "instagram" | "phone" | "whatsapp";
    const value =
      outro[kind] || (kind === "whatsapp" ? config.contactDefaults?.whatsapp : studio[kind]) || "";
    const href = safeContact(value, kind);
    return href ? [{ kind, value, href }] : [];
  });
  return (
    <div
      className={`exp-frame exp-palette-${e.template.palette} ${className}`}
      data-experience-version="2"
      data-scene={inIntro ? "intro" : inOutro ? "outro" : "slideshow"}
      data-photo={current?.id}
      style={{ containerType: "size" }}
    >
      {inIntro ? (
        <Intro
          config={config}
          ctx={ctx}
          photo={cover}
          time={time}
          onFail={onFail}
          reduced={reduced}
        />
      ) : (
        <div className={`exp-slideshow exp-style-${e.slideshow.styleId}`}>
          {p < 1 && previous ? <div className="exp-slide-layer">{stage(previous)}</div> : null}
          <div
            className={`exp-slide-layer ${pair ? "exp-paired" : ""}`}
            style={{
              ...transition(e.slideshow.transitionFamily, p, reduced),
              ...(e.slideshow.transitionFamily === "zoom" && !reduced
                ? { transform: `scale(${1 + 0.035 * clamp(local / sec)})` }
                : {}),
            }}
          >
            {stage(current)}
            {pair ? stage(next) : null}
          </div>
          {e.slideshow.transitionFamily === "light" && p < 1 && !reduced ? (
            <div
              className="exp-light-sweep"
              style={{ transform: `translateX(${-130 + p * 260}%)` }}
            />
          ) : null}
          {e.slideshow.styleId === "film" ? (
            <>
              <div className="exp-grain" />
              <div className="exp-film-bars" />
            </>
          ) : null}
          {e.slideshow.styleId === "editorial" ? (
            <div className="exp-editorial-caption">
              <span>{current?.event}</span>
              <span>
                {String(index + 1).padStart(2, "0")} / {order.length}
              </span>
            </div>
          ) : null}
        </div>
      )}
      {!order.length ? (
        <div className="exp-title">
          <p className="exp-welcome">No eligible album photos</p>
        </div>
      ) : null}
      {inOutro ? (
        <div
          className={`exp-outro exp-outro-${outro.designId}`}
          style={{ opacity: reduced ? 1 : clamp((time - t.opening - t.slideshow) / 1.1) }}
        >
          {outro.designId === "photo" ? (
            <>
              <Photo photo={working(order.length - 1)} onFail={onFail} />
              <div className="exp-photo-shade" />
            </>
          ) : null}
          <div className="exp-outro-content">
            {fields.map((field) =>
              links.some((link) => link.kind === field) ? (
                links
                  .filter((link) => link.kind === field)
                  .map((link) => (
                    <a
                      key={link.kind}
                      data-content-field={link.kind}
                      href={link.href}
                      target={link.kind === "phone" ? undefined : "_blank"}
                      rel="noopener noreferrer"
                      className="exp-contact"
                    >
                      {link.kind === "website"
                        ? "Visit studio"
                        : link.kind === "instagram"
                          ? "Instagram"
                          : link.kind === "whatsapp"
                            ? "WhatsApp"
                            : link.value}
                    </a>
                  ))
              ) : field === "logo" && studio.logoUrl ? (
                <img
                  key={field}
                  src={studio.logoUrl}
                  alt={studioName}
                  className="exp-logo"
                  data-content-field="logo"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              ) : field === "studio" && studioName ? (
                <h3
                  key={field}
                  dir="auto"
                  className="exp-outro-name"
                  style={{ fontFamily: font }}
                  data-content-field={outro.designId === "names" ? "names" : "studio"}
                >
                  {outro.designId === "names" ? name : studioName}
                </h3>
              ) : field === "message" && outro.message ? (
                <p key={field} dir="auto" className="exp-closing" data-content-field="message">
                  {outro.message}
                </p>
              ) : field === "portfolio" &&
                outro.portfolioSource === "dreamshooter" &&
                portfolio.length ? (
                <div key={field} className="exp-portfolio">
                  {portfolio.map((photo) => (
                    <Photo key={photo.id} photo={photo} onFail={onFail} />
                  ))}
                </div>
              ) : null,
            )}
            {outro.designId === "names" && !fields.includes("studio") ? (
              <h3 dir="auto" className="exp-outro-name" style={{ fontFamily: font }}>
                {name}
              </h3>
            ) : null}
            <div className="exp-contacts">
              {fields.includes("portfolio") &&
              outro.portfolioSource === "external" &&
              safeContact(outro.portfolioUrl, "website") ? (
                <a
                  href={safeContact(outro.portfolioUrl, "website") ?? ""}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="exp-contact"
                >
                  View portfolio
                </a>
              ) : null}
              {fields.includes("portfolio") &&
              outro.portfolioSource === "dreamshooter" &&
              portfolio.length &&
              onExplore ? (
                <Button variant="outline" onClick={onExplore} className="exp-contact">
                  Explore gallery
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
      {children}
    </div>
  );
}
