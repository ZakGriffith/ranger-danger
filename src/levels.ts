export type Difficulty = 'easy' | 'medium' | 'hard' | 'oneHP' | 'endless';
export type Biome = 'grasslands' | 'forest' | 'infected' | 'river' | 'castle' | 'desert' | 'tundra' | 'volcanic';
export type Chapter = 'woodlands' | 'river' | 'desert' | 'infected' | 'ice' | 'lava';
export const CHAPTER_LABELS: Record<Chapter, string> = {
  woodlands: 'Meadow / Forest', river: 'River', desert: 'Desert',
  infected: 'Infected', ice: 'Ice', lava: 'Lava Mountain',
};

export const DEEPWOOD_RUINS_ID = 18;
export const WENDIGO_GROVE_ID = 19;
export const FORKS_ID = 4;
export const STONEBRIDGE_ID = 20;
export const NORTH_FALLS_ID = 21;
export const LOST_CITY_ID = 22;

export interface LevelDef {
  id: number;
  name: string;
  biome: Biome;
  chapter: Chapter;
  completion?: 'waves';
  x: number;
  y: number;
  connectsTo: number[];
  unlockCost: number;
  implemented: boolean;
  notes?: string;
  /** Boss levels get the crowned marker; the final one burns. */
  boss?: 'biome' | 'final';
  // Per-level spawn tuning (overrides CFG defaults)
  rampFactor?: number;   // how fast spawn interval tightens (lower = harder)
  minInterval?: number;  // spawn interval floor in ms
  waveSize?: number;     // enemies per wave
  clusterMax?: number;   // cap on group spawn sizes (prevents swarms on early levels)
  waveCount?: number;    // campaign waves including boss waves
}

