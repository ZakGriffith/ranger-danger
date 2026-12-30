import Phaser from 'phaser';
import { getRegistry } from '../core/registry';
import { getEvents } from '../core/events';
import { CFG } from '../config';
import { MeadowPackState, type IncomingPack } from '../state/MeadowPackState';
import { packApproach } from './packApproach';
import type { Formation } from '../state/FrontierWaveState';
import { FRONTIER, frontierEnemy } from '../state/frontier';
import { CHAPTER_ENEMIES, isChapterEnemy } from '../state/chapterEnemies';
import { Enemy, EnemyKind } from '../entities/Enemy';
import { Boss, BossKind } from '../entities/Boss';
import { Projectile } from '../entities/Projectile';
import { SFX } from '../audio/sfx';
import { Biome, isWaveOnlyLevel, DEEPWOOD_RUINS_ID, FORKS_ID, STONEBRIDGE_ID, LOST_CITY_ID } from '../levels';
import { STONEBRIDGE_WALKER_ENTRANCES } from '../terrain/stonebridge';
import type { RiverWalkerKind } from '../assets/art/riverEnemies/walkers';
import { computeViewport, viewportWorldSize } from '../viewport';
import { DEBUG } from '../debug.config';
import { gridGet } from './Pathfinding';
import { awardXp, endlessWaveXp } from '../state/xpAwards';
import type { GameScene } from '../scenes/GameScene';

// Singles run events 1-6 (one boss per event, fixed order regardless of
// which level the run started on). Doubles run events 7+, looping the
// 9-entry table with HP scaling that compounds 1.15× per full pass past
// the first.
export type InfBossDef = { biome: Biome; kind?: BossKind };
const INF_RAM:    InfBossDef = { biome: 'grasslands' };
const INF_FOREST: InfBossDef = { biome: 'forest' };
const INF_INFEC:  InfBossDef = { biome: 'infected' };
const INF_RIVER:  InfBossDef = { biome: 'river' };
const INF_QUEEN:  InfBossDef = { biome: 'castle', kind: 'queen' };
const INF_DRAGON: InfBossDef = { biome: 'castle', kind: 'dragon' };
const INF_BURROWER: InfBossDef = { biome: 'desert', kind: 'fissure_burrower' };
const INF_SCORPION: InfBossDef = { biome: 'desert', kind: 'desert_scorpion' };
const INF_SANDSTORM: InfBossDef = { biome: 'desert', kind: 'sandstorm_beast' };
const INF_WRAITH: InfBossDef = { biome: 'desert', kind: 'dune_wraith' };
const INF_PRIEST: InfBossDef = { biome: 'desert', kind: 'sun_priest' };

const INF_SINGLES: InfBossDef[] = [
  INF_RAM, INF_FOREST, INF_INFEC, INF_RIVER, INF_QUEEN, INF_DRAGON, INF_BURROWER, INF_SCORPION, INF_SANDSTORM, INF_WRAITH, INF_PRIEST,
];

const INF_DOUBLES: { bosses: [InfBossDef, InfBossDef]; baseHpMult: number }[] = [
  { bosses: [INF_RAM,      INF_FOREST],   baseHpMult: 1 },
  { bosses: [INF_FOREST,   INF_INFEC],    baseHpMult: 1 },
  { bosses: [INF_INFEC,    INF_RIVER],    baseHpMult: 1 },
  { bosses: [INF_RIVER,    INF_QUEEN],    baseHpMult: 1 },
  { bosses: [INF_QUEEN,    INF_DRAGON],   baseHpMult: 1 },
  { bosses: [INF_DRAGON,   INF_BURROWER], baseHpMult: 1.1 },
  { bosses: [INF_BURROWER, INF_SCORPION], baseHpMult: 1.1 },
  { bosses: [INF_SCORPION, INF_SANDSTORM], baseHpMult: 1.1 },
  { bosses: [INF_SANDSTORM, INF_WRAITH],  baseHpMult: 1.15 },
  { bosses: [INF_WRAITH,   INF_PRIEST],   baseHpMult: 1.15 },
  { bosses: [INF_PRIEST,   INF_RAM],      baseHpMult: 1.2 },
];

/** Pick the boss(es) for a 0-indexed boss event in endless mode. */
export function pickEndlessBosses(eventIdx: number): { bosses: InfBossDef[]; hpMult: number } {
  if (eventIdx < INF_SINGLES.length) {
    return { bosses: [INF_SINGLES[eventIdx]], hpMult: 1 };
  }
  const di = eventIdx - INF_SINGLES.length;
  const slot = di % INF_DOUBLES.length;
  const cycle = Math.floor(di / INF_DOUBLES.length);
  const entry = INF_DOUBLES[slot];
  return {
    bosses: [...entry.bosses],
    hpMult: entry.baseHpMult * Math.pow(1.15, cycle),
  };
}

/** Title text used by the boss-warning countdown / "X APPROACHES" banner. */
export function endlessBossTitle(def: InfBossDef): string {
  if (def.kind === 'queen') return 'PHANTOM QUEEN';
  if (def.kind === 'dragon') return 'CASTLE DRAGON';
  if (def.kind === 'fissure_burrower') return 'FISSURE BURROWER';
  if (def.kind === 'desert_scorpion') return 'GIANT SCORPION';
  if (def.kind === 'sandstorm_beast') return 'SANDSTORM BEAST';
  if (def.kind === 'dune_wraith') return 'DUNE WRAITH';
  if (def.kind === 'temple_construct') return 'TEMPLE CONSTRUCT';
  if (def.kind === 'sun_priest') return 'SUN PRIEST';
  if (def.biome === 'forest') return 'WENDIGO';
  if (def.biome === 'infected') return 'BLIGHTED ONE';
  if (def.biome === 'river') return 'GALECLAW GRIFFIN';
  return 'ANCIENT RAM';
}

// ---------------------------------------------------------------------------
// Endless-mode enemy theme rotation
// ---------------------------------------------------------------------------
// Normal-wave enemy pool grows with bossesCleared:
//   events 1-2 (cycles 0-1): home biome only
//   events 3-4 (cycles 2-3): home + 1 neighbour
//   events 5-6 (cycles 4-5): home + 2 neighbours
//   events 7+  (cycles 6+) : all 5 biomes mixed
// The upcoming boss's biome is ALWAYS added to the pool too (when not
// already present), so the 3 waves leading up to a boss sprinkle in
// that biome's enemies as a visual telegraph of what's coming.
// "Castle elites" (warlock / golem / shadow_imp / skeleton) trickle in
// starting event 5 with 5% chance, +5% per event, capped at 30%.

/** Order in which non-home biomes get added to the rotation pool. */
const BIOME_RAMP: Biome[] = ['grasslands', 'forest', 'infected', 'river', 'castle', 'desert'];

/** Pool of biomes the normal-wave picker may sample from for this run. */
function getEndlessPool(home: Biome, bossesCleared: number): Biome[] {
  let pool: Biome[];
  if (bossesCleared < 2) {
    pool = [home];
  } else {
    const others = BIOME_RAMP.filter(b => b !== home);
    if (bossesCleared < 4) pool = [home, others[0]];
    else if (bossesCleared < 6) pool = [home, others[0], others[1]];
    else pool = BIOME_RAMP.includes(home) ? BIOME_RAMP.slice() : [home, ...BIOME_RAMP];
  }
  // Foreshadow the upcoming boss: mix that biome's enemies into the
  // normal waves leading up to it so the player can recognize what's
  // coming. No-op when the boss biome is already in the rotation pool
  // (e.g. matches the home biome, or after enough bosses cleared).
  const upcoming = pickEndlessBosses(bossesCleared);
  for (const def of upcoming.bosses) {
    const biome = def.biome;
    if (!pool.includes(biome)) pool.push(biome);
  }
  return pool;
}

