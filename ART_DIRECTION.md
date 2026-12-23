# Ranger Danger art direction

## Established choice

The selected direction is **Kingdom Rush inspired ink & paint**, drawn in Canvas code. The approved Forest bear is the primary visual reference. The user chose it from six animated bear studies, then asked for the Forest roster in that same style.

Recovered from the November 13 art conversation, `01a1d5b8-283d-7b90-9946-6006fa451580`:

- `01a1d5bc-07de-75c3-b08c-e8ebd2aaf6d4`: asked for art that looks “a little more hand drawn and professional,” while still drawing it ourselves.
- `01a1d5db-f5d6-7600-8f92-d51465b01262`: “Kingdom rush has been my favorite”; requested the Ranger in that style.
- `01a1d702-0392-7732-971a-6bd799d6b4eb`: requested Forest enemies “in the same style,” calling the bear reference awesome.

The branch name `new-pixel-art` does not describe the chosen painting style.

## Visual requirements

- Strong, curved silhouettes with substantial bodies and limbs. Anatomy and pose should be readable before surface detail is added.
- Dark warm ink contours, broad painted highlights, and deep colored shadows. Use the bear's warm light and plum shadows as a reference; each biome may have its own material colors.
- Sculpt form with intentional highlight and shadow shapes. Gradients support those shapes rather than replacing them.
- Expressive faces, with eyes and brows large enough to read during play. Preserve the creature's identity and avoid generic geometric bodies.
- Use texture sparingly. Fine hatching, evenly repeated dots, and tiny scales cannot substitute for clear volumes.
- Distinct anticipation, strike, and recovery poses; feet contact the ground and foreground limbs do not cover the face unintentionally.
- Check the whole animation against the approved reference at game size and in an enlarged smooth painted preview.

## Source references

- `src/assets/art/forestEnemies/bear.ts`: primary approved painting and animation.
- `src/assets/art/forestEnemies/wolf.ts`, `spider.ts`, `wendigo.ts`: approved Forest roster.
- `src/assets/art/castleEnemies/rat.ts`: approved full rat rework and color variants.
- `src/assets/art/ironcap.ts`: established heavy enemy painting and weight.
- `scripts/bear-style-studies/render.js`: original six-style comparison. The selected `ink` study renders `drawForestBear` at three times resolution.
- `scripts/forest-enemy-study/study.js`: direct painted previews alongside game-size examples.

## Preview presentation

Enlarged painted studies must render from the drawing code at sufficient resolution and enable image smoothing. Do not enlarge a small gameplay raster with nearest-neighbor sampling and judge it as a painting. Always include a separate game-size check, since a detailed study can still become unreadable in play.

The repainted Desert roster was approved for the Desert levels. The Fungal Brute with its fast one-arm punch was approved as the infected turtle replacement. Keep these approved designs as biome references alongside the Forest bear.

## Forest chapter landmarks

The opening progression is Meadow, Forest, Deepwood Ruins, then Wendigo's Grove. Deepwood Ruins is a **castle approach**, with its own muted olive verges and exposed-earth terrain, a broad winding wagon road with muddy ruts, and clustered remnants of old cobblestone paving. A weathered twin-tower gatehouse anchors the northern approach; a roofless guard hall, collapsed bastion, and broken retaining walls flank the roads. Forest frames the edges. Avoid reusing the Forest ground with a few props, square paved courtyards, or thin translucent trails. Preserve broad fighting space and an open passage through the gate.

Deepwood ground art lives in `src/assets/art/deepwood/ground.ts`; raised architecture in `src/assets/art/deepwoodRuins.ts` shares painting helpers in `src/assets/art/deepwood/`. Layout and collision footprints live in `src/terrain/deepwoodRuins.ts`. Structures stream separately from the ground so their height and draw order remain readable. Inspect a smooth enlarged study rendered from the drawing code as well as the actual gameplay view.

