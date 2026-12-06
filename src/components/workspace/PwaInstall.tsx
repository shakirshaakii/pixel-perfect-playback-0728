import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Download, Share } from "lucide-react";
import { toast } from "sonner";
import { Btn, Modal } from "./kit";
import { dismissalUntil, installDismissed, isIosSafari } from "@/lib/pwa-policy";
import { installPreferences } from "@/lib/repos/install-preferences";
import { registerAppWorker } from "@/lib/pwa-registration";

interface InstallEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}
const InstallContext = createContext({ visible: false, busy: false, install: () => {} });

export function PwaProvider({ children }: { children: ReactNode }) {
  const [prompt, setPrompt] = useState<InstallEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [ios, setIos] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [guide, setGuide] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const mode = window.matchMedia("(display-mode: standalone)");
    const sync = () => setInstalled(mode.matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone));
    sync();
    setIos(isIosSafari(navigator.userAgent, navigator.maxTouchPoints));
    setDismissed(installDismissed(installPreferences.read(), Date.now()));
    const onPrompt = (event: Event) => { event.preventDefault(); setPrompt(event as InstallEvent); };
    const onInstalled = () => { setInstalled(true); setPrompt(null); setGuide(false); installPreferences.write(0); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    mode.addEventListener("change", sync);
    void registerAppWorker((refresh) => toast("New version available.", { id: "pwa-update", duration: Infinity, action: { label: "Refresh", onClick: refresh } })).catch(() => { /* Installation remains available without cache support. */ });
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
      mode.removeEventListener("change", sync);
    };
  }, []);
  const visible = !installed && !dismissed && Boolean(prompt || ios);
  const install = async () => {
    if (!visible || busy) return;
    if (!prompt) { setGuide(true); return; }
    setBusy(true);
    try {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      setPrompt(null);
      if (choice.outcome === "dismissed") { installPreferences.write(dismissalUntil(Date.now())); setDismissed(true); }
      else setInstalled(true);
    } catch { toast.error("Installation couldn’t open. Try again."); }
    finally { setBusy(false); }
  };
  return <InstallContext.Provider value={{ visible, busy, install: () => void install() }}>
    {children}
    <Modal open={guide && !installed} onOpenChange={setGuide} title="Install Dreamshooter" description="Tap Share, then Add to Home Screen." footer={<Btn variant="secondary" onClick={() => setGuide(false)}>Done</Btn>}>
      <Share aria-hidden="true" className="size-6 text-accent-text" />
    </Modal>
  </InstallContext.Provider>;
}

export function InstallButton({ settings = false }: { settings?: boolean }) {
  const { visible, busy, install } = useContext(InstallContext);
  if (!visible) return null;
  if (settings) return <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-3">
    <div><p className="text-sm text-foreground">Install Dreamshooter</p><p className="mt-0.5 text-xs text-text-secondary">Your photography workspace, one tap away.</p></div>
    <Btn variant="secondary" size="sm" disabled={busy} onClick={install}><Download aria-hidden="true" />Install</Btn>
  </div>;
  return <Btn variant="ghost" size="icon" title="Install Dreamshooter" aria-label="Install Dreamshooter" disabled={busy} onClick={install}><Download aria-hidden="true" /></Btn>;
}