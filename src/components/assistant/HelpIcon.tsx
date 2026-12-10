/** Small "?" beside a complex tool; opens the Assistant on that tool's tutorial (helpKey → HELP_KEYS). */
import { CircleHelp } from "lucide-react";

import { HELP_KEYS, tutorialById, type HelpKey } from "@/lib/tutorials.config";
import { cn } from "@/lib/utils";

import { useAssistant } from "./AssistantProvider";

export function HelpIcon({ helpKey, className }: { helpKey: HelpKey; className?: string }) {
  const assistant = useAssistant();
  const tutorial = tutorialById(HELP_KEYS[helpKey]);
  if (!assistant || !tutorial) return null;
  return (
    <button
      type="button"
      onClick={(e) => { e.stopPropagation(); assistant.openAssistant({ tab: "tutorials", tutorialId: tutorial.id }); }}
      aria-label={`Help: ${tutorial.title}`}
      title={tutorial.title}
      className={cn("inline-grid size-7 shrink-0 place-items-center rounded-full text-text-secondary hover:bg-selected hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring", className)}
    >
      <CircleHelp aria-hidden="true" className="size-4" strokeWidth={1.6} />
    </button>
  );
}
