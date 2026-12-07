import { useEffect, useRef, type ReactNode } from "react";
import { paletteById, typePairById } from "@/lib/invitation/parts";
import { loadGoogleFont } from "@/lib/font-loader";
import "./rsvp.css";
/** Inherit invitation tokens; form text and controls keep the accessible studio palette. */
export function RsvpTheme({ theme, children }: { theme: { palette: string; typePair: string }; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { const node = ref.current; if (!node) return; const type = typePairById(theme.typePair); node.style.setProperty("--font-display-family", type.display); node.style.setProperty("--rsvp-ornament", paletteById(theme.palette).accent); for (const family of type.families) loadGoogleFont(family); }, [theme.palette, theme.typePair]);
  return <div ref={ref} className="rsvp-themed">{children}</div>;
}
