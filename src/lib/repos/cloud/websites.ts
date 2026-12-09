/** Lovable Cloud websites: public.websites, readable and writable only by the owner (RLS on user_id). */
import { supabase } from "@/integrations/supabase/client";
import type { Database, Json } from "@/integrations/supabase/types";
import { isSiteCategory } from "@/lib/site/catalogue";
import type { WebsiteConfig } from "@/lib/site/config";
import type { Website } from "@/lib/site/websites";

import type { WebsitesRepo } from "../types";

type Row = Database["public"]["Tables"]["websites"]["Row"];
const COLUMNS = "id, name, template_id, category, content, theme, custom_accent, status, slug, published_at, created_at, updated_at";

/** The theme is stored in its own column; the rest of the config in content. */
function split(config: WebsiteConfig): { content: Json; theme: Json } {
  const { theme, ...rest } = config;
  return { content: rest as unknown as Json, theme: theme as unknown as Json };
}

function toWebsite(r: Omit<Row, "user_id" | "published_snapshot">): Website {
  const config = { ...(r.content as unknown as Omit<WebsiteConfig, "theme">), theme: r.theme as unknown as WebsiteConfig["theme"] } as WebsiteConfig;
  return {
    id: r.id, name: r.name, templateId: r.template_id,
    category: isSiteCategory(r.category) ? r.category : config.category,
    config, customAccent: r.custom_accent,
    status: r.status === "published" ? "published" : "draft",
    slug: r.slug, publishedAt: r.published_at, createdAt: r.created_at, updatedAt: r.updated_at,
  };
}

export function createCloudWebsites(): WebsitesRepo {
  return {
    async list() {
      const { data, error } = await supabase.from("websites").select(COLUMNS).order("updated_at", { ascending: false });
      if (error) throw error;
      return (data ?? []).map(toWebsite);
    },
    async get(id) {
      const { data, error } = await supabase.from("websites").select(COLUMNS).eq("id", id).maybeSingle();
      if (error) throw error;
      return data ? toWebsite(data) : null;
    },
    async create(input) {
      const { data, error } = await supabase.from("websites")
        .insert({ name: input.name, template_id: input.templateId, category: input.category, ...split(input.config) } as Database["public"]["Tables"]["websites"]["Insert"])
        .select(COLUMNS).single();
      if (error) throw error;
      return toWebsite(data);
    },
    async update(id, patch) {
      const change: Database["public"]["Tables"]["websites"]["Update"] = {};
      if (patch.name !== undefined) change.name = patch.name;
      if (patch.config) Object.assign(change, split(patch.config));
      if (patch.customAccent !== undefined) change.custom_accent = patch.customAccent;
      const { data, error } = await supabase.from("websites").update(change).eq("id", id).select(COLUMNS).maybeSingle();
      if (error) throw error;
      if (!data) throw new Error("This website no longer exists.");
      return toWebsite(data);
    },
    async remove(id) {
      const { data, error } = await supabase.from("websites").delete().eq("id", id).select("id");
      if (error) throw error;
      if (!data?.length) throw new Error("This website couldn't be deleted.");
    },
  };
}
