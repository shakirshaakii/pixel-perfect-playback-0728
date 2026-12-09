/** Reads and writes the photographer's websites through repos, with one shared cache. */
import { useRef, useState } from "react";
import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";

import { repos, type WebsitePatch } from "@/lib/repos";
import type { SiteTemplate } from "@/lib/site/catalogue";
import type { SiteContent } from "@/lib/site/sample-content";
import { copyName, reusableDraft, tidyWebsiteName, websiteConfig, type Website } from "@/lib/site/websites";

export const websitesQuery = queryOptions({ queryKey: ["websites"], queryFn: () => repos.websites.list() });
export const websiteQuery = (id: string) => queryOptions({ queryKey: ["websites", id], queryFn: () => repos.websites.get(id) });

/** Creates exactly one website per choice: double clicks are ignored and a fresh untouched draft is reused. */
export function useCreateWebsite() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const busy = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const create = async (template: SiteTemplate, rawName: string, content: SiteContent) => {
    const name = tidyWebsiteName(rawName);
    if (busy.current || !name) return;
    busy.current = true;
    setPending(true);
    setError(null);
    try {
      const list = await qc.fetchQuery({ ...websitesQuery, staleTime: 0 });
      const reuse = reusableDraft(list, template.id, Date.now());
      const site = reuse
        ? reuse.name === name ? reuse : await repos.websites.update(reuse.id, { name })
        : await repos.websites.create({ name, templateId: template.id, category: template.category, config: websiteConfig(template, content) });
      qc.setQueryData(websiteQuery(site.id).queryKey, site);
      await qc.invalidateQueries({ queryKey: websitesQuery.queryKey });
      await navigate({ to: "/website/$id/edit", params: { id: site.id } });
    } catch {
      setError("Couldn't create your website. Check your connection and try again.");
      busy.current = false;
    } finally {
      setPending(false);
    }
  };
  return { create, pending, error };
}

export function useWebsiteActions() {
  const qc = useQueryClient();
  const done = (site?: Website) => {
    if (site) qc.setQueryData(websiteQuery(site.id).queryKey, site);
    return qc.invalidateQueries({ queryKey: websitesQuery.queryKey });
  };
  const update = useMutation({ mutationFn: ({ id, patch }: { id: string; patch: WebsitePatch }) => repos.websites.update(id, patch), onSuccess: (site) => done(site) });
  const duplicate = useMutation({
    mutationFn: async ({ site, taken }: { site: Website; taken: string[] }) =>
      repos.websites.create({ name: copyName(site.name, taken), templateId: site.templateId, category: site.category, config: structuredClone(site.config) }),
    onSuccess: (site) => done(site),
  });
  const remove = useMutation({
    mutationFn: (id: string) => repos.websites.remove(id),
    onSuccess: (_, id) => { qc.removeQueries({ queryKey: websiteQuery(id).queryKey }); return done(); },
  });
  return { update, duplicate, remove };
}
