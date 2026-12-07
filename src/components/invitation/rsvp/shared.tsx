import { cloneElement, isValidElement, useCallback, useEffect, useId, useState, type ReactNode } from "react";
import { Copy, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { rsvpDemoRepo } from "@/lib/repos/demo/rsvp";
export const inputClass = "min-h-11 w-full min-w-0 rounded-md border border-border bg-panel px-3 py-2 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring";
export function Field({ label, children }: { label: string; children: ReactNode }) { const id = useId(); return <div className="grid min-w-0 gap-1.5 text-sm text-text-secondary"><label htmlFor={id}>{label}</label>{isValidElement<{ id?: string; "aria-label"?: string }>(children) ? cloneElement(children, { id, "aria-label": label }) : children}</div>; }
export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) { return <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm"><input className="size-4 accent-primary" type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} />{label}</label>; }
export function DemoNote() { return <p className="border-b border-border bg-selected px-4 py-3 text-center text-xs leading-5 text-text-secondary"><strong className="font-medium text-foreground">Demo · this browser only.</strong> Not a published invitation. Links and responses do not work on another device.</p>; }
export function ErrorNotice({ error, retry }: { error: string; retry?: () => void }) { return <div role="alert" className="border border-border bg-panel p-4 text-sm text-status-failed"><p>{error}</p>{retry ? <Button variant="outline" className="mt-3" onClick={retry}><RefreshCw />Retry</Button> : null}</div>; }
export function CopyButton({ value, label = "Copy link" }: { value: string; label?: string }) { return <Button variant="outline" className="max-w-full whitespace-normal" onClick={() => void navigator.clipboard.writeText(value).then(() => toast.success("Copied"), () => toast.error("Copy was unavailable. Select the link and copy it manually."))}><Copy />{label}</Button>; }
export function demoLink(id: string, kind: "guest" | "couple", tokenKind?: "guest" | "edit" | "access", token?: string) { return `${window.location.origin}/rsvp-demo/${encodeURIComponent(id)}/${kind}${tokenKind && token ? `#${tokenKind}=${token}` : ""}`; }
export function useDemoLoad<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null), [error, setError] = useState(""), [busy, setBusy] = useState(true);
  const refresh = useCallback(async () => { setBusy(true); setError(""); try { setData(await load()); } catch (e) { setData(null); setError(e instanceof Error ? e.message : "This demo could not be loaded."); } finally { setBusy(false); } }, [load]);
  useEffect(() => { void refresh(); }, [refresh]);
  return { data, error, busy, refresh };
}
export function Loading() { return <div role="status" className="mx-auto max-w-lg animate-pulse space-y-4 p-6 motion-reduce:animate-none"><p className="text-sm text-text-secondary">Loading RSVP…</p><div className="h-20 rounded-md bg-selected" /><div className="h-40 rounded-md bg-selected" /></div>; }
export async function runAction(action: () => Promise<unknown>, refresh?: () => Promise<unknown>) { try { await action(); await refresh?.(); } catch (e) { toast.error(e instanceof Error ? e.message : "This change could not be saved."); } }
export function readLinkToken(kind: string) { const token = new URLSearchParams(window.location.hash.slice(1)).get(kind); return token ?? undefined; }
export function useSandbox(id: string) { const load = useCallback(() => rsvpDemoRepo.load(id), [id]); return useDemoLoad(load); }