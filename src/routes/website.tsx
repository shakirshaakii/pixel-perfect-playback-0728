import { createFileRoute } from "@tanstack/react-router";
import { Globe } from "lucide-react";

import { ComingSoonLanding } from "@/components/workspace/ComingSoonLanding";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/website")({
  head: () => pageHead("Website", "Your studio site, portfolio, landing pages and client sites — coming to Dreamshooter."),
  component: () => (
    <ComingSoonLanding
      feature="website"
      icon={Globe}
      title="Website"
      body="Your studio’s home on the web, built from the same brand and photos you already use. One place for your portfolio and every client page."
      coming={["Studio site", "Portfolio", "Landing pages", "Client sites"]}
    />
  ),
});
