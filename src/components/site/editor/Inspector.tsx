/**
 * The inspector for the selected section: Content (only the fields that section really shows)
 * and Design (the layouts the renderer really draws). Every change updates the canvas at once.
 */
import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2, X } from "lucide-react";

import { inputStyles, textareaStyles } from "@/components/workspace/kit";
import type { WebsiteConfig } from "@/lib/site/config";
import { sampleSiteContent, type SiteContent } from "@/lib/site/sample-content";
import { contentFields, sectionContent, sectionLayouts, setSectionContent, setSectionVariant, withContent } from "@/lib/site/websites";
import { cn } from "@/lib/utils";

type Change = (key: string, next: WebsiteConfig) => void;
type Field = { key: string; scope: "section" | "site" };

/** Words that belong to one section are stored on it; studio and contact details are shared by the whole site. */
const fieldsByType: Record<string, Field[]> = {
  hero: [{ key: "hero.heading", scope: "section" }, { key: "hero.subtitle", scope: "section" }, { key: "hero.button", scope: "section" }, { key: "studio", scope: "site" }],
  about: [{ key: "intro", scope: "section" }, { key: "bio", scope: "section" }, { key: "photographer", scope: "site" }],
  philosophy: [{ key: "philosophy", scope: "section" }],
  contact: [{ key: "email", scope: "site" }, { key: "phone", scope: "site" }, { key: "whatsapp", scope: "site" }, { key: "address", scope: "site" }, { key: "instagram", scope: "site" }],
  footer: [{ key: "studio", scope: "site" }, { key: "location", scope: "site" }, { key: "email", scope: "site" }, { key: "instagram", scope: "site" }],
};

type ListKey = "services" | "process" | "packages";
const lists: Partial<Record<string, { key: ListKey; item: string; fields: { key: string; label: string; multiline?: boolean }[]; blank: Record<string, unknown> }>> = {
  services: { key: "services", item: "Service", fields: [{ key: "name", label: "Name" }, { key: "description", label: "Description", multiline: true }, { key: "from", label: "Starting price" }], blank: { name: "", description: "", from: "" } },
  process: { key: "process", item: "Step", fields: [{ key: "name", label: "Name" }, { key: "description", label: "Description", multiline: true }], blank: { name: "", description: "" } },
  packages: { key: "packages", item: "Package", fields: [{ key: "name", label: "Name" }, { key: "price", label: "Price" }], blank: { name: "", price: "", items: [], highlight: false } },
};

/** The first text field of a section, for the action bar's "Text" button. */
export function firstFieldId(type: string): string | null {
  const f = fieldsByType[type]?.[0];
  if (f) return fieldId(f.key);
  const l = lists[type];
  return l ? `${l.key}-0-${l.fields[0]?.key}` : null;
}
export function hasText(type: string): boolean { return !!fieldsByType[type] || !!lists[type]; }
const fieldId = (key: string) => `insp-${key.replace(".", "-")}`;

export function Inspector({ config, sectionId, label, onChange, onClose }: { config: WebsiteConfig; sectionId: string; label: string; onChange: Change; onClose: () => void }) {
  const [tab, setTab] = useState<"content" | "design">("content");
  const section = config.sections.find((s) => s.id === sectionId);
  if (!section) return null;
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-[#E8E2D9] px-4 py-3">
        <h2 className="truncate font-display text-[22px] leading-tight text-[#2B2622]">{label}</h2>
        <button type="button" onClick={onClose} aria-label="Close" className="grid size-11 shrink-0 place-items-center rounded-xl text-[#827A73] hover:bg-[#F3EBDD] focus-visible:outline-2 focus-visible:outline-ring"><X aria-hidden="true" className="size-5" strokeWidth={1.5} /></button>
      </div>
      <div role="tablist" aria-label="Section settings" className="flex gap-1 border-b border-[#E8E2D9] px-3 py-2">
        {([["content", "Content"], ["design", "Design"]] as const).map(([id, name]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={cn("min-h-11 flex-1 rounded-full px-3 text-sm focus-visible:outline-2 focus-visible:outline-ring", tab === id ? "bg-[#F3EBDD] font-medium text-[#2B2622]" : "text-[#6E665F] hover:bg-[#F7F5F2]")}>{name}</button>
        ))}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {tab === "content" ? <ContentTab config={config} sectionId={sectionId} type={section.type} onChange={onChange} /> : <DesignTab config={config} sectionId={sectionId} type={section.type} variant={section.variant} onChange={onChange} />}
      </div>
    </div>
  );
}

function ContentTab({ config, sectionId, type, onChange }: { config: WebsiteConfig; sectionId: string; type: string; onChange: Change }) {
  const sample = useMemo(() => sampleSiteContent(), []);
  const merged = sectionContent(config, sectionId);
  const fields = fieldsByType[type] ?? [];
  const list = lists[type];
  if (!fields.length && !list) {
    return <p className="text-sm text-[#6E665F]">{type === "portfolio" || type === "featured" ? "Changing photos comes in the next update." : "This section's words can't be changed here yet."}</p>;
  }
  return (
    <div className="space-y-4">
      {fields.map(({ key, scope }) => {
        const f = contentFields.find((x) => x.key === key);
        if (!f) return null;
        const value = f.get(scope === "site" ? config.content : merged);
        const isSample = !!value && value === f.get(sample);
        const set = (v: string) => {
          if (scope === "site") { onChange(`site-${key}`, withContent(config, f.set(config.content, v))); return; }
          const top = key.split(".")[0] as keyof SiteContent;
          onChange(`${sectionId}-${key}`, setSectionContent(config, sectionId, { [top]: f.set(merged, v)[top] } as Partial<SiteContent>));
        };
        return (
          <div key={key}>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label htmlFor={fieldId(key)} className="text-[13px] text-[#2B2622]">{f.label}{scope === "site" ? <span className="text-[#6E665F]"> · whole site</span> : null}</label>
              {isSample ? <span className="rounded-full bg-home-pill-draft px-2 py-0.5 text-[10px] text-home-pill-draft-ink">Sample content</span> : null}
            </div>
            {f.multiline
              ? <textarea id={fieldId(key)} value={value} onChange={(e) => set(e.target.value)} rows={3} className={textareaStyles} />
              : <input id={fieldId(key)} value={value} onChange={(e) => set(e.target.value)} className={cn(inputStyles, "min-h-12 sm:min-h-11")} />}
          </div>
        );
      })}
      {list ? <ListEditor config={config} sectionId={sectionId} spec={list} items={merged[list.key] as unknown as Record<string, unknown>[]} sample={sample[list.key] as unknown as Record<string, unknown>[]} onChange={onChange} /> : null}
    </div>
  );
}

