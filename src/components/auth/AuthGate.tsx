/**
 * Cloud mode only: shows the sign-in screen until there is a session, then the app.
 * Demo mode (backend-choice.ts) skips it. Legal pages stay public.
 */
import { useRouterState } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";

import { supabase } from "@/integrations/supabase/client";
import { readBackendChoice } from "@/lib/repos/backend-choice";

import { SignInScreen } from "./SignInScreen";

export function AuthGate({ children }: { children: ReactNode }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [state, setState] = useState<"checking" | "out" | "in" | "demo">("checking");

  useEffect(() => {
    if (readBackendChoice() === "demo") return setState("demo");
    let current: "out" | "in" | undefined;
    void supabase.auth.getUser().then(({ data }) => {
      current = data.user ? "in" : "out";
      setState(current);
    });
    const { data } = supabase.auth.onAuthStateChange((event) => {
      // Repositories cache the studio, so a different account starts from a fresh page.
      if ((event === "SIGNED_IN" && current === "out") || event === "SIGNED_OUT") window.location.assign("/");
    });
    return () => data.subscription.unsubscribe();
  }, []);

  if (path.startsWith("/legal") || state === "in" || state === "demo") return <>{children}</>;
  if (state === "out") return <SignInScreen />;
  return <div aria-busy="true" className="min-h-screen bg-background" />;
}
