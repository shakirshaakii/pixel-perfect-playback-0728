import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";

import { BuildStep, initialBuild } from "@/components/album/BuildStep";
import { CelebrationScreen } from "@/components/album/CelebrationScreen";
import { DetailsStep } from "@/components/album/DetailsStep";
import { ExperienceStudio } from "@/components/album/experience/ExperienceStudio";
import { PublishStep } from "@/components/album/PublishStep";
import { UploadStep } from "@/components/album/UploadStep";
import { Button } from "@/components/ui/button";
import {
  albumFromDraft,
  albumSlug,
  creationSteps,
  emptyDraft,
  publishedUrl,
  validateStep,
  type Album,
  type AlbumDraft,
  type StepError,
} from "@/lib/album-model";

type CreateAlbumFlowProps = {
  /** Project data to start from (names, date, events, verified uploads). */
  initialDraft?: AlbumDraft;
  initialStep?: number;
  onDraftChange?: (draft: AlbumDraft) => void;
  backLabel?: string;
  onBack: () => void;
  onPublished: (album: Album) => void;
  onDone: () => void;
};

const LAST_STEP = creationSteps.length - 1;

export function firstInvalidStep(draft: AlbumDraft, upTo: number): number {
  for (let index = 0; index < upTo; index += 1) {
    if (validateStep(index, draft)) return index;
  }
  return -1;
}

function startingDraft(initial: AlbumDraft | undefined, step: number): AlbumDraft {
  const draft = initial ?? emptyDraft;
  if (step >= 2 && !draft.build && !validateStep(1, draft)) {
    const build = initialBuild(draft);
    return { ...draft, build, coverUploadId: build.cover.photoId };
  }
  return draft;
}

