import { createFileRoute } from "@tanstack/react-router";
import { Settings } from "lucide-react";

import { ComingSoonLanding } from "@/components/workspace/ComingSoonLanding";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/settings")({
  head: () => pageHead("Settings", "Account and app settings for your studio."),
  component: SettingsPage,
});

function SettingsPage() {
  return <ComingSoonLanding feature="settings" icon={Settings} title="Settings" body="Account and app settings will live here. Your studio details are already in My Studio Profile." coming={["Account", "Theme", "Team access"]} />;
}
