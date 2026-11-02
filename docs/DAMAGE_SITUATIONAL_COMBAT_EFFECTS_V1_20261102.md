# Special combat equipment effects · conditional implementation (2026-11-02)

**New user-facing feature:** Damage Calculator has an independent situational combat effect editor. Seven source-backed talismans and two eligible DLC chest armors can be equipped and their explicitly activated effects inspected. Build Planner can hand off equipped supported effects to Damage via a bounded encoded local query; it never imports fake attack AR or guesses move types. Existing base community defense formula and previous source benchmarks are unchanged.

## Implemented multiplier conditions
| Item | PvE | PvP | Active only when | Source |
|---|---:|---:|---|---|
| Claw Talisman | ×1.15 | ×1.075 | Jump melee attack | https://eldenring.wiki.gg/wiki/Claw_Talisman |
| Axe Talisman | ×1.10 | ×1.10 | Fully charged MELEE heavy attack, not skills/spells or projectiles | https://eldenring.wiki.gg/wiki/Axe_Talisman |
| Shard of Alexander | ×1.15 | ×1.15 | Damaging skill hit | https://eldenring.wiki.gg/wiki/Shard_of_Alexander |
| Warrior Jar Shard | ×1.10 | ×1.10 | Damaging skill hit, excludes Shard of Alexander | https://eldenring.wiki.gg/wiki/Warrior_Jar_Shard |
| Two-Handed Sword Talisman | ×1.15 | ×1.10 | 2H melee attack, excludes paired stance/skills/spells | https://eldenring.wiki.gg/wiki/Two-Handed_Sword_Talisman |
| Ritual Sword Talisman | ×1.10 | ×1.10 | Full HP at actual hit | https://eldenring.wiki.gg/wiki/Ritual_Sword_Talisman |
| Godfrey Icon | ×1.15 | ×1.15 | Actually charged Comet, Magic Glintblade or Night Comet (three individually eligible wiki-listed sorceries) | https://eldenring.wiki.gg/wiki/Godfrey_Icon |
| Raptor's Black Feathers | ×1.10 | ×1.05 | Jump melee, chest slot | https://eldenring.wiki.gg/wiki/Raptor%27s_Set |
| Gravebird's Blackquill Armor | ×1.10 | ×1.05 | Jump melee, chest slot; mutually exclusive with Raptor chest | https://eldenring.wiki.gg/wiki/Gravebird_Set |

Active multipliers stack **multiplicatively** as a bounded **what-if after the existing community model**; this is deliberately not a claimed exact game-client final damage or full competitor parity, because game rounding/effect stage ordering and special skills are not universally verified. An eligible but unmapped charged skill/incantation or PvP Axe Holy damage suppresses adjusted final numbers; displays explanation instead. Item count 4 talismans max, no duplicated items, known pair exclusion enforced. Unknown equipment never gets silent 0 or fake bonus. No paid APIs, external runtime databases, or animations.

**Manual scenarios to try:** Claw + Raptor against jumping PvE should show ×1.265; switch to PvP ×1.12875; charged heavy + Axe ×1.1 (but not charged skill); Shard of Alexander skill ×1.15; Godfrey + charged Comet ×1.15; invalid Alexander + Warrior combination shows error. Changing to normal hit deactivates Claw and both chest jump bonuses. Previous site-verified base per-hit results unaffected.

## Added true aura vs body effect categories

The controls explicitly choose one Aura Buff and one Body Buff. Variant labels distinguish Golden Vow incantation versus Ash-of-War skill: **incantation ×1.15 PvE/×1.075 PvP for 80 seconds** (https://eldenring.wiki.gg/wiki/Golden_Vow) versus **skill ×1.115 PvE/×1.025 PvP for 45 seconds** (https://eldenring.wiki.gg/wiki/Skill%3A_Golden_Vow). A player cannot activate both in this selector.

Body choice: **Flame, Grant Me Strength** multiplies Physical and Fire channels ×1.20 PvE/×1.15 PvP for 30s (https://eldenring.wiki.gg/wiki/Fire). Alternative **Exalted Flesh** enhances Physical only ×1.20/×1.15 for 30s (https://eldenring.wiki.gg/wiki/Buff). The body choices are mutually exclusive. Durations are DOCUMENTATION only: the app neither starts auto timers nor asserts a buff still active based on past input.

For multi-channel attacks, existing independently computed after-negation Physical, Magic, Fire, Lightning, Holy are multiplied separately: e.g., baseline Physical 175 / Magic 175, Golden Vow incantation plus Flame, Grant Me Strength gives Physical 175×1.15×1.2=241.5, Magic 175×1.15=201.25, total 442.75 rather than incorrectly multiplying the Magic channel by the Fire/Physical body buff. This is an optional what-if, not a newly certified game-client damage result. Missing per-channel base data must suppress final totals.
