import { createFileRoute } from "@tanstack/react-router";

import { SettingUp } from "@/components/business/frame/SettingUp";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/business/projects")({
  head: () => pageHead("Projects · Business", "Every booked event with its tasks, team and album will live here."),
  component: () => <SettingUp title="Projects" line="Every booked event with its tasks, team and album will live here." />,
});
