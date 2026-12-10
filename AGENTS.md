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

- RSVP remains an explicitly browser-only sandbox until public invitation hosting exists: pure rules in src/lib/rsvp/model.ts, strict local persistence and scoped hashed demo links in src/lib/repos/demo/rsvp.ts; standalone /rsvp-demo routes never use live studio records, and no demo permission check is a production security boundary.

- All data access goes through src/lib/repos (interfaces in types.ts, `repos` from index.ts); UI never touches storage, object URLs or network directly, so storage providers can change without UI edits. Lovable Cloud repos live in src/lib/repos/cloud/ (one studio_records table keyed by studio_id+kind+id with RLS via is_studio_member; files in the private media bucket under <studioId>/ with signed URLs, only through cloud/files.ts); src/lib/repos/backend-choice.ts switches to Demo mode for testing; AuthGate in __root shows sign-in in Cloud mode.
- Demo repos (src/lib/repos/demo/): JSON in localStorage, file bytes in IndexedDB (blob URLs saved as dsfile:<id>), simulated uploads in demo/uploads.ts; repos.mode "demo" shows the Demo mode badge; Cloud reports "live".
- WorkspaceStore loads all repos before rendering and writes back only changed rows; the upload engine calls repos.uploads.send() with pure transitions in upload-queue.ts (PARALLEL, MAX_AUTO_RETRIES with backoffMs, progress buffered and flushed every PROGRESS_FLUSH_MS); upload lists show only reviewLists() (failed + remaining) through VirtualList/Thumb in workspace/upload-ui.tsx, so 1,000+ files never render 1,000 nodes.
- The create-album flow lives in src/components/album/CreateAlbumFlow.tsx and owns one AlbumDraft so moving between step tabs never loses work; step rules stay in validateStep in src/lib/album-model.ts.
- Subdomain availability on grooci.com is checked against a sample taken list until a backend exists.
- The Main Workspace (src/components/workspace/) is the front door: / redirects to /workspace; every screen uses the kit in workspace/kit.tsx and AppShell (left sidebar from AppSidebar.tsx + 56px header; full-screen builders keep the older AppHeader), and all shared state (projects, activity, profile, media, upload queue) lives in WorkspaceStore so the upload tray persists across pages.
- Home dashboard and sidebar colours use the --home-* tokens in src/styles.css (light + dark), and Home and Project Library row names go through distinctNames in src/lib/home-model.ts (library via nameSuffixes), so the bronze look has one source and same-named projects stay distinguishable.
- Pure workspace rules live in src/lib/workspace-model.ts, src/lib/home-model.ts (Recently worked on) and src/lib/upload-queue.ts (tested in src/test/workspace-rules.test.ts, home-rules.test.ts); components only call them.
- One ProjectLibrary (src/components/workspace/ProjectLibrary.tsx) serves /projects, /albums and /invitations (lockedType + own Create); rows are ProjectSummary from src/lib/library-model.ts with eventDate/createdAt/updatedAt kept separate; state in the URL via src/lib/library-search.ts. /workspace/projects redirects to /albums.
- Home shortcuts for products that belong to a wedding (Album, Invitation) go through WeddingPicker, which reuses createEvent, so no second create-wedding path exists.
- A Project is the one shared record per event; its AlbumDraft is stored on project.album and the existing CreateAlbumFlow is opened with albumDraftFromProject, so the Gallery Builder is reused, not rebuilt.
- My Studio Profile (/studio) prefills each new project once as project.studio; drafts read it via useStudioIdentity().forProject (album flow wraps StudioIdentityProvider with it, InvitePreview uses inviteStudio), change only through "Apply updated studio profile", and published album versions / invitations keep their own snapshot. Rules in src/lib/studio-identity.ts; SavePrompt asks before any collected value reaches the profile.
- Integrations list only built connections (src/lib/integrations.ts, empty today); /integrations and /studio-profile redirect to /studio.
- URL filters use a hand-written validateSearch returning optional fields plus compact() from src/lib/search-params.ts, because @tanstack/zod-adapter types break with zod v4.
- Unbuilt products are gated by src/lib/features.ts flags and show a "Coming soon" state, never a broken page.
- Folder rules: src/components/album/, invitation/, site/ and business/ each have their own AGENTS.md.
- Website previews use independent JSON configs from src/lib/site/config.ts and the single SiteRenderer; keep future editor and published rendering on that engine to prevent design drift.
- Saved websites live in their own public.websites table (owner-only RLS on user_id, theme column split from content) behind repos.websites, not studio_records, because publishing needs a unique slug and a published snapshot per row; rules (draft reuse, names, undo, section toggles) are pure in src/lib/site/websites.ts and UI reads them through react-query hooks in src/components/site/website-data.ts.
- Images: before finishing work that touches images, run `file` on public/ and src/assets/ images; decode text/base64 files into real binaries, fix broken paths, keep the favicon a real file in public/; a "refers to a UMD global" error quoting prompt text means a pasted placeholder — restore the original line (user's standing request).
- Project downloads: file list and ZIP paths/parts are pure in src/lib/project-files.ts (ZIP_PART_BYTES is the split size); src/lib/zip-download.ts streams with client-zip and reads bytes only via repos.files.read, so a backend can serve originals.
- One search rule (matchesQuery + projectSearchFields in workspace-model.ts) serves both ⌘K/"/" and the Project Library; event-date periods use periodRange with today in the studio timezone.
- Settings → Export My Data is a local JSON export (src/lib/data-export.ts); server-side media export and signed links wait for the backend phase and are shown as Not connected.
- Plan & Usage (/plan): plans live only in src/lib/plans.config.ts with every limit/price null until the owner approves values; rules in src/lib/plan-usage.ts (tested in plan-rules.test.ts); LimitNotice renders only when a limit is configured, and limits apply only when real (live) billing names the plan, because the brief forbids invented numbers.
- Settings (/settings?section=) has seven sections (Business added for the business brief); preferences (theme, language, notifications) live in WorkspaceSettings.preferences via repos, rules in src/lib/preferences.ts. Dark mode is toggled on <html> only while AppShell is mounted, so builders and guest pages always stay light. Languages come only from files registered in src/lib/i18n/; legal text and support/privacy addresses live in src/lib/legal.config.ts (null = placeholder / Not connected), because the brief forbids writing legal text.
- Help & Support: destinations and support forms live in src/lib/help.config.ts; tutorials (section, route mapping ROUTE_TUTORIALS, helpKeys, tours) in src/lib/tutorials.config.ts (null video = "Video coming soon", never invented durations). One AssistantProvider in __root owns the Assistant panel (Ask/Tutorials/Contact), launcher and GuidedTour (src/components/assistant/); the header HelpMenu, PageHelp, HelpIcon(helpKey) and /tutorials all open it. Ask answers through askAssistant() in src/lib/assistant/assistant.ts from local help articles, so a real AI endpoint can replace it without UI changes; tour steps target existing ARIA labels or data-tour attributes.
- PWA uses ICON_PATHS/pwa.config, generated VitePWA worker, one preview-safe pwa-registration wrapper and PwaProvider; only approved shell navigations and hashed code/fonts are cached to exclude private media and APIs. Install dismissal storage stays in repos/install-preferences.
- New albums, invitations and live shares are created only on the shared full page NewProjectPage (names + date only, no cover; an empty date is shown as nothing, never placeholder text) (/albums/new, /invitations/new, /live-share/new; files albums_.new / invitations_.new so they aren't children of the list pages), rules in src/lib/new-project.ts; product names come from src/lib/feature-names.ts, so the flow and names have one source.
