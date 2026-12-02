import { useState, type FormEvent, type KeyboardEvent } from "react";
import {
  ArrowDown,
  ArrowUp,
  CalendarDays,
  Check,
  Plus,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  eventOptions,
  type AlbumDraft,
  type StepError,
} from "@/lib/album-model";

type DetailsStepProps = {
  draft: AlbumDraft;
  update: (patch: Partial<AlbumDraft>) => void;
  error: StepError | null;
};

export function DetailsStep({ draft, update, error }: DetailsStepProps) {
  const [customEvent, setCustomEvent] = useState("");
  const titleError = error?.field === "title" ? error.message : "";
  const eventsError = error?.field === "events" ? error.message : "";

  const selectedEvents = draft.events;

  const toggleEvent = (eventName: string) => {
    update({
      events: selectedEvents.includes(eventName)
        ? selectedEvents.filter((value) => value !== eventName)
        : [...selectedEvents, eventName],
    });
  };

  const addCustomEvent = () => {
    const name = customEvent.trim();
    if (
      !name ||
      selectedEvents.some(
        (eventName) => eventName.toLocaleLowerCase() === name.toLocaleLowerCase(),
      )
    ) {
      return;
    }
    update({ events: [...selectedEvents, name] });
    setCustomEvent("");
  };

  const handleCustomEventKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      addCustomEvent();
    }
  };

  const moveEvent = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    const moved = selectedEvents[index];
    if (!moved || target < 0 || target >= selectedEvents.length) return;
    const next = [...selectedEvents];
    next.splice(index, 1);
    next.splice(target, 0, moved);
    update({ events: next });
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-2">
        <label htmlFor="album-title" className="block text-sm font-semibold text-foreground">
          Album title
        </label>
        <Input
          id="album-title"
          value={draft.title}
          onChange={(event) => update({ title: event.target.value })}
          placeholder="e.g. Aisha & Rahul"
          autoComplete="off"
          aria-invalid={Boolean(titleError)}
          aria-describedby={titleError ? "album-title-error" : "album-title-help"}
          className="h-11 rounded-md border-border bg-panel px-3.5 text-sm focus-visible:ring-primary"
          required
        />
        {titleError ? (
          <p id="album-title-error" className="text-xs text-status-failed">
            {titleError}
          </p>
        ) : (
          <p id="album-title-help" className="text-xs text-text-secondary">
            This is how the album will appear to your couple.
          </p>
        )}
      </div>

      <div className="space-y-2">
        <label htmlFor="wedding-date" className="block text-sm font-semibold text-foreground">
          Wedding date
        </label>
        <div className="relative">
          <CalendarDays
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-text-muted"
            strokeWidth={1.7}
          />
          <Input
            id="wedding-date"
            type="date"
            value={draft.date}
            onChange={(event) => update({ date: event.target.value })}
            aria-describedby="wedding-date-help"
            className="h-11 rounded-md border-border bg-panel pl-10 pr-3.5 text-sm focus-visible:ring-primary"
          />
        </div>
        <p id="wedding-date-help" className="text-xs text-text-secondary">
          You can update the date any time.
        </p>
      </div>

      <fieldset className="space-y-3">
        <legend className="text-sm font-semibold text-foreground">Events</legend>
        <div
          className="inline-flex rounded-lg border border-border bg-panel p-1"
          role="group"
          aria-label="Choose event type"
        >
          {(["Single event", "Multiple events"] as const).map((option) => (
            <Button
              key={option}
              type="button"
              variant="ghost"
              aria-pressed={draft.eventMode === option}
              onClick={() =>
                update({
                  eventMode: option,
                  events: option === "Single event" ? [] : draft.events,
                })
              }
              className={`h-9 rounded-md px-3 text-xs sm:px-4 sm:text-sm ${
                draft.eventMode === option
                  ? "bg-selected font-semibold text-foreground hover:bg-selected"
                  : "text-text-secondary"
              }`}
            >
              {option}
            </Button>
          ))}
        </div>

        {draft.eventMode === "Multiple events" ? (
          <div className="space-y-4 rounded-lg border border-border bg-panel p-4 sm:p-6">
            <div>
              <p className="mb-3 text-xs leading-5 text-text-secondary">
                Add each part of the celebration. You can arrange them below.
              </p>
              <div className="flex flex-wrap gap-2">
                {eventOptions.map((option) => {
                  const selected = selectedEvents.includes(option);
                  return (
                    <Button
                      key={option}
                      type="button"
                      variant="outline"
                      aria-pressed={selected}
                      onClick={() => toggleEvent(option)}
                      className={`h-9 rounded-full px-3.5 text-xs ${
                        selected
                          ? "border-primary bg-selected text-foreground hover:bg-selected"
                          : "border-border bg-panel text-text-secondary"
                      }`}
                    >
                      {selected ? <Check aria-hidden="true" className="size-3.5" /> : null}
                      {option}
                    </Button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <label htmlFor="custom-event" className="sr-only">
                Add a custom event
              </label>
              <Input
                id="custom-event"
                value={customEvent}
                onChange={(event) => setCustomEvent(event.target.value)}
                onKeyDown={handleCustomEventKeyDown}
                placeholder="Add a custom event"
                className="h-10 rounded-md border-border bg-background text-sm focus-visible:ring-primary"
              />
              <Button
                type="button"
                variant="outline"
                onClick={addCustomEvent}
                className="h-10 shrink-0 rounded-md px-4 text-sm"
              >
                <Plus aria-hidden="true" className="size-4" />
                Add event
              </Button>
            </div>

            {selectedEvents.length ? (
              <div>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-text-muted">
                  Event order
                </p>
                <ol className="space-y-1.5">
                  {selectedEvents.map((eventName, index) => (
                    <li
                      key={eventName}
                      className="flex min-h-11 items-center gap-3 rounded-md border border-border bg-background px-3"
                    >
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-selected text-[11px] font-semibold text-accent-text">
                        {index + 1}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-sm text-foreground">
                        {eventName}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={index === 0}
                        aria-label={`Move ${eventName} up`}
                        onClick={() => moveEvent(index, -1)}
                        className="size-9 text-text-secondary"
                      >
                        <ArrowUp aria-hidden="true" className="size-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={index === selectedEvents.length - 1}
                        aria-label={`Move ${eventName} down`}
                        onClick={() => moveEvent(index, 1)}
                        className="size-9 text-text-secondary"
                      >
                        <ArrowDown aria-hidden="true" className="size-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Remove ${eventName}`}
                        onClick={() => toggleEvent(eventName)}
                        className="size-9 text-text-secondary hover:text-status-failed"
                      >
                        <X aria-hidden="true" className="size-4" />
                      </Button>
                    </li>
                  ))}
                </ol>
              </div>
            ) : null}
            {eventsError ? <p className="text-xs text-status-failed">{eventsError}</p> : null}
          </div>
        ) : (
          <p className="text-xs leading-5 text-text-secondary">
            One event keeps your album simple and easy to share.
          </p>
        )}
      </fieldset>
    </form>
  );
}
