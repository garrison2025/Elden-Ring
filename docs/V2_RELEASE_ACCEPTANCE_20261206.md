# V2.0 release acceptance ledger — 2026-12-06
Basis: user project V2.0 dated 2026-10-30, sections 9, 11, 12 and 13; current main before this audit change: 0fcbcaaf0bc21332fc558d006ab77e5a51f90d83. User-accepted numerical comparator is the public Tarnished.dev v1.17 rendered site, not current game-client certification.

| Gate | Evidence / disposition |
|---|---|
| Data / Legal | PARTIAL / BLOCKED for unconditional redistribution. Optional pinned community regulation and armor references, local import, explicit provenance. Software license is not data permission. No blanket game-data redistribution clearance claimed. |
| Formula / Golden | PARTIAL. Existing unit/static and real-browser source tests; exact-source observations remain bounded. No full current-client parity or complete enemy/skill/spell model. |
| Frontend / Task | Existing task smoke tests. Per-slot AR, known-effect scenario and catalyst display merged #282. Full equipped combat simulation not certified. |
| SEO | 29 reviewed index routes, three noindex routes, 130 historical keyword records. Existing production raw/crawler-UA/canonical checks; parameter and permanent deep redirect checks added. GSC actual indexing NOT RUN. |
| Visual / a11y | Previous lab four routes at 375px. New matrix captures first-fold PNG and objective checks for all 32 routes at 360/390/768/1024/1440. Actual report pending until CI completes. Field-label and 44px target diagnostics are advisory; subjective visual review, keyboard, touch, screen-reader, 200% zoom and WCAG contrast remain NOT RUN as full-site gates. |
| Performance | Four-route lab LCP/CLS/event-timing sample; not field CWV. No real-user INP or CrUX certification. |
| Release | Cloudflare main #282 deployment and live revision verified by production audit run 47631042610. New audit change must be independently verified. GSC NOT RUN. |
| AdSense | NOT VERIFIED: no publisher-account or eligibility evidence. Existing opt-in ad behavior is separate from AdSense acceptance; production checks must not generate impressions. |
| Maintenance | Existing GitHub monthly audit and patch monitor. No additional periodic job; visual matrix added to existing local and production checks. No new hosting or paid dependencies. |

## Interpretation
Do not mark all V2 gates PASS based on green CI. The visual matrix is an objective layout and screenshot collection gate, not a design or full accessibility certification. Only screenshots actually captured and inspected support visual acceptance. The production audit requires permanent redirects with preserved paths; failure must be fixed in hosting configuration if repository code cannot control it. Do not publish guessed game mechanics or redistribute unlicensed source records to make a completeness claim.

## First matrix run — 47631354501
160 screenshots captured and archived (artifact 15979787556). Four narrow-screen forms overflowed: spell calculator, weapon database, weapon AR lab and game evidence queue. Armor constraints had clipped fields at 1024px. Desktop 15px scrollbar width also produced false positives. Follow-up corrects intrinsic grid minima, input widths and scrollbar-aware assertions; it additionally gates visible clipped nodes and names 16 enemy-defense inputs. Re-run required; no pass claimed before evidence.

## Corrected matrix — run 47634040422
PASS: 160/160 first-fold PNGs, zero viewport or clipping failures, zero visible unnamed field detections. Artifact 15980594771. Merged #283 as 36816ae17d4727a00cd03d6003cd2e3df6d67f8e. Visual review of all 32 route first folds at 360px and 1440px using the actual archived images (64 captures in contact sheets): coherent palette, but excessively long database/spell evidence leads, the validation title below evidence panels, and four legacy headers lacking mobile menus; some 40–42px table actions and 19.8px disclosure summaries. Follow-up makes all main buttons/CTA anchors/summaries at least 44px, preserves detailed evidence in disclosures, moves validation heading first and restores mobile navigation from existing links. Promote visible field labels and target-height diagnostics to hard gates; re-test all 160 scenes. This is first-fold review, not full-task WCAG or five-width manual visual certification.

## Touch and navigation matrix — run 47635543994
PASS: 160/160 first-fold screenshots with the stronger field-name and 44px main-action gates. Artifact 15981369504; merged #284 as c3e9b03a3c733d74bb0e2414acb0a4ffa1e503ad. Next change adds a native keyboard skip link with real Tab/Enter browser checks for each of the 32 routes, and viewport-aware menu scrolling. This tests a specific keyboard task, not entire-site keyboard or WCAG compliance.
