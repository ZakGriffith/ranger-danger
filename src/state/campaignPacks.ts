import type { EnemyKind } from '../entities/Enemy';
import type { RiverWalkerKind } from '../assets/art/riverEnemies/walkers';
import { DEEPWOOD_RUINS_ID, FORKS_ID, LOST_CITY_ID, NORTH_FALLS_ID, STONEBRIDGE_ID, LEVELS } from '../levels';
import { FRONTIER, frontierEnemy } from './frontier';

export type Route = { type: 'bridge'; bank?: 0 | 1 } | { type: 'falls'; lane: number } | { type: 'alley' };
export type PackPlan = {
  members: readonly EnemyKind[];
  route?: Route;
  angle?: number;
  recoveryMs?: number;
};

const STONEBRIDGE_GROUND_GROUPS: readonly (readonly {
  progress: number;
  kind: RiverWalkerKind;
  count: number;
  bank?: 0 | 1;
}[])[] = [
  [
    { progress: .08, kind: 'river_crab', count: 3, bank: 0 },
    { progress: .25, kind: 'mink', count: 2 },
    { progress: .43, kind: 'river_crab', count: 2, bank: 1 },
    { progress: .62, kind: 'wild_boar', count: 1, bank: 0 },
    { progress: .77, kind: 'mink', count: 2 },
  ],
  [
    { progress: .06, kind: 'river_crab', count: 3, bank: 1 },
    { progress: .18, kind: 'mink', count: 2 },
    { progress: .34, kind: 'wild_boar', count: 1, bank: 0 },
    { progress: .47, kind: 'river_crab', count: 3, bank: 0 },
    { progress: .61, kind: 'mink', count: 2 },
    { progress: .74, kind: 'wild_boar', count: 1, bank: 1 },
    { progress: .84, kind: 'river_crab', count: 3, bank: 1 },
  ],
];

const OTTER = 'river_otter', SALAMANDER = 'giant_salamander';
const FALLS_GROUPS = [
  [
    [OTTER, SALAMANDER],
    [OTTER, OTTER],
    [OTTER, OTTER, SALAMANDER],
    [SALAMANDER, OTTER, OTTER],
    [OTTER, OTTER],
    [OTTER, SALAMANDER, OTTER, SALAMANDER],
    [SALAMANDER, OTTER],
    [OTTER, OTTER, OTTER],
    [OTTER, SALAMANDER, OTTER],
    [SALAMANDER, OTTER, OTTER],
    [OTTER, SALAMANDER, OTTER, OTTER, SALAMANDER],
  ],
  [
    [SALAMANDER, OTTER, OTTER],
    [OTTER, OTTER],
    [OTTER, SALAMANDER, OTTER],
    [SALAMANDER, OTTER, OTTER, SALAMANDER],
    [OTTER, SALAMANDER, OTTER],
    [SALAMANDER, SALAMANDER],
    [OTTER, OTTER, SALAMANDER, OTTER, OTTER],
    [SALAMANDER, OTTER, OTTER],
    [OTTER, SALAMANDER, OTTER, SALAMANDER],
    [OTTER, OTTER],
    [OTTER, SALAMANDER, OTTER],
    [SALAMANDER, OTTER, OTTER, SALAMANDER],
    [OTTER, OTTER, SALAMANDER],
    [SALAMANDER, OTTER, SALAMANDER, OTTER, OTTER],
  ],
] as const;

function pickCampaignDesertKind(levelId: number, wave: number, heavyChance: number): EnemyKind {
  if (levelId === LOST_CITY_ID) {
    if (Math.random() < heavyChance) return wave < 2 || Math.random() < .55 ? 'temple_guardian' : 'sand_wraith';
    const roll = Math.random();
    if (roll < .41) return 'scarab';
    if (roll < .69) return wave < 3 ? 'scorpion' : 'sun_mote';
    return wave < 1 ? 'sand_mite' : 'dune_strider';
  }
  const pool: EnemyKind[] = ['scorpion', 'scarab', 'sand_mite', 'cactus_hopper'];
  if (levelId === 6 && wave >= 3) pool.push('dune_strider');
  if (levelId >= 7) pool.push('dune_strider', 'sand_wraith', 'sand_wraith');
  if (levelId >= 8) pool.push('temple_guardian', 'sun_mote', 'sun_mote');
  if (Math.random() < heavyChance) {
    if (levelId >= 8) return Math.random() < 0.55 ? 'temple_guardian' : 'sand_wraith';
    if (levelId >= 7) return Math.random() < 0.55 ? 'sand_wraith' : 'cactus_hopper';
    return Math.random() < 0.5 ? 'cactus_hopper' : 'scorpion';
  }
  if (levelId >= 8 && wave >= 5 && Math.random() < 0.22) return 'sun_mote';
  return pool[Math.floor(Math.random() * pool.length)];
}

