import { BadgeCheck, Globe, Instagram, Mail, Phone, Sparkles } from "lucide-react";
import type { CSSProperties } from "react";

import { studioProfile } from "@/lib/album-model";

type OpeningCardProps = {
  cover: string;
  title: string;
  message: string;
  animation?: CSSProperties;
  compact?: boolean;
};

/** The studio's opening card couples see before the album starts. */
export function OpeningCard({ cover, title, message, animation, compact = false }: OpeningCardProps) {
  if (compact) {
    return (
      <div className="relative size-full overflow-hidden bg-preview-canvas">
        <img src={cover} alt="" className="absolute inset-0 size-full object-cover opacity-40" />
        <div className="ds-anim relative flex size-full flex-col items-center justify-center gap-1 text-center" style={animation}>
          <span className="flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Sparkles aria-hidden="true" className="size-3.5" strokeWidth={1.8} />
          </span>
          <span className="flex items-center gap-1 text-[10px] font-semibold text-foreground">
            {studioProfile.name}
            <BadgeCheck aria-hidden="true" className="size-3 text-verified" />
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="dark relative overflow-hidden rounded-xl bg-preview-canvas text-foreground">
      <img src={cover} alt="" className="absolute inset-0 size-full object-cover opacity-30" />
      <div className="absolute inset-0 bg-linear-to-t from-preview-canvas via-preview-canvas/70 to-transparent" />
      <div className="ds-anim relative flex min-h-[360px] flex-col items-center justify-center px-6 py-10 text-center" style={animation}>
        <span className="flex size-16 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <Sparkles aria-hidden="true" className="size-7" strokeWidth={1.5} />
        </span>
        <p className="mt-4 flex items-center gap-1.5 text-base font-semibold">
          {studioProfile.name}
          <BadgeCheck aria-label="Verified studio" className="size-[18px] text-verified" />
        </p>
        <p className="mt-1 text-xs text-text-secondary">presents</p>
        <p className="mt-4 font-display text-[34px] leading-tight">{title || "Your couple"}</p>
        <p className="mt-4 max-w-xs font-display text-lg italic leading-snug text-text-secondary">
          “{message || "Thank you for choosing us."}”
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[11px] text-text-secondary">
          <span className="flex items-center gap-1.5"><Instagram aria-hidden="true" className="size-3.5" />{studioProfile.instagram}</span>
          <span className="flex items-center gap-1.5"><Globe aria-hidden="true" className="size-3.5" />{studioProfile.website}</span>
          <span className="flex items-center gap-1.5"><Phone aria-hidden="true" className="size-3.5" />{studioProfile.phone}</span>
          <span className="flex items-center gap-1.5"><Mail aria-hidden="true" className="size-3.5" />{studioProfile.email}</span>
        </div>
      </div>
    </div>
  );
}
