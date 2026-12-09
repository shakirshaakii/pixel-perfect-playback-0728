/** Settings → Business: tax (optional), invoice prefix, UPI, financial year, attention rules, terms, sample data. */
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";

import { useBusiness } from "@/components/business/BusinessStore";
import { Switch } from "@/components/ui/switch";
import { Btn, Field, inputStyles, textareaStyles } from "@/components/workspace/kit";
import { useWorkspace } from "@/components/workspace/WorkspaceStore";
import { isGstin, type BusinessSettings } from "@/lib/business/crm";
import { financialYear } from "@/lib/business/format";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

type Draft = Omit<BusinessSettings, "defaultTaxRateBp" | "enquiryUnansweredHours" | "proposalNoResponseDays" | "customSources"> & { taxRate: string; hours: string; days: string; sources: string };

const toDraft = (s: BusinessSettings): Draft => ({ ...s, taxRate: s.defaultTaxRateBp === null ? "" : String(s.defaultTaxRateBp / 100), hours: String(s.enquiryUnansweredHours), days: String(s.proposalNoResponseDays), sources: s.customSources.join(", ") });

export function BusinessSettingsSection() {
  const biz = useBusiness();
  const ws = useWorkspace();
  const [draft, setDraft] = useState<Draft>(() => toDraft(biz.settings));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");
  const [sampleBusy, setSampleBusy] = useState(false);

  useEffect(() => setDraft(toDraft(biz.settings)), [biz.settings]);

  if (biz.status === "ready" && !biz.canManage) {
    return <p className="text-sm text-text-secondary">Only the studio owner and managers can change business settings.</p>;
  }

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => { setDraft((d) => ({ ...d, [key]: value })); setState("idle"); };
  const fy = financialYear(biz.today, draft.financialYearStartMonth);

  const save = async () => {
    const e: Record<string, string> = {};
    const rate = draft.taxRate.trim() === "" ? null : Number(draft.taxRate);
    if (rate !== null && (!Number.isFinite(rate) || rate < 0 || rate > 100)) e["taxRate"] = "Enter a percentage between 0 and 100, or leave it empty.";
    if (draft.gstRegistered && draft.gstin.trim() && !isGstin(draft.gstin)) e["gstin"] = "A GSTIN has 15 characters, like 32ABCDE1234F1Z5.";
    const hours = Number(draft.hours), days = Number(draft.days);
    if (!Number.isInteger(hours) || hours < 1) e["hours"] = "Whole hours, 1 or more.";
    if (!Number.isInteger(days) || days < 1) e["days"] = "Whole days, 1 or more.";
    setErrors(e);
    if (Object.keys(e).length) return;
    const next: BusinessSettings = {
      gstRegistered: draft.gstRegistered, gstin: draft.gstin.trim().toUpperCase(), taxLabel: draft.taxLabel.trim() || "Tax",
      defaultTaxRateBp: rate === null ? null : Math.round(rate * 100), financialYearStartMonth: draft.financialYearStartMonth,
      invoicePrefix: draft.invoicePrefix.trim(), upiId: draft.upiId.trim(), bankDetails: draft.bankDetails.trim(),
      enquiryUnansweredHours: hours, proposalNoResponseDays: days, defaultTerms: draft.defaultTerms.trim(),
      customSources: draft.sources.split(",").map((s) => s.trim()).filter(Boolean),
    };
    setState("saving");
    try {
      await biz.saveSettings(next);
      setState("saved");
    } catch {
      setState("idle");
      toast.error("Settings couldn’t be saved. Please try again.");
    }
  };

  const sample = async (add: boolean) => {
    setSampleBusy(true);
    try {
      if (add) await biz.addSampleData();
      else await biz.removeSampleData();
      toast.success(add ? "Sample clients and enquiries added" : "Sample data removed");
    } catch {
      toast.error("That didn’t finish. Please try again.");
    } finally {
      setSampleBusy(false);
    }
  };

  const err = (k: string) => (errors[k] ? <span role="alert" className="mt-1 block text-[11px] text-destructive">{errors[k]}</span> : null);

  return (
    <div className="space-y-8">
      <div>
        <h3 className="text-sm font-semibold text-foreground">Studio details</h3>
        <p className="mt-1 text-sm text-text-secondary">{ws.profile.name ? <>Proposals and invoices use <span className="text-foreground">{ws.profile.name}</span> and the logo and contact details from your studio profile.</> : "Add your studio name, logo and contact details once; proposals and invoices will use them."} <Link to="/studio" className="underline underline-offset-2 hover:text-foreground">Edit studio profile</Link></p>
      </div>

      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-foreground">Tax</h3>
        <label className="flex min-h-11 items-center justify-between gap-4">
          <span className="text-sm text-foreground">GST registered</span>
          <Switch checked={draft.gstRegistered} onCheckedChange={(v) => set("gstRegistered", v)} aria-label="GST registered" />
        </label>
        {draft.gstRegistered ? (
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="GSTIN"><input className={inputStyles} value={draft.gstin} onChange={(e) => set("gstin", e.target.value)} autoCapitalize="characters" />{err("gstin")}</Field>
            <Field label="Tax label"><input className={inputStyles} value={draft.taxLabel} onChange={(e) => set("taxLabel", e.target.value)} /></Field>
            <Field label="Default tax rate (%)" hint="Optional. Leave empty to add tax yourself."><input className={inputStyles} inputMode="decimal" value={draft.taxRate} onChange={(e) => set("taxRate", e.target.value)} />{err("taxRate")}</Field>
          </div>
        ) : null}
        <p className="text-xs text-text-secondary">Check tax details with your accountant.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <h3 className="text-sm font-semibold text-foreground sm:col-span-2">Invoices and payments</h3>
        <Field label="Invoice number prefix" hint="For example DS — numbers are added later, per financial year."><input className={inputStyles} value={draft.invoicePrefix} onChange={(e) => set("invoicePrefix", e.target.value)} /></Field>
        <Field label="UPI ID" hint="Shown on invoices so clients can pay with any UPI app."><input className={inputStyles} value={draft.upiId} onChange={(e) => set("upiId", e.target.value)} placeholder="studio@okbank" /></Field>
        <Field label="Financial year starts in" hint={`Current financial year: ${fy.label}`}>
          <select className={inputStyles} value={draft.financialYearStartMonth} onChange={(e) => set("financialYearStartMonth", Number(e.target.value))}>
            {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </select>
        </Field>
        <div className="sm:col-span-2"><Field label="Bank details for invoices"><textarea className={textareaStyles} value={draft.bankDetails} onChange={(e) => set("bankDetails", e.target.value)} placeholder="Account name, number, IFSC" /></Field></div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <h3 className="text-sm font-semibold text-foreground sm:col-span-2">Needs attention</h3>
        <Field label="New enquiry unanswered after (hours)"><input className={inputStyles} inputMode="numeric" value={draft.hours} onChange={(e) => set("hours", e.target.value)} />{err("hours")}</Field>
        <Field label="Proposal without a reply after (days)"><input className={inputStyles} inputMode="numeric" value={draft.days} onChange={(e) => set("days", e.target.value)} />{err("days")}</Field>
      </div>

      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-foreground">Enquiries</h3>
        <Field label="Your own enquiry sources" hint="Comma separated, for example Wedding fair, Vendor referral."><input className={inputStyles} value={draft.sources} onChange={(e) => set("sources", e.target.value)} /></Field>
        <Field label="Default terms and conditions"><textarea className={textareaStyles} rows={5} value={draft.defaultTerms} onChange={(e) => set("defaultTerms", e.target.value)} /></Field>
      </div>

      <div className="flex items-center gap-3">
        <Btn disabled={state === "saving"} onClick={() => void save()}>{state === "saving" ? "Saving…" : "Save business settings"}</Btn>
        <span aria-live="polite" className="text-xs text-text-secondary">{state === "saved" ? "Saved" : ""}</span>
      </div>

      <div className="border-t border-border pt-6">
        <h3 className="text-sm font-semibold text-foreground">Sample data</h3>
        <p className="mt-1 text-sm text-text-secondary">Add three sample couples with enquiries and follow-ups to try Business. They’re tagged “Sample” and removed in one click; your own records are never touched.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Btn variant="secondary" disabled={sampleBusy} onClick={() => void sample(true)}>Add sample data</Btn>
          {biz.hasSampleData ? <Btn variant="secondary" disabled={sampleBusy} onClick={() => void sample(false)}>Remove sample data</Btn> : null}
        </div>
      </div>
    </div>
  );
}