/** Per-biome kind picker — same odds as the campaign-mode spawnEnemy
 *  branches, just factored out so the endless picker can reuse them
 *  for any biome it samples. `blockToads` is set in the last 15% of an
 *  infected wave so the tail doesn't trickle to a halt on slow toads. */
function pickKindForBiome(biome: Biome, heavyChance: number, blockToads = false): EnemyKind {
  if (biome === 'tundra') return Math.random() < heavyChance ? 'woolly_mammoth' : Math.random() < .35 ? 'snow_owl' : 'frost_lynx';
  if (biome === 'volcanic') return Math.random() < heavyChance ? 'basalt_knight' : Math.random() < .35 ? 'ember_drake' : 'cinder_imp';
  if (biome === 'forest') return Math.random() < heavyChance ? 'bear' : 'spider';
  if (biome === 'infected') {
    if (blockToads) {
      return Math.random() < heavyChance ? 'infected_heavy' : 'infected_basic';
    }
    const r = Math.random();
    if (r < CFG.infected.toadChance) return 'toad';
    if (r < CFG.infected.toadChance + heavyChance) return 'infected_heavy';
    return 'infected_basic';
  }
  if (biome === 'river') {
    const r = Math.random();
    if (r < heavyChance) return 'bat';
    if (r < 0.4) return 'mosquito';
    return 'crow';
  }
  if (biome === 'castle') {
    const r = Math.random();
    if (r < heavyChance) return 'golem';
    if (r < heavyChance + 0.15) return 'warlock';
    if (r < heavyChance + 0.35) return 'shadow_imp';
    return 'skeleton';
  }
  if (biome === 'desert') {
    const r = Math.random();
    if (r < heavyChance) return 'temple_guardian';
    if (r < heavyChance + 0.16) return 'sand_wraith';
    if (r < heavyChance + 0.32) return 'dune_strider';
    if (r < heavyChance + 0.48) return 'sun_mote';
    if (r < heavyChance + 0.66) return 'cactus_hopper';
    if (r < heavyChance + 0.82) return 'scarab';
    return Math.random() < 0.5 ? 'scorpion' : 'sand_mite';
  }
  return Math.random() < heavyChance ? 'badger' : 'snake';
}

