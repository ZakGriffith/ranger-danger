import Phaser from 'phaser';
import { CFG } from '../config';
import { applyEntityVisual } from '../assets/spriteOverrides';
import { Shadow } from './Shadow';
import { measureOpaqueBounds } from './spriteBounds';
import { applyEnemySize, randomEnemySize } from './enemySize';
import { DEBUG } from '../debug.config';
import { CASTLE_RAT_COUNT } from '../assets/art/castleEnemies/textures';
import { BLOB_FOOT_Y, BLOB_ORIGIN_Y, BLOB_SPRITE_SCALE, BLOB_VARIANTS } from '../assets/art/infectedBlob';
import { INFECTED_SPIDER_VARIANTS, infectedSpiderTexturePrefix } from '../assets/art/infectedSpider';
import { FUNGAL_BRUTE_ORIGIN_Y, FUNGAL_BRUTE_PREFIX } from '../assets/art/infectedEnemies/fungalBrute';
import { TOAD_ART, TOAD_VARIANTS, toadTexturePrefix } from '../assets/art/toad';
import { MEADOW_ENEMY_ART } from '../assets/art/meadowEnemies/textures';
import { FOREST_SPIDER_PALETTES } from '../assets/art/forestEnemies/spider';
import { FOREST_BEAR_ART } from '../assets/art/forestEnemies/bear';
import { FOREST_WOLF_ART } from '../assets/art/forestEnemies/wolf';
import {
  RIVER_BAT_COUNT, RIVER_DRAGONFLY_COUNT, RIVER_FLIER_ART, RIVER_FLIER_SIZE,
  riverBatTexturePrefix, riverDragonflyTexturePrefix,
} from '../assets/art/riverEnemies/textures';
import {
  RIVER_WALKER_ART, RIVER_WALKER_HEIGHT, RIVER_WALKER_ORIGIN_Y, RIVER_WALKER_WIDTH, type RiverWalkerKind,
} from '../assets/art/riverEnemies/walkers';
import type { GameScene } from '../scenes/GameScene';

export type EnemyKind = RiverWalkerKind | 'basic' | 'heavy' | 'runner' | 'snake' | 'rat' | 'badger' | 'wolf' | 'bear' | 'stone_guardian' | 'spider' | 'infected_basic' | 'infected_heavy' | 'infected_runner' | 'toad' | 'crow' | 'bat' | 'dragonfly' | 'mosquito' | 'skeleton' | 'warlock' | 'golem' | 'shadow_imp' | 'castle_bat' | 'castle_rat' | 'scorpion' | 'boss_scorpion' | 'scarab' | 'sand_mite' | 'cactus_hopper' | 'dune_strider' | 'sand_wraith' | 'temple_guardian' | 'sun_mote' | 'dune_behemoth';

export class Enemy extends Phaser.Physics.Arcade.Sprite {
  kind: EnemyKind;
  readonly variant: number;
  private readonly spriteBottom: number;
  hp: number;
  maxHp: number;
  speed: number;
  dmg: number;
  coin: number;
  baseTint = 0xffffff;
  desertChampion: string | null = null;
  desertChampionPrefix: string | null = null;
  path: { x: number; y: number }[] = [];
  pathIdx = 0;
  lastPath = 0;
  attackCd = 0;
  dying = false;
  flying = false;     // flying enemies ignore terrain and go straight to player
  noCoinDrop = false; // boss-spawned enemies don't drop coins
  targetRef: any = null; // current target object (player, tower, wall)
  facing: 'r' | 'l' = 'r'; // directional facing for bear
  shadow: Shadow | null = null;
  /** vTime of the last frame this enemy was actually moving. Used by the
   *  stragglers-phase stuck-teleport in EnemyBossSystem to unwedge the
   *  last enemy or two when terrain blocks the path or the AI cull
   *  freezes them off-screen. 0 = uninitialized; set on first iteration. */
  lastMovingAt = 0;
  /** Previous-frame world position. Compared against the current position to
   *  detect "commanding velocity but not displacing" — i.e. wedged on a tree
   *  corner. Initialized to spawn position in the constructor so the first
   *  frame doesn't register as a huge displacement. */
  prevX = 0;
  prevY = 0;
  /** Accumulated ms the enemy has been pressing into something without
   *  actually moving. EnemyBossSystem escalates: 300ms → force path recompute,
   *  600ms → perpendicular nudge, 2000ms → teleport to spawn ring. */
  stuckMsec = 0;
  /** Sliding-window stuck check: position at the start of the current
   *  4-second window. If net displacement across the window is below a
   *  threshold, the enemy is wedged or sliding tangentially along terrain
   *  without progress, and EnemyBossSystem teleports them. 0 = uninit. */
  windowStartX = 0;
  windowStartY = 0;
  windowStartedAt = 0;

