import { useState, type ReactNode } from "react";
import { Sparkles } from "lucide-react";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { rewriteMessage, type Tone } from "@/lib/experience-model";

export function Label({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-1.5 flex items-center justify-between gap-2">
      <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-text-muted">{children}</span>
      {aside}
    </div>
  );
}

export function Chip({ active, onClick, children, onHover, title }: { active: boolean; onClick: () => void; children: ReactNode; onHover?: (on: boolean) => void; title?: string | undefined }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      title={title}
      onClick={onClick}
      onMouseEnter={onHover ? () => onHover(true) : undefined}
      onMouseLeave={onHover ? () => onHover(false) : undefined}
      className={`h-8 shrink-0 truncate rounded-full border px-3 text-xs transition-colors ${active ? "border-[#D9B26F] bg-[#D9B26F]/15 text-[#F1D9A8]" : "border-border text-text-secondary hover:border-border-strong hover:text-foreground"}`}
    >
      {children}
    </button>
  );
}

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { id: T; name: string }[]; onChange: (id: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="grid rounded-lg border border-border p-0.5" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={value === o.id} onClick={() => onChange(o.id)} className={`h-7 truncate rounded-md px-1 text-xs ${value === o.id ? "bg-[#D9B26F] font-medium text-[#1a1408]" : "text-text-secondary hover:text-foreground"}`}>
          {o.name}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (on: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className="flex h-8 items-center justify-between gap-2 rounded-lg border border-border px-2.5 text-xs text-text-secondary">
      <span className="truncate">{label}</span>
      <span className={`relative h-4 w-7 shrink-0 rounded-full transition-colors ${on ? "bg-[#D9B26F]" : "bg-border-strong"}`}>
        <span className={`absolute top-0.5 size-3 rounded-full bg-white transition-all ${on ? "left-3.5" : "left-0.5"}`} />
      </span>
    </button>
  );
}

export function DarkPopover({ trigger, children, className, open, onOpenChange }: { trigger: ReactNode; children: ReactNode; className?: string; open?: boolean; onOpenChange?: (o: boolean) => void }) {
  return (
    <Popover {...(open !== undefined ? { open } : {})} {...(onOpenChange ? { onOpenChange } : {})}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent side="right" align="start" className={`dark w-80 border-border bg-panel p-3 text-foreground ${className ?? ""}`}>{children}</PopoverContent>
    </Popover>
  );
}

const tones: { label: string; tone: Tone }[] = [
  { label: "Improve grammar", tone: "Elegant" },
  { label: "More emotional", tone: "Warm" },
  { label: "Romantic", tone: "Romantic" },
  { label: "Luxurious", tone: "Elegant" },
  { label: "Professional", tone: "Elegant" },
  { label: "Shorter", tone: "Short" },
  { label: "More personal", tone: "Warm" },
];
const translations = ["സ്വാഗതം — ഞങ്ങളുടെ വിവാഹ ഓർമ്മകളിലേക്ക്", "हमारी शादी की यादों में आपका स्वागत है", "مرحبًا بكم في حفل زفافنا"];

export function WriteButton({ names, onPick }: { names: string; onPick: (text: string) => void }) {
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState("");
  const [results, setResults] = useState<string[]>([]);
  return (
    <DarkPopover
      open={open}
      onOpenChange={setOpen}
      trigger={
        <button type="button" className="inline-flex h-7 items-center gap-1.5 rounded-full border border-[#D9B26F]/60 px-2.5 text-[11px] font-medium text-[#F1D9A8] hover:bg-[#D9B26F]/10">
          <Sparkles aria-hidden="true" className="size-3" /> AI · Write Beautifully
        </button>
      }
    >
      <div className="flex flex-wrap gap-1.5">
        {tones.map((t) => (
          <Chip key={t.label} active={chosen === t.label} onClick={() => { setChosen(t.label); setResults(rewriteMessage(names, t.tone)); }}>{t.label}</Chip>
        ))}
        <Chip active={chosen === "Translate"} onClick={() => { setChosen("Translate"); setResults(translations); }}>Translate</Chip>
      </div>
      {results.length ? (
        <div className="mt-3 grid gap-1.5">
          {results.map((r) => (
            <button key={r} type="button" onClick={() => { onPick(r); setOpen(false); }} className="rounded-md border border-border px-2.5 py-2 text-left text-xs leading-5 hover:border-[#D9B26F]">{r}</button>
          ))}
        </div>
      ) : <p className="mt-3 text-xs text-text-muted">Pick a style to see suggestions.</p>}
    </DarkPopover>
  );
}
