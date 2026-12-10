import { createFileRoute } from "@tanstack/react-router";

import { SettingUp } from "@/components/business/frame/SettingUp";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/business/team")({
  head: () => pageHead("Team · Business", "Your photographers, editors and outsourced crew, with assignments and pay."),
  component: () => <SettingUp title="Team" line="Your photographers, editors and outsourced crew, with assignments and pay." />,
});
