import { createFileRoute } from "@tanstack/react-router";

import { SettingUp } from "@/components/business/frame/SettingUp";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/business/equipment")({
  head: () => pageHead("Equipment & Rentals · Business", "Your gear, bookings per shoot and rentals in and out."),
  component: () => <SettingUp title="Equipment & Rentals" line="Your gear, bookings per shoot and rentals in and out." />,
});
