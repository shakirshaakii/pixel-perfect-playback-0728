/**
 * Invitation editor state. One history (50 steps) covers both this invitation and the
 * shared wedding details it edits, so Undo/Redo works the same for every tool.
 * Every change is written straight back to the workspace store (autosave).
 */
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";

import { useWorkspace } from "@/components/workspace/WorkspaceStore";
import { templateById, type TemplateMeta, type ToolId } from "@/lib/invitation/catalogue";
import type { Invitation } from "@/lib/invitation/model";
import { changeWeddingDate, type Project, type WeddingDetails } from "@/lib/workspace-model";

import type { SelectTarget } from "../render/common";

export type Shared = { partner1: string; partner2: string; date: string; details: WeddingDetails };
type Snapshot = { inv: Invitation; shared: Shared };

const LIMIT = 50;
const COALESCE_MS = 900;

type Editor = {
  inv: Invitation;
  shared: Shared;
  template: TemplateMeta;
  project: Project;
  setInv: (change: (inv: Invitation) => Invitation, key?: string) => void;
  setShared: (change: (shared: Shared) => Shared, key?: string) => void;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  tool: ToolId;
  setTool: (tool: ToolId) => void;
  selected: SelectTarget | null;
  select: (target: SelectTarget | null) => void;
};

const Ctx = createContext<Editor | null>(null);

export function useEditor(): Editor {
  const value = useContext(Ctx);
  if (!value) throw new Error("useEditor must be used inside EditorProvider");
  return value;
}

export function sharedFromProject(p: Project): Shared {
  return { partner1: p.partner1, partner2: p.partner2, date: p.date, details: p.details };
}

export function EditorProvider({ project, invitation, fallbackTemplate, initialTool, children }: { project: Project; invitation: Invitation; fallbackTemplate: TemplateMeta; initialTool: ToolId; children: ReactNode }) {
  const { saveInvitation, updateProject } = useWorkspace();
  const [state, setState] = useState<Snapshot>(() => ({ inv: invitation, shared: sharedFromProject(project) }));
  const past = useRef<Snapshot[]>([]);
  const future = useRef<Snapshot[]>([]);
  const lastKey = useRef<{ key: string; at: number } | null>(null);
  const [tool, setTool] = useState<ToolId>(initialTool);
  const [selected, select] = useState<SelectTarget | null>(null);

  const persist = useCallback(
    (prev: Snapshot, next: Snapshot) => {
      if (prev.inv !== next.inv) saveInvitation(next.inv);
      if (prev.shared !== next.shared) {
        updateProject(project.id, (p) => {
          const dated = next.shared.date !== p.date ? changeWeddingDate(p, next.shared.date, Date.now()) : p;
          return { ...dated, partner1: next.shared.partner1, partner2: next.shared.partner2, details: next.shared.details };
        });
      }
    },
    [project.id, saveInvitation, updateProject],
  );

  const stateRef = useRef(state);
  const apply = useCallback((next: Snapshot) => {
    stateRef.current = next;
    setState(next);
  }, []);

  const commit = useCallback(
    (make: (s: Snapshot) => Snapshot, key?: string) => {
      const prev = stateRef.current;
      const next = make(prev);
      if (next.inv === prev.inv && next.shared === prev.shared) return;
      const now = Date.now();
      const merge = key !== undefined && lastKey.current?.key === key && now - lastKey.current.at < COALESCE_MS;
      if (!merge) past.current = [...past.current, prev].slice(-LIMIT);
      future.current = [];
      lastKey.current = key ? { key, at: now } : null;
      persist(prev, next);
      apply(next);
    },
    [persist, apply],
  );

  const undo = useCallback(() => {
    const current = stateRef.current;
    const prev = past.current[past.current.length - 1];
    if (!prev) return;
    past.current = past.current.slice(0, -1);
    future.current = [current, ...future.current];
    lastKey.current = null;
    persist(current, prev);
    apply(prev);
  }, [persist, apply]);

  const redo = useCallback(() => {
    const current = stateRef.current;
    const next = future.current[0];
    if (!next) return;
    future.current = future.current.slice(1);
    past.current = [...past.current, current].slice(-LIMIT);
    lastKey.current = null;
    persist(current, next);
    apply(next);
  }, [persist, apply]);

  const template = templateById(state.inv.templateId) ?? fallbackTemplate;

  const value: Editor = {
    inv: state.inv,
    shared: state.shared,
    template,
    project,
    setInv: (change, key) => commit((s) => ({ ...s, inv: change(s.inv) }), key),
    setShared: (change, key) => commit((s) => ({ ...s, shared: change(s.shared) }), key),
    undo,
    redo,
    canUndo: past.current.length > 0,
    canRedo: future.current.length > 0,
    tool,
    setTool,
    selected,
    select,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
