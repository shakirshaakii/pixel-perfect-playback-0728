/** Bottom-right Assistant button. Hidden on full-screen previews, during tours and while any modal or sheet is open (popovers don't count). */
import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { MessageCircle, Sparkle } from "lucide-react";

import { cn } from "@/lib/utils";
import { assistantProgress } from "@/lib/repos/assistant-progress";

import { useAssistant } from "./AssistantProvider";

/** Full-screen previews and the scanner camera keep the whole screen. */
export function launcherHiddenOn(path: string): boolean {
  return /\/preview\/?$/.test(path) || path.startsWith("/scanner") || path.startsWith("/rsvp-demo/");
}

function useOtherDialogOpen(): boolean {
  const [openDialog, setOpenDialog] = useState(false);
  useEffect(() => {
    let frame = 0;
    const check = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const found = Array.from(document.querySelectorAll<HTMLElement>('[role="dialog"], [role="alertdialog"]')).some(
          (el) => !el.closest("[data-assistant]") && !el.closest("[data-radix-popper-content-wrapper]") && el.getAttribute("data-state") !== "closed" && el.getClientRects().length > 0,
        );
        setOpenDialog(found);
      });
    };
    const mo = new MutationObserver(check);
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-state", "role"] });
    check();
    return () => { mo.disconnect(); cancelAnimationFrame(frame); };
  }, []);
  return openDialog;
}

/** Height the upload tray takes from the bottom of the screen, so the launcher sits above it. */
function useTrayClearance(): number {
  const [clear, setClear] = useState(0);
  useEffect(() => {
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const tray = document.querySelector<HTMLElement>("[data-upload-tray]");
        const r = tray?.getBoundingClientRect();
        setClear(r && r.height > 0 ? Math.max(0, window.innerHeight - r.top) : 0);
      });
    };
    const mo = new MutationObserver(measure);
    mo.observe(document.body, { childList: true, subtree: true });
    const ro = new ResizeObserver(measure);
    const watch = () => { const t = document.querySelector("[data-upload-tray]"); if (t) ro.observe(t); };
    watch();
    const mo2 = new MutationObserver(watch);
    mo2.observe(document.body, { childList: true });
    window.addEventListener("resize", measure);
    measure();
    return () => { mo.disconnect(); mo2.disconnect(); ro.disconnect(); window.removeEventListener("resize", measure); cancelAnimationFrame(frame); };
  }, []);
  return clear;
}

export function AssistantLauncher({ user, hidden }: { user: string; hidden: boolean }) {
  const assistant = useAssistant();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const dialogOpen = useOtherDialogOpen();
  const trayClear = useTrayClearance();
  const [showLabel, setShowLabel] = useState(false);

  useEffect(() => {
    if (assistantProgress.countVisit(user) > 3) return;
    setShowLabel(true);
    const t = setTimeout(() => setShowLabel(false), 6000);
    return () => clearTimeout(t);
  }, [user]);

  if (!assistant || hidden || dialogOpen || launcherHiddenOn(path)) return null;
  const { open, openAssistant, close } = assistant;
  return (
    <div data-assistant className="fixed bottom-20 right-4 z-[60] flex items-center gap-2 sm:bottom-6 sm:right-6 print:hidden" style={trayClear ? { bottom: trayClear + 12 } : undefined}>
      {showLabel && !open ? (
        <span aria-hidden="true" className="rounded-full border border-border bg-panel px-3 py-1.5 text-[13px] font-medium text-foreground shadow-sm">Help</span>
      ) : null}
      <button
        type="button"
        onClick={() => (open ? close() : openAssistant({ tab: "ask" }))}
        aria-label={open ? "Close Dreamshooter Assistant" : "Open Dreamshooter Assistant"}
        aria-expanded={open}
        className={cn(
          "relative grid size-14 place-items-center rounded-full bg-foreground text-primary shadow-[0_10px_30px_rgba(43,38,34,0.22)] ring-1 ring-primary/70 ring-offset-2 ring-offset-background transition-transform duration-200 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:hover:scale-100",
          "dark:bg-primary dark:text-primary-foreground dark:shadow-none",
        )}
      >
        <MessageCircle aria-hidden="true" className="size-6" strokeWidth={1.6} />
        <Sparkle aria-hidden="true" className="absolute right-[15px] top-[14px] size-2.5 fill-current" strokeWidth={1.5} />
      </button>
    </div>
  );
}