// IDs identify saved medals and terrain; campaign position comes from this array.
export const LEVELS: LevelDef[] = [
  { id: 1, name: "Meadow", biome: 'grasslands', chapter: 'woodlands', x: 130, y: 350,
    connectsTo: [2], unlockCost: 0, implemented: true,
    rampFactor: 0.93, minInterval: 350, waveSize: 100, clusterMax: 4 },
  { id: 2, name: "Forest", biome: 'forest', chapter: 'woodlands', x: 175, y: 445,
    connectsTo: [18], unlockCost: 1, implemented: true, completion: 'waves',
    rampFactor: 0.91, minInterval: 320, waveSize: 110, clusterMax: 3 },
  { id: 18, name: "Deepwood Ruins", biome: 'forest', chapter: 'woodlands', x: 285, y: 500,
    connectsTo: [19], unlockCost: 2, implemented: true, completion: 'waves',
    rampFactor: 0.9, minInterval: 300, waveSize: 115, clusterMax: 3 },
  { id: 19, name: "Wendigo's Grove", biome: 'forest', chapter: 'woodlands', x: 295, y: 365,
    connectsTo: [4], unlockCost: 3, implemented: true, boss: 'biome',
    rampFactor: 0.89, minInterval: 280, waveSize: 120, clusterMax: 3 },
  { id: FORKS_ID, name: "The Forks", biome: 'river', chapter: 'river', x: 180, y: 255,
    connectsTo: [20], unlockCost: 4, implemented: true,
    rampFactor: 0.86, minInterval: 220, waveSize: 130, clusterMax: 2 },
  { id: STONEBRIDGE_ID, name: "Stonebridge", biome: 'river', chapter: 'river', x: 265, y: 185,
    connectsTo: [21], unlockCost: 5, implemented: true,
    notes: 'Take the stone arch or the shallow ford downstream. Both banks have room to build.',
    rampFactor: 0.86, minInterval: 220, waveSize: 130, clusterMax: 2 },
  { id: NORTH_FALLS_ID, name: "North Falls", biome: 'river', chapter: 'river', x: 230, y: 95,
    connectsTo: [5], unlockCost: 6, implemented: true,
    notes: 'Watch the falls. Swimmers ride the current and climb onto your bank.',
    rampFactor: 0.86, minInterval: 220, waveSize: 130, clusterMax: 2 },
  { id: 5, name: "The Castle", biome: 'castle', chapter: 'river', x: 120, y: 95,
    connectsTo: [6], unlockCost: 7, implemented: true, boss: 'biome',
    rampFactor: 0.9, minInterval: 300, waveSize: 90, clusterMax: 3 },
  { id: 6, name: "Fissures", biome: 'desert', chapter: 'desert', x: 385, y: 125,
    connectsTo: [7], unlockCost: 8, implemented: true,
    rampFactor: 0.89, minInterval: 280, waveSize: 95, clusterMax: 4, waveCount: 6 },
  { id: 7, name: "Sand Dunes", biome: 'desert', chapter: 'desert', x: 520, y: 90,
    connectsTo: [8], unlockCost: 9, implemented: true,
    rampFactor: 0.87, minInterval: 240, waveSize: 105, clusterMax: 4, waveCount: 6 },
  { id: 8, name: "Desert Temple", biome: 'desert', chapter: 'desert', x: 620, y: 165,
    connectsTo: [22], unlockCost: 10, implemented: true,
    rampFactor: 0.85, minInterval: 220, waveSize: 110, clusterMax: 3, waveCount: 6 },
  { id: LOST_CITY_ID, name: "The Lost City", biome: 'desert', chapter: 'desert', x: 550, y: 240,
    connectsTo: [9], unlockCost: 11, implemented: true, boss: 'biome',
    notes: 'Watch the cracked walls. When they fall, jackals can cut through the alleys.',
    rampFactor: 0.85, minInterval: 220, waveSize: 115, clusterMax: 3, waveCount: 6 },
  { id: 9, name: "Blighted Sands", biome: 'infected', chapter: 'infected', x: 430, y: 265,
    connectsTo: [3], unlockCost: 12, implemented: true, completion: 'waves',
    notes: 'Fungus is spreading across the dunes. Jackals take the paths, but moths fly over the roots.',
    rampFactor: 0.88, minInterval: 260, waveSize: 106, clusterMax: 2, waveCount: 3 },
  { id: 3, name: "Infected", biome: 'infected', chapter: 'infected', x: 430, y: 350,
    connectsTo: [23], unlockCost: 13, implemented: true,
    rampFactor: 0.88, minInterval: 250, waveSize: 120, clusterMax: 3 },
  { id: 23, name: "Spore Hollow", biome: 'infected', chapter: 'infected', x: 540, y: 330,
    connectsTo: [24], unlockCost: 14, implemented: true, completion: 'waves',
    notes: 'Spore clouds burst where the ring closes. Step outside before it vanishes.',
    rampFactor: 0.86, minInterval: 245, waveSize: 122, clusterMax: 3, waveCount: 4 },
  { id: 24, name: "The Blighted One", biome: 'infected', chapter: 'infected', x: 615, y: 300,
    connectsTo: [10], unlockCost: 15, implemented: true, boss: 'biome',
    notes: 'Use the gaps between nests. Leave an escape route when the Blighted One starts to charge.',
    rampFactor: 0.85, minInterval: 235, waveSize: 126, clusterMax: 3, waveCount: 4 },
  { id: 10, name: "Ice Cavern", biome: 'tundra', chapter: 'ice', x: 405, y: 430,
    connectsTo: [11], unlockCost: 16, implemented: true, completion: 'waves',
    notes: 'Watch for mist rising from cracks in the ice. A blast of cold will slow you down.',
    rampFactor: 0.86, minInterval: 240, waveSize: 108, clusterMax: 3, waveCount: 4 },
  { id: 11, name: "Frozen Lake", biome: 'tundra', chapter: 'ice', x: 420, y: 555,
    connectsTo: [12], unlockCost: 17, implemented: true, completion: 'waves',
    notes: 'If the ice cracks underfoot, get outside the ring before it breaks.',
    rampFactor: 0.85, minInterval: 230, waveSize: 112, clusterMax: 3, waveCount: 4 },
  { id: 12, name: "Blizzard Peak", biome: 'tundra', chapter: 'ice', x: 535, y: 420,
    connectsTo: [13], unlockCost: 18, implemented: true, completion: 'waves',
    notes: 'Ice spikes burst from the snow when the pale ring closes. Step outside the blue circle.',
    rampFactor: 0.84, minInterval: 220, waveSize: 116, clusterMax: 3, waveCount: 4 },
  { id: 13, name: "Glacial Depths", biome: 'tundra', chapter: 'ice', x: 600, y: 550,
    connectsTo: [14], unlockCost: 19, implemented: true, boss: 'biome',
    notes: 'When the crystals glow, sidestep the marked path of the frost wave.',
    rampFactor: 0.84, minInterval: 215, waveSize: 120, clusterMax: 3, waveCount: 5 },
  { id: 14, name: "Ashen Path", biome: 'volcanic', chapter: 'lava', x: 680, y: 440,
    connectsTo: [15], unlockCost: 20, implemented: true, completion: 'waves',
    notes: 'Watch the gaps between the burned trees. Drakes fly over the basalt.',
    rampFactor: 0.84, minInterval: 210, waveSize: 121, clusterMax: 3, waveCount: 5 },
  { id: 15, name: "Lava Fields", biome: 'volcanic', chapter: 'lava', x: 735, y: 240,
    connectsTo: [16], unlockCost: 21, implemented: true, completion: 'waves',
    notes: 'Collect the knights’ gold between assaults. Dodge the marked eruptions.',
    rampFactor: 0.83, minInterval: 205, waveSize: 124, clusterMax: 3, waveCount: 5 },
  { id: 16, name: "Dragon's Maw", biome: 'volcanic', chapter: 'lava', x: 820, y: 440,
    connectsTo: [17], unlockCost: 22, implemented: true, completion: 'waves',
    notes: 'Drake swarms come from different directions. Keep moving when the ground glows.',
    rampFactor: 0.83, minInterval: 200, waveSize: 128, clusterMax: 3, waveCount: 5 },
  { id: 17, name: "The Dark Citadel", biome: 'volcanic', chapter: 'lava', x: 820, y: 325,
    connectsTo: [], unlockCost: 23, implemented: true, boss: 'final',
    notes: 'Defend the causeways. Watch for eruptions from wave three and save room to dodge the Cinder King.',
    rampFactor: 0.82, minInterval: 195, waveSize: 132, clusterMax: 3, waveCount: 6 },
];

