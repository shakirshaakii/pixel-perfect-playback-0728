import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import { switchBackend } from "@/lib/repos/backend-choice";

const GOOGLE_G = (
  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
);

export function SignInScreen() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "error" | "info"; text: string } | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    const result = mode === "in"
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } });
    setBusy(false);
    if (result.error) return setMessage({ tone: "error", text: result.error.message });
    if (mode === "up" && !result.data.session) setMessage({ tone: "info", text: "Check your email to confirm your account, then sign in." });
  }

  async function google() {
    setMessage(null);
    const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
    if (result.error) setMessage({ tone: "error", text: "Google sign-in didn’t finish. Please try again." });
  }

  const field = "h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring";
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-sm">
        <h1 className="font-serif text-3xl text-foreground">Dreamshooter</h1>
        <p className="mt-1 text-sm text-text-secondary">{mode === "in" ? "Sign in to your studio." : "Create your studio account."}</p>
        <Button type="button" variant="outline" onClick={() => void google()} className="mt-6 h-11 w-full gap-2.5 rounded-xl border-[#747775] bg-white text-[#1F1F1F] hover:bg-white">
          {GOOGLE_G}
          Continue with Google
        </Button>
        <div className="my-5 flex items-center gap-3 text-xs text-text-muted"><span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" /></div>
        <form onSubmit={(e) => void submit(e)} className="grid gap-3">
          <label className="grid gap-1.5 text-sm text-foreground">Email<input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} /></label>
          <label className="grid gap-1.5 text-sm text-foreground">Password<input type="password" required minLength={8} autoComplete={mode === "in" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} className={field} /></label>
          {message && <p role={message.tone === "error" ? "alert" : "status"} className={message.tone === "error" ? "text-sm text-destructive" : "text-sm text-text-secondary"}>{message.text}</p>}
          <Button type="submit" disabled={busy} className="h-11 rounded-xl">{busy ? "Please wait…" : mode === "in" ? "Sign in" : "Create account"}</Button>
        </form>
        <button type="button" onClick={() => { setMode(mode === "in" ? "up" : "in"); setMessage(null); }} className="mt-4 text-sm text-accent-text underline-offset-4 hover:underline">
          {mode === "in" ? "New here? Create an account" : "Already have an account? Sign in"}
        </button>
        <p className="mt-8 border-t border-border pt-4 text-xs text-text-muted">
          Just testing? <button type="button" onClick={() => switchBackend("demo")} className="text-text-secondary underline underline-offset-4 hover:text-foreground">Use Demo mode</button> — sample data saved in this browser only.
        </p>
      </div>
    </main>
  );
}
