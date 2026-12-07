# Dreamshooter RSVP delivery report

## Prerequisite result

Lovable Cloud exists, but there is **no public published invitation page**. The existing invitation Publish screen explicitly says publishing is not switched on. Following the brief’s prerequisite rule, this delivery builds **only labelled Demo screens**, with browser-only persistence, and does not add production tables or a public submission endpoint. No existing wedding, client or invitation is duplicated. Existing invitation versions and live studio records are untouched.

The quoted TypeScript phrase is not present in `use-mobile.tsx`; that hook already imports React correctly. The current build is clean.

**Do not share Demo links with real guests or couples.** They work only within the same browser profile and origin, including its other tabs. Another device receives an unavailable message. Locally hashed tokens and permission checks demonstrate the workflow, but do **not** provide server security against someone controlling that browser.

## Completed by priority

| Priority | Delivered in Demo | Production work not delivered |
|---|---|---|
| 1 | RSVP rail tool in the existing invitation editor; live form preview; enable/mode/style/field/attendance settings; compact progressive guest form; strict save before confirmation; attendee totals; contact validation; honeypot; duplicate flags; private edit links; response filtering/search; retry/loading/empty states | Invitation-scoped Cloud tables and RLS, public submission function, rate limiting, integration into a published invitation |
| 2 | Existing wedding celebrations reused; per-event switches, deadlines, capacities and attendance counts; four companion rules and capped stepper; names; overall deadline/late rule/closed state; up to five typed custom questions with required validation, ordering, editing/removal and meal suggestion | Server-enforced validation and cross-device, race-safe capacity transactions |
| 3 | Expiring/revocable hashed Demo access links; Pending/Accepted/Revoked states; four permission groups; standalone couple dashboard without photographer tools; view/manage/list/settings restrictions; local audit history; restricted export; revocation clears local dashboard | Secure server sessions and immediate production revocation; email invitations; invitation-content editing and publishing permissions |
| 4 | Guest add/edit/delete; per-guest limits/event access; CSV parser with column mapping, first-five-row preview, errors and duplicate detection; personal link replacement/revocation; private prefill and update; Pending computed from guest rows | Production personal links, invitation-scoped guest tables and server enforcement |
| 5 | Matching all/per-event CSV downloads; formula-injection escaping; event attendance print list; individual Copy/WhatsApp reminder actions and local manual mark-as-sent history; 24-hour repeat warning | Automated email/WhatsApp messaging and delivery tracking |
| 6 | Eight style skins; invitation display font/accent inheritance with accessible form controls; separate moderated Guest Wishes; optional approved-wish display; private messages never become wishes; manual delete-all confirmation; configurable archive suggestion, never automatic deletion | Cloud wish storage and public moderation policies; production archive workflow |

## Important limits and defaults

- Demo RSVP is an isolated sandbox keyed to the existing invitation. It does not migrate or read production RSVP records.
- RSVP starts disabled, in open mode, with no optional fields, companions, deadline or capacity configured.
- The three initial label presets are Traditional, Friendly and Simple. All eight skins are selectable.
- Operational changes are applied when **Save RSVP settings** succeeds, without publishing invitation content. Unsaved builder edits affect the preview only.
- The preview cannot submit. Use **Open Demo form** to save a test response.
- Contact information is always optional. Unselected contact/dietary/accessibility fields are not stored. Hidden responses are excluded from visible totals and exports, but still reserve event capacity; hiding is not cancelling attendance.
- Closing a deadline never deletes an existing response. Date/time entries use the browser’s timezone; production should use the studio’s configured timezone.
- Companion names are required when that field is explicitly enabled. Attendees include the named guest. Declines count as zero people and skip event/custom attendance questions.
- A full/closed event is not selectable. Same-browser submission writes are serialized, using Web Locks when available. This is not a production race-safe capacity service.
- Private links contain 32 random bytes in the URL fragment; storage contains only hashes. Replacing a personal link invalidates its previous token. Couple reads and every action re-check the local link permissions/expiry. Local changes trigger revalidation; other-tab changes trigger storage events, with a three-second fallback.
- Duplicate merge keeps the explicitly selected response and deletes the duplicate after confirmation; it does not silently overwrite answers.
- CSV files up to 2 MB/5,000 rows are supported. Valid rows can be imported while invalid/duplicate rows are reported. Imported guests default to one allowed attendee when that column is unmapped, and to the selected existing events.
- Access links default to 30 days. View responses, Manage responses, Manage guest list and Edit RSVP settings are selected; content editing is disabled and labelled unavailable. Design, access control, publishing, branding, domains, billing and invitation deletion are not exposed to couples.
- No invented email service or automated messaging. WhatsApp opens one person at a time. Mark as sent records only the user’s manual assertion, not delivery.
- Archive suggestion defaults to six months after the saved wedding date, with no automatic deletion.
- Production rate limiting was not implemented: the backend lacks a standard primitive, and this prerequisite-limited Demo does not expose a public endpoint.