  constructor(scene: Phaser.Scene, x: number, y: number, kind: EnemyKind, sizeFactor = randomEnemySize()) {
    const dataMap: Record<EnemyKind, typeof CFG.enemy.basic> = {
      basic: CFG.enemy.basic, heavy: CFG.enemy.heavy, runner: CFG.enemy.runner,
      snake: CFG.enemy.snake, rat: CFG.enemy.rat, badger: CFG.enemy.badger,
      wolf: CFG.enemy.wolf, bear: CFG.enemy.bear, stone_guardian: CFG.enemy.stone_guardian, spider: CFG.enemy.spider,
      infected_basic: CFG.enemy.basic, infected_heavy: CFG.enemy.heavy, infected_runner: CFG.enemy.runner, toad: CFG.enemy.toad,
      crow: CFG.enemy.crow, bat: CFG.enemy.bat, dragonfly: CFG.enemy.dragonfly, mosquito: CFG.enemy.mosquito,
      river_otter: CFG.enemy.river_otter, giant_salamander: CFG.enemy.giant_salamander,
      river_crab: CFG.enemy.river_crab, mink: CFG.enemy.mink, wild_boar: CFG.enemy.wild_boar,
      skeleton: CFG.enemy.skeleton, warlock: CFG.enemy.warlock, golem: CFG.enemy.golem,
      shadow_imp: CFG.enemy.shadow_imp, castle_bat: CFG.enemy.castle_bat, castle_rat: CFG.enemy.castle_rat,
      scorpion: CFG.enemy.scorpion, boss_scorpion: CFG.enemy.boss_scorpion, scarab: CFG.enemy.scarab, sand_mite: CFG.enemy.sand_mite,
      cactus_hopper: CFG.enemy.cactus_hopper, dune_strider: CFG.enemy.dune_strider,
      sand_wraith: CFG.enemy.sand_wraith, temple_guardian: CFG.enemy.temple_guardian,
      sun_mote: CFG.enemy.sun_mote, dune_behemoth: CFG.enemy.dune_behemoth,
    };
    const data = dataMap[kind];
    const variant = Enemy.pickVariant(kind);
    const texPrefix = Enemy.texPrefix(kind, variant);
    super(scene, x, y, `${texPrefix}_${kind === 'toad' ? 'idle0' : 'move0'}`);
    this.kind = kind;
    this.variant = variant;
    this.hp = data.hp;
    this.maxHp = data.hp;
    this.speed = data.speed;
    this.dmg = data.dmg;
    this.coin = data.coin;

    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(8);

    switch (kind) {
      case 'basic':
        applyEntityVisual(this, 'basic', 'move', 0.5, 24, 24, 20, 24);
        this.play('eb-move');
        break;
      case 'heavy':
        applyEntityVisual(this, 'heavy', 'move', 0.5, 32, 32, 16, 20);
        this.play('eh-move');
        break;
      case 'runner':
        applyEntityVisual(this, 'basic', 'move', 0.425, 20, 20, 22, 26);
        this.play('eb-move');
        this.baseTint = 0x6af078;
        this.setTint(this.baseTint);
        break;
      case 'snake':
        applyEntityVisual(this, 'snake', 'move', MEADOW_ENEMY_ART.snake.spriteScale, 28, 14, 18, 25, MEADOW_ENEMY_ART.snake);
        this.play('esnk-move');
        break;
      case 'rat':
        applyEntityVisual(this, 'rat', 'move', 0.45, 38, 16, 18, 35);
        this.play(`${texPrefix}-move`);
        break;
      case 'badger':
        applyEntityVisual(this, 'badger', 'move', MEADOW_ENEMY_ART.badger.spriteScale, 36, 32, 14, 16, MEADOW_ENEMY_ART.badger);
        this.play(`${texPrefix}-move`);
        break;
      case 'wolf':
        applyEntityVisual(this, 'wolf', 'move', FOREST_WOLF_ART.spriteScale, 22, 18, 21, 26);
        this.play('ew-move');
        break;
      case 'stone_guardian':
        this.setScale(.8).setSize(28, 28).setOffset(18, 24);
        this.play('egdn-move');
        break;
      case 'bear':
        applyEntityVisual(this, 'bear', 'move', FOREST_BEAR_ART.spriteScale, 40, 30, 12, 18, FOREST_BEAR_ART);
        this.play('ear-move');
        break;
      case 'spider':
        applyEntityVisual(this, 'spider', 'move', 0.40, 24, 22, 20, 24);
        this.play(`${texPrefix}-move`);
        break;
      case 'infected_basic':
        this.setScale(BLOB_SPRITE_SCALE).setOrigin(0.5, BLOB_ORIGIN_Y);
        this.setSize(44, 24).setOffset(26, 76);
        break;
      case 'infected_heavy':
        this.setScale(0.6).setOrigin(0.5, FUNGAL_BRUTE_ORIGIN_Y);
        this.setSize(32, 32).setOffset(32, 44);
        this.play(`${texPrefix}-move`);
        break;
      case 'infected_runner':
        this.setScale(0.425);
        this.setSize(40, 26).setOffset(12, 26);
        this.play(`${texPrefix}-move`);
        break;
      case 'toad':
        this.setScale(TOAD_ART.spriteScale);
        this.setSize(28, 24).setOffset((TOAD_ART.width - 28) / 2, 22);
        this.play(`${texPrefix}-idle`);
        break;
      case 'crow':
      case 'bat':
      case 'dragonfly':
      case 'mosquito': {
        const { scale, bodySize, folder } = RIVER_FLIER_ART[kind];
        const offset = (RIVER_FLIER_SIZE - bodySize) / 2;
        if (variant === 0) applyEntityVisual(this, folder, 'move', scale, bodySize, bodySize, offset, offset);
        else this.setScale(scale).setSize(bodySize, bodySize).setOffset(offset, offset);
        this.play(`${texPrefix}-move`);
        this.flying = true;
        break;
      }
      case 'river_crab':
      case 'mink':
      case 'river_otter':
      case 'giant_salamander':
      case 'wild_boar': {
        const { scale, bodyW, bodyH } = RIVER_WALKER_ART[kind];
        this.setScale(scale).setOrigin(.5, RIVER_WALKER_ORIGIN_Y / RIVER_WALKER_HEIGHT);
        this.setSize(bodyW, bodyH).setOffset((RIVER_WALKER_WIDTH - bodyW) / 2, RIVER_WALKER_ORIGIN_Y - bodyH / 2);
        this.play(`${texPrefix}-move`);
        break;
      }
      // Castle enemies
      case 'skeleton':
        applyEntityVisual(this, 'skeleton', 'move', 0.5, 24, 24, 36, 40);
        this.play('esk-move');
        break;
      case 'warlock':
        applyEntityVisual(this, 'warlock', 'move', 0.5, 24, 24, 36, 40);
        this.play('ewl-move');
        break;
      case 'golem':
        // The larger canvas shifts the center by 16 source pixels, so offset the body to keep its world position.
        applyEntityVisual(this, 'golem', 'move', 0.55, 38, 50, 29, 30);
        this.play(`${texPrefix}-move`);
        break;
      case 'shadow_imp':
        applyEntityVisual(this, 'shadow_imp', 'move', 0.45, 20, 20, 38, 42);
        this.play('esi-move');
        break;
      case 'castle_bat':
        applyEntityVisual(this, 'bat', 'move', 0.45, 20, 20, 22, 22);
        this.play('ebt-move');
        this.flying = true;
        break;
      case 'castle_rat':
        applyEntityVisual(this, 'castle_rat', 'move', 0.45, 38, 16, 18, 35);
        this.play(`${texPrefix}-move`);
        break;
      case 'scorpion': case 'boss_scorpion': case 'scarab': case 'sand_mite':
      case 'cactus_hopper': case 'dune_strider': case 'sand_wraith':
      case 'temple_guardian': case 'sun_mote': case 'dune_behemoth': {
        const scale = kind === 'sand_mite' ? .38 : kind === 'boss_scorpion' ? .4 : .5;
        const width = kind === 'dune_behemoth' ? 48 : kind === 'scorpion' || kind === 'scarab' ? 38 : 28;
        const height = kind === 'cactus_hopper' || kind === 'temple_guardian' ? 32 : 24;
        const bodyCenterY = kind === 'scorpion' || kind === 'boss_scorpion' || kind === 'scarab' ? 48 : 60;
        applyEntityVisual(this, kind, 'move', scale, width, height, 48 - width / 2, bodyCenterY - height / 2);
        this.play(`${texPrefix}-move`);
        this.flying = kind === 'sun_mote';
        break;
      }
    }
    applyEnemySize(this, sizeFactor);
    const bounds = measureOpaqueBounds(scene, this.texture.key);
    this.spriteBottom = ((bounds?.bottom ?? this.height) - this.displayOriginY) * this.scaleY;
    if ((scene as GameScene).biome === 'castle' && !this.flying) (scene as GameScene).castleNavigation.alignSpawn(this);
    if ((scene as GameScene).biome === 'desert' && !this.flying) (scene as GameScene).groundNavigation.alignSpawn(this);
    this.randomizeCurrentAnimationProgress();

    // Snakes slither directly on the ground, without a separate cast shadow.
    if (kind !== 'snake') {
      this.shadow = kind === 'infected_basic'
        ? new Shadow(scene, 54 * this.scaleX, (BLOB_FOOT_Y - this.displayOriginY) * this.scaleY)
        : kind === 'infected_heavy'
          ? new Shadow(scene, 27 * sizeFactor, 9.6 * sizeFactor)
          : Shadow.fromSprite(scene, this, this.texture.key, { flying: this.flying, contact: this.usesContactShadow });
      this.shadow.update(this);
    }

    this.prevX = this.x;
    this.prevY = this.y;
  }

