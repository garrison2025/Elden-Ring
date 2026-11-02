# Per-hit status / damage phase timeline — 2026-11-02

**Release status: EXPERIMENTAL / noindex.** Separate local-only timeline on the Damage Calculator. No game-client or Tarnished.dev same-input accuracy claim.

## Contract

- Reuse five manual AR channels, all eight enemy defenses/negations, attack physical subtype, stage factors and frame FPS.
- Accept up to eight moves and up to 200 hits, exact motion value per hit (or explicit uniform MV), explicit status buildup per landed hit (zero must be entered). Never infer buildup from weapon name.
- User enters first-proc threshold and starting buildup; assume zero decay, honor immunity.
- Crossing hit is TRIGGER_HIT. The crossing hit retains pre-proc damage factors; only later hits become AFTER_FIRST_PROC.
- Optional **manual scenario inputs** set post-proc pre-defense attack factor, post-negation taken-damage factor, and one-time additional proc burst HP damage. Nothing is inferred as a game default.
- After first crossing, new threshold/meter/resistance growth and repeated procs are UNMODELED. No real hit timestamps or triggered-buff expiry calculation. Separate equipment controls still require actual player-confirmed nearby status events and are never toggled by this preview.
- Existing manual formula, existing DPS/moveset and static status estimator remain unchanged. No paid services or background jobs.

## Arithmetic fixture (not real weapon data)

Physical AR 200, zero defense/negation, hit MV 50/100/150 and buildup 80/120/40; threshold 200. Hit damages baseline 90/180/270, proc on hit 2. User sets 2x post-proc attack factor: 90/180/540; manually supplied proc event burst 50: total 860; 60 entered frames at 60FPS gives scenario DPS 860.

**Promoting accuracy requires** actual versioned motion values, per-hit buildup, enemy thresholds/decay/resistance correction, proc HP burst, buff duration and rounding, plus independent controlled in-game golden fixtures. Until then this is exclusively a hypothetical calculator.
