import { useState } from "react";
import { Download, Heart, X } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { albumCategories, albumLanguages, storySuggestions } from "@/lib/build-presets";
import { livePhotos, type BuildState } from "@/lib/build-model";

import { useBuild } from "./BuildContext";
import { Chips, FieldLabel, PresetCard, Section, SmartImage, ToggleRow } from "./primitives";

/* ---------------- 9. Privacy ---------------- */

export function PrivacyTool() {
  const { state, set } = useBuild();
  const privacy = state.privacy;
  const [contact, setContact] = useState("");
  const patch = (value: Partial<BuildState["privacy"]>, key?: string) => set((s) => ({ ...s, privacy: { ...s.privacy, ...value } }), key);
  const pinValid = /^\d{4,6}$/.test(privacy.pin);

  const addContact = () => {
    const value = contact.trim();
    if (!value || privacy.contacts.includes(value)) return;
    patch({ contacts: [...privacy.contacts, value] });
    setContact("");
  };

  return (
    <div className="space-y-7">
      <Section title="Downloads">
        <ToggleRow label="Allow downloads" helper="Guests can save photos to their phone." checked={privacy.allowDownloads} onChange={(value) => patch({ allowDownloads: value })} />
        {privacy.allowDownloads ? (
          <>
            <Chips label="Download size" value={privacy.downloadSize} onChange={(value) => patch({ downloadSize: value })} options={[{ id: "web", name: "Web" }, { id: "high", name: "High" }, { id: "original", name: "Original" }]} />
            <div>
              <FieldLabel htmlFor="download-limit">Download limit per guest</FieldLabel>
              <Input id="download-limit" type="number" min={0} value={privacy.downloadLimit} onChange={(event) => patch({ downloadLimit: Math.max(0, Number(event.target.value) || 0) }, "dl-limit")} className="h-11 w-32" />
              <p className="mt-1 text-[13px] text-text-secondary">0 means no limit.</p>
            </div>
          </>
        ) : null}
      </Section>

      <Section title="PIN protection">
        <ToggleRow label="Require a PIN" helper="Guests enter a 4–6 digit PIN before viewing." checked={privacy.pinEnabled} onChange={(value) => patch({ pinEnabled: value })} />
        {privacy.pinEnabled ? (
          <div>
            <FieldLabel htmlFor="album-pin">PIN</FieldLabel>
            <Input id="album-pin" inputMode="numeric" maxLength={6} value={privacy.pin} onChange={(event) => patch({ pin: event.target.value.replace(/\D/g, "").slice(0, 6) }, "pin")} className="h-11 w-36 tracking-[0.3em]" aria-invalid={privacy.pin.length > 0 && !pinValid} />
            {privacy.pin && !pinValid ? <p role="alert" className="mt-1 text-[13px] text-status-failed">Use 4 to 6 digits.</p> : null}
          </div>
        ) : null}
      </Section>

      <Section title="Restrict downloads to contacts" helper="Only these emails or phone numbers can download.">
        <div className="flex gap-2">
          <Input value={contact} onChange={(event) => setContact(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); addContact(); } }} placeholder="Email or phone" aria-label="Add contact" className="h-11" />
          <button type="button" onClick={addContact} className="min-h-11 shrink-0 rounded-md border border-border px-3 text-sm font-medium text-foreground hover:border-primary">Add</button>
        </div>
        {privacy.contacts.length ? (
          <ul className="flex flex-wrap gap-1.5">
            {privacy.contacts.map((entry) => (
              <li key={entry} className="inline-flex items-center gap-1 rounded-full bg-selected py-1 pl-3 pr-1 text-xs text-foreground">
                {entry}
                <button type="button" aria-label={`Remove ${entry}`} onClick={() => patch({ contacts: privacy.contacts.filter((item) => item !== entry) })} className="flex size-6 items-center justify-center rounded-full hover:bg-background"><X aria-hidden="true" className="size-3" /></button>
              </li>
            ))}
          </ul>
        ) : null}
      </Section>

      <ToggleRow label="Allow favourites" helper="Guests can heart the photos they love." checked={privacy.allowFavourites} onChange={(value) => patch({ allowFavourites: value })} />
    </div>
  );
}

/* ---------------- 10. Settings ---------------- */