export function CreateAlbumFlow({ initialDraft, initialStep = 0, onDraftChange, backLabel = "Back to albums", onBack, onPublished, onDone }: CreateAlbumFlowProps) {
  const [draft, setDraft] = useState<AlbumDraft>(() => startingDraft(initialDraft, initialStep));
  const [step, setStep] = useState(() => {
    const start = startingDraft(initialDraft, initialStep);
    const blocked = firstInvalidStep(start, initialStep);
    return blocked === -1 ? initialStep : blocked;
  });
  const [visited, setVisited] = useState(initialStep);

  useEffect(() => {
    onDraftChange?.(draft);
    // Report every change; the caller stores it on the shared project record.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft]);
  const [error, setError] = useState<StepError | null>(null);
  const [notice, setNotice] = useState("");
  const [publishedLink, setPublishedLink] = useState("");

  const update = (patch: Partial<AlbumDraft>) => {
    setDraft((current) => ({ ...current, ...patch }));
    setError(null);
  };

  const uploading = draft.uploads.some((upload) => upload.status === "uploading");
  useEffect(() => {
    if (!uploading) {
      setError((current) => (current?.field === "photos" ? null : current));
      return;
    }
    const timer = window.setInterval(() => {
      setDraft((current) => ({
        ...current,
        uploads: current.uploads.map((upload) => {
          if (upload.status !== "uploading") return upload;
          const progress = Math.min(100, upload.progress + 14 + Math.floor(Math.random() * 12));
          return { ...upload, progress, status: progress >= 100 ? "complete" : "uploading" };
        }),
      }));
    }, 160);
    return () => window.clearInterval(timer);
  }, [uploading]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 3200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const goTo = (target: number) => {
    if (target <= step) {
      setError(null);
      setStep(target);
      return;
    }
    let next = draft;
    if (target >= 2 && !draft.build && !validateStep(1, draft)) {
      const build = initialBuild(draft);
      next = { ...draft, build, coverUploadId: build.cover.photoId };
      setDraft(next);
    }
    const blocked = firstInvalidStep(next, target);
    if (blocked !== -1) {
      setStep(blocked);
      setError(validateStep(blocked, next));
      return;
    }
    if (target === LAST_STEP && !draft.subdomain) {
      setDraft((current) => ({ ...current, subdomain: albumSlug(current.title) }));
    }
    setError(null);
    setStep(target);
    setVisited((current) => Math.max(current, target));
    window.scrollTo({ top: 0 });
  };

  const publish = () => {
    const blocked = firstInvalidStep(draft, creationSteps.length);
    if (blocked !== -1) {
      setStep(blocked);
      setError(validateStep(blocked, draft));
      return;
    }
    const link = publishedUrl(draft);
    onPublished({ ...albumFromDraft(draft, `${Date.now()}`) });
    setPublishedLink(link);
    window.scrollTo({ top: 0 });
  };

  if (publishedLink) {
    return <CelebrationScreen draft={draft} url={publishedLink} onDone={onDone} />;
  }

  const isDone = (index: number) => index < visited && index !== step && !validateStep(index, draft);

  const stepTabs = (
    <nav aria-label="Album creation steps" className={step === 2 ? "mx-auto mb-3 max-w-[1120px] px-4 sm:px-8" : "mb-8 sm:mb-10"}>
        <ol className="grid grid-cols-5 gap-2">
          {creationSteps.map((label, index) => {
            const current = index === step;
            const done = isDone(index);
            return (
              <li key={label} className="min-w-0">
                <button
                  type="button"
                  onClick={() => goTo(index)}
                  aria-current={current ? "step" : undefined}
                  className="w-full rounded-sm pb-1 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
                >
                  <span className={`mb-2 block h-0.5 rounded-full ${current || done ? "bg-primary" : "bg-border"}`} />
                  <span
                    className={`flex items-center gap-1 truncate text-[10px] sm:text-xs ${
                      current ? "font-semibold text-foreground" : done ? "text-foreground" : "text-text-muted"
                    }`}
                  >
                    {done ? (
                      <Check aria-label="Finished" className="size-3 shrink-0 text-status-complete" strokeWidth={2.6} />
                    ) : null}
                    <span className="truncate">{label === "Album details" ? "Details" : label}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>
  );

  if (step === 3) {
    return (
      <main>
        <ExperienceStudio draft={draft} update={update} onContinue={() => goTo(4)} onBack={() => goTo(2)} stepBar={stepTabs} />
      </main>
    );
  }

  if (step === 2) {
    return (
      <main>
        <BuildStep draft={draft} update={update} onContinue={() => goTo(3)} onBack={() => goTo(1)} />
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-[calc(100vh-64px)] max-w-[1120px] px-4 pb-32 pt-6 sm:px-8 sm:pt-8 lg:min-h-[calc(100vh-72px)] lg:px-10 lg:pt-10">
      <div className="mb-6 flex items-center justify-between">
        <Button type="button" variant="ghost" onClick={onBack} className="-ml-3 h-10 gap-2 px-3 text-text-secondary">
          <ArrowLeft aria-hidden="true" className="size-4" />
          {backLabel}
        </Button>
        <span className="text-xs font-medium text-text-secondary">
          Step {step + 1} of {creationSteps.length}
        </span>
      </div>

      {stepTabs}

      {notice ? (
        <div role="status" className="fixed inset-x-4 bottom-24 z-40 mx-auto max-w-sm rounded-lg border border-border bg-panel px-4 py-3 text-sm text-foreground shadow-md">
          {notice}
        </div>
      ) : null}

      {step === 0 ? <DetailsStep draft={draft} update={update} error={error} /> : null}
      {step === 1 ? <UploadStep draft={draft} update={update} error={error} onNotice={setNotice} /> : null}
      {step === 4 ? (
        <PublishStep draft={draft} update={update} error={error} onNotice={setNotice} onPublish={publish} />
      ) : null}

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-panel/95 px-4 py-3 backdrop-blur-sm sm:px-8">
        <div className="mx-auto flex max-w-[1040px] items-center justify-between gap-3">
          <Button
            type="button"
            variant="ghost"
            disabled={step === 0}
            onClick={() => goTo(step - 1)}
            className="h-11 gap-2 px-4 text-sm text-text-secondary"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            Back
          </Button>
          {step < LAST_STEP ? (
            <Button
              type="button"
              variant="default"
              onClick={() => goTo(step + 1)}
              className="h-11 gap-2 rounded-md px-6 text-sm font-semibold shadow-none"
            >
              Continue to {creationSteps[step + 1]}
              <ArrowRight aria-hidden="true" className="size-4" />
            </Button>
          ) : (
            <span className="text-xs text-text-secondary">Review the summary, then publish.</span>
          )}
        </div>
      </div>
    </main>
  );
}
