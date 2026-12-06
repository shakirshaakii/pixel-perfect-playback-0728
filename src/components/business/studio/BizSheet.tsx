import type { ReactNode } from "react";

import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";

/** Side drawer on desktop, bottom sheet on phones. */
export function BizSheet({ open, onOpenChange, title, description, children, footer }: { open: boolean; onOpenChange: (open: boolean) => void; title: string; description?: string; children: ReactNode; footer?: ReactNode }) {
  const mobile = useIsMobile();
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={mobile ? "bottom" : "right"}
        className={cn("flex flex-col gap-0 border-border bg-panel p-0", mobile ? "max-h-[92dvh] rounded-t-[20px]" : "w-full sm:max-w-[440px]")}
      >
        <div className="border-b border-border px-5 py-4 pr-12">
          <SheetTitle className="text-base font-semibold text-foreground">{title}</SheetTitle>
          {description ? <SheetDescription className="mt-0.5 text-xs text-text-secondary">{description}</SheetDescription> : <SheetDescription className="sr-only">{title}</SheetDescription>}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer ? <div className="flex gap-2 border-t border-border px-5 py-3">{footer}</div> : null}
      </SheetContent>
    </Sheet>
  );
}