export function SettingsTool() {
  const { state, set } = useBuild();
  const settings = state.settings;
  const patch = (value: Partial<BuildState["settings"]>, key?: string) => set((s) => ({ ...s, settings: { ...s.settings, ...value } }), key);

  const toggles: { label: string; helper: string; checked: boolean; onChange: (value: boolean) => void }[] = [
    { label: "Face search", helper: "Guests find their photos with a selfie.", checked: settings.faceSearch, onChange: (value) => patch({ faceSearch: value }) },
    { label: "Favourites", helper: "Guests can heart photos.", checked: state.privacy.allowFavourites, onChange: (value) => set((s) => ({ ...s, privacy: { ...s.privacy, allowFavourites: value } })) },
    { label: "Downloads", helper: "Guests can save photos.", checked: state.privacy.allowDownloads, onChange: (value) => set((s) => ({ ...s, privacy: { ...s.privacy, allowDownloads: value } })) },
    { label: "Reviews", helper: "Ask the couple to rate you at the end.", checked: state.review.enabled, onChange: (value) => set((s) => ({ ...s, review: { ...s.review, enabled: value } })) },
    { label: "Comments", helper: "Guests can leave a note on photos.", checked: settings.comments, onChange: (value) => patch({ comments: value }) },
    { label: "Show watermark", helper: "Your mark on top of photos.", checked: state.watermark.enabled, onChange: (value) => set((s) => ({ ...s, watermark: { ...s.watermark, enabled: value } })) },
    { label: "Show love story", helper: "The couple’s story after the cover.", checked: state.story.enabled, onChange: (value) => set((s) => ({ ...s, story: { ...s.story, enabled: value } })) },
  ];

  return (
    <div className="space-y-7">
      <Section title="Album features">
        <div className="divide-y divide-border">
          {toggles.map((toggle) => <ToggleRow key={toggle.label} {...toggle} />)}
        </div>
      </Section>

      <Section title="Category">
        <Chips label="Category" value={settings.category} onChange={(value) => patch({ category: value })} options={albumCategories.map((id) => ({ id, name: id }))} />
      </Section>

      <div>
        <FieldLabel htmlFor="link-expiry">Link expiry date</FieldLabel>
        <Input id="link-expiry" type="date" value={settings.expiry} onChange={(event) => patch({ expiry: event.target.value })} className="h-11" />
        <p className="mt-1 text-[13px] text-text-secondary">Leave empty to use the duration you pick in Publish.</p>
      </div>

      <Section title="Contact info" helper="Shown in the album footer.">
        {([
          ["phone", "Phone"],
          ["whatsapp", "WhatsApp"],
          ["instagram", "Instagram"],
          ["email", "Email"],
        ] as const).map(([key, label]) => (
          <div key={key}>
            <FieldLabel htmlFor={`contact-${key}`}>{label}</FieldLabel>
            <Input id={`contact-${key}`} value={settings[key]} onChange={(event) => patch({ [key]: event.target.value }, `contact-${key}`)} className="h-11" />
          </div>
        ))}
      </Section>

      <Section title="Album language">
        <Chips label="Album language" value={settings.language} onChange={(value) => patch({ language: value })} options={albumLanguages.map((id) => ({ id, name: id }))} />
      </Section>
    </div>
  );
}

/* ---------------- 11. Favourites + Love story ---------------- */

export function StoryTool() {
  const { state, set, draft } = useBuild();
  const photos = livePhotos(state);
  const favourites = photos.filter((photo) => photo.favourite);
  const patch = (value: Partial<BuildState["story"]>, key?: string) => set((s) => ({ ...s, story: { ...s.story, ...value } }), key);

  const downloadList = () => {
    const text = [`Favourites — ${draft.title || "Album"}`, "", ...favourites.map((photo, index) => `${index + 1}. ${photo.name} (${photo.event})`)].join("\n");
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "favourites.txt";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-7">
      <Section
        title="Favourites"
        helper="Sample picks until the couple marks their own."
        action={
          <button type="button" disabled={!favourites.length} onClick={downloadList} className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border px-3 text-xs font-medium text-foreground hover:border-primary disabled:opacity-40">
            <Download aria-hidden="true" className="size-3.5" strokeWidth={1.6} /> Download list
          </button>
        }
      >
        <p className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground">
          <Heart aria-hidden="true" className="size-4 text-status-failed" fill="currentColor" /> {favourites.length} favourite{favourites.length === 1 ? "" : "s"}
        </p>
        <div className="grid grid-cols-4 gap-1.5">
          {favourites.map((photo) => <SmartImage key={photo.id} src={photo.url} alt={photo.name} className="aspect-square rounded-md" />)}
        </div>
      </Section>

      <Section title="Our love story" helper="A short story shown right after the cover.">
        <ToggleRow label="Show love story" checked={state.story.enabled} onChange={(value) => patch({ enabled: value })} />
        <Textarea value={state.story.text} onChange={(event) => patch({ text: event.target.value, enabled: true }, "story-text")} placeholder="How it all began…" aria-label="Love story" rows={4} />
        <div className="space-y-1.5">
          <p className="text-[13px] font-medium text-foreground">Starter ideas</p>
          {storySuggestions.map((suggestion) => (
            <button key={suggestion} type="button" onClick={() => patch({ text: suggestion, enabled: true })} className="block min-h-11 w-full rounded-xl border border-border px-3 py-2 text-left text-[13px] leading-5 text-text-secondary hover:border-primary hover:text-foreground">
              {suggestion}
            </button>
          ))}
        </div>
        <div>
          <p className="mb-1.5 text-[13px] font-medium text-foreground">Story photo</p>
          <div className="grid grid-cols-4 gap-1.5">
            {photos.map((photo) => (
              <PresetCard key={photo.id} selected={state.story.photoId === photo.id} ariaLabel={`Use ${photo.name} for the story`} className="aspect-square" onClick={() => patch({ photoId: photo.id })}>
                <SmartImage src={photo.url} alt={photo.name} className="size-full" />
              </PresetCard>
            ))}
          </div>
        </div>
      </Section>
    </div>
  );
}