  /** Kinds with several art variants pick one per enemy. */
  static pickVariant(kind: EnemyKind): number {
    if (kind === 'spider') return Phaser.Math.Between(0, FOREST_SPIDER_PALETTES.length - 1);
    if (kind === 'infected_basic') return Phaser.Math.Between(0, BLOB_VARIANTS - 1);
    if (kind === 'infected_runner') return Phaser.Math.Between(0, INFECTED_SPIDER_VARIANTS - 1);
    if (kind === 'toad') return Phaser.Math.Between(0, TOAD_VARIANTS - 1);
    if (kind === 'bat') return Phaser.Math.Between(0, RIVER_BAT_COUNT - 1);
    if (kind === 'dragonfly') return Phaser.Math.Between(0, RIVER_DRAGONFLY_COUNT - 1);
    return kind === 'castle_rat' ? Phaser.Math.Between(0, CASTLE_RAT_COUNT - 1) : 0;
  }

  static texPrefix(kind: EnemyKind, variant = 0): string {
    switch (kind) {
      case 'heavy': return 'eh';
      case 'snake': return 'esnk';
      case 'rat': return 'erat';
      case 'badger': return 'ebdg';
      case 'infected_basic': return `eiblob${variant}`;
      case 'infected_heavy': return FUNGAL_BRUTE_PREFIX;
      case 'infected_runner': return infectedSpiderTexturePrefix(variant);
      case 'toad': return toadTexturePrefix(variant);
      case 'wolf': return 'ew';
      case 'stone_guardian': return 'egdn';
      case 'bear': return 'ear'; // default to right-facing
      case 'spider': return FOREST_SPIDER_PALETTES[variant].prefix;
      case 'crow': return 'ecr';
      case 'bat': return riverBatTexturePrefix(variant);
      case 'dragonfly': return riverDragonflyTexturePrefix(variant);
      case 'mosquito': return 'emq';
      case 'river_crab': case 'mink': case 'wild_boar':
      case 'river_otter': case 'giant_salamander': return RIVER_WALKER_ART[kind].prefix;
      case 'skeleton': return 'esk';
      case 'warlock': return 'ewl';
      case 'golem': return 'ego';
      case 'shadow_imp': return 'esi';
      case 'castle_bat': return 'ebt';
      case 'castle_rat': return `ecrat${variant}`;
      case 'scorpion': return 'escp';
      case 'boss_scorpion': return 'ebsc';
      case 'scarab': return 'esrb';
      case 'sand_mite': return 'esmt';
      case 'cactus_hopper': return 'echp';
      case 'dune_strider': return 'edst';
      case 'sand_wraith': return 'eswr';
      case 'temple_guardian': return 'etgd';
      case 'sun_mote': return 'esun';
      case 'dune_behemoth': return 'edbh';
      default: return 'eb';
    }
  }

