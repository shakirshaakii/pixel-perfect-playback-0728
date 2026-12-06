import { createContext, useContext, type ReactNode } from "react";

import { studioProfile, type StudioIdentity } from "@/lib/album-model";
import { projectStudio } from "@/lib/studio-identity";
import type { Project } from "@/lib/workspace-model";

const StudioIdentityContext = createContext<StudioIdentity>(studioProfile);

/** The studio's name, initials and contact details as albums and experiences show them. */
export function StudioIdentityProvider({ value, children }: { value: StudioIdentity; children: ReactNode }) {
  return <StudioIdentityContext.Provider value={value}>{children}</StudioIdentityContext.Provider>;
}

export function useStudio(): StudioIdentity {
  return useContext(StudioIdentityContext);
}

/**
 * The latest saved My Studio Profile, plus what a given project's drafts show
 * (its own snapshot when it has one). Products prefill from this.
 */
export function useStudioIdentity() {
  const live = useStudio();
  return { live, forProject: (project: Pick<Project, "studio">) => projectStudio(project, live) };
}
