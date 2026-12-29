export const CHAPTER_ENEMIES = {
  sun_jackal: { name: 'Sun Jackal', biome: 'desert', flying: false },
  rot_moth: { name: 'Rot Moth', biome: 'infected', flying: true },
  snow_owl: { name: 'Snow Owl', biome: 'tundra', flying: true },
  frost_lynx: { name: 'Frost Lynx', biome: 'tundra', flying: false },
  woolly_mammoth: { name: 'Woolly Mammoth', biome: 'tundra', flying: false },
  cinder_imp: { name: 'Cinder Imp', biome: 'volcanic', flying: false },
  ember_drake: { name: 'Ember Drake', biome: 'volcanic', flying: true },
  basalt_knight: { name: 'Basalt Knight', biome: 'volcanic', flying: false },
} as const;

export type ChapterEnemy = keyof typeof CHAPTER_ENEMIES;

export function isChapterEnemy(kind: string): kind is ChapterEnemy {
  return Object.prototype.hasOwnProperty.call(CHAPTER_ENEMIES, kind);
}
