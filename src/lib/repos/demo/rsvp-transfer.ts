import Papa from "papaparse";
import { z } from "zod";
import { responseCsv, type Guest } from "@/lib/rsvp/model";
import { rsvpDemoRepo } from "./rsvp";
export type CsvPreview = { headers: string[]; rows: string[][]; errors: string[] };
export async function readGuestCsv(file: File): Promise<CsvPreview> {
  if (file.size > 2000000) throw new Error("Choose a CSV smaller than 2 MB.");
  const parsed = Papa.parse<string[]>(await file.text(), { skipEmptyLines: "greedy" });
  const [headers = [], ...rows] = parsed.data;
  if (rows.length > 5000) throw new Error("Import up to 5,000 guests at a time.");
  return { headers, rows, errors: parsed.errors.map(e => e.message) };
}
export function mappedGuests(preview: CsvPreview, mapping: { name: number; phone: number; email: number; allowed: number }, eventIds: string[]) {
  const guests: Omit<Guest, "id" | "tokenHash" | "revoked">[] = [], errors: string[] = [];
  const schema = z.object({ name: z.string().trim().min(1).max(150), phone: z.string().trim().max(40), email: z.string().trim().max(254).refine(v => !v || z.email().safeParse(v).success), allowedAttendees: z.number().int().min(1).max(101), eventIds: z.array(z.string()) });
  preview.rows.forEach((row, i) => {
    const parsed = schema.safeParse({ name: row[mapping.name] ?? "", phone: row[mapping.phone] ?? "", email: row[mapping.email] ?? "", allowedAttendees: mapping.allowed < 0 ? 1 : Number(row[mapping.allowed] ?? "1"), eventIds });
    if (!parsed.success) errors.push(`Row ${i + 2}: ${parsed.error.issues[0]?.message ?? "Invalid guest"}`);
    else if (guests.some(g => g.name.toLowerCase() === parsed.data.name.toLowerCase() && g.phone === parsed.data.phone && g.email === parsed.data.email)) errors.push(`Row ${i + 2}: duplicate guest.`);
    else guests.push(parsed.data);
  }); return { guests, errors };
}
export async function downloadResponses(id: string, token?: string, eventId?: string) {
  const data = await rsvpDemoRepo.exportData(id, token);
  const blob = new Blob(["\ufeff", responseCsv(data, eventId)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob), a = document.createElement("a"); a.href = url; a.download = `demo-rsvp-${eventId ?? "all"}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export const reminderText = "Hello! We would love to know whether you can join us for our wedding celebration. Kindly share your RSVP using the invitation link. Thank you!";
export function whatsappLink(phone: string, link: string) {
  const valid = z.string().regex(/^\+?[\d ()-]{7,25}$/).parse(phone).replace(/\D/g, "");
  return `https://wa.me/${valid}?text=${encodeURIComponent(`${reminderText}\n${link}`)}`;
}