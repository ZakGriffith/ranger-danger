import type { ChapterEnemy } from './chapterEnemies';
import type { EnemyKind } from '../entities/Enemy';

export type Strike = 'spores' | 'vent' | 'fracture' | 'spikes' | 'wave' | 'fire';
type Roster = {
  assaults?: ChapterEnemy[];
  open: EnemyKind[];
  common: EnemyKind[];
  elite: EnemyKind[];
  packs: EnemyKind[];
  pressure: number;
  strike?: Strike;
  boss?: { title: string; hp: number; speed: number; damage: number };
};

const lynx = 'frost_lynx', owl = 'snow_owl', mammoth = 'woolly_mammoth';
const imp = 'cinder_imp', drake = 'ember_drake', knight = 'basalt_knight';
const moth = 'rot_moth', brute = 'infected_heavy', runner = 'infected_runner';

export const FRONTIER: Partial<Record<number, Roster>> = {
  9: {
    open: ['sun_jackal', moth], common: ['sun_jackal', 'infected_basic', moth],
    elite: [runner, 'toad'], packs: ['sun_jackal', moth], pressure: .09
  },
  23: {
    open: [moth, runner], common: ['infected_basic', moth, runner],
    elite: [brute, 'toad'], packs: [moth, runner], pressure: .15, strike: 'spores'
  },
  24: {
    open: [runner, brute], common: [moth, 'infected_basic', runner],
    elite: [brute, 'toad', brute], packs: [runner, moth], pressure: .22,
    boss: { title: 'THE BLIGHTED ONE', hp: 2800, speed: 33, damage: 23 }
  },
  10: {
    assaults: [owl, lynx, owl],
    open: [lynx, owl], common: [lynx, lynx, owl], elite: [owl], packs: [lynx], pressure: .10, strike: 'vent'
  },
  11: {
    assaults: [mammoth, owl, mammoth],
    open: [lynx, mammoth], common: [lynx, owl, lynx],
    elite: [mammoth], packs: [lynx, owl], pressure: .12, strike: 'fracture'
  },
  12: {
    assaults: [owl, mammoth, owl],
    open: [owl, lynx, mammoth], common: [owl, lynx],
    elite: [mammoth], packs: [owl, lynx], pressure: .16, strike: 'spikes'
  },
  13: {
    assaults: [mammoth, owl, lynx, mammoth],
    open: [mammoth, lynx, owl], common: [lynx, lynx, owl],
    elite: [mammoth], packs: [lynx, owl], pressure: .21, strike: 'wave',
    boss: { title: 'THE GLACIER MATRIARCH', hp: 3500, speed: 34, damage: 26 }
  },
  14: {
    assaults: [drake, imp, drake],
    open: [imp, drake], common: [imp, imp, drake],
    elite: [drake], packs: [imp, drake], pressure: .14
  },
  15: {
    assaults: [knight, drake, knight],
    open: [imp, knight, drake], common: [imp, imp, drake],
    elite: [knight], packs: [imp, drake], pressure: .15, strike: 'fire'
  },
  16: {
    assaults: [drake, knight, drake, drake],
    open: [drake, knight, imp], common: [drake, drake, imp],
    elite: [knight], packs: [drake, imp], pressure: .20, strike: 'fire'
  },
  17: {
    assaults: [knight, drake, knight, imp],
    open: [knight, drake, imp], common: [drake, imp, imp],
    elite: [knight], packs: [imp, drake], pressure: .24, strike: 'fire',
    boss: { title: 'THE CINDER KING', hp: 4500, speed: 40, damage: 30 }
  },
};

export function frontierEnemy(plan: Roster, wave: number, spawned: number, quota: number): EnemyKind {
  if (spawned < plan.open.length) return plan.open[spawned];
  const progress = spawned / quota;
  // Let the last runners catch the preceding heavy line before the build break.
  if (progress > .88) return plan.packs[wave % plan.packs.length];
  const chance = plan.pressure + .022 * wave + .06 * progress;
  // Most elites in a scripted wave arrive together. Leave room for the escorts.
  const group = Math.random() < (plan.assaults ? chance / 3 : chance) ? plan.elite : plan.common;
  return group[Math.floor(Math.random() * group.length)];
}

export function frontierRoster(plan: Roster) {
  return new Set([...plan.open, ...plan.common, ...plan.elite, ...plan.packs, ...(plan.assaults ?? [])]);
}
