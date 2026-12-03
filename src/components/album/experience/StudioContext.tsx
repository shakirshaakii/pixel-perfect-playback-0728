import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";

import type { ExperienceConfig, StudioContext as Ctx, StudioPhoto } from "@/lib/experience-model";
import type { StudioSound } from "./sound";

type Value = {
  config: ExperienceConfig;
  photos: StudioPhoto[];
  ctx: Ctx;
  /** Every change goes through set so Undo/Redo covers it; the same key within 800ms is one step. */
  set: (recipe: (c: ExperienceConfig) => ExperienceConfig, key?: string) => void;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  /** Temporary look shown in the main preview while hovering a thumbnail. */
  setHover: (recipe: ((c: ExperienceConfig) => ExperienceConfig) | null) => void;
  goStep: (step: number) => void;
  jump: (seconds: number) => void;
  sound: StudioSound;
  notify: (message: string) => void;
};

const Context = createContext<Value | null>(null);

export function useStudio(): Value {
  const value = useContext(Context);
  if (!value) throw new Error("useStudio needs StudioProvider");
  return value;
}

export function useStudioHistory(config: ExperienceConfig, onChange: (next: ExperienceConfig) => void) {
  const [history, setHistory] = useState<{ past: ExperienceConfig[]; future: ExperienceConfig[] }>({ past: [], future: [] });
  const ref = useRef(config);
  ref.current = config;
  const last = useRef({ key: "", at: 0 });
  const set = useCallback((recipe: (c: ExperienceConfig) => ExperienceConfig, key?: string) => {
    const prev = ref.current;
    const next = recipe(prev);
    if (next === prev) return;
    const now = Date.now();
    const merge = Boolean(key) && last.current.key === key && now - last.current.at < 800;
    last.current = { key: key ?? "", at: now };
    ref.current = next;
    if (!merge) setHistory((h) => ({ past: [...h.past, prev].slice(-50), future: [] }));
    onChange(next);
  }, [onChange]);
  const undo = useCallback(() => setHistory((h) => {
    const prev = h.past[h.past.length - 1];
    if (!prev) return h;
    const cur = ref.current;
    ref.current = prev;
    onChange(prev);
    return { past: h.past.slice(0, -1), future: [cur, ...h.future] };
  }), [onChange]);
  const redo = useCallback(() => setHistory((h) => {
    const next = h.future[0];
    if (!next) return h;
    const cur = ref.current;
    ref.current = next;
    onChange(next);
    return { past: [...h.past, cur], future: h.future.slice(1) };
  }), [onChange]);
  return { set, undo, redo, canUndo: history.past.length > 0, canRedo: history.future.length > 0 };
}

export function StudioProvider({ value, children }: { value: Value; children: ReactNode }) {
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
