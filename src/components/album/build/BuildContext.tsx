import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

import { eventList, type AlbumDraft } from "@/lib/album-model";
import {
  coupleNames,
  pushHistory,
  redoHistory,
  undoHistory,
  type BuildState,
  type History,
} from "@/lib/build-model";

export type Toast = { id: number; message: string; undoable: boolean };

type BuildContextValue = {
  state: BuildState;
  draft: AlbumDraft;
  names: [string, string];
  events: string[];
  /** Applies a change and records it for Undo. Same key within 800ms (e.g. typing, sliders) is one step. */
  set: (recipe: (state: BuildState) => BuildState, key?: string) => void;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  savedAt: number | null;
  toast: Toast | null;
  notify: (message: string, undoable?: boolean) => void;
  dismissToast: () => void;
};

const BuildContext = createContext<BuildContextValue | null>(null);

export function BuildProvider({
  state,
  draft,
  onChange,
  children,
}: {
  state: BuildState;
  draft: AlbumDraft;
  onChange: (next: BuildState) => void;
  children: ReactNode;
}) {
  const [history, setHistory] = useState<History<BuildState>>({ past: [], future: [] });
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const last = useRef({ key: "", at: 0 });
  const stateRef = useRef(state);
  stateRef.current = state;

  const set = useCallback(
    (recipe: (current: BuildState) => BuildState, key?: string) => {
      const previous = stateRef.current;
      const next = recipe(previous);
      if (next === previous) return;
      const now = Date.now();
      const coalesce = Boolean(key) && last.current.key === key && now - last.current.at < 800;
      last.current = { key: key ?? "", at: now };
      stateRef.current = next;
      setHistory((current) => pushHistory(current, previous, coalesce));
      onChange(next);
      setSavedAt(now);
    },
    [onChange],
  );

  const undo = useCallback(() => {
    const result = undoHistory(history, stateRef.current);
    if (!result) return;
    last.current = { key: "", at: 0 };
    stateRef.current = result.value;
    setHistory(result.history);
    onChange(result.value);
    setSavedAt(Date.now());
    setToast(null);
  }, [history, onChange]);

  const redo = useCallback(() => {
    const result = redoHistory(history, stateRef.current);
    if (!result) return;
    stateRef.current = result.value;
    setHistory(result.history);
    onChange(result.value);
    setSavedAt(Date.now());
  }, [history, onChange]);

  const notify = useCallback((message: string, undoable = true) => {
    setToast({ id: Date.now(), message, undoable });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "z") return;
      event.preventDefault();
      if (event.shiftKey) redo();
      else undo();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  return (
    <BuildContext.Provider
      value={{
        state,
        draft,
        names: coupleNames(draft.title),
        events: eventList(draft),
        set,
        undo,
        redo,
        canUndo: history.past.length > 0,
        canRedo: history.future.length > 0,
        savedAt,
        toast,
        notify,
        dismissToast: () => setToast(null),
      }}
    >
      {children}
    </BuildContext.Provider>
  );
}

export function useBuild(): BuildContextValue {
  const value = useContext(BuildContext);
  if (!value) throw new Error("useBuild must be used inside BuildProvider");
  return value;
}