  /** For bears: get the current directional prefix based on facing */
  dirPrefix(): string {
    if (this.desertChampionPrefix) return this.desertChampionPrefix;
    if (this.kind === 'bear') return this.facing === 'l' ? 'eal' : 'ear';
    return Enemy.texPrefix(this.kind, this.variant);
  }

  /** Update bear facing direction based on velocity. Returns true if direction changed. */
  updateFacing(vx: number): boolean {
    if (this.kind !== 'bear') return false;
    const newFacing = vx < 0 ? 'l' : 'r';
    if (newFacing !== this.facing) {
      this.facing = newFacing;
      return true;
    }
    return false;
  }

  get healthBarOffsetY(): number {
    if (!this.rotates) return this.spriteBottom + 4;
    // Project the long axis of a turning snake or beetle onto the screen's vertical axis.
    return 4 + Math.hypot(this.displayWidth / 2 * Math.sin(this.rotation), this.spriteBottom * Math.cos(this.rotation));
  }

  get targetable(): boolean {
    return this.active && !this.dying && this.visible;
  }

  get usesContactShadow(): boolean {
    return this.kind === 'badger' || this.kind === 'scorpion' || this.kind === 'boss_scorpion' || this.kind === 'sand_mite'
      || this.kind === 'scarab' || this.kind === 'spider' || this.kind === 'infected_runner'
      || this.kind === 'river_otter' || this.kind === 'giant_salamander'
      || this.kind === 'river_crab' || this.kind === 'mink' || this.kind === 'wild_boar';
  }

