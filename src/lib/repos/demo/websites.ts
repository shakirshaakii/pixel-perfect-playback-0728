/** Demo websites: saved in this browser only (localStorage), owner = this device. */
import type { Website } from "@/lib/site/websites";

import type { WebsitesRepo } from "../types";
import { readJson, writeJson } from "./local-store";

const KEY = "websites";

/** Edit times are strictly later than the previous one, so "untouched" is never mistaken. */
function later(prev: string): string {
  const now = Date.now();
  return new Date(Math.max(now, Date.parse(prev) + 1)).toISOString();
}

export function createDemoWebsites(): WebsitesRepo {
  let cache: Website[] | undefined;
  const load = async () => (cache ??= (await readJson<Website[]>(KEY)) ?? []);
  const write = async (rows: Website[]) => { cache = rows; await writeJson(KEY, rows); };
  return {
    list: async () => [...(await load())].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    get: async (id) => (await load()).find((w) => w.id === id) ?? null,
    async create(input) {
      const at = new Date().toISOString();
      const row: Website = { ...input, id: crypto.randomUUID(), customAccent: null, status: "draft", slug: null, publishedAt: null, createdAt: at, updatedAt: at };
      await write([row, ...(await load())]);
      return row;
    },
    async update(id, patch) {
      const rows = await load();
      const current = rows.find((w) => w.id === id);
      if (!current) throw new Error("This website no longer exists.");
      const next: Website = { ...current, ...patch, updatedAt: later(current.updatedAt) };
      await write(rows.map((w) => (w.id === id ? next : w)));
      return next;
    },
    async remove(id) {
      await write((await load()).filter((w) => w.id !== id));
    },
  };
}
