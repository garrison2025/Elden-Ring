# Damage Calculator — offline recheck of original UNREVIEWED player evidence (2026-11-03)

## Existing feature and actual missing link

The single existing /damage-calculator/ page already has a **local player-combat transcription lab** that requires a calculated status/proc timeline, sample/date, App and Regulation version, platform, precisely aligned hit totals and explicit proc-hit indices. It fingerprints two different original PNG/JPEG/WebP screenshots with local SHA-256 and exports **UNREVIEWED-PLAYER-COMBAT-TRANSCRIPTION** JSON, without uploading the images. The capture remains live, unchanged.

**Missing**: there was no way for a reviewer to re-import a saved draft, check whether its model output still follows the supplied inputs, or reselect and rehash the original screenshots. This PR adds that independent offline check directly below the existing form, not a new route or fake game golden.

## Delivered workflow

1. The observer uses the existing multi-hit laboratory, transcribes game readings and saves the JSON. Original screenshots and recording must be kept separately.
2. Reviewer or observer chooses that exact v1 JSON under 1 MB and clicks **Recompute exported JSON**. The tool re-runs the **current** deterministic community first-proc timeline from original saved attack/target/move inputs, reported per-hit totals and proc positions; validates game versions, selected platform, date and fingerprint metadata, then canonical-compares all stored derived outcomes and safety flags. No external source or server involved.
3. Reviewer may reselect the **original** title and gameplay screenshots and click **Recheck JSON + both image hashes**. The existing screenshot file parser verifies PNG/JPEG/WebP byte signatures/extension/MIME, size max 12 MB, SHA-256 and exact original byte count. It displays **Bytes match / Mismatch** separately for each file. Different files do not become a match merely because they have the same filename.
4. The form clears stale results on ANY file selection change. It rejects malformed JSON, missing screenshot metadata, status flags changed to VERIFIED, fabricated model values, proc-index changes and missing files. After comparison the user may clear file selectors; the browser never uploads or stores selected bytes.

## Strict, qualified truth boundary

- **Self-consistent JSON does NOT prove it has never been edited.** User-supplied original hit numbers, sample date/platform, scene metadata and claimed screenshot hash values have no trusted signature or external anchor. A malicious actor can edit them and recompute a self-consistent file. The checker only detects contradictions with the *current community model* and forged safety flags.
- An original screenshot SHA-256 match proves **byte identity only**, not screenshot authenticity, correct game version or the identity/defense of the enemy, move, player stats, equipment and buffs.
- Both successful checks remain **UNREVIEWED**, independentlyReviewed=false, gameClientVerified=false and publicationApproved=false. Even zero numeric residuals are not an in-game golden.
- A changed implementation of the community model could make an older original export fail recheck. That means a comparison changed, **not** proof an old game client observation was wrong.
- There is no automatic verification status escalation, external reviewer impersonation, private file upload, database, localStorage, sessionStorage, paid API or scheduled maintenance.
- Web route remains /damage-calculator/ with **noindex,follow**. No new keyword pages, indexing release, structured SEO claim, or source data corpus is created.

## Tests and deployment gate

- Unit tests recreate a synthetic 3-hit community scenario, export and reimport it, reject internal model/residual/proc/status manipulation, and demonstrate that changed standalone metadata remains unauthenticated without actual original images.
- Real SHA-256 tests compare original synthetic PNG bytes, reject one-byte differences and differentiate JSON consistency from file identity.
- Chromium E2E tests use clearly synthetic QA fixtures, exercise JSON import, original hashes, invalidated previous success, tampered predicted model value, clear and 375px mobile viewport.
- Follow the existing PR green CI policy. Only merge after tests pass and verify the *exact* Cloudflare deployed SHA in deployment-info.json.

## Next missing evidence

A **real independently reviewed game-client capture** is still absent. The current recording lab starts from a manually constructed status timeline; it does not prove the declared weapon, enemy, buffs or NG cycle from screenshots. A credible gameplay golden requires original footage (ideally continuous), a game App/Regulation version screen and independently checked frame/hit timestamps, character & weapon stats, enemy identity and state, target negations and exact observable damage display.
