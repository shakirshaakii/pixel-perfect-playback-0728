import { createFileRoute } from "@tanstack/react-router";

import { SettingUp } from "@/components/business/frame/SettingUp";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/business/money")({
  head: () => pageHead("Money · Business", "Invoices, payments, expenses and what each client still owes."),
  component: () => <SettingUp title="Money" line="Invoices, payments, expenses and what each client still owes." />,
});