function pickCampaignDesertKind(levelId: number, wave: number, heavyChance: number): EnemyKind {
  if (levelId === LOST_CITY_ID) {
    if (Math.random() < heavyChance) return wave < 2 || Math.random() < .55 ? 'temple_guardian' : 'sand_wraith';
    const roll = Math.random();
    if (roll < .36) return 'sun_jackal';
    if (roll < .62) return 'scarab';
    if (roll < .8) return wave < 3 ? 'scorpion' : 'sun_mote';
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

/** Maps an enemy kind back to its "home" biome — used for cluster sizing
 *  / spread now that endless mode mixes kinds across biomes. */
function biomeOfKind(kind: EnemyKind): Biome {
  if (isChapterEnemy(kind)) return CHAPTER_ENEMIES[kind].biome;
  switch (kind) {
    case 'stone_guardian': case 'bear': case 'spider': case 'wolf':
      return 'forest';
    case 'toad': case 'infected_basic': case 'infected_heavy': case 'infected_runner':
      return 'infected';
    case 'crow': case 'bat': case 'mosquito': case 'dragonfly':
      return 'river';
    case 'skeleton': case 'warlock': case 'golem': case 'shadow_imp':
    case 'castle_bat': case 'castle_rat':
      return 'castle';
    case 'scorpion': case 'boss_scorpion': case 'scarab': case 'sand_mite': case 'cactus_hopper':
    case 'dune_strider': case 'sand_wraith': case 'temple_guardian': case 'sun_mote': case 'dune_behemoth':
      return 'desert';
    default:
      return 'grasslands';
  }
}

/** Pick a normal-wave enemy kind in endless mode. Honours theme
 *  rotation and the castle-elite trickle. */
function pickEndlessEnemyKind(home: Biome, bossesCleared: number, heavyChance: number, blockToads = false): EnemyKind {
  // Castle elite trickle starts at event 5 (after 4 bosses cleared).
  if (bossesCleared >= 4) {
    const eliteChance = Math.min(0.3, 0.05 + (bossesCleared - 4) * 0.05);
    if (Math.random() < eliteChance) {
      const r = Math.random();
      if (r < 0.25) return 'warlock';
      if (r < 0.50) return 'skeleton';
      if (r < 0.75) return 'shadow_imp';
      return 'golem';
    }
  }
  const pool = getEndlessPool(home, bossesCleared);
  const biome = pool[Math.floor(Math.random() * pool.length)];
  return pickKindForBiome(biome, heavyChance, blockToads);
}

/** Pool of pack KINDS available for runner-pack bursts in endless mode.
 *  Same theme-rotation rules as normal enemies. */
function pickEndlessPackKind(home: Biome, bossesCleared: number): EnemyKind {
  const pool = getEndlessPool(home, bossesCleared);
  const biome = pool[Math.floor(Math.random() * pool.length)];
  if (biome === 'castle') {
    const r = Math.random();
    return r < 0.33 ? 'castle_bat' : r < 0.66 ? 'castle_rat' : 'shadow_imp';
  }
  if (biome === 'desert') return Math.random() < 0.45 ? 'sand_mite' : 'scarab';
  if (biome === 'tundra') return 'frost_lynx';
  if (biome === 'volcanic') return 'cinder_imp';
  return biome === 'forest' ? 'wolf'
    : biome === 'infected' ? 'infected_runner'
    : biome === 'river' ? 'dragonfly'
    : 'rat';
}

/**
 * Wave-driven spawning: ramps difficulty, fires runner-pack bursts, picks
 * enemy types per biome, and triggers the boss lead-in / spawn for each
 * mode (campaign, castle, endless).
 */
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

export class SpawnSystem {
  private guardianWave = -1;
  private nextGuardian = 0;
  private stonebridgeGroundWave = -1;
  private nextStonebridgeGroup = 0;

  private endlessFirstCorner: number | undefined = undefined;

  private readonly meadow?: MeadowPackState;

  constructor(private scene: GameScene) {
    if (scene.levelId === 1 && scene.difficulty !== 'endless') this.meadow = new MeadowPackState();
  }

  get incomingPack() { return this.meadow?.incoming; }

  private releasePack(pack: IncomingPack) {
    const s = this.scene;
    const count = pack.groups.reduce((sum, group) => sum + group.count, 0);
    const points = packApproach(s.player, s.cameras.main.worldView, pack.angle, count,
      (x, y, tx, ty) => s.pathing.bodyLineBlocked(x, y, tx, ty, 13, 13));
    let index = 0;
    for (const group of pack.groups) {
      for (let i = 0; i < group.count; i++) {
        const { x, y } = points[index++];
        const enemy = new Enemy(s, x, y, group.kind);
        this.applyEnemyDifficulty(enemy);
        s.enemies.add(enemy);
        // Arcade postUpdate would otherwise apply the new hitbox offset as movement.
        const body = enemy.body as Phaser.Physics.Arcade.Body;
        body.prevFrame.copy(body.position);
        body.prev.copy(body.position);
        s.waveState.recordSpawn();
      }
    }
  }

  /** Returns (wx, wy) unchanged if the world position is on a walkable tile;
   *  otherwise spirals outward to find the nearest empty tile and returns its
   *  center. Used by every enemy-spawn site to avoid placing enemies inside
   *  tree/wall blockers — when a dynamic body is fully inside a static body,
   *  Phaser's separation step can shove the enemy out on the opposite side,
   *  which on Forest reads as the enemy "walking through" a tree cluster. */
  safeSpawnPos(wx: number, wy: number, keepOffscreen = false): { x: number; y: number } {
    const t = CFG.tile;
    const grid = this.scene.grid;
    const tx = Math.floor(wx / t), ty = Math.floor(wy / t);
    const v = gridGet(grid, tx, ty);
    if (v === 0 || v === 5) return { x: wx, y: wy };
    for (let r = 1; r <= 4; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
          const nv = gridGet(grid, tx + dx, ty + dy);
          if (nv === 0 || nv === 5) {
            const x = (tx + dx + .5) * t, y = (ty + dy + .5) * t;
            // Snapping past a tree must not bring a wave entrant into view.
            if (keepOffscreen && this.scene.cameras.main.worldView.contains(x, y)) continue;
            return { x, y };
          }
        }
      }
    }
    return { x: wx, y: wy };
  }

  recomputeSpawnDist() {
    const scene = this.scene;
    const vp = computeViewport();
    const { w: viewW, h: viewH } = viewportWorldSize(vp);
    const cornerTiles = Math.ceil(Math.hypot(viewW / 2, viewH / 2) / CFG.tile);
    scene.spawnDist = Math.max(CFG.spawnDist, cornerTiles + 4);
  }

  liveEnemyCount(): number {
    let n = 0;
    this.scene.enemies.children.iterate((c: any) => {
      const e = c as Enemy;
      if (e && e.active && !e.dying) n++;
      return true;
    });
    return n;
  }

  applyEnemyDifficulty(e: Enemy) {
    const scene = this.scene;
    if (scene.enemyHpMult !== 1) {
      e.hp = Math.ceil(e.hp * scene.enemyHpMult);
      e.maxHp = e.hp;
    }
    if (scene.enemySpeedMult !== 1) {
      e.speed = Math.ceil(e.speed * scene.enemySpeedMult);
    }
    if (scene.enemyDmgMult !== 1) {
      e.dmg = Math.ceil(e.dmg * scene.enemyDmgMult);
    }
  }

  spawnBoss() {
    const scene = this.scene;
    if (scene.bossState.bossSpawned) return;
    scene.bossState.bossSpawned = true;
    const spawnR = scene.spawnDist * CFG.tile;
    const px = scene.player.x, py = scene.player.y;
    const corners = [
      { x: px - spawnR, y: py - spawnR },
      { x: px + spawnR, y: py - spawnR },
      { x: px - spawnR, y: py + spawnR },
      { x: px + spawnR, y: py + spawnR }
    ];
    const encounter = FRONTIER[scene.levelId]?.boss;
    const pick = encounter ? this.waveSpawnPoint(Math.random() * Math.PI * 2)
      : corners[Math.floor(Math.random() * corners.length)];
    scene.bossState.boss = new Boss(scene, pick.x, pick.y, scene.biome);
    if (encounter) {
      const boss = scene.bossState.boss;
      boss.hp = boss.maxHp = Math.round(encounter.hp * (1 + (scene.enemyHpMult - 1) * .5));
      boss.speed = encounter.speed;
      boss.dmg = encounter.damage;
    }
    if (scene.biome === 'grasslands') {
      scene.bossState.boss.hp = 800; scene.bossState.boss.maxHp = 800;
      scene.bossState.boss.dmg = 15; scene.bossState.boss.speed = 24;
    }
    scene.hud.pushHud();
    scene.physics.add.overlap(scene.projectiles, scene.bossState.boss, (a: any, b: any) => {
      const pr = (a instanceof Projectile ? a : b) as Projectile;
      const bs = (a instanceof Boss ? a : b) as Boss;
      scene.combat.projectileHitsBoss(pr, bs);
    });
    const onStructureHit = () => {
      if (scene.bossState.boss && scene.bossState.boss.state === 'charging') {
        scene.bossState.boss.stateEnd = 0;
      }
    };
    scene.physics.add.collider(scene.bossState.boss, scene.wallGroup, onStructureHit, () => scene.biome !== 'river');
    scene.physics.add.collider(scene.bossState.boss, scene.towerGroup, onStructureHit, () => scene.biome !== 'river');
    getEvents(scene.game.events).emit('boss-spawn', { hp: scene.bossState.boss.hp, maxHp: scene.bossState.boss.maxHp, biome: scene.biome });
    getRegistry(scene.game).set('bossActive', true);
    getRegistry(scene.game).set('bossHp', scene.bossState.boss.hp);
    getRegistry(scene.game).set('bossMaxHp', scene.bossState.boss.maxHp);
    getRegistry(scene.game).set('bossBiome', scene.biome);
    SFX.play('bossSpawn');
    const bossTitle = encounter ? encounter.title : scene.biome === 'forest' ? 'THE WENDIGO'
                    : scene.biome === 'infected' ? 'THE BLIGHTED ONE'
                    : scene.biome === 'river' ? 'GALECLAW GRIFFIN'
                    : 'THE ANCIENT RAM';
    scene.countdownMsg = `${bossTitle} APPROACHES`;
    scene.countdownColor = '#ff5050';
    scene.hud.pushHud();
    scene.time.delayedCall(3000, () => {
      scene.countdownMsg = '';
      scene.hud.pushHud();
    });
    scene.cameras.main.shake(300, 0.005);
  }

  spawnCastleBoss(kind: 'queen' | 'dragon') {
    const scene = this.scene;
    scene.bossState.bossSpawned = true;
    const spawnR = scene.spawnDist * CFG.tile;
    const px = scene.player.x, py = scene.player.y;
    const corners = [
      { x: px - spawnR, y: py - spawnR },
      { x: px + spawnR, y: py - spawnR },
      { x: px - spawnR, y: py + spawnR },
      { x: px + spawnR, y: py + spawnR }
    ];
    const pick = corners[Math.floor(Math.random() * corners.length)];
    const b = new Boss(scene, pick.x, pick.y, 'castle', kind);

    if (kind === 'queen') {
      b.hp = CFG.castle.queenHp; b.maxHp = CFG.castle.queenHp;
      b.dmg = CFG.castle.queenDmg; b.speed = CFG.castle.queenSpeed;
      scene.bossState.midBoss = b;
      scene.bossState.castlePhase = 1;
      scene.nextQueenOrb = scene.vTime + CFG.castle.queenOrbFireRate;
      scene.nextQueenTeleport = scene.vTime + CFG.castle.queenTeleportCooldown;
      scene.nextQueenAura = scene.vTime + CFG.castle.queenAuraCooldown;
    } else {
      b.hp = CFG.castle.dragonHp; b.maxHp = CFG.castle.dragonHp;
      b.dmg = CFG.castle.dragonDmg; b.speed = CFG.castle.dragonSpeed;
      scene.bossState.castlePhase = 3;
      scene.nextDragonFireball = scene.vTime + CFG.castle.dragonFireballRate;
    }

    scene.bossState.boss = b;
    scene.hud.pushHud();
    scene.physics.add.overlap(scene.projectiles, b, (a: any, bb: any) => {
      const pr = (a instanceof Projectile ? a : bb) as Projectile;
      const bs = (a instanceof Boss ? a : bb) as Boss;
      scene.combat.projectileHitsBoss(pr, bs);
    });
    const onStructureHit = () => {
      if (scene.bossState.boss && scene.bossState.boss.state === 'charging') {
        scene.bossState.boss.stateEnd = 0;
      }
    };
    scene.physics.add.collider(b, scene.wallGroup, onStructureHit);
    scene.physics.add.collider(b, scene.towerGroup, onStructureHit);

    const bossTitle = kind === 'queen' ? 'THE PHANTOM QUEEN' : 'THE CASTLE DRAGON';
    getEvents(scene.game.events).emit('boss-spawn', { hp: b.hp, maxHp: b.maxHp, biome: 'castle', bossKind: kind });
    SFX.play('bossSpawn');
    scene.countdownMsg = `${bossTitle} APPROACHES`;
    scene.countdownColor = '#ff5050';
    scene.hud.pushHud();
    scene.time.delayedCall(3000, () => { scene.countdownMsg = ''; scene.hud.pushHud(); });
    scene.cameras.main.shake(300, 0.005);
  }

  spawnDesertBoss(kind: 'fissure_burrower' | 'desert_scorpion' | 'sandstorm_beast' | 'dune_wraith' | 'temple_construct' | 'sun_priest') {
    const scene = this.scene;
    const spawnR = scene.spawnDist * CFG.tile;
    const px = scene.player.x, py = scene.player.y;
    const corners = [
      { x: px - spawnR, y: py - spawnR },
      { x: px + spawnR, y: py - spawnR },
      { x: px - spawnR, y: py + spawnR },
      { x: px + spawnR, y: py + spawnR }
    ];
    const entrance = Math.floor(Math.random() * corners.length);
    const pick = scene.lostCity ? scene.lostCity.packEntry(entrance) : corners[entrance];
    const b = new Boss(scene, pick.x, pick.y, 'desert', kind);
    if (scene.lostCity) scene.groundNavigation.alignSpawn(b);
    if (kind === 'fissure_burrower') {
      b.hp = CFG.desert.burrowerHp; b.maxHp = CFG.desert.burrowerHp;
      b.dmg = CFG.desert.burrowerDmg; b.speed = CFG.desert.burrowerSpeed;
      scene.bossState.enterDesertMidBoss(b);
    } else if (kind === 'desert_scorpion') {
      b.hp = b.maxHp = scene.lostCity ? CFG.desert.cityScorpionHp : CFG.desert.scorpionHp;
      b.dmg = CFG.desert.scorpionDmg; b.speed = CFG.desert.scorpionSpeed;
      scene.bossState.enterDesertFinalBoss(b);
    } else if (kind === 'sandstorm_beast') {
      b.hp = b.maxHp = scene.lostCity ? CFG.desert.citySandstormHp : CFG.desert.sandstormHp;
      b.dmg = CFG.desert.sandstormDmg; b.speed = CFG.desert.sandstormSpeed;
      scene.bossState.enterDesertMidBoss(b);
    } else if (kind === 'dune_wraith') {
      b.hp = CFG.desert.wraithHp; b.maxHp = CFG.desert.wraithHp;
      b.dmg = CFG.desert.wraithDmg; b.speed = CFG.desert.wraithSpeed;
      scene.bossState.enterDesertFinalBoss(b);
    } else if (kind === 'temple_construct') {
      b.hp = CFG.desert.constructHp; b.maxHp = CFG.desert.constructHp;
      b.dmg = CFG.desert.constructDmg; b.speed = CFG.desert.constructSpeed;
      scene.bossState.enterDesertMidBoss(b);
    } else {
      b.hp = CFG.desert.sunPriestHp; b.maxHp = CFG.desert.sunPriestHp;
      b.dmg = CFG.desert.sunPriestDmg; b.speed = CFG.desert.sunPriestSpeed;
      scene.bossState.enterDesertFinalBoss(b);
    }
    scene.hud.pushHud();
    scene.physics.add.overlap(scene.projectiles, b, (a: any, bb: any) => {
      const pr = (a instanceof Projectile ? a : bb) as Projectile;
      const bs = (a instanceof Boss ? a : bb) as Boss;
      scene.combat.projectileHitsBoss(pr, bs);
    });
    const onStructureHit = () => {
      if (b.state === 'charging') b.stateEnd = 0;
    };
    scene.physics.add.collider(b, scene.wallGroup, onStructureHit);
    scene.physics.add.collider(b, scene.towerGroup, onStructureHit);
    const bossTitle = kind === 'fissure_burrower' ? 'THE FISSURE BURROWER'
                    : kind === 'desert_scorpion' ? 'THE GIANT SCORPION'
                    : kind === 'sandstorm_beast' ? 'THE SANDSTORM BEAST'
                    : kind === 'dune_wraith' ? 'THE DUNE WRAITH'
                    : kind === 'temple_construct' ? 'THE TEMPLE CONSTRUCT'
                    : 'THE SUN PRIEST';
    getEvents(scene.game.events).emit('boss-spawn', { hp: b.hp, maxHp: b.maxHp, biome: 'desert', bossKind: kind });
    SFX.play('bossSpawn');
    scene.countdownMsg = `${bossTitle} APPROACHES`;
    scene.countdownColor = '#ff5050';
    scene.hud.pushHud();
    scene.time.delayedCall(3000, () => { scene.countdownMsg = ''; scene.hud.pushHud(); });
    scene.cameras.main.shake(300, 0.005);
  }

  spawnEndlessBoss(def: InfBossDef, hpMult: number, slotIdx: number) {
    const scene = this.scene;
    const spawnR = scene.spawnDist * CFG.tile;
    const px = scene.player.x, py = scene.player.y;
    const corners = [
      { x: px - spawnR, y: py - spawnR },
      { x: px + spawnR, y: py - spawnR },
      { x: px - spawnR, y: py + spawnR },
      { x: px + spawnR, y: py + spawnR },
    ];
    let cornerIdx: number;
    if (slotIdx === 0) {
      cornerIdx = Math.floor(Math.random() * corners.length);
      this.endlessFirstCorner = cornerIdx;
    } else {
      const taken = this.endlessFirstCorner ?? 0;
      const others = [0, 1, 2, 3].filter(c => c !== taken);
      cornerIdx = others[Math.floor(Math.random() * others.length)];
    }
    const pick = corners[cornerIdx];
    const b = new Boss(scene, pick.x, pick.y, def.biome, def.kind ?? '');

    if (def.kind === 'queen') {
      b.hp = CFG.castle.queenHp; b.maxHp = CFG.castle.queenHp;
      b.dmg = CFG.castle.queenDmg; b.speed = CFG.castle.queenSpeed;
      scene.nextQueenOrb = scene.vTime + CFG.castle.queenOrbFireRate;
      scene.nextQueenTeleport = scene.vTime + CFG.castle.queenTeleportCooldown;
      scene.nextQueenAura = scene.vTime + CFG.castle.queenAuraCooldown;
    } else if (def.kind === 'dragon') {
      b.hp = CFG.castle.dragonHp; b.maxHp = CFG.castle.dragonHp;
      b.dmg = CFG.castle.dragonDmg; b.speed = CFG.castle.dragonSpeed;
      scene.nextDragonFireball = scene.vTime + CFG.castle.dragonFireballRate;
    } else if (def.kind === 'fissure_burrower') {
      b.hp = CFG.desert.burrowerHp; b.maxHp = CFG.desert.burrowerHp;
      b.dmg = CFG.desert.burrowerDmg; b.speed = CFG.desert.burrowerSpeed;
    } else if (def.kind === 'desert_scorpion') {
      b.hp = CFG.desert.scorpionHp; b.maxHp = CFG.desert.scorpionHp;
      b.dmg = CFG.desert.scorpionDmg; b.speed = CFG.desert.scorpionSpeed;
    } else if (def.kind === 'sandstorm_beast') {
      b.hp = CFG.desert.sandstormHp; b.maxHp = CFG.desert.sandstormHp;
      b.dmg = CFG.desert.sandstormDmg; b.speed = CFG.desert.sandstormSpeed;
    } else if (def.kind === 'dune_wraith') {
      b.hp = CFG.desert.wraithHp; b.maxHp = CFG.desert.wraithHp;
      b.dmg = CFG.desert.wraithDmg; b.speed = CFG.desert.wraithSpeed;
    } else if (def.kind === 'temple_construct') {
      b.hp = CFG.desert.constructHp; b.maxHp = CFG.desert.constructHp;
      b.dmg = CFG.desert.constructDmg; b.speed = CFG.desert.constructSpeed;
    } else if (def.kind === 'sun_priest') {
      b.hp = CFG.desert.sunPriestHp; b.maxHp = CFG.desert.sunPriestHp;
      b.dmg = CFG.desert.sunPriestDmg; b.speed = CFG.desert.sunPriestSpeed;
    } else if (def.biome === 'grasslands') {
      b.hp = 800; b.maxHp = 800;
      b.dmg = 15; b.speed = 24;
    }
    b.hp = Math.round(b.hp * hpMult);
    b.maxHp = b.hp;

    if (slotIdx === 0) scene.bossState.boss = b;
    else scene.bossState.midBoss = b;
    scene.bossState.bossSpawned = true;

    scene.physics.add.overlap(scene.projectiles, b, (a: any, bb: any) => {
      const pr = (a instanceof Projectile ? a : bb) as Projectile;
      const bs = (a instanceof Boss ? a : bb) as Boss;
      scene.combat.projectileHitsBoss(pr, bs);
    });
    const onStructureHit = () => {
      if (b.state === 'charging') b.stateEnd = 0;
    };
    if (b.animPrefix !== 'rboss') {
      scene.physics.add.collider(b, scene.wallGroup, onStructureHit);
      scene.physics.add.collider(b, scene.towerGroup, onStructureHit);
    }

    if (slotIdx === 0) {
      getEvents(scene.game.events).emit('boss-spawn', { hp: b.hp, maxHp: b.maxHp, biome: def.biome, bossKind: def.kind });
      getRegistry(scene.game).set('bossActive', true);
      getRegistry(scene.game).set('bossHp', b.hp);
      getRegistry(scene.game).set('bossMaxHp', b.maxHp);
      getRegistry(scene.game).set('bossBiome', def.biome);
    }
    scene.hud.pushHud();
  }

  updateSpawning(time: number, delta: number) {
    const scene = this.scene;
    if (DEBUG.pauseWaveSpawns || scene.endState.winDelayUntil > 0) return;
    // Announce the opening pack during the build countdown, including between waves.
    if (this.meadow && !scene.bossState.bossSpawned) {
      const before = this.incomingPack;
      const pack = this.meadow.advance(time, scene.waveState, scene.levelWaveSize);
      if (pack) this.releasePack(pack);
      if (before !== this.incomingPack) scene.hud.pushHud();
    }
    // initial build phase — show countdown, don't spawn anything yet
    if (time < scene.waveState.waveStartAt) {
      if (scene.waveState.waveStartAt === Infinity) {
        scene.hud.syncCountdown('');
        return;
      }
      const secs = Math.ceil((scene.waveState.waveStartAt - time) / 1000);
      scene.hud.syncCountdown(`BUILD PHASE — ${secs}s`, '#7cc4ff');
      return;
    }

    const waveSize = scene.levelWaveSize;
    const isEndless = scene.difficulty === 'endless';
    const totalWaves = isEndless ? 4 : (scene.biome === 'castle' ? 4 : scene.levelWaveCount);
    const lastWaveIdx = totalWaves - 1;
    const waveOnly = !isEndless && isWaveOnlyLevel(scene.levelId);
    const isBossWave = !waveOnly && (isEndless
      ? scene.waveState.wave % 4 === 3
      : scene.biome === 'castle'
        ? (scene.bossState.castlePhase === 0 && scene.waveState.wave === 1) || (scene.bossState.castlePhase === 2 && scene.waveState.wave === 3)
        : scene.biome === 'desert'
          ? (scene.bossState.desertPhase === 0 && scene.waveState.wave === 2) || (scene.bossState.desertPhase === 2 && scene.waveState.wave === 5)
        : scene.waveState.wave >= lastWaveIdx);

    // Castle mid-boss phase: waiting for queen to die before resuming waves
    if (!isEndless && scene.biome === 'castle' && scene.bossState.castlePhase === 1) {
      if (scene.bossState.midBossDefeated) {
        scene.bossState.enterPostQueenWaves();
        scene.waveState.enterCastlePhase2(time, CFG.spawn.waveBreak);
      }
      return;
    }

    if (!isEndless && scene.biome === 'desert' && scene.bossState.desertPhase === 1) {
      if (scene.bossState.midBossDefeated) {
        scene.bossState.enterPostDesertMidBossWaves();
        scene.waveState.enterDesertPhase2(time, CFG.spawn.waveBreak);
      }
      return;
    }

    if (scene.bossState.bossSpawned) {
      scene.hud.syncCountdown('');
      return;
    }

    if (time < scene.waveState.waveBreakUntil) {
      const secs = Math.ceil((scene.waveState.waveBreakUntil - time) / 1000);
      let needsPush = false;
      if (scene.countdownMsg) { scene.countdownMsg = ''; needsPush = true; }
      if (scene.hud.lastWaveBreakUntil !== scene.waveState.waveBreakUntil || scene.hud.lastWaveBreakSecond !== secs) {
        scene.hud.lastWaveBreakUntil = scene.waveState.waveBreakUntil;
        scene.hud.lastWaveBreakSecond = secs;
        needsPush = true;
      }
      if (needsPush) scene.hud.pushHud();
      return;
    }

    // Expire the break label even on boss-only waves.
    if (scene.hud.lastWaveBreakUntil > 0) {
      scene.hud.lastWaveBreakUntil = 0;
      scene.hud.lastWaveBreakSecond = -1;
      scene.hud.pushHud();
    }

    // Endless-mode boss waves are *boss-only* — no preceding enemy
    // spawn phase. Fast-forward the wave counters so the boss-lead-in
    // branch below kicks straight into the boss-prep countdown.
    if (isEndless && isBossWave && scene.waveState.waveSpawned === 0) {
      scene.waveState.waveSpawned = waveSize;
      scene.waveState.waveKills = waveSize;
    }

    if (isBossWave && scene.waveState.waveSpawned >= waveSize) {
      if (scene.waveState.waveKills < waveSize || this.liveEnemyCount() > 0) {
        scene.hud.syncCountdown('');
      } else {
        if (scene.waveState.bossCountdownUntil === 0) {
          scene.waveState.startBossPrep(time, CFG.boss.prepTime);
        }
        if (time >= scene.waveState.bossCountdownUntil) {
          if (isEndless) {
            const pick = pickEndlessBosses(scene.bossState.endlessBossesCleared);
            this.endlessFirstCorner = undefined;
            for (let i = 0; i < pick.bosses.length; i++) {
              this.spawnEndlessBoss(pick.bosses[i], pick.hpMult, i);
            }
            const titles = pick.bosses.map(endlessBossTitle);
            const banner = titles.length === 1
              ? `THE ${titles[0]} APPROACHES`
              : `${titles[0]} & ${titles[1]} APPROACH`;
            scene.countdownMsg = banner;
            scene.countdownColor = '#ff5050';
            SFX.play('bossSpawn');
            scene.cameras.main.shake(300, 0.005);
            scene.hud.pushHud();
            scene.time.delayedCall(3000, () => { scene.countdownMsg = ''; scene.hud.pushHud(); });
          } else if (scene.biome === 'castle' && scene.bossState.castlePhase === 0) {
            this.spawnCastleBoss('queen');
          } else if (scene.biome === 'castle' && scene.bossState.castlePhase === 2) {
            this.spawnCastleBoss('dragon');
          } else if (scene.lostCity) {
            this.spawnDesertBoss(scene.bossState.desertPhase === 0 ? 'sandstorm_beast' : 'desert_scorpion');
          } else if (scene.biome === 'desert' && scene.levelId === 6 && scene.bossState.desertPhase === 0) {
            this.spawnDesertBoss('fissure_burrower');
          } else if (scene.biome === 'desert' && scene.levelId === 6 && scene.bossState.desertPhase === 2) {
            this.spawnDesertBoss('desert_scorpion');
          } else if (scene.biome === 'desert' && scene.levelId === 7 && scene.bossState.desertPhase === 0) {
            this.spawnDesertBoss('sandstorm_beast');
          } else if (scene.biome === 'desert' && scene.levelId === 7 && scene.bossState.desertPhase === 2) {
            this.spawnDesertBoss('dune_wraith');
          } else if (scene.biome === 'desert' && scene.levelId === 8 && scene.bossState.desertPhase === 0) {
            this.spawnDesertBoss('temple_construct');
          } else if (scene.biome === 'desert' && scene.levelId === 8 && scene.bossState.desertPhase === 2) {
            this.spawnDesertBoss('sun_priest');
          } else {
            this.spawnBoss();
          }
          return;
        }
        const secs = Math.ceil((scene.waveState.bossCountdownUntil - time) / 1000);
        let bossName: string;
        if (isEndless) {
          const pick = pickEndlessBosses(scene.bossState.endlessBossesCleared);
          bossName = pick.bosses.map(endlessBossTitle).join(' & ');
        } else {
          const encounter = FRONTIER[scene.levelId]?.boss;
          bossName = encounter ? encounter.title : scene.biome === 'forest' ? 'WENDIGO'
                       : scene.biome === 'infected' ? 'BLIGHTED ONE'
                       : scene.biome === 'river' ? 'GALECLAW GRIFFIN'
                       : scene.biome === 'castle' && scene.bossState.castlePhase === 0 ? 'PHANTOM QUEEN'
                       : scene.biome === 'castle' && scene.bossState.castlePhase === 2 ? 'CASTLE DRAGON'
                       : scene.lostCity ? (scene.bossState.desertPhase === 0 ? 'SANDSTORM BEAST' : 'GIANT SCORPION')
                       : scene.biome === 'desert' && scene.levelId === 6 && scene.bossState.desertPhase === 0 ? 'FISSURE BURROWER'
                       : scene.biome === 'desert' && scene.levelId === 6 && scene.bossState.desertPhase === 2 ? 'GIANT SCORPION'
                       : scene.biome === 'desert' && scene.levelId === 7 && scene.bossState.desertPhase === 0 ? 'SANDSTORM BEAST'
                       : scene.biome === 'desert' && scene.levelId === 7 && scene.bossState.desertPhase === 2 ? 'DUNE WRAITH'
                       : scene.biome === 'desert' && scene.levelId === 8 && scene.bossState.desertPhase === 0 ? 'TEMPLE CONSTRUCT'
                       : scene.biome === 'desert' && scene.levelId === 8 && scene.bossState.desertPhase === 2 ? 'SUN PRIEST'
                       : 'ANCIENT RAM';
        }
        scene.hud.syncCountdown(`${bossName} SPAWNING IN ${secs}`, '#ff5050');
      }
      return;
    }

    // Non-boss wave finished → start build break, advance wave counter.
    if (!isBossWave && scene.waveState.waveSpawned >= waveSize && scene.waveState.waveKills >= waveSize) {
      // Tutorial kills can bring the counter to quota while the last pack is still alive.
      if (this.meadow && this.liveEnemyCount() > 0) return;
      if (!isEndless && scene.biome === 'desert' && scene.desertEncounters.holdWaveEnd()) return;
      // Endless mode awards per-wave XP with a soft cap. Award BEFORE
      // enterWaveBreak() so we know which wave was just cleared (the
      // call increments). Campaign wins XP via EndSystem.win().
      if (scene.difficulty === 'endless') {
        const wb = endlessWaveXp(scene.waveState.wave);
        scene.endlessWaveXpEarned += wb.total;
        awardXp(scene, wb);
      }
      if (waveOnly && scene.waveState.wave >= lastWaveIdx) {
        if (this.liveEnemyCount() === 0) scene.endState.startLootWindow(time, 12000);
        return;
      }
      scene.waveState.enterWaveBreak(time, CFG.spawn.waveBreak);
      return;
    }

    // Active wave — clear countdown text, wave bar shows progress
    scene.hud.syncCountdown('');

    if (this.meadow) return;
    const encounters = scene.frontier?.encounters;
    if (encounters) {
      const slot = encounters.next(scene.waveState.wave, scene.waveState.waveSpawned, time);
      if (slot) {
        this.spawnEnemy(slot.formation);
        scene.waveState.recordSpawn();
      }
      return;
    }

    // Ramp difficulty, spawn until this wave's quota is met.
    scene.spawnTimer += delta;
    scene.rampTimer += delta;
    if (scene.rampTimer > CFG.spawn.rampEvery) {
      scene.rampTimer = 0;
      scene.spawnInterval = Math.max(scene.levelMinInterval, scene.spawnInterval * scene.levelRampFactor);
      // Endless mode lets heavyChance climb past the campaign cap so
      // late-run waves shift toward the tougher enemy variants.
      const heavyCap = scene.difficulty === 'endless' ? 0.6 : CFG.spawn.heavyChanceMax;
      scene.heavyChance = Math.min(heavyCap, scene.heavyChance + CFG.spawn.heavyChanceStep);
    }
    // Wave-end climax: in the last 35% of a wave, three layered effects
    // build a ramping climax so the tail doesn't trickle off.
    //   1. spawnInterval linearly compresses from 1.0x at 0.65 progress to
    //      0.3x at 1.0 progress, tripling+ the cadence by wave end.
    //   2. One-shot forced pack burst at 0.85 progress (per wave),
    //      ignoring the normal pack cooldown for a punctuation moment.
    //   3. From 0.80 progress on, each scheduled spawn fires a second
    //      sister spawn at a fresh random angle so the player can't
    //      just hold one corridor.
    const progress = waveSize > 0 ? scene.waveState.waveSpawned / waveSize : 0;
    const climaxActive = !isBossWave && progress >= 0.65;
    const intervalScale = climaxActive ? 1 - (progress - 0.65) * 2.0 : 1;
    const effectiveInterval = scene.spawnInterval * intervalScale;
    if (climaxActive && progress >= 0.85 && !scene.waveState.finalePackTriggered
        && scene.waveState.waveSpawned < waveSize) {
      scene.waveState.finalePackTriggered = true;
      this.spawnRunnerPack();
    }
    const opening = scene.waveState.waveSpawned === 0;
    if ((opening || scene.spawnTimer > effectiveInterval) && scene.waveState.waveSpawned < waveSize) {
      scene.spawnTimer = 0;
      this.spawnEnemy();
      scene.waveState.recordSpawn();
      if (climaxActive && progress >= 0.80 && scene.waveState.waveSpawned < waveSize) {
        this.spawnEnemy();
        scene.waveState.recordSpawn();
      }
    }

    // Runner/wolf pack bursts, independent of the normal spawn cadence.
    const forks = scene.levelId === FORKS_ID && scene.difficulty !== 'endless';
    if ((forks || scene.waveState.wave >= CFG.spawn.runnerPackStartWave) && scene.waveState.waveSpawned < waveSize) {
      const cdMin = scene.biome === 'forest' ? CFG.forest.wolfPackCooldownMin
                  : scene.biome === 'infected' ? CFG.infected.runnerPackCooldownMin
                  : scene.biome === 'river' ? CFG.river.dragonflyPackCooldownMin
                  : scene.biome === 'castle' ? CFG.castle.impPackCooldownMin
                  : scene.biome === 'desert' ? CFG.desert.mitePackCooldownMin
                  : CFG.spawn.runnerPackCooldownMin;
      const cdMax = scene.biome === 'forest' ? CFG.forest.wolfPackCooldownMax
                  : scene.biome === 'infected' ? CFG.infected.runnerPackCooldownMax
                  : scene.biome === 'river' ? CFG.river.dragonflyPackCooldownMax
                  : scene.biome === 'castle' ? CFG.castle.impPackCooldownMax
                  : scene.biome === 'desert' ? CFG.desert.mitePackCooldownMax
                  : CFG.spawn.runnerPackCooldownMax;
      // A deadline from the previous wave can expire during the build break.
      if (opening) {
        scene.nextRunnerPack = time + Phaser.Math.Between(cdMin, cdMax);
      } else if (time >= scene.nextRunnerPack) {
        this.spawnRunnerPack();
        scene.nextRunnerPack = time + Phaser.Math.Between(cdMin, cdMax);
      }
    }
  }

  spawnRunnerPack() {
    const scene = this.scene;
    const spawnR = scene.spawnDist * CFG.tile;
    const waveSize = scene.levelWaveSize;
    const side = Phaser.Math.Between(0, 3);
    const sideAngle = side === 0 ? -Math.PI / 2 : side === 1 ? Math.PI / 2 : side === 2 ? Math.PI : 0;
    const packAngle = sideAngle + (Math.random() - 0.5) * (Math.PI / 2);
    const ca = Math.cos(packAngle), sa = Math.sin(packAngle);
    const tx = -sa, ty = ca;
    const forks = scene.levelId === FORKS_ID && scene.difficulty !== 'endless';
    const alley = scene.difficulty !== 'endless' && scene.lostCity?.packEntry(side);
    const computeSpawnPos = (index: number) => {
      if (alley) return { cx: alley.x, cy: alley.y };
      const px = scene.player.x, py = scene.player.y;
      const jitter = Phaser.Math.Between(-18, 18);
      if (forks) {
        const angle = packAngle + (index % 3) * 2 * Math.PI / 3;
        return { cx: px + Math.cos(angle) * spawnR + jitter, cy: py + Math.sin(angle) * spawnR };
      }
      return {
        cx: px + ca * spawnR + tx * jitter,
        cy: py + sa * spawnR + ty * jitter,
      };
    };
    // Endless mode rotates through biome packs after a couple of bosses
    // are cleared; campaign mode stays on the home biome's pack.
    const pack = FRONTIER[scene.levelId]?.packs;
    const packKind: EnemyKind = scene.difficulty === 'endless'
      ? pickEndlessPackKind(scene.biome, scene.bossState.endlessBossesCleared)
      : scene.lostCity ? 'sun_jackal'
      : pack ? pack[scene.waveState.wave % pack.length] : (scene.biome === 'forest' ? 'wolf'
        : scene.biome === 'infected' ? 'infected_runner'
        : scene.biome === 'river' ? 'dragonfly'
        : scene.biome === 'castle'
          ? (Math.random() < 0.33 ? 'castle_bat' : Math.random() < 0.5 ? 'castle_rat' : 'shadow_imp')
        : scene.biome === 'desert' ? 'sand_mite'
          : 'rat');
    // Pack size keys off the picked kind's biome so foreign packs feel
    // identically meaty to their home-biome version.
    const packBiome = biomeOfKind(packKind);
    const base = packBiome === 'forest' ? CFG.forest.wolfPackSize
               : packBiome === 'infected' ? CFG.infected.runnerPackSize
               : packBiome === 'river' ? CFG.river.dragonflyPackSize
               : packBiome === 'castle' ? CFG.castle.impPackSize
               : packBiome === 'desert' ? CFG.desert.mitePackSize
               : CFG.spawn.runnerPackSize;
    const n = forks ? (scene.waveState.wave === 0 ? 6 : 9)
      : packBiome === 'forest' ? base + Phaser.Math.Between(0, 5) : base;
    const delay = forks ? 70 : 150;
    const toSpawn = Math.min(n, waveSize - scene.waveState.waveSpawned);
    for (let i = 0; i < toSpawn; i++) {
      scene.waveState.recordSpawn();
      if (i === 0) {
        const { cx, cy } = computeSpawnPos(i);
        const safe = this.safeSpawnPos(cx, cy);
        const e = new Enemy(scene, safe.x, safe.y, packKind);
        if (alley) scene.lostCity!.guidePack(e, alley);
        this.applyEnemyDifficulty(e);
        scene.enemies.add(e);
      } else {
        scene.time.delayedCall(delay * i, () => {
          if (scene.endState.gameOver) return;
          const { cx, cy } = computeSpawnPos(i);
          const safe = this.safeSpawnPos(cx + Phaser.Math.Between(-8, 8), cy + Phaser.Math.Between(-8, 8));
          const e = new Enemy(scene, safe.x, safe.y, packKind);
          if (alley) scene.lostCity!.guidePack(e, alley);
          this.applyEnemyDifficulty(e);
          scene.enemies.add(e);
        });
      }
    }
  }

  private spawnStonebridgeGroundGroup(): boolean {
    const scene = this.scene;
    if (scene.levelId !== STONEBRIDGE_ID || scene.difficulty === 'endless') return false;
    const wave = scene.waveState;
    if (wave.wave !== this.stonebridgeGroundWave) {
      this.stonebridgeGroundWave = wave.wave;
      this.nextStonebridgeGroup = 0;
    }
    const group = STONEBRIDGE_GROUND_GROUPS[wave.wave]?.[this.nextStonebridgeGroup];
    if (!group || wave.waveSpawned / scene.levelWaveSize < group.progress) return false;

    const playerBank = scene.stonebridgeEnemies.playerBank();
    let bank = group.bank ?? (playerBank === 0 ? 1 : 0);
    const [preferredX, preferredY] = STONEBRIDGE_WALKER_ENTRANCES[bank];
    const reach = scene.spawnDist * CFG.tile + (group.kind === 'mink' ? 900 : 520);
    if (Math.hypot(preferredX - scene.player.x, preferredY - scene.player.y) > reach) bank = playerBank;
    const [x, y] = STONEBRIDGE_WALKER_ENTRANCES[bank];
    const direction = bank === 0 ? 1 : -1;
    const count = Math.min(group.count, scene.levelWaveSize - wave.waveSpawned);
    for (let i = 0; i < count; i++) {
      const offset = (i - (count - 1) / 2) * 18 * direction;
      const safe = this.safeSpawnPos(x + offset, y + offset * (bank === 0 ? .31 : .44));
      const enemy = new Enemy(scene, safe.x, safe.y, group.kind);
      this.applyEnemyDifficulty(enemy);
      scene.enemies.add(enemy);
      scene.stonebridgeEnemies.guideFromEntrance(enemy, bank);
      if (i > 0) wave.recordSpawn();
    }
    this.nextStonebridgeGroup++;
    return true;
  }

  private waveSpawnPoint(angle: number) {
    const { player, cameras, spawnDist, waveState, vTime } = this.scene;
    const radius = spawnDist * CFG.tile;
    const age = vTime - Math.max(waveState.waveStartAt, waveState.waveBreakUntil);
    const dx = Math.cos(angle), dy = Math.sin(angle);
    // A circular ring gives north/south groups a much longer walk on wide screens.
    // Start outside the actual view, then ease back to the usual ring over one ramp.
    const view = cameras.main.worldView;
    const margin = 3 * CFG.tile;
    const edgeX = dx > 0 ? view.right + margin - player.x : player.x - view.left + margin;
    const edgeY = dy > 0 ? view.bottom + margin - player.y : player.y - view.top + margin;
    const start = Math.min(radius, edgeX / Math.abs(dx), edgeY / Math.abs(dy));
    const distance = start + (radius - start) * Math.min(1, age / CFG.spawn.rampEvery);
    return { x: player.x + dx * distance, y: player.y + dy * distance };
  }

  spawnEnemy(formation?: Formation) {
    const scene = this.scene;
    if (scene.northFalls && scene.difficulty !== 'endless') {
      const group = scene.northFalls.nextGroup();
      if (group) {
        const count = Math.min(group.length, scene.levelWaveSize - scene.waveState.waveSpawned);
        for (let i = 0; i < count; i++) {
          const enemy = new Enemy(scene, 0, 0, group[i]);
          this.applyEnemyDifficulty(enemy);
          scene.enemies.add(enemy);
          scene.northFalls.enterCurrent(enemy, i);
          if (i > 0) scene.waveState.recordSpawn();
        }
        return;
      }
    }
    if (this.spawnStonebridgeGroundGroup()) return;
    const vx = (scene.player.body as Phaser.Physics.Arcade.Body).velocity.x;
    const vy = (scene.player.body as Phaser.Physics.Arcade.Body).velocity.y;

    let angle = formation?.angle ?? Math.random() * Math.PI * 2;
    const speed = Math.sqrt(vx * vx + vy * vy);
    if (!formation && speed > 20) {
      const moveAngle = Math.atan2(vy, vx);
      if (Math.random() < 0.6) {
        angle = moveAngle + (Math.random() - 0.5) * Math.PI;
      }
    }

    const { x, y } = this.waveSpawnPoint(angle);
    const clusterPoint = (spread: number) => this.safeSpawnPos(
      x + Phaser.Math.Between(-spread, spread), y + Phaser.Math.Between(-spread, spread), true,
    );
    const roster = FRONTIER[scene.levelId];
    let kind: EnemyKind;
    // Last 15% of the wave: drop toads from the picker so the wave doesn't
    // end on a trail of slow hoppers the player has to wait out.
    const blockToads = scene.waveState.waveSpawned / scene.levelWaveSize >= 0.85;
    if (scene.difficulty === 'endless') {
      kind = pickEndlessEnemyKind(scene.biome, scene.bossState.endlessBossesCleared, scene.heavyChance, blockToads);
    } else if (roster) {
      kind = formation?.kind ?? frontierEnemy(roster, scene.waveState.wave, scene.waveState.waveSpawned, scene.levelWaveSize);
    } else if (scene.biome === 'forest') {
      const wave = scene.waveState;
      if (wave.wave !== this.guardianWave) {
        this.guardianWave = wave.wave;
        this.nextGuardian = 0;
      }
      const progress = wave.waveSpawned / scene.levelWaveSize;
      const interval = wave.wave === 0 ? .22 : .14;
      if (scene.levelId === DEEPWOOD_RUINS_ID && progress >= .04 + this.nextGuardian * interval && progress < .83) {
        kind = 'stone_guardian';
        this.nextGuardian++;
      } else {
        kind = Math.random() < scene.heavyChance ? 'bear' : 'spider';
      }
    } else if (scene.biome === 'infected') {
      if (blockToads) {
        kind = Math.random() < scene.heavyChance ? 'infected_heavy' : 'infected_basic';
      } else {
        const r = Math.random();
        if (r < CFG.infected.toadChance) kind = 'toad';
        else if (r < CFG.infected.toadChance + scene.heavyChance) kind = 'infected_heavy';
        else kind = 'infected_basic';
      }
    } else if (scene.biome === 'river') {
      const r = Math.random();
      if (r < scene.heavyChance) kind = 'bat';
      else if (r < 0.4) kind = 'mosquito';
      else kind = 'crow';
    } else if (scene.biome === 'castle') {
      const r = Math.random();
      if (r < scene.heavyChance) kind = 'golem';
      else if (r < scene.heavyChance + 0.15) kind = 'warlock';
      else if (r < scene.heavyChance + 0.35) kind = 'shadow_imp';
      else kind = 'skeleton';
    } else if (scene.biome === 'desert') {
      kind = scene.lostCity && scene.waveState.waveSpawned === 0 ? 'sun_jackal'
        : pickCampaignDesertKind(scene.levelId, scene.waveState.wave, scene.heavyChance);
    } else {
      kind = Math.random() < scene.heavyChance ? 'badger' : 'snake';
    }

    // Cluster behaviour was originally biome-keyed but enemy kind alone
    // determines whether/how to cluster. Endless-mode mixed-biome rolls
    // need this kind-keyed check to still get the right cluster shape
    // even though scene.biome != biomeOfKind(kind).
    const kindBiome = biomeOfKind(kind);

    if (kindBiome === 'forest' && kind === 'spider') {
      const n = Math.min(Phaser.Math.Between(CFG.forest.spiderClusterMin, CFG.forest.spiderClusterMax), scene.levelClusterMax);
      const spread = CFG.forest.spiderClusterSpread;
      const waveSize = scene.levelWaveSize;
      const toSpawn = Math.min(n, waveSize - scene.waveState.waveSpawned);
      for (let i = 0; i < toSpawn; i++) {
        const safe = clusterPoint(spread);
        const se = new Enemy(scene, safe.x, safe.y, 'spider');
        this.applyEnemyDifficulty(se);
        scene.enemies.add(se);
        if (i > 0) scene.waveState.recordSpawn();
      }
      return;
    }

    const opening = roster && scene.difficulty !== 'endless' && scene.waveState.waveSpawned < roster.open.length;
    if (kindBiome === 'infected' && kind !== 'toad' && !opening) {
      const n = Math.min(Phaser.Math.Between(CFG.infected.clusterMin, CFG.infected.clusterMax), scene.levelClusterMax);
      const spread = CFG.infected.clusterSpread;
      const waveSize = scene.levelWaveSize;
      const toSpawn = Math.min(n, waveSize - scene.waveState.waveSpawned);
      for (let i = 0; i < toSpawn; i++) {
        const safe = clusterPoint(spread);
        const se = new Enemy(scene, safe.x, safe.y, kind);
        this.applyEnemyDifficulty(se);
        scene.enemies.add(se);
        if (i > 0) scene.waveState.recordSpawn();
      }
      return;
    }

    if (kindBiome === 'castle' && kind !== 'warlock') {
      const n = Math.min(Phaser.Math.Between(CFG.castle.clusterMin, CFG.castle.clusterMax), scene.levelClusterMax);
      const spread = CFG.castle.clusterSpread;
      const waveSize = scene.levelWaveSize;
      const toSpawn = Math.min(n, waveSize - scene.waveState.waveSpawned);
      for (let i = 0; i < toSpawn; i++) {
        const safe = clusterPoint(spread);
        const se = new Enemy(scene, safe.x, safe.y, kind);
        this.applyEnemyDifficulty(se);
        scene.enemies.add(se);
        if (i > 0) scene.waveState.recordSpawn();
      }
      return;
    }

    if (kindBiome === 'river') {
      const n = Math.min(Phaser.Math.Between(CFG.river.clusterMin, CFG.river.clusterMax), scene.levelClusterMax);
      const spread = CFG.river.clusterSpread;
      const waveSize = scene.levelWaveSize;
      const toSpawn = Math.min(n, waveSize - scene.waveState.waveSpawned);
      for (let i = 0; i < toSpawn; i++) {
        const safe = clusterPoint(spread);
        const se = new Enemy(scene, safe.x, safe.y, kind);
        this.applyEnemyDifficulty(se);
        scene.enemies.add(se);
        if (i > 0) scene.waveState.recordSpawn();
      }
      return;
    }

    if (kindBiome === 'desert' && kind !== 'sun_mote' && kind !== 'sand_wraith' && kind !== 'sun_jackal') {
      const n = Math.min(Phaser.Math.Between(CFG.desert.clusterMin, CFG.desert.clusterMax), scene.levelClusterMax);
      const spread = CFG.desert.clusterSpread;
      const waveSize = scene.levelWaveSize;
      const toSpawn = Math.min(n, waveSize - scene.waveState.waveSpawned);
      for (let i = 0; i < toSpawn; i++) {
        const safe = clusterPoint(spread);
        const se = new Enemy(scene, safe.x, safe.y, kind);
        this.applyEnemyDifficulty(se);
        scene.enemies.add(se);
        if (i > 0) scene.waveState.recordSpawn();
      }
      return;
    }

    const safe = this.safeSpawnPos(x, y, true);
    const e = new Enemy(scene, safe.x, safe.y, kind);
    this.applyEnemyDifficulty(e);
    scene.enemies.add(e);
  }
}
