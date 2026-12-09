/** "Export My Data": every record the repositories hold, as one JSON document. */
import type { Repositories } from "@/lib/repos/types";

export async function buildLocalExport(r: Repositories, now: number) {
  const [projects, invitations, profile, settings, media, clients, team, events, reminders, audit, activity] = await Promise.all([
    r.projects.list(), r.invitations.list(), r.profile.get(), r.settings.get(), r.files.listMedia(),
    r.clients.list(), r.team.list(), r.projectEvents.list(), r.reminders.list(), r.audit.list(), r.activity.list(),
  ]);
  const [enquiries, followUps, businessSettings] = await Promise.all([r.enquiries.list(), r.followUps.list(), r.businessSettings.get()]);
  const rsvps = (await Promise.all(invitations.map((i) => r.rsvps.list(i.id)))).flat();
  const wishes = (await Promise.all(invitations.map((i) => r.wishes.list(i.id)))).flat();
  return {
    format: "dreamshooter-export",
    version: 1,
    exportedAt: new Date(now).toISOString(),
    source: r.mode === "demo" ? "Local data only (this browser)" : "Studio account",
    notIncluded: ["Photo and video files", "Secure time-limited download links"],
    profile, settings, projects, invitations, rsvps, wishes,
    media: media.map(({ url: _url, ...rest }) => rest),
    business: { clients, enquiries, followUps, settings: businessSettings, team, events, reminders, audit },
    activity,
  };
}