function ListEditor({ config, sectionId, spec, items, sample, onChange }: {
  config: WebsiteConfig; sectionId: string; spec: NonNullable<(typeof lists)[string]>; items: Record<string, unknown>[]; sample: Record<string, unknown>[]; onChange: Change;
}) {
  const write = (key: string, next: Record<string, unknown>[]) => onChange(key, setSectionContent(config, sectionId, { [spec.key]: next } as Partial<SiteContent>));
  const move = (i: number, d: -1 | 1) => { const n = [...items]; const [x] = n.splice(i, 1); n.splice(i + d, 0, x!); write(`${sectionId}-list-move-${Date.now()}`, n); };
  return (
    <div className="space-y-3">
      {items.map((item, i) => (
        <fieldset key={i} className="rounded-xl border border-[#E8E2D9] p-3">
          <div className="mb-2 flex items-center justify-between gap-1">
            <legend className="text-[13px] font-medium text-[#2B2622]">{spec.item} {i + 1}</legend>
            {JSON.stringify(item) === JSON.stringify(sample[i]) ? <span className="rounded-full bg-home-pill-draft px-2 py-0.5 text-[10px] text-home-pill-draft-ink">Sample content</span> : null}
            <span className="ml-auto flex">
              <button type="button" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move ${spec.item.toLowerCase()} ${i + 1} up`} className="grid size-11 place-items-center rounded-xl text-[#6E665F] hover:bg-[#F7F5F2] disabled:opacity-35"><ArrowUp aria-hidden="true" className="size-4" /></button>
              <button type="button" disabled={i === items.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${spec.item.toLowerCase()} ${i + 1} down`} className="grid size-11 place-items-center rounded-xl text-[#6E665F] hover:bg-[#F7F5F2] disabled:opacity-35"><ArrowDown aria-hidden="true" className="size-4" /></button>
              <button type="button" onClick={() => write(`${sectionId}-list-remove-${Date.now()}`, items.filter((_, j) => j !== i))} aria-label={`Remove ${spec.item.toLowerCase()} ${i + 1}`} className="grid size-11 place-items-center rounded-xl text-[#B4533C] hover:bg-[#F7F5F2]"><Trash2 aria-hidden="true" className="size-4" /></button>
            </span>
          </div>
          <div className="space-y-2">
            {spec.fields.map((f) => {
              const id = `${spec.key}-${i}-${f.key}`;
              const value = String(item[f.key] ?? "");
              const set = (v: string) => write(`${sectionId}-${id}`, items.map((x, j) => (j === i ? { ...x, [f.key]: v } : x)));
              return (
                <div key={f.key}>
                  <label htmlFor={id} className="mb-1 block text-[12px] text-[#6E665F]">{f.label}</label>
                  {f.multiline ? <textarea id={id} value={value} onChange={(e) => set(e.target.value)} rows={2} className={textareaStyles} /> : <input id={id} value={value} onChange={(e) => set(e.target.value)} className={cn(inputStyles, "min-h-11")} />}
                </div>
              );
            })}
          </div>
        </fieldset>
      ))}
      <button type="button" onClick={() => write(`${sectionId}-list-add-${Date.now()}`, [...items, { ...spec.blank }])} className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#D8CBB5] text-sm text-[#2B2622] hover:bg-[#F7F5F2]">
        <Plus aria-hidden="true" className="size-4" />Add {spec.item.toLowerCase()}
      </button>
    </div>
  );
}

function DesignTab({ config, sectionId, type, variant, onChange }: { config: WebsiteConfig; sectionId: string; type: string; variant: string; onChange: Change }) {
  const layouts = sectionLayouts[type as keyof typeof sectionLayouts];
  if (!layouts?.length) return <p className="text-sm text-[#6E665F]">This section has one layout in this template.</p>;
  const current = layouts.some((l) => l.id === variant) ? variant : type === "hero" ? config.dna.hero : type === "portfolio" ? config.dna.gallery : type === "footer" ? config.dna.footer : layouts[0]?.id;
  return (
    <div>
      <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.14em] text-[#6E665F]">Layout</p>
      <div role="radiogroup" aria-label="Layout" className="grid gap-2">
        {layouts.map((l) => (
          <button key={l.id} type="button" role="radio" aria-checked={current === l.id} onClick={() => onChange(`${sectionId}-layout-${l.id}`, setSectionVariant(config, sectionId, l.id))}
            className={cn("min-h-12 rounded-xl border px-3 text-left text-sm focus-visible:outline-2 focus-visible:outline-ring", current === l.id ? "border-[#B79A6B] bg-[#F3EBDD] font-medium text-[#2B2622]" : "border-[#E8E2D9] text-[#2B2622] hover:bg-[#F7F5F2]")}>
            {l.label}
          </button>
        ))}
      </div>
    </div>
  );
}