  /** Returns true if this enemy kind should rotate to face movement direction. */
  get rotates(): boolean {
    return this.kind === 'snake' || this.kind === 'scorpion' || this.kind === 'boss_scorpion' || this.kind === 'scarab' || this.kind === 'sand_mite';
  }

  private randomizeCurrentAnimationProgress(): void {
    if (!this.anims.currentAnim) return;
    this.anims.setProgress(Math.random());
  }

  /** Set rotation from a movement vector. Sprites face right at rotation 0.
   *  When moving left, mirror horizontally (flipX) and offset the angle by π so the
   *  sprite faces movement direction without going belly-up — flipY is never used. */
  rotateToward(dx: number, dy: number) {
    if (dx === 0 && dy === 0) return;
    this.setFlipY(false);
    if (dx < 0) {
      this.setFlipX(true);
      this.setRotation(Math.atan2(-dy, -dx));
    } else {
      this.setFlipX(false);
      this.setRotation(Math.atan2(dy, dx));
    }
  }

  hurt(amount: number) {
    if (DEBUG.noDamage) return;
    if (this.dying) return;
    this.hp -= amount;
    if (this.hp <= 0) {
      this.dying = true;
      this.setVelocity(0, 0);
      (this.body as Phaser.Physics.Arcade.Body).enable = false;
      (this.scene as GameScene).enemyDeaths.play(this, this.baseTint);
      if (this.kind === 'infected_runner') (this.scene as GameScene).toadPoison.spawnSpiderCloud(this.x, this.y);
      this.destroy();
      return;
    }
    this.setTintFill(0xffffff);
    this.scene.time.delayedCall(60, () => {
      if (!this.scene || this.dying) return;
      if (this.baseTint !== 0xffffff) this.setTint(this.baseTint);
      else this.clearTint();
    });
  }

  /** Keep the cast shadow tracking the sprite's current world position.
   *  Called from EnemyBossSystem.updateEnemies each frame. */
  updateShadow(): void {
    this.shadow?.update(this);
  }

  destroy(fromScene?: boolean) {
    this.shadow?.destroy();
    this.shadow = null;
    super.destroy(fromScene);
  }
}
