/**
 * "Add sample data" rows for evaluating Business. Every row is flagged isSample (shown with
 * a "Sample" tag) and uses a fixed id, so adding twice never duplicates and "Remove sample
 * data" deletes exactly these rows.
 */
import { addDays, type Day } from "./dates";
import type { Enquiry, FollowUp } from "./crm";
import type { Client } from "./model";

export function sampleBusinessData(studioId: string, now: number, today: Day): { clients: Client[]; enquiries: Enquiry[]; followUps: FollowUp[] } {
  const hour = 3_600_000;
  const client = (id: string, name: string, partnerName: string, phoneE164: string, source: string, city: string): Client => ({ id, studioId, name, partnerName, phone: phoneE164, phoneE164, whatsappE164: phoneE164, city, source, createdAt: now - 6 * 24 * hour, updatedAt: now, isSample: true });
  const clients = [
    client("sample-client-aisha", "Aisha", "Fahad", "+919895012345", "Instagram", "Kochi"),
    client("sample-client-nila", "Nila", "Arjun", "+919847011122", "Referral", "Thrissur"),
    client("sample-client-riya", "Riya", "Adil", "+919746033344", "Website", "Kozhikode"),
    client("sample-client-sara", "Sara", "Zain", "+919633044455", "Instagram", "Kannur"),
    client("sample-client-meera", "Meera", "Rahul", "+919562055566", "Referral", "Kochi"),
  ];
  const enquiry = (id: string, clientId: string, stage: Enquiry["stage"], source: string, ageHours: number, eventDay: number, venue: string, city: string): Enquiry => ({
    id, studioId, clientId, stage, source, eventType: "Wedding", eventDates: [addDays(today, eventDay)], venue, city, services: ["Candid photography", "Cinematography"], budgetPaise: null, assignedTo: null, notConvertedReason: "", notes: "", createdAt: now - ageHours * hour, updatedAt: now - ageHours * hour, ...(stage === "New Enquiry" ? {} : { contactedAt: now - (ageHours - 2) * hour }), isSample: true,
  });
  // Event days are relative to today so the examples always look current (the brief's 11 and 14 Dec are today + 1 and + 4 on 10 Dec).
  const enquiries = [
    enquiry("sample-enq-aisha", "sample-client-aisha", "New Enquiry", "Instagram", 30, 1, "Grand Hyatt", "Kochi"),
    enquiry("sample-enq-nila", "sample-client-nila", "Proposal Sent", "Referral", 96, 60, "Lulu Convention Centre", "Thrissur"),
    enquiry("sample-enq-riya", "sample-client-riya", "Negotiation", "Website", 120, 45, "", "Kozhikode"),
    enquiry("sample-enq-sara", "sample-client-sara", "Discussion", "Instagram", 72, 4, "Malabar Palace", "Kannur"),
    enquiry("sample-enq-meera", "sample-client-meera", "Booked", "Referral", 400, -6, "Bolgatty Palace", "Kochi"),
  ];
  const fu = (id: string, enq: string, cl: string, dueOn: Day, type: FollowUp["type"], note: string, ageHours: number): FollowUp => ({ id, studioId, enquiryId: enq, clientId: cl, dueOn, type, note, doneAt: null, doneNote: "", createdAt: now - ageHours * hour, isSample: true });
  const followUps: FollowUp[] = [
    fu("sample-fu-nila", "sample-enq-nila", "sample-client-nila", today, "whatsapp", "Proposal sent 2 days ago — check they saw it", 48),
    fu("sample-fu-riya", "sample-enq-riya", "sample-client-riya", today, "call", "Advance of ₹30,000 due today", 72),
    fu("sample-fu-sara", "sample-enq-sara", "sample-client-sara", addDays(today, -1), "call", "Confirm the 14 Dec wedding team", 72),
  ];
  return { clients, enquiries, followUps };
}