## Requested self-check results

| # | Result | Evidence / limitation |
|---|---|---|
| 1 | **Passed in Demo** | 390px browser submitted an Arabic/Urdu name with two companions and event/meal selection; double-click saved one row; private edit link changed it to declining; couple dashboard and downloaded CSV read back the update; wrong edit token failed. Idempotency and wrong-token rules also passed automated tests. |
| 2 | **Passed in Demo; server checks Not available** | Tests reject five companions against a two-companion limit, closed/disabled events, missing required answers and exact deadline boundary; accept-late succeeds. Two simultaneous local requests with capacity one accepted exactly one. No server endpoint exists to test production request tampering or concurrent devices. |
| 3 | **Passed in Demo; public API Not available** | Guest-facing projection returns no guest list or other responses; open link is blocked in guest-list mode; personal links prefill only their own response. Tests reject cross-invitation tokens and mixed guest/edit tokens. No public listing/search API was created. Browser storage itself is not a secure public service. |
| 4 | **Passed in Demo; production RLS Not available** | Local tests reject couple A’s token for invitation B, restricted export/settings-design changes, revoked access and exact expiry. Browser revocation clears the couple dashboard. No new Cloud RLS/schema was introduced, so studio-A/B RSVP production isolation is untested. |
| 5 | **Passed in Demo** | CSV downloaded through the couple dashboard contained exactly one response after an edit, matching counts and zero people for a decline. Tests cover each `=`, `+`, `-`, `@` prefix, leading whitespace, hidden-row totals and permission-blocked exports. |
| 6 | **Passed up to the Demo prerequisite; publishing Not available** | Created an invitation through existing UI; enabled RSVP; created couple link; guest submitted; couple read it; exported the real locally stored result. Publishing and cross-device sharing cannot be exercised because invitation hosting is absent. |
| 7 | **Passed for reviewed Demo screens** | 1366×768, 834px tablet and 390px editor/guest/couple checks showed no horizontal overflow. Keyboard focus worked. Axe WCAG 2 A/AA found no violations on desktop builder, mobile personal form, desktop couple and mobile couple screens in reduced motion. Arabic/Urdu names rendered correctly. This is not a full manual screen-reader or physical-device audit; extreme longest-name coverage remains unverified. |
| 8 | **Passed for tests and checked existing screens** | All **222 tests in 19 files** passed; newest build log says build OK. Existing Business, Analytics, Website catalogue and Invitations screens opened without runtime errors. Added sample photos through the existing upload flow, waited until ready, opened Build and continued into Experience Studio with its four sections. Existing template tools were retained. No runtime errors in the tested flows. Complete production journeys for these unfinished products are not available. |

### Additional UI checks

- Personal link allowed only one companion for two allowed attendees and prefilled its response after reload.
- View-only couple link exposed no Export button.
- CSV mapping imported a valid guest while reporting duplicate/invalid rows.
- A separately submitted wish stayed pending until photographer approval, then appeared in the approved-wish display.
- Print and WhatsApp controls are wired, but a physical print/WhatsApp send was not performed. No sending claim is made.

## Exact steps to give a couple Demo access

1. Open the existing wedding → **Invitations** → create/open a built invitation.
2. In **Customise**, select **RSVP** on the tool rail.
3. In **Builder**, enable RSVP, configure the form and click **Save RSVP settings**.
4. Select **Couple access**.
5. Enter the recipient’s name, expiry in days and permissions.
6. Click **Create Demo access link**.
7. Click **Copy link**, or **Open couple dashboard in this browser**.
8. The first visit changes Pending to Accepted. Use **Revoke** beside that access to end it.

These steps are a same-browser demonstration, **not a usable delivery link for the real couple yet**.

## Next dependencies

The first blocker is public invitation publishing/hosting. Once it exists, implement invitation-owned Cloud data, server permission validation, hashed-token sessions and revocation, one validated public submission endpoint, durable transactional capacity checks and rate-limit infrastructure. Email invites and automated reminders require actual configured services. Do not migrate Demo test data.