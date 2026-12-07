import { z } from "zod";

export const styles = ["Minimal Elegance", "Champagne", "Classic Wedding", "Modern Editorial", "Floral Romance", "Royal Heritage", "Soft Ivory", "Contemporary Minimal"] as const;
export const fieldNames = ["Phone", "Email", "Companions", "Companion names", "Dietary needs", "Accessibility needs", "Message to the couple"] as const;
export type FieldName = typeof fieldNames[number];
export type Question = { id: string; title: string; description: string; type: "short" | "single" | "multiple" | "yesno" | "dropdown" | "number"; required: boolean; options: string[] };
export type EventRule = { id: string; name: string; enabled: boolean; deadline: string; capacity: number | null };
export type Settings = {
  enabled: boolean; mode: "open" | "guest_list"; style: typeof styles[number]; fields: FieldName[];
  acceptLabel: string; declineLabel: string; companionRule: "none" | "one" | "custom" | "choose";
  maxCompanions: number; deadline: string; acceptLate: boolean; keepVisible: boolean; closedMessage: string;
  perEvent: boolean; events: EventRule[]; questions: Question[]; wishesEnabled: boolean; publicWishes: boolean; archiveMonths: number;
};
export type Response = { id: string; invitationId: string; guestId: string | null; name: string; status: "attending" | "declining"; attendeeCount: number; phone: string; email: string; message: string; dietary: string; accessibility: string; companionNames: string[]; eventIds: string[]; answers: Record<string, string | string[]>; editHash: string; at: number; updatedAt: number; possibleDuplicate: boolean; hidden: boolean };
export type Guest = { id: string; name: string; phone: string; email: string; allowedAttendees: number; eventIds: string[]; tokenHash: string; revoked: boolean };
export const permissionNames = { view: "View responses", manage: "Manage responses", guests: "Manage guest list", settings: "Edit RSVP settings", content: "Edit invitation content (draft only)" };
export type Permission = keyof typeof permissionNames;
export type Access = { id: string; name: string; hash: string; permissions: Permission[]; status: "Pending" | "Accepted" | "Revoked"; expiresAt: number };
export type Sandbox = { invitationId: string; title: string; weddingDate: string; theme?: { palette: string; typePair: string }; settings: Settings; responses: Response[]; guests: Guest[]; accesses: Access[]; wishes: { id: string; name: string; message: string; status: "pending" | "approved" | "hidden"; at: number }[]; log: { at: number; text: string; guestId?: string }[] };
export const defaultSettings = (): Settings => ({ enabled: false, mode: "open", style: "Minimal Elegance", fields: [], acceptLabel: "Joyfully accepts", declineLabel: "Regretfully declines", companionRule: "none", maxCompanions: 0, deadline: "", acceptLate: false, keepVisible: true, closedMessage: "Thank you for your response. RSVP submissions for this celebration are now closed. Please contact the hosts if you need assistance.", perEvent: false, events: [], questions: [], wishesEnabled: false, publicWishes: false, archiveMonths: 6 });
const bounded = z.string().trim().max(500);
export const submissionSchema = z.object({
  name: z.string().trim().min(1, "Please enter your name.").max(150), status: z.enum(["attending", "declining"]),
  companions: z.number().int().min(0).max(100), phone: z.string().trim().max(40), email: z.string().trim().max(254).refine(v => !v || z.email().safeParse(v).success, "Please enter a valid email address."),
  message: z.string().trim().max(2000), dietary: bounded, accessibility: bounded,
  companionNames: z.array(z.string().trim().max(150)).max(100), eventIds: z.array(z.string().max(100)).max(100),
  answers: z.record(z.string().max(100), z.union([bounded, z.array(bounded).max(30)])), honeypot: z.string().max(200), requestId: z.string().min(16).max(100),
});
export type Submission = z.infer<typeof submissionSchema>;
export const emptySubmission = (): Submission => ({ name: "", status: "attending", companions: 0, phone: "", email: "", message: "", dietary: "", accessibility: "", companionNames: [], eventIds: [], answers: {}, honeypot: "", requestId: "" });
export function deadlinePassed(deadline: string, now: number): boolean { return Boolean(deadline) && now >= Date.parse(deadline); }
export function companionLimit(s: Settings, guest?: Guest): number {
  const limit = s.fields.includes("Companions") ? s.companionRule === "none" ? 0 : s.companionRule === "one" ? 1 : s.maxCompanions : 0;
  return guest ? Math.min(limit, guest.allowedAttendees - 1) : limit;
}
export function eventCount(rows: Response[], eventId: string, excludingId?: string): number {
  return rows.filter(r => r.id !== excludingId && r.status === "attending" && r.eventIds.includes(eventId)).reduce((n, r) => n + r.attendeeCount, 0);
}
export function validateSubmission(input: unknown, data: Sandbox, now: number, guest?: Guest, excludingId?: string): Submission {
  const value = submissionSchema.parse(input); const s = data.settings;
  if (value.honeypot) throw new Error("Unable to accept this response.");
  if (!s.enabled) throw new Error("RSVP is not available.");
  if (deadlinePassed(s.deadline, now) && !s.acceptLate) throw new Error(s.closedMessage);
  if (s.mode === "guest_list" && (!guest || guest.revoked)) throw new Error("Please use your personal invitation link.");
  if (value.status === "declining") return { ...value, companions: 0, companionNames: [], eventIds: [], answers: {}, dietary: "", accessibility: "" };
  if (value.companions > companionLimit(s, guest)) throw new Error("The accompanying guest limit has been exceeded.");
  if (s.fields.includes("Companion names") && value.companions > 0 && (value.companionNames.length !== value.companions || value.companionNames.some(n => !n))) throw new Error("Please enter each accompanying guest’s name.");
  if (s.perEvent && value.eventIds.length === 0) throw new Error("Please select a celebration.");
  for (const id of new Set(value.eventIds)) {
    const event = s.events.find(e => e.id === id);
    if (!s.perEvent || !event?.enabled || (guest && !guest.eventIds.includes(id))) throw new Error("This celebration is not available.");
    if (deadlinePassed(event.deadline, now) && !s.acceptLate) throw new Error(`${event.name} is closed.`);
    if (event.capacity !== null && eventCount(data.responses, id, excludingId) + 1 + value.companions > event.capacity) throw new Error(`${event.name} does not have enough places remaining.`);
  }
  const answers: Submission["answers"] = {};
  for (const question of s.questions) {
    const answer = value.answers[question.id]; const entries = Array.isArray(answer) ? answer : [answer ?? ""];
    if (question.required && !entries.some(a => a.trim())) throw new Error(`Please answer: ${question.title}`);
    if (!entries.some(a => a.trim())) continue;
    if (["single", "multiple", "dropdown"].includes(question.type) && entries.some(a => !question.options.includes(a))) throw new Error(`Choose an available answer for ${question.title}.`);
    if (question.type === "yesno" && !["Yes", "No"].includes(String(answer))) throw new Error(`Choose Yes or No for ${question.title}.`);
    if (question.type === "number" && !Number.isFinite(Number(answer))) throw new Error(`Enter a number for ${question.title}.`);
    if (question.type !== "multiple" && Array.isArray(answer)) throw new Error(`Choose one answer for ${question.title}.`);
    if (answer !== undefined) answers[question.id] = answer;
  }
  return { ...value, answers, eventIds: [...new Set(value.eventIds)] };
}
export function counts(data: Sandbox) {
  const rows = data.responses.filter(r => !r.hidden);
  return { confirmed: rows.filter(r => r.status === "attending").length, declined: rows.filter(r => r.status === "declining").length,
    people: rows.filter(r => r.status === "attending").reduce((sum, r) => sum + r.attendeeCount, 0),
    pending: data.settings.mode === "guest_list" ? data.guests.filter(g => !data.responses.some(r => r.guestId === g.id)).length : null };
}
export function requirePermission(access: Access | undefined, permission: Permission, now: number) {
  if (!access || access.status === "Revoked" || now >= access.expiresAt || !access.permissions.includes(permission)) throw new Error("This access link does not permit that action, or has expired.");
}
export function likelyDuplicate(rows: Response[], input: Submission, excludingId?: string) {
  return rows.some(r => r.id !== excludingId && r.name.trim().toLocaleLowerCase() === input.name.toLocaleLowerCase() && ((input.phone && r.phone === input.phone) || (input.email && r.email.toLowerCase() === input.email.toLowerCase())));
}
export function csvCell(value: unknown): string {
  const text = Array.isArray(value) ? value.join("; ") : String(value ?? "");
  const safe = /^[\s]*[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}
export function responseCsv(data: Sandbox, eventId?: string) {
  const rows = data.responses.filter(r => !r.hidden && (!eventId || r.eventIds.includes(eventId)));
  const headers = ["Name", "Attendance", "Events", "Attendee count", "Companion names", ...data.settings.questions.map(q => q.title), "Response date"];
  const phone = data.settings.fields.includes("Phone"), email = data.settings.fields.includes("Email");
  if (phone) headers.push("Phone"); if (email) headers.push("Email");
  return [headers, ...rows.map(r => [r.name, r.status, r.eventIds.map(id => data.settings.events.find(e => e.id === id)?.name ?? id).join("; "), r.attendeeCount, r.companionNames, ...data.settings.questions.map(q => r.answers[q.id] ?? ""), new Date(r.at).toISOString(), ...(phone ? [r.phone] : []), ...(email ? [r.email] : [])])].map(row => row.map(csvCell).join(",")).join("\r\n");
}