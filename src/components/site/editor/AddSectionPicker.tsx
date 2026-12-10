/** Visual picker for "+ Add section": only section types the renderer draws, never invented reviews. */
import { AlignLeft, Images, LayoutGrid, ListOrdered, Mail, Package, Quote, Sparkles } from "lucide-react";
import type { ComponentType } from "react";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type { SectionId } from "@/lib/site/dna";
import { addableSections, sectionLabel } from "@/lib/site/websites";

const icons: Partial<Record<SectionId, ComponentType<{ className?: string; "aria-hidden"?: boolean; strokeWidth?: number }>>> = {
  about: AlignLeft, services: LayoutGrid, process: ListOrdered, packages: Package, portfolio: Images, featured: Sparkles, philosophy: Quote, contact: Mail,
};

export function AddSectionPicker({ open, onOpenChange, onPick }: { open: boolean; onOpenChange: (o: boolean) => void; onPick: (type: SectionId) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="z-[90] max-w-[560px] rounded-2xl">
        <DialogTitle className="font-display text-[26px] font-normal">Add section</DialogTitle>
        <DialogDescription className="text-sm text-[#6E665F]">It uses your template's style.</DialogDescription>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {addableSections.map((t) => {
            const Icon = icons[t] ?? AlignLeft;
            return (
              <button key={t} type="button" onClick={() => onPick(t)} className="flex min-h-24 flex-col items-center justify-center gap-2 rounded-xl border border-[#E8E2D9] bg-white p-3 text-center text-sm text-[#2B2622] hover:border-[#B79A6B] hover:bg-[#F3EBDD] focus-visible:outline-2 focus-visible:outline-ring">
                <Icon aria-hidden={true} className="size-6 text-[#8A6A3E]" strokeWidth={1.5} />
                {sectionLabel[t] ?? t}
              </button>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
