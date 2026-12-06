import { librarySorts, libraryTypes, type LibrarySort, type LibraryType } from "@/lib/library-model";
import { compact, num, str } from "@/lib/search-params";

/** Library state kept in the URL so Back from an opened project restores it. */
export type LibrarySearch = { q?: string; type?: string; status?: string; year?: string; sort?: string; view?: string; group?: string; page?: number; period?: string; from?: string; to?: string; gallery?: string; expiry?: string };

export function librarySearch(s: Record<string, unknown>): LibrarySearch {
  return compact({ q: str(s["q"]), type: str(s["type"]), status: str(s["status"]), year: str(s["year"]), sort: str(s["sort"]), view: str(s["view"]), group: str(s["group"]), page: Math.max(0, Math.floor(num(s["page"]))), period: str(s["period"]), from: str(s["from"]), to: str(s["to"]), gallery: str(s["gallery"]), expiry: str(s["expiry"]) });
}

export const toSort = (v?: string): LibrarySort => ((librarySorts as readonly string[]).includes(v ?? "") ? (v as LibrarySort) : "edited");
export const toType = (v?: string): LibraryType | "" => ((libraryTypes as readonly string[]).includes(v ?? "") ? (v as LibraryType) : "");
