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

## Website Builder (category, editor, gallery, reviews, contact, publishing brief)
- [x] Phase 1: four website-type panels with counts, no auto-selected template, calm empty preview, secondary search/filters/sort, only built templates, category-specific sections (featured, journey, philosophy, awards, packages).
- [x] Phase 2: name step, exactly one website per choice (double-click lock + one-minute untouched-draft reuse), owner-only websites table, My websites list (open, private preview, rename, duplicate, delete).
- [~] Phase 3 simple editor: done — Content fields, Pages & Sections show/hide with jump, autosave 1.5 s with retry, undo/redo + Ctrl/Cmd+Z, leave warning, other-tab notice, sample chips, mobile bottom sheet. Left: Photos group and image replace/upload (needs website-assets bucket), click-to-edit in the preview, section layout variants, services add/remove/reorder.
- [x] Phase 4: five colour themes + Original, brand colour with contrast checks (done in the Minimal Luxury brief, stored in the website theme).
- [ ] Phase 5: Professional Customisation (pages, sections, typography, navigation, design, features).
- [ ] Phase 6: collections, multi-upload, gallery layouts, lightbox (website_collections, website_collection_photos).
- [ ] Phase 7: reviews workflow (reviews, website_reviews) and the contact form saving to enquiries with honeypot and rate limit; shown in Business.
- [ ] Phase 8: publish checklist, slug, public site from published_snapshot, Update website, Unpublish.
- [ ] Second-account RLS check in the browser (policies read and in place; not yet exercised with a second user).

## Business: one connected workspace (brief "DREAMSHOOTER BUSINESS: ONE CONNECTED WORKSPACE")
- [x] Phase 0 Foundation: roles manager/photographer/editor, crew blocked from client/sales/history rows by RLS, Settings → Business, formatINR/phone/date/financial-year helpers, money total function, one activity log, private business-docs bucket, sample data add/remove.
- [x] Phase 1 Overview and navigation: side menu + phone bottom bar and "+", Overview with quick actions, figures strip, Needs attention, 14-day Upcoming work, mini calendar, Recent activity, Get started checklist, old tab links redirect.
- [x] Phase 2 Enquiries & Clients: list with Open/Booked/All/Archived, search, filters, stage changes with reason, follow-ups, progressive Add enquiry with duplicate check, Add client, client profile with notes and history.
- [ ] Phase 2 left: optional Board view; website contact form → enquiries (needs website publishing, Website Phase 7); Package and Pending amount columns arrive with Phases 3 and 6.
- [ ] Phase 3 Packages and Proposals (public /p/:token) — next, waiting on the user's go-ahead.
- [ ] Phases 4–10: Booking & Projects, Calendar upgrade, Money, Team, Equipment & Rentals, Marketing, Communication & Reviews.

## Website Builder: Minimal Luxury redesign (colour-first editor and settings brief)
- [x] Phase 1: calm templates page — sticky category index with scroll-spy, categories stacked, thumbnail + name cards, My websites grid with ⋯ menu.
- [x] Phase 2: right-hand preview panel (devices, ‹ ›, Esc/backdrop), "Use template" with automatic name and no dialog.
- [x] Phase 3: one-time "Choose your colours" sheet (five sets, Your colour with 4.5:1 safety, Original), same tiles in the editor's Colours tab.
- [ ] Phase 4: editor shell — top bar with page switcher and Publish, icon rail (Design, Pages, Add, Media), inspector (Content, Layout, Style, Motion), click-to-edit text/buttons/images, per-device drag positions with snapping.
- [ ] Phase 5: Design panel — fonts, buttons, spacing, corners, logo, motion, reset to template.
- [ ] Phase 6: pages and sections — add/rename/reorder/hide/delete pages, section picker, menu editing, collections, approved reviews, contact form into enquiries.
- [ ] Phase 7: Settings page (General, SEO, Domain, Social, Analytics, Privacy & Security with server-side password) and Publish / Update / Unpublish with a real URL.

- [x] Website editor (Easy section), steps 1, 2, 6 and part of 8: click-to-select sections with labelled outline and 44px action bar, docked inspector / phone bottom sheet with per-section Content and Layout, Sections panel with drag reorder, hide, duplicate, delete with Undo, Add section picker, Pages switcher, 100 undo steps.
- [ ] Website editor next: element-level selection, in-place text editing with floating toolbar, drag/resize with per-device positions and snap guides, Replace image sheet (upload, My photos, focal point, zoom, alt text) and gallery management, Pages add/rename/delete, Design tab Advanced controls, Brand typography, Publish check.

## Business Minimal Luxury Redesign
- [x] Phase 0: inspection + foundations (formatINR, phones, dates, money total, activity log, roles, side panel, thresholds already existed; added shared Business look in frame/ui.tsx, timeAgo, initials, follow-up reschedule).
- [x] Phase 1: light side menu / rail / phone menu sheet, Overview (figures strip, Needs attention, Upcoming, Activity), /business/attention, empty states.
- [ ] Waiting on "Proceed with Phase 2" (Enquiries & Clients restyle), then Phases 3–10 one at a time. Projects and Outstanding figures, the Projects card, Create proposal / New project and the other ⋯ actions stay hidden until their phases.
- [x] Global features Part 1: Dreamshooter Assistant (Ask from help articles, Tutorials for this page, Contact), guided on-screen tours, inline help icons, tutorial progress.
- [ ] Global features Part 2: Ideas (share, vote, roadmap, released, mine, /admin/ideas) — waiting on the user's go-ahead.
- [ ] Global features Part 3: redesigned deep-navy dark mode with Light · Dark · Auto — waiting on Part 2.
- [ ] Tutorial videos, thumbnails and captions (waiting on recorded files), a support email address and optional support hours / WhatsApp link (help.config.ts), and an AI endpoint for Ask.

- [x] Complete Business brief, step 1: nine-section menu (phone tab row), "being set up" pages, Business Overview header + Today line, Quick add on N, load/remove sample studio data, sidebar storage meter.
- [ ] Complete Business brief, next steps in order: Enquiries & Clients upgrades · Packages + Quick Proposal + advance · Projects · Calendar · Money · Team · Equipment & Rentals · Marketing · automations · ⌘K over Business records (each waits on the user saying continue).
