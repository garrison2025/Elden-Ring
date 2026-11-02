# Cited innate Blood Loss expansion and bounded multi-hit Boss first-proc flow

Date: 2026-11-02. Scope: community Elden Ring weapon passive reference **only**, no current Regulation 1.17.3 client parity, no automatic affinity/Arcane/per-hit game data.

## Direct source expansion: 3 to 11 individual weapon references

| Weapon | Source-reported innate base Blood Loss | Exact community page |
|---|---:|---|
| Uchigatana | 45 | https://eldenring.wiki.gg/wiki/Uchigatana |
| Morning Star | 50 | https://eldenring.wiki.gg/wiki/Morning_Star |
| Flamberge | 55 | https://eldenring.wiki.gg/wiki/Flamberge |
| Nagakiba | 45 | https://eldenring.wiki.gg/wiki/Nagakiba |
| Scavenger's Curved Sword | 45 | https://eldenring.wiki.gg/wiki/Scavenger%27s_Curved_Sword |
| Great Knife | 38 | https://eldenring.wiki.gg/wiki/Great_Knife |
| Spiked Spear | 50 | https://eldenring.wiki.gg/wiki/Spiked_Spear |
| Great Stars | 55 | https://eldenring.wiki.gg/wiki/Great_Stars |
| Spiked Caestus | 45 | https://eldenring.wiki.gg/wiki/Spiked_Caestus |
| Bloodhound's Fang | 55 | https://eldenring.wiki.gg/wiki/Bloodhound%27s_Fang |
| Hand of Malenia | 50 | https://eldenring.wiki.gg/wiki/Hand_of_Malenia |

Each new entry was checked against its **individual** Eldenpedia weapon page's passive effects, not automatically copied from a potentially conflicting all-weapons listing. The current 487 +0 community weapon catalog is unchanged, because attack power, requirements and scaling grades are distinct concepts from status buildup. The reference picker is neither a complete weapon-status database nor an on-hit truth assertion. In particular, innate base values can diverge from actual effective per-hit application on Blood/Poison/Occult affinities, Arcane-sensitive skills, dual hits and multi-hit attacks. Users still explicitly attest when copying the displayed value into their actual-hit input.

Excluded: Reduvia, where the community category Blood Loss overview reports 30 but the individual weapon page reports 50, and Hookclaws, where the top passive description omits a number while its Standard +0 upgrade table reports 60 and the heading +0 attack value disagrees with its table. Do not silently resolve these conflicting fields as game-client verified. New citations and potential review can be tracked separately from already-closed v1.17 item checks.

## Multi-hit boss first Blood Loss – practical feature

Rather than requiring non-existent animation frames, the new browser-only calculator accepts **2–8 actual effective per-hit buildup numbers** in attack order, allows 1–10 attacks of the same pattern (at most 80 hits), and uses the existing `estimateFirstStatusProc` model for the earliest first Blood Loss crossing at community-sourced NG/solo Godrick or Malenia phase-1 threshold. It reports the **attack number and hit within attack**, not an unsupported time/DPS estimate.

Examples, hypothetical actual per-hit buildup `[45, 22.5, 22.5, 45]`: Godrick at threshold 318 crosses on attack 3 / hit 2 (overall landed hit 10); Malenia phase 1 at 421 crosses on attack 4 / hit 1 (overall landed hit 13). Values are mathematical conditional results with zero buildup decay; real gameplay may have time-dependent status loss and status immunity, as well as move-conditional multipliers.

## Optional skill-factor proposal

The existing community reference for `Repeating Thrust` documents four status application factors `[100%,50%,50%,100%]`, or 300% total status per skill. Separately, prior comparison prose on a Fandom page was observed to say 200%, an unresolved source discrepancy. Source: https://eldenring.wiki.gg/wiki/Repeating_Thrust. The UI labels the skill factors as a **proposal**, not independently verified current-game values. The player must explicitly assert that their attack really is this skill and that they know the **integer effective base buildup before per-hit factors**. The tool then fills the pattern input only, no hidden attack animation frames, DPS, weapon eligibility, or automatic calculation. User changes to that base invalidate the old proposal.

## Fail-closed behavior and tests

- Only existing two NG-solo community Boss IDs accepted; unsupported NG+/co-op or another Boss is never inferred.
- Reject blank or 1-hit patterns, more than 8 landed hits, negative/scientific/over-three-decimal numbers, all-zero statuses, and attack repeat count outside 1–10.
- Manual status sequences do not auto-adjust to a picked weapon, AR, enemy defense, equipped buffs, specific skill accessibility, or current client version.
- Switching Boss or modifying the pattern clears stale calculations. User confirmation resets after proposing the community skill pattern; changed effective base requires fresh confirmation.
- A special-source marker cannot promote a community value to an independent in-game golden or automatically remove the `noindex` gate. Existing closed weapon/AR/armor checks remain untouched.
- Source model tests and the real Chromium workflow verify expansion to 11 entries, explicit no-automatic-copy, Godrick attack 3/hit 2, Malenia attack 4/hit 1, zero-only rejection, skill confirmation and no fabricated frames.

All calculations are local. No external paid service, API, database or persistent storage added. Cloudflare Pages online publication must be separately checked after squash merge.
