import { createFileRoute } from "@tanstack/react-router";

import { SettingUp } from "@/components/business/frame/SettingUp";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/business/marketing")({
  head: () => pageHead("Marketing · Business", "Simple campaigns, referrals and message templates."),
  component: () => <SettingUp title="Marketing" line="Simple campaigns, referrals and message templates." />,
});
