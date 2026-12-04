<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Dreamshooter architecture

- All data access goes through src/lib/repos (interfaces in types.ts, `repos` from index.ts); UI never touches storage, object URLs or network directly, because the user will swap only these implementations for their own backend. Never enable Lovable Cloud (user's decision).
- Demo repos (src/lib/repos/demo/): JSON in localStorage, file bytes in IndexedDB (blob URLs saved as dsfile:<id>), simulated uploads in demo/uploads.ts; repos.mode "demo" shows the Demo mode badge.
- WorkspaceStore loads all repos before rendering and writes back only changed rows; the upload engine calls repos.uploads.send() with pure transitions in upload-queue.ts.
- The create-album flow lives in src/components/album/CreateAlbumFlow.tsx and owns one AlbumDraft so moving between step tabs never loses work; step rules stay in validateStep in src/lib/album-model.ts.
- The Build step is one editor workspace (src/components/album/build/): all tool state lives in AlbumDraft.build (BuildState in src/lib/build-model.ts) and every change goes through BuildContext.set so Undo/Redo (50 steps) covers all tools; Build is valid only when a cover and template are set.
- Build tools are rows in build/tools.tsx (tab, icon, component, preview focus); Design-tab tools render in the 400px options column via build/design-tools.tsx and ui.tsx (OptionCard, FineTune), other tabs render over the canvas, so new tools need no shell changes. Presets (templates, palettes, cover layouts, frames, watermarks) are data in src/lib/build-presets.ts.
- The Build editor is a fixed full-viewport overlay (one 64px top bar, 320px nav column, options column, preview canvas) styled Pixieset-thin: 1px borders, no tints, gold only for Continue, selected-card ring and active tab, because the user specified it.
- Build fonts load on demand via src/lib/font-loader.ts (one Google Fonts link per family) instead of a giant head link, to keep first load light.
- The Experience step is the Experience Studio (src/components/album/experience/): one ExperienceConfig in AlbumDraft.experience, pure rules in src/lib/experience-model.ts, presets in src/lib/studio-presets.ts, and ExperienceFrame (Player.tsx) is the single time-based engine for the studio preview and the guest player, so what photographers see is what guests get.
- Published experiences are JSON snapshots in AlbumDraft.experienceVersions (v1, v2…); guests read the latest snapshot, so edits never reach guests until Publish/Update.
- Studio music is a Web Audio synthesised pad per catalogue track until licensed audio files exist; uploads and voice notes play as real audio.
- Subdomain availability on grooci.com is checked against a sample taken list until a backend exists.
- The Main Workspace (src/components/workspace/) is the front door: / redirects to /workspace; every screen uses the kit in workspace/kit.tsx and AppShell, and all shared state (projects, activity, profile, media, upload queue) lives in WorkspaceStore so the upload tray persists across pages.
- Pure workspace rules live in src/lib/workspace-model.ts and src/lib/upload-queue.ts (tested in src/test/workspace-rules.test.ts); components only call them.
- A Project is the one shared record per event; its AlbumDraft is stored on project.album and the existing CreateAlbumFlow is opened with albumDraftFromProject, so the Gallery Builder is reused, not rebuilt.
- Albums and experiences read the studio via useStudio() (src/components/StudioIdentity.tsx); published versions snapshot it, so profile edits never reach guests until republished.
- URL filters use a hand-written validateSearch returning optional fields plus compact() from src/lib/search-params.ts, because @tanstack/zod-adapter types break with zod v4.
- Invitation Studio: UI in src/components/invitation/, rules in src/lib/invitation/ (model.ts rules, catalogue.ts 90 templates + search, parts.ts design parts, wording.ts suggestWording()), so real AI and more templates slot in without editor changes.
- Invitations store only template, design, wording overrides, hidden/order and photo picks; wedding facts live once on the Project (details.invite, event extras) so all formats share them.
- One renderer per format (render/*) serves thumbnails, editor and guest page; a template is selectable only with a recipe, each with its own layout family (no recolours).
- The invitation editor keeps one 50-step history over {invitation, shared details} and saves through the workspace store.
- Unbuilt products are gated by src/lib/features.ts flags and show a "Coming soon" state, never a broken page.
- Photographer Website: DNA parts in src/lib/site/dna.ts, 48-template catalogue + search in src/lib/site/catalogue.ts, one SiteRender (src/components/site/render/) composes hero/nav/gallery/section/footer variants for thumbnails, previews and later the published site; layout uses container queries (@3xl tablet, @5xl desktop) so scaled previews and real pages share one markup.
- Website photos come only from samplePack in src/lib/site/sample-content.ts (/public/sample-wedding/<kind>/); empty slots render labelled "Sample photo" placeholders, never stock. Catalogue rules (counts, unique hero+nav+gallery per category, no recolours) are enforced in src/test/website-rules.test.ts.
- Business → Analytics: /business is a layout (business.index = Business tab, business.analytics = dashboard) with BusinessNav as its only navigation; UI in src/components/business/analytics/, pure rules and named thresholds in src/lib/analytics/model.ts (tested in src/test/analytics-rules.test.ts), because the user's brief fixes those rules.
- Plan and AI credits are read only through repos.billing.getPlan() and repos.credits.getCreditSummary(), which return null without a real source (UI shows "Not tracked yet"); demo samples are built in memory in repos/demo/billing.ts and never stored, so demo values can't reach a real database.
- Storage on Analytics is always recounted from file records (completed queue items + Media Library); only a live plan supplies a storage limit, so demo never invents capacity.
