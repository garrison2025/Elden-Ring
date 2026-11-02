# Status-proc-activated damage buffs · first implementation · 2026-11-02

## Scope

Adds **four special equipped effects and one active weapon-slot effect** to the existing Damage Calculator, distinct from an estimate that buildup may cross a threshold. Selecting an item or getting a predicted first-proc hit NEVER switches its buff ON. An actual nearby event (self, foe, other) must be confirmed by the player and elapsed time supplied. Near means **roughly 7 meters**. The effect is considered expired at exactly 20 / 30 seconds. There is no browser timer or background state; input always reflects user judgment.

| Effect | Proc | PvE | PvP | Window | Source |
|---|---|---|---|---|---|
| Lord of Blood's Exultation · talisman | Blood Loss | ×1.20 | ×1.12 | 20s | https://eldenring.wiki.gg/wiki/Lord_of_Blood%27s_Exultation |
| White Mask · head | Blood Loss | ×1.10 | ×1.06 | 20s | https://eldenring.wiki.gg/wiki/Blood |
| Kindred of Rot's Exultation · talisman | Poison or Scarlet Rot | ×1.20 | ×1.20 | 20s | https://eldenring.wiki.gg/wiki/Poison |
| Mushroom Crown · head | Poison or Scarlet Rot | ×1.10 | ×1.10 | 20s | https://eldenring.wiki.gg/wiki/Poison |
| Poisoned Hand · weapon in ACTIVE slot | Poison or Scarlet Rot | ×1.075 | ×1.05 | 30s | https://eldenring.wiki.gg/wiki/Poisoned_Hand |

Two head effects are exclusive through the real one-helm slot. Poisoned Hand checkbox means active hand slot, not inventory or any selected weapon; Build does NOT presume active stance. Talisman cap 4 remains. Lord + White Mask at 19s confirmed Blood proc yield ×1.32 PvE, at ≥20s both expire; PvP yields ×1.1872. Kindred + Crown + Poisoned Hand at 5s Poison proc yield ×1.419, at 25s only Poisoned Hand ×1.075, at ≥30s none. Blood and poison are separately evidenced events and timers; both may independently be active.

## Explicit limitations and release guardrails

These source values describe Attack Power game mechanics. The site's independent community-model damage formula is intentionally **untouched**, and this optional layer applies a transparent mathematical factor to its output rather than making a falsely exact game-client hit. Actual buff application stage, rounding, cross-effect exceptions, resuming after unequip, and event timing are NOT certified by Tarnished.dev. The preceding zero-decay status estimator does not simulate events or turn on procced effects.

**No paid API, cookies, timers, server/database or persistent effects state.** URLs may transmit explicitly confirmed event/elapsed state as a scenario, but URL source is user supplied and cannot prove events. Build transfers only eligible known head/talisman names and no triggered state. Status events are not detected automatically.
