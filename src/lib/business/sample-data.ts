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
    client("sample-client-priya", "Priya", "Arjun", "+919895012345", "Instagram", "Kochi"),
    client("sample-client-meera", "Meera", "Rohan", "+919847011122", "Referral", "Thrissur"),
    client("sample-client-fatima", "Fatima", "Imran", "+919746033344", "Website", "Kozhikode"),
  ];
  const enquiry = (id: string, clientId: string, stage: Enquiry["stage"], source: string, ageHours: number, eventDay: number, venue: string, city: string): Enquiry => ({
    id, studioId, clientId, stage, source, eventType: "Wedding", eventDates: [addDays(today, eventDay)], venue, city, services: ["Candid photography", "Cinematography"], budgetPaise: null, assignedTo: null, notConvertedReason: "", notes: "", createdAt: now - ageHours * hour, updatedAt: now - ageHours * hour, ...(stage === "New Enquiry" ? {} : { contactedAt: now - (ageHours - 2) * hour }), isSample: true,
  });
  const enquiries = [
    enquiry("sample-enq-priya", "sample-client-priya", "New Enquiry", "Instagram", 30, 120, "Grand Hyatt", "Kochi"),
    enquiry("sample-enq-meera", "sample-client-meera", "Discussion", "Referral", 120, 75, "Lulu Convention Centre", "Thrissur"),
    enquiry("sample-enq-fatima", "sample-client-fatima", "Contacted", "Website", 72, 160, "", "Kozhikode"),
  ];
  const followUps: FollowUp[] = [
    { id: "sample-fu-meera", studioId, enquiryId: "sample-enq-meera", clientId: "sample-client-meera", dueOn: today, type: "call", note: "Share package options", doneAt: null, doneNote: "", createdAt: now - 48 * hour, isSample: true },
    { id: "sample-fu-fatima", studioId, enquiryId: "sample-enq-fatima", clientId: "sample-client-fatima", dueOn: addDays(today, -1), type: "whatsapp", note: "Ask about the reception date", doneAt: null, doneNote: "", createdAt: now - 72 * hour, isSample: true },
  ];
  return { clients, enquiries, followUps };
}
