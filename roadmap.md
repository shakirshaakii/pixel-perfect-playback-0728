# Dreamshooter roadmap

- [x] RSVP sandbox: labelled Demo builder, guest form, separate couple dashboard, local private links, guest list/CSV, exports, manual reminders, wishes and data controls; 222 tests and end-to-end Demo checks passed.
- [ ] Live RSVP: blocked by missing public invitation publishing; needs invitation-scoped Cloud schema and permission checks, public validated submission, durable capacity locking, secure link sessions and rate-limit infrastructure. No Demo data is migrated.

- [x] Experience redesign: 15-template catalogue (9 built), four independent sections, shared versioned player, all-photo playlist, timeline, licensed-only music and voice; 170 tests and Demo browser checks passed.
- [x] Experience Studio redesign (one run): Build-style layout, On/Off switch, 6 built templates, Content panel, CapCut-style timeline with filmstrip and Music/Voice clip editing, focus points, guest controls.
- [ ] Experience dependencies: 10 licensed tracks with licence notes, resized media variants, designer assets for the 9 "Coming soon" templates, backend storage for voice/music; public guest visit-count acceptance requires the public-gallery hosting phase.

- [x] Phase 1: Foundation, app shell, albums dashboard, and create-album flow (Details, Upload, Build, Experience, Publish, celebration).
- [x] Build step replaced with a full editor workspace (11 tools, live preview, undo/redo, mobile editor).
- [x] Build step rebuilt, Part 1: slim top bar, nav column, Design options column, large preview.
- [ ] Build step Part 2 and later (waiting on the next brief).
- [x] Experience Studio: replace the Experience step (5 steps, live preview, shared guest player, Build it for me, versioned publish).
- [ ] Real face detection, video uploads and client favourites (sample data until a backend exists).
- [ ] Licensed music files for the redesigned studio library (empty until supplied; original synthesised sound retained only for legacy publications).
- [ ] Real publishing, subdomain registration and custom-domain connection (needs a backend).
- [x] Main Workspace Phase 1: design tokens + kit, app shell, Home, Project Library, ⌘K search, Studio Profile, Integrations list, Media Library.
- [x] Home redesign: six equal bronze cards, full-width recent list with distinct names, renamed sidebar, compact plan card.
- [x] Main Workspace Phase 2: Create Event, event workspace, album upload (single + multiple), Upload Manager, hand-off to Gallery Builder.
- [x] Demo data that feels real: saved in the browser across reloads, simulated uploads, repository layer, Demo mode badge.
- [x] Backend slice 1 (Lovable Cloud): sign-in, studios + roles, studio-scoped rows with RLS, private media bucket with signed URLs, Demo mode switch.
- [ ] Backend later slices (only when asked): billing, AI credits, Face Search, public links, account export, rate limiting, audit logs, analytics events; real upload progress and resumable uploads.
- [ ] Business editor, Live Event (not in this pass).
- [x] Invitation Studio Phase 1: hub from the event, 90-template catalogue with search/filters/sort, shared 3-step editor (Details, Events, Wording, Photos, Design), undo/redo, change template, 10 built designs (5 cards, 3 websites, 2 videos).
- [ ] Invitation Phase 2: card formats (portrait/square/story/landscape, front/back), PNG/PDF export, Web Share, matching cards per event (waiting on the user to continue).
- [ ] Invitation Phase 3: website blocks (story, gallery layouts, music), RSVP + responses CSV, wishes moderation, publish with subdomain, QR and share message.
- [ ] Invitation Phase 4: video scene strip, durations, transitions, music, shareable player link; MP4 only with a render service.
- [ ] Invitation Phase 5: all 10 languages with RTL and proper fonts, guest language switcher, remaining 80 templates in batches.
- [ ] Confirm the invitation phase order with the user (their brief's phase list was cut off).
- [x] Website Phase 1: Website entry from Home, 4-category library (48 templates) with search, filters, sort, live scrolling preview (desktop/tablet/mobile), hover preview, DNA engine, DNA matrix document.
- [ ] Approve the website DNA matrix (waiting on the user), then Website Phase 2: editor shell, autosave, undo/redo, 8 built templates (2 per category).
- [ ] Self-hosted wedding sample photo pack for /public/sample-wedding/ (waiting on the user; labelled placeholders until then).
- [ ] Website Phases 3–6: sections/reviews/enquiries/AI suggestions · versions and published URL · domains (needs real hosting) · advanced controls and remaining 40 templates.
- [x] Business Analytics Phase 0: audit of what exists, written report (no code changes).
- [x] Business Analytics Phase 1: Analytics | Business switch, /business/analytics shell, Plan, Storage, AI Credits with drawers.
- [ ] Approve Phase 1 (waiting on the user), then Analytics Phase 2: Gallery Expiry card and drawer, studio timezone, extension log.
- [ ] Proposed separate step for the user's backend: billing tables, payment provider and an append-only credit ledger (waiting on approval).
- [ ] Public guest gallery page (needed before gallery views, downloads, Face Search and QR scans can be counted).
- [x] Business → Studio Management Phase 1: tab bar, booking calendar (month/week/day, mobile agenda), quick booking, overlap warning, drag/reschedule/cancel/restore with audit log, shoot reminders in the bell, studio timezone + currency, money helper, roles (demo Viewing as).
- [ ] Approve Studio Management Phase 1 (waiting on the user), then Phase 2: Enquiries and clients.
- [ ] Delivery deadlines in the calendar overview (needs project delivery dates; Phase 6 progress).
- [ ] Real backend for Business: studio_id + row-level security, server-side pagination, two-studio isolation test (needs the user's backend).
- [x] Business → Studio Management Phase 0: audit written (no code changes) — waiting on typed approval before Phase 1.
- [x] Dashboard Phase 1: left sidebar (icon rail on tablet, drawer on phones), 56px header, new Home with six shortcuts + wedding picker, Recently worked on (5), /analytics with /business/analytics redirect, Live Event and Settings Coming soon pages.
- [x] Dashboard Phase 2: Project Library at /projects, reused by Albums and Invitation Studio; grid/list, month groups, 24 per page, URL state, empty/no-results/error states, mobile filter sheet.
- [ ] Approve Dashboard Phase 2 (waiting on the user). Websites and live events join the library once they are saved.
- [ ] Domain connection: when the user sends a domain, run the connect flow to the end (resolve with connect_domain, then the connect card / DNS records). No domain name received yet.
- [x] Phase 8 implementation: real placeholder PNGs, manifest, guarded generated app-shell worker, install controls, 14-day dismissal, standalone hiding, iOS guide and replacement documentation; local rule/browser checks passed.
- [ ] Phase 8 published acceptance: Lighthouse, real device install and two-deployment update/cache checks (requires publishing these changes).
- [x] Phase 9 final review: three screen sizes, keyboard, accessibility checks, contrast, dark mode, 1,000-project library, all links, earlier flows; fixes applied.

## Website Builder completion (current brief)
- [x] Phase 1 foundation: serialisable template configs, shared renderer, existing wedding assets, functional internal navigation and section variants; all 48 previews checked. Templates remain preview-only until project creation exists; available-only gallery gating is still pending.
- [ ] Phase 2: available-only gallery and interactive full previews.
- [ ] Phase 3: owner-isolated Cloud website projects, draft reuse and website list.
- [ ] Phase 4: editor, media, sections, design, navigation/pages, undo and durable autosave.
- [ ] Phase 5: private previews, immutable public snapshots, unique slugs and unpublish.
