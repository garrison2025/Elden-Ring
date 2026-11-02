# Successive-hit conditional combat mechanics · 2026-11-02

New **manual confirmed active tier** selector in Damage Calculator. User-supplied tier 0/1/2/3, not a hit-count approximation. Source wiki.gg states the thresholds depend on weapon-specific attack points, special moves, multi-hits and variable time decay. The tool therefore never fabricates an automatic tier from button presses or attack rate.

| Buff | Tier 0 | Tier 1 | Tier 2 | Tier 3 | Source |
|---|---:|---:|---:|---:|---|
| Winged Sword Insignia | ×1 | ×1.03 | ×1.05 | ×1.10 | https://eldenring.wiki.gg/wiki/Winged_Sword_Insignia |
| Rotten Winged Sword Insignia | ×1 | ×1.06 | ×1.08 | ×1.13 | https://eldenring.wiki.gg/wiki/Rotten_Winged_Sword_Insignia |
| Millicent's Prosthesis | ×1 | ×1.04 | ×1.06 | ×1.11 | https://eldenring.wiki.gg/wiki/Millicent%27s_Prosthesis |
| Thorny Cracked Tear | ×1 | ×1.09 | ×1.13 | ×1.20 | https://eldenring.wiki.gg/wiki/Thorny_Cracked_Tear |

Thorny tear requires explicit user confirmation that the Flask buff is still active; original effect lasts up to 180 seconds. No background timer or automatic expiry is invented. Winged/Rotten exclusive; Millicent can pair with either. Millicent also passively gives +5 DEX; any adjusted damage requires user-confirmed AR computed **with +5 DEX**, regardless of tier, because the base AR calculator handoff is not automatically retested/adjusted here.

With confirmed tier 3 and already-adjusted AR: Rotten (×1.13) × Millicent (×1.11) × Thorny (×1.20) = ×1.50516, used only as a documented conditional *what-if* factor. Real game intermediate Attack Power stages, per-hit rounding, tier decay, status procs and game-client parity remain unsupported. The previously tested five-channel base damage and other calculators are unchanged. No paid API/server.