export function previousLevel(levelId: number): LevelDef | undefined {
  return LEVELS.find(level => level.connectsTo.includes(levelId));
}

export function campaignPosition(levelId: number): number {
  return LEVELS.findIndex(level => level.id === levelId) + 1;
}

export function isWaveOnlyLevel(levelId: number): boolean {
  return LEVELS.find(level => level.id === levelId)?.completion === 'waves';
}

export const DIFFICULTY_ORDER: Difficulty[] = ['easy', 'medium', 'hard', 'oneHP', 'endless'];

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  easy: 'Easy', medium: 'Medium', hard: 'Hard', oneHP: '1 HP', endless: 'Endless'
};

export const BIOME_LABELS: Record<Biome, string> = {
  grasslands: 'Grasslands', forest: 'Forest', infected: 'Infected', river: 'Riverlands',
  castle: 'Castle', desert: 'Desert', tundra: 'Tundra', volcanic: 'Volcanic',
};

/** One line of the ranger's notes per biome, read on the loading screen. */
export const BIOME_NOTES: Record<Biome, string> = {
  grasslands: 'Open grass and a few stands of trees. The trails come in from every side.',
  forest: 'Deep woods and narrow cuts between the trunks. Watch the gaps.',
  infected: 'Blighted ground. What grows here does not stay down.',
  river: 'Water splits the field. Hold the fords and keep the crossings walled.',
  castle: 'Old stone and a maze of walls. Something large lives inside.',
  desert: 'Sand, heat and buried things. Nothing here is as empty as it looks.',
  tundra: 'Ice and silence. Footing is poor and help is far away.',
  volcanic: 'Ash and fire. The last stand.',
};

