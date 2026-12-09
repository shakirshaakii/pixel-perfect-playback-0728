import { createFileRoute } from "@tanstack/react-router";
import { Radio } from "lucide-react";

import { ComingSoonLanding } from "@/components/workspace/ComingSoonLanding";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/live-event")({
  head: () => pageHead("Live Share", "Share photos with guests while the wedding is still happening."),
  component: LiveEvent,
});

function LiveEvent() {
  return <ComingSoonLanding feature="liveEvent" icon={Radio} title="Live Share" body="Guests share photos by QR while the wedding is still happening. This isn’t built yet." coming={["Live guest gallery", "QR at the venue", "Same-day highlights"]} />;
}
