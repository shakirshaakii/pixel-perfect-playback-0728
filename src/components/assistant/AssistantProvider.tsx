/**
 * Dreamshooter Assistant: one provider in __root owns the panel, the launcher, tutorial progress
 * and the guided tour, so the header Help icon, inline "?" icons and the Tutorials page all open
 * the same panel.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";

import { useWorkspace } from "@/components/workspace/WorkspaceStore";
import { TOURS } from "@/lib/assistant/tours";
import type { AssistantAnswer } from "@/lib/assistant/assistant";
import { assistantProgress } from "@/lib/repos/assistant-progress";

import { AssistantLauncher } from "./AssistantLauncher";
import { AssistantPanel } from "./AssistantPanel";
import { GuidedTour } from "./GuidedTour";

export type AssistantTab = "ask" | "tutorials" | "contact";
export type ChatMessage = { id: string; role: "user" | "assistant"; text: string; answer?: AssistantAnswer; feedback?: "yes" | "no" };

type AssistantApi = {
  open: boolean;
  tab: AssistantTab;
  tutorialId: string | null;
  setTab: (tab: AssistantTab) => void;
  setTutorialId: (id: string | null) => void;
  openAssistant: (opts?: { tab?: AssistantTab; tutorialId?: string | null }) => void;
  close: () => void;
  watched: Set<string>;
  markWatched: (id: string) => void;
  startTour: (tourId: string, tutorialId?: string) => void;
  messages: ChatMessage[];
  setMessages: (fn: (m: ChatMessage[]) => ChatMessage[]) => void;
};

const Ctx = createContext<AssistantApi | null>(null);

/** Null outside the provider (standalone guest pages); callers fall back to plain links. */
export function useAssistant(): AssistantApi | null {
  return useContext(Ctx);
}

export function AssistantProvider({ children }: { children: ReactNode }) {
  const { profile } = useWorkspace();
  const user = profile.email || profile.name;
  const navigate = useNavigate();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<AssistantTab>("ask");
  const [tutorialId, setTutorialId] = useState<string | null>(null);
  const [watched, setWatched] = useState<Set<string>>(() => new Set());
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [tour, setTour] = useState<{ id: string; tutorialId: string | null } | null>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  useEffect(() => setWatched(assistantProgress.watched(user)), [user]);

  const openAssistant = useCallback((opts?: { tab?: AssistantTab; tutorialId?: string | null }) => {
    if (document.activeElement instanceof HTMLElement) returnFocus.current = document.activeElement;
    setTab(opts?.tab ?? (opts?.tutorialId ? "tutorials" : "ask"));
    if (opts && "tutorialId" in opts) setTutorialId(opts.tutorialId ?? null);
    setOpen(true);
  }, []);
  const close = useCallback(() => {
    setOpen(false);
    returnFocus.current?.focus?.();
  }, []);
  const markWatched = useCallback((id: string) => setWatched(assistantProgress.setWatched(user, id, true)), [user]);
  const startTour = useCallback((tourId: string, tid?: string) => {
    const t = TOURS[tourId];
    if (!t) return;
    setOpen(false);
    if (!path.startsWith(t.path)) void navigate({ to: t.path });
    setTour({ id: tourId, tutorialId: tid ?? null });
  }, [navigate, path]);

  const api = useMemo<AssistantApi>(() => ({ open, tab, tutorialId, setTab, setTutorialId, openAssistant, close, watched, markWatched, startTour, messages, setMessages }), [open, tab, tutorialId, openAssistant, close, watched, markWatched, startTour, messages]);

  return (
    <Ctx.Provider value={api}>
      {children}
      <AssistantLauncher user={user} hidden={tour !== null} />
      {open ? <AssistantPanel /> : null}
      {tour ? (
        <GuidedTour
          key={tour.id}
          tour={TOURS[tour.id]!}
          onExit={(completed) => {
            if (completed && tour.tutorialId) markWatched(tour.tutorialId);
            setTour(null);
          }}
        />
      ) : null}
    </Ctx.Provider>
  );
}
