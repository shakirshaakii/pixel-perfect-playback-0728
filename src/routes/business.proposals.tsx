import { createFileRoute } from "@tanstack/react-router";

import { SettingUp } from "@/components/business/frame/SettingUp";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/business/proposals")({
  head: () => pageHead("Proposals & Packages · Business", "Packages and quick proposals with one-click booking come next."),
  component: () => <SettingUp title="Proposals & Packages" line="Packages and quick proposals with one-click booking come next." />,
});
