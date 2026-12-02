import { createContext, useContext } from "react";

/** Editor-only UI state shared between the options column and the preview (not part of the album, so not in Undo). */
export type EditorUi = { focalMode: boolean; setFocalMode: (value: boolean) => void };

export const EditorUiContext = createContext<EditorUi>({ focalMode: false, setFocalMode: () => {} });

export function useEditorUi(): EditorUi {
  return useContext(EditorUiContext);
}
