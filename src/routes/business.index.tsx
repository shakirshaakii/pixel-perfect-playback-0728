import { createFileRoute } from "@tanstack/react-router";
import { Briefcase } from "lucide-react";

import { BusinessNav } from "@/components/business/BusinessNav";
import { ComingSoonLanding } from "@/components/workspace/ComingSoonLanding";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/business/")({
  head: () => pageHead("Business", "Clients, leads, bookings, payments and workflow for your studio — coming to Dreamshooter."),
  component: () => (
    <ComingSoonLanding
      feature="business"
      icon={Briefcase}
      title="Business"
      body="Run the studio side of your work next to the albums: who’s enquiring, who’s booked, what’s been paid and what’s next."
      coming={["Clients", "Leads", "Bookings", "Payments", "Workflow"]}
      nav={<div className="mb-6 flex justify-center"><BusinessNav /></div>}
    />
  ),
});
