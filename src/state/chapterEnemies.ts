export const CHAPTER_ENEMIES = {
  sun_jackal: { name: 'Sun Jackal', biome: 'desert', flying: false },
  rot_moth: { name: 'Rot Moth', biome: 'infected', flying: true },
  frost_lynx: { name: 'Frost Lynx', biome: 'tundra', flying: false },
  woolly_mammoth: { name: 'Woolly Mammoth', biome: 'tundra', flying: false },
  ember_drake: { name: 'Ember Drake', biome: 'volcanic', flying: true },
  basalt_knight: { name: 'Basalt Knight', biome: 'volcanic', flying: false },
} as const;

export type ChapterEnemy = keyof typeof CHAPTER_ENEMIES;

export function isChapterEnemy(kind: string): kind is ChapterEnemy {
  return Object.prototype.hasOwnProperty.call(CHAPTER_ENEMIES, kind);
}

// Unfinished missions are only accessible via direct testing or Unlock All.
// The first entry also leads packs.
export const ENEMY_PREVIEWS: Partial<Record<number, readonly [ChapterEnemy, ChapterEnemy?]>> = {
  22: ['sun_jackal'],
  9: ['sun_jackal', 'rot_moth'],
  23: ['rot_moth'],
  24: ['rot_moth'],
  10: ['frost_lynx'],
  11: ['frost_lynx', 'woolly_mammoth'],
  12: ['frost_lynx', 'woolly_mammoth'],
  13: ['frost_lynx', 'woolly_mammoth'],
  14: ['ember_drake'],
  15: ['ember_drake', 'basalt_knight'],
  16: ['ember_drake', 'basalt_knight'],
  17: ['ember_drake', 'basalt_knight'],
};
