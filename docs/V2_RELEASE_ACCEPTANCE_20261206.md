# V2.0 release acceptance ledger — 2026-12-06
Basis: user project V2.0 dated 2026-10-30, sections 9, 11, 12 and 13; current main before this audit change: 0fcbcaaf0bc21332fc558d006ab77e5a51f90d83. User-accepted numerical comparator is the public Tarnished.dev v1.17 rendered site, not current game-client certification.

| Gate | Evidence / disposition |
|---|---|
| Data / Legal | PARTIAL / BLOCKED for unconditional redistribution. Optional pinned community regulation and armor references, local import, explicit provenance. Software license is not data permission. No blanket game-data redistribution clearance claimed. |
| Formula / Golden | PARTIAL. Existing unit/static and real-browser source tests; exact-source observations remain bounded. No full current-client parity or complete enemy/skill/spell model. |
| Frontend / Task | Existing task smoke tests. Per-slot AR, known-effect scenario and catalyst display merged #282. Full equipped combat simulation not certified. |
| SEO | 29 reviewed index routes, three noindex routes, 130 historical keyword records. Existing production raw/crawler-UA/canonical checks; parameter and permanent deep redirect checks added. GSC actual indexing NOT RUN. |
| Visual / a11y | PASS for scoped production matrix: 160/160 screenshots, no overflow, named fields and main action height >=44px (47636350952). PR #285: 32/32 native Tab/Enter skip links passed (47636480984). First-fold manual review 64 captures from #283. New diagnostics: solid-background contrast and 640/320 CSS viewport equivalents; pending CI. Not complete text resizing, full keyboard tasks, screen-reader or WCAG certification. |
| Performance | Four-route lab LCP/CLS/event-timing sample; not field CWV. No real-user INP or CrUX certification. |
| Release | Main #284 revision c3e9b03a3c733d74bb0e2414acb0a4ffa1e503ad and live production matrix verified (47636350952). #285 merged as 5585b0b4ae95444f6eaf9d4cf730c7215943e994 after all nine checks, new live audit pending. GSC NOT RUN. |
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

## Keyboard acceptance and additional diagnostics — 6 December 2026
PR #285 run 47636480984: 160 screenshots, 32 keyboard skip-link cases, zero failures; artifact 15982072290. #284 production run 47636350952 artifact 15982615070 passed. Add an actual computed sRGB contrast diagnostic for resolvable opaque solid backgrounds (WCAG 2.2 SC 1.4.3), explicit unknown counts, and 64 narrow CSS viewport reflow scenarios (640px and 320px; SC 1.4.10). These are advisory evidence and do not equate to a full WCAG pass or actual 200% text resizing. Do not change gate scope to manufacture a pass. W3C: https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html and https://www.w3.org/WAI/WCAG22/Understanding/reflow.html and https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html .

## First contrast/reflow diagnostic — 47636835942
Artifact 15982187630: 160 layout and 32 keyboard checks passed, 60/64 narrow reflow scenarios passed. At 320px: home/updates footer links overflow; validation-status long code text overflows; damage document scroll width 335px. Contrast diagnostic produced **zero evaluated, 7,353 unresolved**; zero low counts therefore provide no positive contrast evidence. Fix the computed background blending check, require nonzero coverage, report checked and unresolved counts, and promote reflow to a required gate. Correct public update monitoring copy to monthly. Re-test before merging.

## Corrected diagnostic — 47639370774
160 layout screenshots and 32 keyboard checks passed. Solid-background contrast: 6,637 evaluated, zero below thresholds, 716 unresolved; this is not a full WCAG pass. Reflow: 63/64 passed; validation-status at 320px still had a 344px document scroll width. Apply a route-scoped narrow reflow fix to long source text, grid minima and action wrapping, and collect overflowing text range diagnostics if the gate fails. No clipping or relaxation of the overflow gate. Final merge requires all checks green; remaining source rights/coverage and full accessibility are recorded limitations, not claims of completion.
