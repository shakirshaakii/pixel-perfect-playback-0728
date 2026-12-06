/** DEMO DATA for Business: labelled sample team, one sample client and the sample wedding's three bookings. */
import type { Client, ProjectEvent, TeamMember } from "@/lib/business/model";

export const DEMO_STUDIO_ID = "demo-studio";
export const DEMO_OWNER_ID = "member-owner";

export function sampleTeam(): TeamMember[] {
  return [
    { id: DEMO_OWNER_ID, studioId: DEMO_STUDIO_ID, name: "You", role: "owner", permissions: [], isSample: true },
    { id: "member-rahul", studioId: DEMO_STUDIO_ID, name: "Rahul (sample)", role: "member", permissions: [], isSample: true },
    { id: "member-sana", studioId: DEMO_STUDIO_ID, name: "Sana (sample)", role: "member", permissions: ["finance"], isSample: true },
  ];
}

export function sampleClients(now: number): Client[] {
  return [{ id: "client-aisha-fahad", studioId: DEMO_STUDIO_ID, name: "Aisha & Fahad", phone: "+91 98470 55501", createdAt: now, updatedAt: now, isSample: true }];
}

/** Matches the three functions of the sample project "aisha-fahad" (f1, f2, f3). */
export function sampleProjectEvents(now: number): ProjectEvent[] {
  const base = { studioId: DEMO_STUDIO_ID, projectId: "aisha-fahad", notes: "", createdAt: now, updatedAt: now, isSample: true };
  return [
    { ...base, id: "pe-aisha-mehendi", functionId: "f1", status: "Booked", team: ["member-rahul"] },
    { ...base, id: "pe-aisha-nikah", functionId: "f2", status: "Booked", team: [DEMO_OWNER_ID, "member-sana"] },
    { ...base, id: "pe-aisha-reception", functionId: "f3", status: "Tentative", team: [DEMO_OWNER_ID] },
  ];
}