The castle-approach roads are approved. Keep their width, route, and earth treatment. Rubble uses varied chipped masonry and fractured slabs, with small debris clustered at damaged foundations and collapsed timbers. Use restrained highlights, tight contact shadows, and occasional mortar or moss. Surviving paving sits partly buried in the dirt; avoid bright floating rectangles, identical faceted rocks, or uniformly scattered rubble.

Wendigo's Grove uses an open fighting clearing with weathered antler-carved standing stones. Keep the established Forest roster and painted palette. Grove art lives in `src/assets/art/forestLandmarks.ts`; `src/terrain/forestLandmarks.ts` routes the two levels' terrain layouts.

## Fissures — bleached desert

The user selected **C, Bleached desert**, from `scripts/fissures-terrain-study/`. Use pale clay, continuous muted fractures, sparse blue-green saguaro/barrel/prickly-pear cacti with lilac flowers, and warm golden sinking pools with soft curved banks. Keep ground detail quiet beneath enemies and the ranger. Quicksand outlines define the sinking surface; dry coves remain safe and enemies traverse normally. This treatment applies to Fissures (level 6). Art lives in `src/assets/art/fissures/`.

## Sand Dunes — golden sand and buried ruins

Continue the Fissures ink-and-paint treatment with warmer golden sand, broad softly shaded dunes, fine wind ripples, blue-green cacti, dry brush, bones, and sandstone strata. Rock clusters and broken pillars/walls are solid obstacles for ground actors; flyers pass over them. Larger elongated quicksand pools create risky shortcuts around connected dry routes. Keep the same sinking rules as Fissures. Sparse ruins foreshadow Desert Temple. Fissures now introduces the hazard with smaller, less frequent pools. Dunes art lives in `src/assets/art/sandDunes/`; the pool painter is shared in `desertQuicksand.ts`.

## Desert Temple — ruined sandstone courtyards

Continue the painted desert palette with cooler worn limestone paving, faded sage mosaics, settled sand, turquoise column bands, broken walls, and occasional sealed stone entrances. Keep the indoor chambers broad and visibly connected, with dry floors throughout and no quicksand. Flame grates glow and vent dust before firing. Sun pedestals telegraph quick half-circle beam sweeps with a countdown, charging ring, starting ray, and curved direction arrow; dormant guides are faint sage and active beams are bright warm gold. Carved stone dart ports use small bronze openings, turquoise accents, and rust-colored dashed warning lanes with direction arrows. Stonework and towers provide cover from beams and darts. Avoid modern neon or metallic sci-fi styling. Art lives in `src/assets/art/desertTemple/`.

## Menus and mission map

Use the Ranger’s Journal for menus and loading. Keep the saddle stitching, chestnut leather, brass corners, ivory paper and arrow bookmark. Victory adds olive sprigs beside the heading. Use loose journal paper for tower and tutorial cards. Keep Georgia titles, readable sans-serif labels, forest green primary actions and restrained bronze achievement marks. Use Gilded Enamel for menu buttons, with scalloped gilt edges, ivory secondary actions and deep spruce primary actions. Reserve the gold arrow and leaf flourishes for buttons with room beside the label.

Use the Frontier Scroll on the mission map. Preserve the worn parchment, turned wood rollers and brass bands around the existing map inset. The frame textures live in `public/landing/`. The shared journal layout in `src/assets/art/menuChrome.ts` keeps corners and trim at their intended scale. Sample menu textures smoothly even though gameplay sprites use nearest-neighbor filtering.

## In-game HUD — ranger equipment

The user rejected large ivory HUD panels and approved the second equipment study in `scripts/journal-hud-study/`. Preserve the compact gameplay layout with dark olive and leather plates, fine brass bevels, ivory key tags, and prominent illustrated tower icons. Keep labels readable against the world with warm cream text and a dark halo. Wave segments, health, coins, speed, selected build items, and locked items must retain their live behavior. Journal parchment remains the menu treatment. HUD art lives in `src/assets/art/equipmentChrome.ts`.
