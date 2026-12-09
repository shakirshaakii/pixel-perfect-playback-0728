/** Browser-only RSVP sandbox. Not a public API or production authorization boundary. */
import { z } from "zod";
import { defaultSettings, likelyDuplicate, requirePermission, validateSubmission, type Access, type Guest, type Permission, type Response, type Sandbox, type Settings } from "@/lib/rsvp/model";
import { readJson, writeStrictJson } from "./local-store";

const key = (id: string) => `rsvp-sandbox.${id}`;
const idSchema = z.string().min(1).max(150).regex(/^[\w-]+$/);
const text = z.string().trim().max(150);
const settingsSchema = z.object({
  enabled: z.boolean(), mode: z.enum(["open", "guest_list"]), style: z.enum(["Minimal Elegance", "Champagne", "Classic Wedding", "Modern Editorial", "Floral Romance", "Royal Heritage", "Soft Ivory", "Contemporary Minimal"]),
  fields: z.array(z.enum(["Phone", "Email", "Companions", "Companion names", "Dietary needs", "Accessibility needs", "Message to the couple"])).max(7),
  acceptLabel: text.min(1), declineLabel: text.min(1), companionRule: z.enum(["none", "one", "custom", "choose"]), maxCompanions: z.number().int().min(0).max(100),
  deadline: z.string().refine(v => !v || Number.isFinite(Date.parse(v))), acceptLate: z.boolean(), keepVisible: z.boolean(), closedMessage: z.string().trim().min(1).max(2000),
  perEvent: z.boolean(), events: z.array(z.object({ id: idSchema, name: text.min(1), enabled: z.boolean(), deadline: z.string().refine(v => !v || Number.isFinite(Date.parse(v))), capacity: z.number().int().min(0).nullable() })).max(100),
  questions: z.array(z.object({ id: idSchema, title: text.min(1), description: z.string().max(500), type: z.enum(["short", "single", "multiple", "yesno", "dropdown", "number"]), required: z.boolean(), options: z.array(text.min(1)).max(30) })).max(5),
  wishesEnabled: z.boolean(), publicWishes: z.boolean(), archiveMonths: z.number().int().min(1).max(60),
});
let queue: Promise<unknown> = Promise.resolve();
async function locked<T>(id: string, fn: () => Promise<T>): Promise<T> {
  const task: Promise<T> = queue.catch(() => undefined).then((): Promise<T> => (navigator.locks ? (navigator.locks.request(`dreamshooter-rsvp-${id}`, fn) as Promise<T>) : fn()));
  queue = task; return task;
}
export function randomToken() { return [...crypto.getRandomValues(new Uint8Array(32))].map(n => n.toString(16).padStart(2, "0")).join(""); }
async function hash(token: string) {
  if (!/^[a-f0-9]{64}$/.test(token)) throw new Error("This private link is invalid or no longer available.");
  return [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)))].map(n => n.toString(16).padStart(2, "0")).join("");
}
async function load(id: string): Promise<Sandbox> {
  idSchema.parse(id); const data = await readJson<Sandbox>(key(id));
  if (!data || data.invitationId !== id) throw new Error("This demo is not available in this browser. Open RSVP in the invitation editor first.");
  return data;
}
async function commit(data: Sandbox) { await writeStrictJson(key(data.invitationId), data); }
async function accessFor(data: Sandbox, token: string): Promise<Access> {
  const digest = await hash(token); const access = data.accesses.find(a => a.hash === digest);
  if (!access || access.status === "Revoked" || Date.now() >= access.expiresAt) throw new Error("This access link has expired or been revoked. Please contact your photographer.");
  return access;
}
async function mutate<T>(id: string, fn: (data: Sandbox) => Promise<T> | T): Promise<T> {
  return locked(id, async () => { const data = await load(id); const result = await fn(data); await commit(data); return result; });
}
export const rsvpDemoRepo = {
  async initialise(id: string, title: string, weddingDate: string, events: { id: string; name: string }[], theme?: { palette: string; typePair: string }) {
    idSchema.parse(id);
    await locked(id, async () => {
      const existing = await readJson<Sandbox>(key(id));
      if (existing) {
        existing.title = title; existing.weddingDate = weddingDate; if (theme) existing.theme = theme;
        existing.settings.events = events.map(e => ({ ...(existing.settings.events.find(r => r.id === e.id) ?? { enabled: true, deadline: "", capacity: null }), ...e }));
        await commit(existing); return;
      }
      await commit({ invitationId: id, title, weddingDate, ...(theme ? { theme } : {}), settings: { ...defaultSettings(), events: events.map(e => ({ ...e, enabled: true, deadline: "", capacity: null })) }, responses: [], guests: [], accesses: [], wishes: [], log: [] });
    }); return load(id);
  },
  load,
  async guestView(id: string, token?: string, editToken?: string) {
    const data = await load(id);
    let picked: Guest | undefined;
    if (token) { const digest = await hash(token); picked = data.guests.find(g => g.tokenHash === digest && !g.revoked); if (!picked) throw new Error("This personal invitation link has been revoked or is invalid."); }
    let response: Response | undefined;
    if (editToken) { const digest = await hash(editToken); response = data.responses.find(r => r.editHash === digest); if (!response) throw new Error("This edit link is invalid or no longer available."); }
    if (picked && response && response.guestId !== picked.id) throw new Error("These private links belong to different guests.");
    if (picked && !editToken) { const guestId = picked.id; response = data.responses.find(r => r.guestId === guestId); }
    if (response?.guestId && !picked) { picked = data.guests.find(g => g.id === response.guestId && !g.revoked); if (!picked) throw new Error("This personal invitation link has been revoked."); }
    // The guest-facing read deliberately projects no other responses, contacts, access hashes or guest list.
    return { invitationId: id, title: data.title, theme: data.theme ?? { palette: "ivory-gold", typePair: "cormorant" }, settings: data.settings, availability: Object.fromEntries(data.settings.events.map(e => [e.id, e.capacity === null ? null : Math.max(0, e.capacity - data.responses.filter(r => r.status === "attending" && r.id !== response?.id && r.eventIds.includes(e.id)).reduce((n, r) => n + r.attendeeCount, 0))])),
      guest: picked ? { ...picked, tokenHash: "" } : null, response: response ? { ...response, editHash: "" } : null,
      wishes: data.settings.publicWishes ? data.wishes.filter(w => w.status === "approved").map(w => ({ name: w.name, message: w.message })) : [] };
  },
  async submit(id: string, input: unknown, token?: string, editToken?: string) {
    return mutate(id, async data => {
      const guestHash = token ? await hash(token) : null, editHash = editToken ? await hash(editToken) : null;
      let guest = guestHash ? data.guests.find(g => g.tokenHash === guestHash && !g.revoked) : undefined;
      const existing = editHash ? data.responses.find(r => r.editHash === editHash) : guest ? data.responses.find(r => r.guestId === guest?.id) : undefined;
      if (token && !guest || editToken && !existing) throw new Error("This private link is invalid or revoked.");
      if (guest && existing && existing.guestId !== guest.id) throw new Error("These private links belong to different guests.");
      if (existing?.guestId && !guest) guest = data.guests.find(g => g.id === existing.guestId && !g.revoked);
      if (existing?.guestId && !guest) throw new Error("This personal link has been revoked.");
      const value = validateSubmission(input, data, Date.now(), guest, existing?.id);
      if (!existing && data.responses.some(r => r.id === value.requestId)) throw new Error("This response is already saved. Use your private edit link to change it.");
      const privateToken = editToken ?? randomToken();
      const response: Response = { id: existing?.id ?? value.requestId, invitationId: id, guestId: guest?.id ?? null, name: value.name, status: value.status,
        attendeeCount: value.status === "attending" ? 1 + value.companions : 0, phone: data.settings.fields.includes("Phone") ? value.phone : "", email: data.settings.fields.includes("Email") ? value.email : "",
        message: data.settings.fields.includes("Message to the couple") ? value.message : "", dietary: data.settings.fields.includes("Dietary needs") ? value.dietary : "", accessibility: data.settings.fields.includes("Accessibility needs") ? value.accessibility : "", companionNames: data.settings.fields.includes("Companion names") ? value.companionNames : [],
        eventIds: value.eventIds, answers: value.answers, editHash: await hash(privateToken), at: existing?.at ?? Date.now(), updatedAt: Date.now(), possibleDuplicate: likelyDuplicate(data.responses, value, existing?.id), hidden: existing?.hidden ?? false };
      data.responses = [...data.responses.filter(r => r.id !== response.id), response];
      return { token: privateToken, status: response.status };
    });
  },
  async saveSettings(id: string, settings: Settings, accessToken?: string) {
    return mutate(id, async data => { if (accessToken) { requirePermission(await accessFor(data, accessToken), "settings", Date.now()); if (settings.style !== data.settings.style) throw new Error("Invitation design is locked for couple access."); } data.settings = settingsSchema.parse(settings); data.log.push({ at: Date.now(), text: "RSVP settings updated" }); });
  },
  async grant(id: string, name: string, permissions: Permission[], expiresAt: number) {
    return mutate(id, async data => { text.min(1).parse(name); z.number().min(Date.now() + 1000).parse(expiresAt); const token = randomToken(); const access: Access = { id: crypto.randomUUID(), name, permissions: z.array(z.enum(["view", "manage", "guests", "settings", "content"])).parse(permissions), expiresAt, status: "Pending", hash: await hash(token) }; data.accesses.push(access); data.log.push({ at: Date.now(), text: `Couple access created for ${name}` }); return token; });
  },
  async revoke(id: string, accessId: string) { return mutate(id, data => { const access = data.accesses.find(a => a.id === accessId); if (access) access.status = "Revoked"; data.log.push({ at: Date.now(), text: "Couple access revoked" }); }); },
  async coupleView(id: string, token: string) {
    return locked(id, async () => { const data = await load(id); const access = await accessFor(data, token); if (access.status === "Pending") { access.status = "Accepted"; data.log.push({ at: Date.now(), text: "Couple access accepted" }); await commit(data); }
      const permitted = (p: Permission) => access.permissions.includes(p);
      return { data: { ...data, responses: permitted("view") ? data.responses.map(r => ({ ...r, editHash: "" })) : [], guests: permitted("guests") || permitted("view") ? data.guests.map(g => ({ ...g, tokenHash: "", ...(!permitted("guests") ? { phone: "", email: "" } : {}) })) : [], accesses: [], log: [], wishes: permitted("manage") ? data.wishes : [] }, access: { ...access, hash: "" } };
    });
  },
  async responseAction(id: string, responseId: string, action: "hide" | "show" | "delete", token?: string) {
    return mutate(id, async data => { if (token) requirePermission(await accessFor(data, token), "manage", Date.now());
      data.responses = action === "delete" ? data.responses.filter(r => r.id !== responseId) : data.responses.map(r => r.id === responseId ? { ...r, hidden: action === "hide" } : r);
      data.log.push({ at: Date.now(), text: `Response ${action === "delete" ? "deleted" : action === "hide" ? "hidden" : "restored"}` }); });
  },
  async mergeResponses(id: string, removeId: string, keepId: string, token?: string) {
    return mutate(id, async data => { if (token) requirePermission(await accessFor(data, token), "manage", Date.now()); const removed = data.responses.find(r => r.id === removeId), kept = data.responses.find(r => r.id === keepId); if (!removed || !kept || removeId === keepId) throw new Error("Choose two different responses in this invitation."); data.responses = data.responses.filter(r => r.id !== removeId).map(r => r.id === keepId ? { ...r, possibleDuplicate: false } : r); data.log.push({ at: Date.now(), text: "Duplicate merged by keeping the explicitly selected response; no answers overwritten" }); });
  },
  async editGuest(id: string, guestId: string, patch: Pick<Guest, "name" | "phone" | "email" | "allowedAttendees" | "eventIds">, token?: string) {
    return mutate(id, async data => { if (token) requirePermission(await accessFor(data, token), "guests", Date.now()); const guest = data.guests.find(g => g.id === guestId); if (!guest) throw new Error("Guest not found."); const validated = z.object({ name: text.min(1), phone: z.string().max(40), email: z.string().max(254).refine(v => !v || z.email().safeParse(v).success), allowedAttendees: z.number().int().min(1).max(101), eventIds: z.array(idSchema) }).parse(patch); Object.assign(guest, validated); });
  },
  async exportData(id: string, token?: string) { const data = await load(id); if (token) { const a = await accessFor(data, token); requirePermission(a, "manage", Date.now()); requirePermission(a, "view", Date.now()); } return data; },
  async addGuest(id: string, input: Omit<Guest, "id" | "tokenHash" | "revoked">, token?: string) {
    return mutate(id, async data => { if (token) requirePermission(await accessFor(data, token), "guests", Date.now());
      const guest = z.object({ name: text.min(1), phone: z.string().max(40), email: z.string().max(254).refine(v => !v || z.email().safeParse(v).success), allowedAttendees: z.number().int().min(1).max(101), eventIds: z.array(idSchema) }).parse(input);
      if (data.guests.some(g => g.name.toLowerCase() === guest.name.toLowerCase() && g.phone === guest.phone && g.email === guest.email)) throw new Error("This guest is already on the list.");
      const privateToken = randomToken(); const row: Guest = { ...guest, id: crypto.randomUUID(), tokenHash: await hash(privateToken), revoked: false }; data.guests.push(row); return { id: row.id, token: privateToken };
    });
  },
  async guestAction(id: string, guestId: string, action: "delete" | "revoke" | "renew", token?: string) {
    return mutate(id, async data => { if (token) requirePermission(await accessFor(data, token), "guests", Date.now()); const guest = data.guests.find(g => g.id === guestId); if (!guest) throw new Error("Guest not found.");
      if (action === "delete") { if (data.responses.some(r => r.guestId === guestId)) throw new Error("Delete the guest’s response first."); data.guests = data.guests.filter(g => g.id !== guestId); return null; }
      guest.revoked = action === "revoke"; if (action === "renew") { const privateToken = randomToken(); guest.tokenHash = await hash(privateToken); return privateToken; } return null;
    });
  },
  async markReminder(id: string, guestId: string, confirmRepeat: boolean, token?: string) {
    return mutate(id, async data => { if (token) requirePermission(await accessFor(data, token), "manage", Date.now());
      if (!data.guests.some(g => g.id === guestId) || data.responses.some(r => r.guestId === guestId)) throw new Error("Reminders are available only for pending guests.");
      if (!confirmRepeat && data.log.some(l => l.guestId === guestId && Date.now() - l.at < 86400000)) throw new Error("This guest was marked within the last 24 hours. Confirm before marking again.");
      data.log.push({ at: Date.now(), guestId, text: "Reminder manually marked as sent (no delivery tracking)" }); });
  },
  async wish(id: string, name: string, message: string) { return mutate(id, data => { if (!data.settings.wishesEnabled) throw new Error("Guest wishes are not enabled."); data.wishes.push({ id: crypto.randomUUID(), name: text.min(1).parse(name), message: z.string().trim().min(1).max(2000).parse(message), status: "pending", at: Date.now() }); }); },
  async moderateWish(id: string, wishId: string, action: "approved" | "hidden" | "delete", token?: string) { return mutate(id, async data => { if (token) requirePermission(await accessFor(data, token), "manage", Date.now()); data.wishes = action === "delete" ? data.wishes.filter(w => w.id !== wishId) : data.wishes.map(w => w.id === wishId ? { ...w, status: action } : w); }); },
  async deleteAll(id: string, token?: string) { return mutate(id, async data => { if (token) requirePermission(await accessFor(data, token), "manage", Date.now()); data.responses = []; data.log.push({ at: Date.now(), text: "All RSVP responses deleted manually" }); }); },
};