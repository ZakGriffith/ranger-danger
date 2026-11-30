# Enemy navigation regression checks

Run `npm run dev`, then open `/scripts/navigation-check/page.html` on the printed local URL. The page reports progress and ends with a JSON report. A successful run ends with `COMPLETE: 5112 passed / 0 failed`.

The fixture loads the game's procedural art and PNG overrides, constructs real `Enemy` and `Boss` instances, and advances Phaser Arcade Physics against static collision bodies. It does not approximate enemy dimensions from sprite appearance.

Coverage:

- All 32 regular enemy kinds, 12 boss configurations, and two enlarged desert guardian bodies.
- North, south, east, and west movement through a one-tile passage.
- Straight corridors, off-center entrances, and a passage with two bends.
- Full-tile walls, trees, water/rock, cactus/trap tiles, temple blocks, and Castle architecture.
- General AI pursuit, Castle navigation, and shared ground steering for the Desert roster.
- Flying enemies continue to ignore obstacles.
- Arrival and penetration checks use collision-body centers and bounds. Stuck-recovery teleports are disabled so they cannot disguise a navigation failure.

The test isolates traversal: combat-specific Desert behavior is suppressed in the general-AI fixture and tested through shared ground steering separately. Boss traversal uses the same steering called by their chase behavior, without triggering boss abilities. Attack correctness is covered by the separate combat regression scripts. These fixtures do not measure crowd behavior or every possible procedural map.

Before the fixes, the initial 792-case north/south matrix exposed 69 failures. Expanding the matrix then exposed 144 additional Desert corner failures. The final matrix covers 5,112 cases, all passing.