export const MEDAL_COLORS: Record<Difficulty, { label: string; fill: number; hex: string }> = {
  easy:    { label: 'Bronze',  fill: 0xc47a3e, hex: '#c47a3e' },
  medium:  { label: 'Silver',  fill: 0xc8d0d8, hex: '#c8d0d8' },
  hard:    { label: 'Gold',    fill: 0xffd84a, hex: '#ffd84a' },
  oneHP:   { label: 'Diamond', fill: 0x7cc4ff, hex: '#7cc4ff' },
  // No medal awarded for Endless — entry exists so DIFFICULTY-keyed
  // Records type-check. The endless mode tracks high scores instead.
  endless: { label: 'Endless', fill: 0xc040c0, hex: '#c040c0' },
};

export const BIOME_COLORS: Record<Biome, { fill: number; label: string; textHex: string }> = {
  grasslands: { fill: 0x2a4a1e, label: 'Grasslands', textHex: '#5eaa3e' },
  forest:     { fill: 0x1a3a14, label: 'Forest',     textHex: '#3a7a2e' },
  infected:   { fill: 0x2a1a3a, label: 'Infected',    textHex: '#a040d0' },
  river:      { fill: 0x1e3a4a, label: 'River',      textHex: '#4a9aba' },
  castle:     { fill: 0x3a3a4a, label: 'Castle',     textHex: '#8a8aaa' },
  desert:     { fill: 0x5a4a28, label: 'Desert',     textHex: '#d4a84a' },
  tundra:     { fill: 0x2a3a4e, label: 'Tundra',     textHex: '#8ab4d0' },
  volcanic:   { fill: 0x4a1a1a, label: 'Volcanic',   textHex: '#d45a3a' },
};

// ---------- localStorage ----------
const STORAGE_KEY = 'td_medals';

export type MedalStore = Record<string, Record<Difficulty, boolean>>;

export function loadMedals(): MedalStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch { return {}; }
}

export function saveMedal(levelId: number, diff: Difficulty): void {
  // Endless mode has no win condition — no medal awarded. High scores
  // for endless live in their own localStorage namespace.
  if (diff === 'endless') return;
  const store = loadMedals();
  const key = String(levelId);
  if (!store[key]) store[key] = { easy: false, medium: false, hard: false, oneHP: false, endless: false };
  store[key][diff] = true;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    return;
  }
  // Engaged player just earned progress — ask the browser to mark this
  // origin's storage as persistent so it survives ITP / quota eviction.
  // Silent in Chrome (engagement-gated auto-grant); a small infobar in
  // Firefox; no-op in Safari. Storage works the same regardless.
  requestPersistentStorage();
}

/** Tracks across calls so we don't spam the browser. */
let _persistRequested = false;

/** Best-effort request to make this origin's storage persistent. The
 *  browser may auto-grant, prompt, or no-op depending on the engine —
 *  any outcome is fine because the underlying APIs work either way. */
function requestPersistentStorage(): void {
  if (_persistRequested) return;
  _persistRequested = true;
  try {
    const s = navigator.storage;
    if (s && typeof s.persist === 'function') {
      // Don't await — this isn't on any critical path.
      s.persist().catch(() => { /* user denied / unsupported — fine */ });
    }
  } catch {
    // Some private-browsing modes throw on storage access. Ignore.
  }
}

export function hasMedal(store: MedalStore, levelId: number): boolean {
  const medals = store[String(levelId)];
  if (!medals) return false;
  return Object.values(medals).some(v => v);
}

export function isLevelUnlocked(store: MedalStore, levelId: number): boolean {
  if (levelId === LEVELS[0].id || hasMedal(store, levelId)) return true;
  const previous = previousLevel(levelId);
  return previous !== undefined && hasMedal(store, previous.id);
}

export function totalMedals(store?: MedalStore): number {
  const s = store ?? loadMedals();
  let count = 0;
  for (const lvl of Object.values(s)) {
    for (const v of Object.values(lvl)) if (v) count++;
  }
  return count;
}
