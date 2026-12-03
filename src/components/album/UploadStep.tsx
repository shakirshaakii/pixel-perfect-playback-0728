import { useRef, useState, type DragEvent } from "react";
import { Check, Image, Sparkles, UploadCloud, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  MAX_FILE_BYTES,
  createSampleUploads,
  createUploadFromFile,
  type AlbumDraft,
  type StepError,
  type Upload,
} from "@/lib/album-model";
import { repos } from "@/lib/repos";

type UploadStepProps = {
  draft: AlbumDraft;
  update: (patch: Partial<AlbumDraft>) => void;
  error: StepError | null;
  onNotice: (message: string) => void;
};

export function UploadStep({ draft, update, error, onNotice }: UploadStepProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const photosError = error?.field === "photos" ? error.message : "";

  const addFiles = (files: File[]) => {
    if (!files.length) return;
    const images = files.filter((file) => file.type.toLocaleLowerCase().startsWith("image/"));
    const rejected = files.length - images.length;
    const tooLarge = images.filter((file) => file.size > MAX_FILE_BYTES);
    const accepted = images.filter((file) => file.size <= MAX_FILE_BYTES);

    if (accepted.length) {
      update({ uploads: [...draft.uploads, ...accepted.map(createUploadFromFile)] });
    }

    if (rejected || tooLarge.length) {
      const parts: string[] = [];
      if (rejected) parts.push(`${rejected} file${rejected === 1 ? "" : "s"} that weren’t images`);
      if (tooLarge.length)
        parts.push(`${tooLarge.length} file${tooLarge.length === 1 ? "" : "s"} over 25 MB`);
      onNotice(`Skipped ${parts.join(" and ")}.`);
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    addFiles(Array.from(event.dataTransfer.files));
  };

  const removeUpload = (upload: Upload) => {
    if (!upload.isSample) repos.files.release(upload.url);
    update({
      uploads: draft.uploads.filter((entry) => entry.id !== upload.id),
      coverUploadId: draft.coverUploadId === upload.id ? "" : draft.coverUploadId,
    });
  };

  const completeCount = draft.uploads.filter((upload) => upload.status === "complete").length;

  return (
    <div className="space-y-6">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`rounded-xl border border-dashed px-6 py-12 text-center transition-colors motion-reduce:transition-none ${
          dragging ? "border-primary bg-selected" : "border-border bg-panel"
        }`}
      >
        <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-selected text-accent-text">
          <UploadCloud aria-hidden="true" className="size-5" strokeWidth={1.6} />
        </div>
        <h2 className="font-display text-[26px] leading-tight text-foreground">
          Drop your photos here
        </h2>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-text-secondary">
          JPG or PNG, up to 25 MB each. Nothing leaves this device yet.
        </p>
        <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="h-11 w-full rounded-md px-6 shadow-none sm:w-auto"
          >
            <Image aria-hidden="true" className="size-4" />
            Browse photos
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => update({ uploads: [...draft.uploads, ...createSampleUploads()] })}
            className="h-11 w-full rounded-md px-5 text-sm sm:w-auto"
          >
            <Sparkles aria-hidden="true" className="size-4" />
            Add sample photos
          </Button>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          aria-label="Choose photos to upload"
          onChange={(event) => {
            addFiles(Array.from(event.target.files ?? []));
            event.target.value = "";
          }}
        />
      </div>

      {photosError ? (
        <p role="alert" className="text-xs text-status-failed">
          {photosError}
        </p>
      ) : null}

      {draft.uploads.length ? (
        <div>
          <div className="mb-3 flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-text-muted">
              {draft.uploads.length} photo{draft.uploads.length === 1 ? "" : "s"}
            </p>
            <p className="text-xs text-text-secondary">
              {completeCount} ready
              {completeCount === draft.uploads.length ? "" : " · uploading"}
            </p>
          </div>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {draft.uploads.map((upload) => {
              const isCover = draft.coverUploadId === upload.id;
              return (
                <li
                  key={upload.id}
                  className={`overflow-hidden rounded-lg border bg-panel ${
                    isCover ? "border-primary" : "border-border"
                  }`}
                >
                  <div className="relative aspect-[4/5] bg-preview-canvas">
                    <img
                      src={upload.url}
                      alt={upload.name}
                      className="size-full object-cover"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Remove ${upload.name}`}
                      onClick={() => removeUpload(upload)}
                      className="absolute right-1.5 top-1.5 size-8 rounded-full bg-panel/90 text-text-secondary hover:text-status-failed"
                    >
                      <X aria-hidden="true" className="size-4" />
                    </Button>
                    {upload.status === "uploading" ? (
                      <div className="absolute inset-x-0 bottom-0 h-1 bg-border/70">
                        <div
                          className="h-full rounded-r-full bg-status-uploading transition-[width] duration-200 ease-linear motion-reduce:transition-none"
                          style={{ width: `${upload.progress}%` }}
                        />
                      </div>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2 px-2.5 py-2">
                    <span className="min-w-0 flex-1 truncate text-[11px] text-text-secondary">
                      {upload.name}
                    </span>
                    {upload.status === "complete" ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-pressed={isCover}
                        onClick={() => update({ coverUploadId: isCover ? "" : upload.id })}
                        className={`h-7 shrink-0 rounded-full px-2 text-[11px] ${
                          isCover
                            ? "bg-selected font-semibold text-accent-text hover:bg-selected"
                            : "text-text-secondary"
                        }`}
                      >
                        <Check aria-hidden="true" className="size-3" />
                        {isCover ? "Cover" : "Cover"}
                      </Button>
                    ) : (
                      <span className="shrink-0 text-[11px] text-status-uploading">
                        {upload.progress}%
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
