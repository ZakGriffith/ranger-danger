# Gameplay backlog

## Level duration and economy — deferred

Recorded November 23, 2026. The user requested keeping this proposal for later; do not implement it as part of other enemy or art work.

### User goal

Make whole level playthroughs last approximately 2–3 minutes early in the campaign, progressively increasing toward 10 minutes in the late levels that have not been built yet. The preceding discussion assumes these are whole-level targets at normal game speed, including build breaks and bosses; confirm that interpretation when implementing.

### Proposed duration targets

These intermediate targets are a proposal, not approved balance values:

| Level group | Target |
| --- | --- |
| Meadow | 2–3 minutes |
| Forest / Infected | 3–4 minutes |
| Rivers / Castle | 4–5 minutes |
| Desert | 5–7 minutes |
| Future Tundra | 7–9 minutes |
| Future Volcanic finale | 9–10 minutes |

### Proposed implementation

- Give waves target durations, enemy budgets, and simultaneous-enemy limits. Pace spawning toward the target, then require remaining enemies to be defeated; let effective builds finish somewhat faster.
- Tune wave count, quota, spawning cadence, build breaks, and boss duration together. Avoid padding time with idle waits or excessive enemy health.
- Revisit the current difficulty ramp every 12 seconds. Longer waves should not automatically spend most of their duration at maximum pressure; consider encounter progress as a pacing input.
- Budget regular-enemy gold, wave rewards, and mini-boss bounties together. Adding enemies should not automatically multiply purchasing power.
- Preserve starting and early-wave income so players can establish defenses. Longer levels should allow intentional additional building and upgrades.
- Balance around intended purchases before each boss. Current reference costs: basic tower 60 gold, upgrades 60 then 110, total fully upgraded tower 230.
- Measure actual clear times, spending, unspent gold, and difficulty across builds and selected difficulty modes before finalizing values. No measured current level durations have been established by this discussion.

### Current implementation references

- `src/levels.ts`: per-level enemy quotas, interval floors, spawn ramp factors, wave counts, and cluster limits.
- `src/config.ts`: initial spawn interval, timed ramp, starting build delay, wave breaks, boss preparation, and tower prices.
- `src/systems/SpawnSystem.ts`: spawn cadence, wave-end pressure, quotas, and boss transitions.
- `src/state/WaveState.ts`: wave lifecycle.
- `src/entities/Enemy.ts`, `src/systems/CoinSystem.ts`, and `src/systems/DesertEncounterSystem.ts`: enemy rewards, coin collection, and desert guardian bounties.

## Fissures terrain overhaul — C implemented

Selected December 3, 2026: C, bleached desert, from the sunbaked badlands, red-rock desert, and bleached desert studies.

- Repaint the Fissures ground, fissures, cactus variants, and quicksand in the established ink-and-paint style.
- Quicksand must form continuous, irregular liquid pools with curved banks, like the organic river treatment. Avoid visible tile outlines and square patches.
- Match quicksand gameplay to the visible curved shoreline, including dry coves and corners. No invisible square boundaries.
- Preserve quicksand traversal for enemies and maintain navigable dry routes for the ranger.
- Implemented for Fissures (level 6): pale clay ground with continuous fractures, three blue-green cactus forms with lilac flowers, and slowly animated golden quicksand pools.
- Shared curved outlines drive painting, build reservations, and sinking detection. Quicksand is traversable at 35% ranger speed, with fatal submersion after nine simulated seconds and 1.5-second recovery on solid ground. Enemies remain unaffected; generation preserves dry starting routes.
- Visual studies live in `scripts/fissures-terrain-study/`; production art lives in `src/assets/art/fissures/`, with placement in `FissuresTerrainSystem`.

## Quicksand — consistent sinking timer

Selected approach A: a consistent nine-second submersion timer throughout desert levels. Movement is 35% of normal while inside; moving and standing sink at the same rate. Dry land restores movement immediately and clears sinking over 1.5 seconds, so briefly stepping out cannot instantly reset danger. Build/menu pauses freeze sinking. A countdown meter, body submersion, and contact ripples show the danger; full submersion causes defeat regardless of remaining HP or hit invulnerability. Building on quicksand remains forbidden.

## Desert environment progression — implemented

Selected approach 1: teach quicksand gently in Fissures, then increase terrain pressure in Sand Dunes.

- Fissures: at most one pool per 512-world-pixel chunk, with a seeded chance to skip the chunk entirely. Pool radii reduced from 59–87 / 37–58 to 36–53 / 24–34 world pixels.
- Sand Dunes: two elongated pools per chunk, with radii 118–160 / 48–70; organic bank geometry drives both painting and sinking detection. Broad shaded dune ground replaces the older tiled sand art.
- Sandstone clusters, broken columns, ruined walls, fallen masonry, sparse cacti, and small ground details establish a distinct golden desert. Solid pieces block ground actors and reserve build tiles, using existing desert obstacle destruction/navigation rules.
- Empty chunk borders connect dry routes throughout the streamed world; pool separation and obstacle margins preserve space around banks. Generation also checks dry access near spawn. Existing enemy traversal and the nine-second sinking timer are unchanged.
- Shared pool placement/animation lives in `DesertPoolSystem`; Sand Dunes placement lives in `SandDunesSystem`.

## Desert Temple environment — indoor traps

- Painted cracked paving and faded mosaics, settled sand, columns, short ruined corner walls, and sealed entrances. The temple is indoors: no quicksand. Four broad chamber openings and empty chunk borders preserve dry routes; solid stone blocks walkers while flyers retain traversal.
- Flame vents reserve walkable floor tiles against construction. They warn for 1.6 seconds, burn for 1.9 seconds, then rest for 8.5 seconds. Farther courtyards can contain staggered pairs.
- Sparse sun pedestals activate every ten simulated seconds: a two-second warning, one 180-degree sweep over 1.5 seconds, then 6.5 seconds at rest. Each activation continues from the previous sweep's ending direction. A countdown, charging ring, starting ray, and curved direction arrow telegraph the sweep. Solid terrain and actual tower bodies stop it; destroyed pedestals stop emitting.
- Beams can hit the ranger and enemies once each per activation: 12 ranger damage, 10 regular-enemy damage, and 6 guardian/boss damage. Swept collision covers skipped render frames. Enemy hits use normal combat damage, loot, player/wave kill credit, and boss completion/reward paths; invulnerable mirages retain their existing resolution rules.
- Wall-mounted dart ports replace the removed quicksand. Marked firing lanes warn for 1.7 seconds, then fire three physical darts 420ms apart before a 9.5-second rest. Darts travel at 230 world pixels/second for at most 240 pixels, stop at solid cover, and use swept collision against the ranger. Destroyed launchers stop firing; missed projectiles expire. Dart launchers occupy chambers without beam pedestals to limit overlapping patterns.
- The selected trap set is wall darts, flame vents, and beams. Falling stones were rejected.
- Hazard clocks use simulated time, freeze during build/menu pauses, and reveal newly seen traps with a grace period. Warnings are harmless. Flame vents and darts hurt the ranger; beams can be used against enemies. Ranger damage shares an 850ms interval to prevent overlapping traps from stacking simultaneous hits.
- `DesertTempleSystem` owns generation; `TempleHazardSystem` owns shared ranger trap damage; `TempleDartSystem` owns launchers and projectiles; `TempleBeamSystem` owns warned sweeps and enemy hits; `TempleHazardState` owns reveal timing and phase sampling. Checks cover seeded layouts, dry access, off-screen enemy approaches, build reservations, volleys, sweep windows, once-per-target damage, normal rewards, cover, pause, ground seams, and art clipping.
