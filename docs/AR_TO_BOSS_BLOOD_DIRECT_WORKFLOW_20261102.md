# Weapon AR → named Boss Blood Loss workflow — 2026-11-02

## User-visible improvement

After a sourced, requirement-valid v1.17 weapon AR calculation, the AR result now offers two direct next steps: **Godrick the Grafted** and **Malenia phase 1**. Clicking a specific Boss carries the *same five attack AR channels*, source family, exact selected source-defined variant/affinity, upgrade level, 1H/2H grip and five character stats to the existing Damage Calculator, opens the Boss step, and preselects that one NG-solo community encounter.

This means the player does **not** need to retype their weapon or reselect the Boss. The return link to Weapon AR retains the exact source-selected variant for reloading from the pinned public dataset. No account, database, persistence, paid API or server-side code is introduced.

## Explicit evidence boundary

- Source-context fields are **editable URL metadata**; they are not proof of a game-client sample. The AR tool still offers Boss navigation **only for a pinned-source AR calculation with known requirements met**. Fictional/local-source AR modes and unmet minimum weapon stats cannot expose Boss continuation.
- The transferred `boss_ngsolo` route is exactly one ID from the preexisting community Boss references. Duplicate, unknown or other-journey IDs are ignored. Selection imports only the selected ID: the page shows a community threshold **preview**, never automatically clicks Apply, never fills `damage-timeline-threshold` or status correction, and never estimates combat results.
- If the weapon is one of the already accepted 11 finite innate Blood Loss community references, the page may *suggest the name-matched reference row only*. Any upgrade, Blood/Occult/Poison/Cold affinity, Arcane scaling or skill-specific per-hit status buildup remains UNKNOWN. Base-to-effective copy still requires explicit player confirmation; real per-hit attack values must be entered before computing a status proc.
- Source name alone or AR does not imply the weapon causes Blood Loss under the player's selected variant. Even a matched family is not an authenticated per-hit status proof.
- Named Boss sources are first journey (NG) and solo only. No automatic enemy defenses, damage negation, FP availability, animations, frame timings, status resistance corrections beyond the already sourced first threshold or Regulation 1.17.3 game-client parity are claimed.
- When copying a **manual Damage scenario URL**, a selected Boss can be included as the same untrusted *selection hint*. This does not serialize a hidden status calculation or authenticate source data. The final URL length is capped **after** appending both weapon context and Boss route, avoiding rejected oversized shares.

## Review and verification

Pure source-ID URL tests cover two known Boss IDs; correct five-channel AR and full weapon/stats roundtrip; rejected unknown, duplicated, malformed and non-Damage URLs; and source-gated AR result buttons. Real headless Chromium checks navigate directly to both documented bosses with the same AR context, verify 376 physical AR/zero unlisted channels, intact +25/2H/stats, source-only 45 innate passive lookup, **blank effective buildup**, **unchanged fictional multi-hit status threshold 200**, no first-proc calculation, and fail-closed duplicate IDs.

The implementation does not change any already verified 487 weapon weights, requirement data, 11 cited passive numbers, earlier v1.17 AR checks or community Boss source evidence. Experimental damage remains `noindex`. Do not call a GitHub merge a Cloudflare deployment until the served HTML is separately inspected.
