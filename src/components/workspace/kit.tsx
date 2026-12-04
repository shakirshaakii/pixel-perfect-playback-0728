/** Workspace component kit ("quiet luxury + soft glass"). Every workspace screen builds from these. */
import { forwardRef, useState, type ButtonHTMLAttributes, type ComponentType, type ReactNode } from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { FlaskConical, Search } from "lucide-react";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import type { ProjectStatus } from "@/lib/workspace-model";

export function GlassPanel({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("ds-glass rounded-modal", className)}>{children}</div>;
}

export function Card({ className, interactive, children }: { className?: string; interactive?: boolean; children: ReactNode }) {
  return <div className={cn("rounded-card border border-border bg-panel shadow-card", interactive && "ds-lift", className)}>{children}</div>;
}

export const buttonStyles = cva(
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-primary px-5 text-primary-foreground hover:bg-accent-hover",
        secondary: "border border-border bg-panel px-5 text-foreground hover:border-border-strong hover:bg-selected",
        ghost: "px-3 text-text-secondary hover:bg-selected hover:text-foreground",
        danger: "bg-destructive px-5 text-destructive-foreground hover:bg-destructive/90",
      },
      size: { md: "", sm: "min-h-9 px-3.5 text-[13px]", icon: "size-11 min-h-11 px-0" },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonStyles> & { asChild?: boolean };

export const Btn = forwardRef<HTMLButtonElement, BtnProps>(({ className, variant, size, asChild, type, ...props }, ref) => {
  const Comp = asChild ? Slot : "button";
  return <Comp ref={ref} {...(asChild ? {} : { type: type ?? "button" })} className={cn(buttonStyles({ variant, size }), className)} {...props} />;
});
Btn.displayName = "Btn";

export function Chip({ children, active, onClick, className, tone = "default" }: { children: ReactNode; active?: boolean; onClick?: () => void; className?: string; tone?: "default" | "soon" | "gold" }) {
  const base = cn(
    "inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs",
    tone === "soon" && "border-border bg-background text-text-secondary",
    tone === "gold" && "border-transparent bg-selected text-accent-text",
    tone === "default" && (active ? "border-primary bg-selected text-foreground" : "border-border bg-panel text-text-secondary"),
    className,
  );
  if (!onClick) return <span className={base}>{children}</span>;
  return (
    <button type="button" aria-pressed={active} onClick={onClick} className={cn(base, "min-h-9 hover:border-border-strong focus-visible:outline-2 focus-visible:outline-ring")}>
      {children}
    </button>
  );
}

const statusTone: Record<ProjectStatus, string> = {
  Draft: "bg-status-draft",
  Uploading: "bg-status-sending",
  Processing: "bg-status-processing",
  Ready: "bg-status-ready",
  Published: "bg-status-published",
  Archived: "bg-status-archived",
};

export function StatusBadge({ status, className }: { status: ProjectStatus; className?: string }) {
  return (
    <span className={cn("inline-flex h-6 items-center gap-1.5 rounded-full border border-border bg-panel/95 px-2.5 text-[11px] font-medium text-foreground", className)}>
      <span aria-hidden="true" className={cn("size-1.5 rounded-full", statusTone[status], status === "Uploading" || status === "Processing" ? "animate-pulse motion-reduce:animate-none" : "")} />
      {status}
    </span>
  );
}

export function SearchField({ value, onChange, placeholder, label, className }: { value: string; onChange: (value: string) => void; placeholder: string; label: string; className?: string }) {
  return (
    <label className={cn("relative block", className)}>
      <span className="sr-only">{label}</span>
      <Search aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-text-muted" strokeWidth={1.7} />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="h-11 w-full rounded-full border border-border bg-panel pl-11 pr-4 text-sm text-foreground placeholder:text-text-muted focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-ring"
      />
    </label>
  );
}

export function EmptyState({ icon: Icon, title, body, action }: { icon: ComponentType<{ className?: string; strokeWidth?: number }>; title: string; body: string; action?: ReactNode }) {
  return (
    <Card className="flex flex-col items-center px-6 py-14 text-center">
      <span className="mb-5 grid size-14 place-items-center rounded-full bg-selected text-accent-text">
        <Icon className="size-6" strokeWidth={1.4} />
      </span>
      <h2 className="font-display text-[30px] leading-tight text-foreground">{title}</h2>
      <p className="mt-2 max-w-sm text-sm leading-6 text-text-secondary">{body}</p>
      {action ? <div className="mt-6">{action}</div> : null}
    </Card>
  );
}

