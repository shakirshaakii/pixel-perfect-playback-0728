import { createContext, useContext, type ReactNode } from "react";

import { studioProfile, type StudioIdentity } from "@/lib/album-model";

const StudioIdentityContext = createContext<StudioIdentity>(studioProfile);

/** The studio's name, initials and contact details as albums and experiences show them. */
export function StudioIdentityProvider({ value, children }: { value: StudioIdentity; children: ReactNode }) {
  return <StudioIdentityContext.Provider value={value}>{children}</StudioIdentityContext.Provider>;
}

export function useStudio(): StudioIdentity {
  return useContext(StudioIdentityContext);
}