function scriptedPacks(id: number, wave: number, quota: number): (PackPlan & { start: number })[] {
  if (id === STONEBRIDGE_ID) {
    return STONEBRIDGE_GROUND_GROUPS[wave].map(({ progress, kind, bank, count }) => ({
      start: Math.ceil(quota * progress), members: Array(count).fill(kind), route: { type: 'bridge', bank },
    }));
  }
  if (id === NORTH_FALLS_ID) {
    const groups = FALLS_GROUPS[wave];
    return groups.map((members, i) => ({
      start: Math.ceil(quota * .89 * i / groups.length), members, route: { type: 'falls' as const, lane: (i + 1) % 3 },
    }));
  }
  const assaults = FRONTIER[id]?.assaults;
  if (!assaults) return [];
  const direction = Math.random() * Math.PI * 2;
  return assaults.map((_, i) => {
    const kind = assaults[(i + wave) % assaults.length];
    const heavy = kind === 'woolly_mammoth' || kind === 'basalt_knight';
    const count = heavy ? 2 + Math.min(2, Math.floor(wave / 2)) : 4 + Math.min(3, wave);
    return {
      start: Math.floor(quota * (i + 1) / (assaults.length + 1)),
      members: Array(count).fill(kind), angle: direction + i * 2.4, recoveryMs: heavy ? 9500 : 5800,
    };
  });
}

function mixed(count: number, main: EnemyKind, support: EnemyKind, extras: number): PackPlan {
  return { members: [...Array(count - extras).fill(main), ...Array(extras).fill(support)] };
}

function regularPack(id: number, wave: number, index: number, start: number, count: number, quota: number): PackPlan {
  const progress = start / quota;
  if (id === 1) {
    const mix: (number | 'rats')[] = wave === 0 ? [2, 0, 3, 'rats', 2] : [3, 'rats', 4];
    const badgers = mix[index % mix.length];
    return badgers === 'rats' ? { members: Array(count).fill('rat') } : mixed(count, 'snake', 'badger', badgers);
  }

  const roster = FRONTIER[id];
  if (roster) {
    const members: EnemyKind[] = [];
    // Keep the warning legible even on missions with a five-species roster.
    const kinds = new Set<EnemyKind>();
    for (let i = 0; i < count; i++) {
      let kind = frontierEnemy(roster, wave, start + i, quota);
      if (kinds.size === 3 && !kinds.has(kind)) kind = members[i % 3];
      members.push(kind);
      kinds.add(kind);
    }
    return { members };
  }

  const biome = LEVELS.find(l => l.id === id)!.biome;
  const burst = (wave > 0 || id === FORKS_ID) && index % 4 === 2;
  const heavy = Math.min(.35, .08 + .11 * wave + .24 * progress);
  const extras = Math.max(1, Math.round(count * heavy));
  if (biome === 'forest') {
    const members: EnemyKind[] = Array(count).fill(burst ? 'wolf' : 'spider');
    if (!burst) members.fill('bear', count - Math.max(1, Math.round(extras / 2)));
    if (id === DEEPWOOD_RUINS_ID) {
      const interval = wave === 0 ? .22 : .14;
      for (let at = .04; at < .83; at += interval) {
        if (at >= progress && at < (start + count) / quota) members[0] = 'stone_guardian';
      }
    }
    return { members };
  }
  if (biome === 'river') {
    if (burst) return { members: Array(count).fill('dragonfly') };
    return index % 2 ? mixed(count, 'crow', 'bat', Math.round(.45 * count))
      : mixed(count, 'crow', 'mosquito', Math.round(.3 * count));
  }
  if (biome === 'castle') {
    if (burst) return { members: Array(count).fill(index % 8 === 2 ? 'castle_rat' : 'castle_bat') };
    return mixed(count, 'skeleton', (['shadow_imp', 'golem', 'warlock'] as const)[index % 3], extras);
  }
  if (biome === 'infected') {
    if (burst) return { members: Array(count).fill('infected_runner') };
    return index % 3 === 1 && progress < .85 ? mixed(count, 'infected_basic', 'toad', 2)
      : mixed(count, 'infected_basic', 'infected_heavy', extras);
  }
  if (id === LOST_CITY_ID && index % 4 === 0) {
    return { members: Array(count).fill('sun_jackal'), route: { type: 'alley' } };
  }
  if (burst) return { members: Array(count).fill('sand_mite') };
  const main = pickCampaignDesertKind(id, wave, 0);
  const support = pickCampaignDesertKind(id, wave, heavy);
  return mixed(count, main, support, Math.ceil(count / 3));
}

export function campaignPacks(id: number, wave: number, quota: number) {
  const packs: PackPlan[] = [];
  let start = 0, regular = 0;
  // Reserve the exact enemy slots for authored encounters before filling the gaps.
  function fillUntil(end: number) {
    while (start < end) {
      const remaining = end - start;
      const base = id === 1 ? (wave === 0 ? 6 : 8) : 7 + Math.min(3, wave);
      const size = base + Math.floor(4 * start / quota);
      const count = remaining <= size ? remaining : Math.min(size, remaining - 5);
      packs.push(regularPack(id, wave, regular++, start, count, quota));
      start += count;
    }
  }
  for (const pack of scriptedPacks(id, wave, quota)) {
    fillUntil(pack.start);
    packs.push(pack);
    start += pack.members.length;
  }
  fillUntil(quota);
  return packs;
}
