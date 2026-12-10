/** Left Sections panel: the page's sections as large rows; drag the grip (mouse or finger) or use arrow keys to reorder. */
import { useEffect, useRef, useState } from "react";
import { Copy, Eye, EyeOff, GripVertical, MoreHorizontal, Plus, Trash2, ArrowUp, ArrowDown, Lock } from "lucide-react";

import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { WebsiteConfig } from "@/lib/site/config";
import { lockedSections, pageSectionsOf } from "@/lib/site/websites";
import { cn } from "@/lib/utils";

export function SectionsPanel({ config, pageId, selected, labelOf, onSelect, onToggle, onMove, onMoveTo, onDuplicate, onDelete, onAdd }: {
  config: WebsiteConfig;
  pageId: string;
  selected: string | null;
  labelOf: (id: string) => string;
  onSelect: (id: string) => void;
  onToggle: (id: string, visible: boolean) => void;
  onMove: (id: string, dir: -1 | 1) => void;
  onMoveTo: (id: string, index: number) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onAdd: (afterId: string) => void;
}) {
  const rows = pageSectionsOf(config, pageId);
  const movable = rows.filter((s) => !lockedSections.has(s.id));
  const list = useRef<HTMLUListElement>(null);
  const [drag, setDrag] = useState<{ id: string; target: number } | null>(null);

  useEffect(() => {
    if (!selected) return;
    list.current?.querySelector(`[data-row="${CSS.escape(selected)}"]`)?.scrollIntoView({ block: "nearest" });
  }, [selected]);

  const targetAt = (y: number) => {
    const els = [...(list.current?.querySelectorAll<HTMLElement>("[data-movable]") ?? [])];
    let i = 0;
    for (const el of els) { const r = el.getBoundingClientRect(); if (y > r.top + r.height / 2) i++; }
    return i;
  };

  return (
    <div className="p-3">
      <ul ref={list} className="space-y-1" aria-label="Sections on this page">
        {rows.map((s) => {
          const locked = lockedSections.has(s.id);
          const label = labelOf(s.id);
          const mi = movable.findIndex((m) => m.id === s.id);
          const showLine = drag && !locked && drag.target === mi && drag.id !== s.id;
          return (
            <li key={s.id} data-row={s.id} {...(locked ? {} : { "data-movable": "" })} className="relative">
              {showLine ? <span aria-hidden="true" className="absolute -top-1 inset-x-2 h-0.5 rounded bg-[#B79A6B]" /> : null}
              <div className={cn("flex min-h-14 items-center gap-1 rounded-xl border px-1", selected === s.id ? "border-[#B79A6B] bg-[#F3EBDD]" : "border-transparent hover:bg-[#F7F5F2]", drag?.id === s.id && "opacity-60")}>
                {locked ? (
                  <span className="grid size-11 shrink-0 place-items-center text-[#A89F96]" title="Always first or last"><Lock aria-hidden="true" className="size-4" strokeWidth={1.5} /></span>
                ) : (
                  <button type="button" aria-label={`Reorder ${label}. Drag, or use the up and down arrow keys`}
                    className="grid size-11 shrink-0 cursor-grab touch-none place-items-center rounded-lg text-[#6E665F] hover:bg-white focus-visible:outline-2 focus-visible:outline-ring active:cursor-grabbing"
                    onKeyDown={(e) => { if (e.key === "ArrowUp") { e.preventDefault(); onMove(s.id, -1); } else if (e.key === "ArrowDown") { e.preventDefault(); onMove(s.id, 1); } }}
                    onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setDrag({ id: s.id, target: mi }); }}
                    onPointerMove={(e) => { if (drag?.id === s.id) setDrag({ id: s.id, target: targetAt(e.clientY) }); }}
                    onPointerUp={() => {
                      if (drag?.id === s.id) { const to = drag.target > mi ? drag.target - 1 : drag.target; if (to !== mi) onMoveTo(s.id, to); }
                      setDrag(null);
                    }}
                    onPointerCancel={() => setDrag(null)}>
                    <GripVertical aria-hidden="true" className="size-4" />
                  </button>
                )}
                <button type="button" onClick={() => onSelect(s.id)} aria-current={selected === s.id ? "true" : undefined} className={cn("min-h-12 min-w-0 flex-1 truncate rounded-lg px-1 text-left text-[15px] focus-visible:outline-2 focus-visible:outline-ring", s.visible ? "text-[#2B2622]" : "text-[#8C847C] line-through decoration-[#C9BFB2]")}>{label}</button>
                {locked ? null : (
                  <>
                    <button type="button" onClick={() => onToggle(s.id, !s.visible)} aria-label={s.visible ? `Hide ${label}` : `Show ${label}`} aria-pressed={!s.visible} className="grid size-11 shrink-0 place-items-center rounded-lg text-[#6E665F] hover:bg-white focus-visible:outline-2 focus-visible:outline-ring">
                      {s.visible ? <Eye aria-hidden="true" className="size-4" strokeWidth={1.5} /> : <EyeOff aria-hidden="true" className="size-4" strokeWidth={1.5} />}
                    </button>
                    <DropdownMenu>
                      <DropdownMenuTrigger aria-label={`More for ${label}`} className="grid size-11 shrink-0 place-items-center rounded-lg text-[#6E665F] hover:bg-white focus-visible:outline-2 focus-visible:outline-ring"><MoreHorizontal aria-hidden="true" className="size-4" /></DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="z-[90]">
                        <DropdownMenuItem disabled={mi === 0} onSelect={() => onMove(s.id, -1)} className="min-h-11"><ArrowUp aria-hidden="true" />Move up</DropdownMenuItem>
                        <DropdownMenuItem disabled={mi === movable.length - 1} onSelect={() => onMove(s.id, 1)} className="min-h-11"><ArrowDown aria-hidden="true" />Move down</DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => onDuplicate(s.id)} className="min-h-11"><Copy aria-hidden="true" />Duplicate</DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => onDelete(s.id)} className="min-h-11 text-[#B4533C] focus:text-[#B4533C]"><Trash2 aria-hidden="true" />Delete</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <button type="button" onClick={() => onAdd(selected && selected !== "footer" ? selected : movable.at(-1)?.id ?? "hero")} className="mt-3 inline-flex min-h-12 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#D8CBB5] text-sm font-medium text-[#2B2622] hover:bg-[#F7F5F2] focus-visible:outline-2 focus-visible:outline-ring">
        <Plus aria-hidden="true" className="size-4" />Add section
      </button>
    </div>
  );
}