export function Modal({ open, onOpenChange, title, description, children, footer, className }: { open: boolean; onOpenChange: (open: boolean) => void; title: string; description?: string; children?: ReactNode; footer?: ReactNode; className?: string }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn("ds-glass ds-glass-strong w-[calc(100%-2rem)] max-w-md gap-5 rounded-modal border-border p-6 sm:rounded-modal", className)}>
        <div className="pr-8">
          <DialogTitle className="font-display text-[26px] font-normal leading-tight text-foreground">{title}</DialogTitle>
          {description ? <DialogDescription className="mt-1.5 text-sm leading-6 text-text-secondary">{description}</DialogDescription> : null}
        </div>
        {children}
        {footer ? <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">{footer}</div> : null}
      </DialogContent>
    </Dialog>
  );
}

export function ConfirmModal({ open, onOpenChange, title, description, confirmLabel, onConfirm }: { open: boolean; onOpenChange: (open: boolean) => void; title: string; description: string; confirmLabel: string; onConfirm: () => void }) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      footer={
        <>
          <Btn variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Btn>
          <Btn variant="danger" onClick={() => { onConfirm(); onOpenChange(false); }}>{confirmLabel}</Btn>
        </>
      }
    />
  );
}

export function Drawer({ open, onOpenChange, title, description, children }: { open: boolean; onOpenChange: (open: boolean) => void; title: string; description?: string; children: ReactNode }) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="ds-glass ds-glass-strong flex w-full flex-col gap-0 overflow-y-auto border-l border-border p-0 sm:max-w-md">
        <div className="border-b border-border px-6 py-5 pr-12">
          <SheetTitle className="font-display text-[26px] font-normal leading-tight text-foreground">{title}</SheetTitle>
          {description ? <SheetDescription className="mt-1 text-sm text-text-secondary">{description}</SheetDescription> : null}
        </div>
        <div className="flex-1 px-6 py-5">{children}</div>
      </SheetContent>
    </Sheet>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("ds-skeleton rounded-card", className)} />;
}

/** Image with a shimmer until it has loaded. */
export function SmartImage({ src, alt, className, priority }: { src: string; alt: string; className?: string; priority?: boolean }) {
  const [loaded, setLoaded] = useState(false);
  if (!src) return <div className={cn("grid place-items-center bg-cream", className)} aria-label={alt} role="img" />;
  return (
    <span className={cn("relative block overflow-hidden bg-cream", className)}>
      {!loaded ? <span aria-hidden="true" className="ds-skeleton absolute inset-0" /> : null}
      <img
        src={src}
        alt={alt}
        loading={priority ? "eager" : "lazy"}
        {...(priority ? { fetchPriority: "high" as const } : {})}
        onLoad={() => setLoaded(true)}
        ref={(img) => {
          if (img?.complete && img.naturalWidth) setLoaded(true);
        }}
        className={cn("size-full object-cover transition-opacity duration-300 motion-reduce:transition-none", loaded ? "opacity-100" : "opacity-0")}
      />
    </span>
  );
}

export function Overline({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("text-[11px] font-semibold uppercase tracking-[0.16em] text-accent-text", className)}>{children}</p>;
}

export function SectionHeader({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
      <h2 className="truncate font-display text-[28px] leading-tight text-foreground">{title}</h2>
      {action}
    </div>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1.5 block text-xs font-medium text-text-secondary">{label}</span>
      {children}
      {hint ? <span className="mt-1 block text-[11px] text-text-muted">{hint}</span> : null}
    </label>
  );
}

export const inputStyles = "h-11 w-full rounded-xl border border-border bg-panel px-3.5 text-sm text-foreground placeholder:text-text-muted focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-ring";
export const textareaStyles = "min-h-20 w-full resize-none rounded-xl border border-border bg-panel px-3.5 py-2.5 text-sm leading-6 text-foreground placeholder:text-text-muted focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-ring";

/** The Demo mode look, shared by the header badge and every card that shows sample data. */
export const demoBadgeStyles = "inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full border border-border bg-background px-2.5 text-[11px] font-medium uppercase tracking-[0.12em] text-text-secondary";

export function DemoTag({ className }: { className?: string }) {
  return (
    <span className={cn(demoBadgeStyles, "h-6 px-2", className)} title="Sample data shown in Demo mode">
      <FlaskConical aria-hidden="true" className="size-3.5 text-accent-text" strokeWidth={1.7} />
      Demo
    </span>
  );
}
