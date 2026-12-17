import type Phaser from 'phaser';
import type { Coin } from '../entities/Coin';
import { NorthFallsLoot } from '../terrain/northFallsLoot';
import type { Enemy } from '../entities/Enemy';
import { RIVER_WALKER_WIDTH, RIVER_WALKER_ORIGIN_Y } from '../assets/art/riverEnemies/walkers';
import { CFG } from '../config';
import { drawNorthFallsSpire } from '../assets/art/northFallsSpire';
import { inNorthFallsCurrent, NORTH_FALLS_FOUNDATIONS } from '../terrain/northFalls';
import { landingPoint, northFallsBank, NorthFallsCurrent } from '../terrain/northFallsCurrent';
import type { GameScene } from '../scenes/GameScene';
import landscape from '../assets/sprites/north_falls.webp';
import { drawNorthFalls } from '../assets/art/northFalls';

const GROUND = 'north_falls_ground';
const WATER = 'north_falls_water';

const OTTER = 'river_otter', SALAMANDER = 'giant_salamander';
const GROUPS = [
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

export class NorthFallsSystem {
  private wave = -1;
  private group = 0;
  private floatingCoins = new WeakMap<Coin, NorthFallsLoot>();
  private swimmers = new Map<Enemy, NorthFallsCurrent>();
  private foundationHints!: Phaser.GameObjects.Graphics;
  private wakes!: Phaser.GameObjects.Graphics;
  private ground!: Phaser.GameObjects.Image;
  private surface!: Phaser.Textures.CanvasTexture;
  private paintedAt = -Infinity;

  constructor(private scene: GameScene) {}

  static preload(scene: GameScene) {
    if (!scene.textures.exists(GROUND)) scene.load.image(GROUND, landscape);
  }

  create() {
    const scene = this.scene;
    this.ground = scene.add.image(512, -48, GROUND).setOrigin(.5, 0).setScale(.5).setDepth(-1000);
    this.createSpires();
    // Only the waterfall and outflow need a dynamic texture upload.
    this.surface = scene.textures.createCanvas(WATER, 832, 1440)!;
    scene.add.image(304, -48, WATER).setOrigin(0).setScale(.5).setDepth(-999);
    this.wakes = scene.add.graphics().setDepth(-998);
    this.updateView(0);
    for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) scene.chunkSystem.placeRiverInChunk(x, y);
    this.frameCamera();
  }

  private createSpires() {
    const { textures, add } = this.scene;
    NORTH_FALLS_FOUNDATIONS.forEach(({ x, y }, index) => {
      const key = 'north_falls_spire_' + index;
      if (!textures.exists(key)) {
        const texture = textures.createCanvas(key, 240, 288)!;
        texture.context.setTransform(2, 0, 0, 2, 120, 72);
        drawNorthFallsSpire(texture.context, index === 1);
        texture.refresh();
      }
      add.image((x + 1) * CFG.tile, (y + 1) * CFG.tile, key)
        .setOrigin(.5, .25).setScale(.5).setDepth(-999.5);
    });
    this.foundationHints = add.graphics().setDepth(799.5);
  }

  showFoundations(show: boolean, inRange: (x: number, y: number) => boolean) {
    const g = this.foundationHints.clear();
    if (!show) return;
    for (const { x, y } of NORTH_FALLS_FOUNDATIONS) {
      if (this.scene.towers.some(t => t.tileX === x && t.tileY === y)) continue;
      const ready = inRange(x, y);
      const cx = (x + 1) * CFG.tile, cy = (y + 1) * CFG.tile + 10;
      const color = ready ? 0xbafd92 : 0xffda8e;
      g.fillStyle(color, ready ? .16 : .06).fillRoundedRect(cx - 35, cy - 20, 70, 40, 6);
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
        const px = cx + sx * 35, py = cy + sy * 20;
        g.lineStyle(2, color, ready ? 1 : .65);
        g.beginPath().moveTo(px - sx * 11, py).lineTo(px, py).lineTo(px, py - sy * 8).strokePath();
      }
    }
  }

  frameCamera() {
    const camera = this.scene.cameras.main;
    const { x, y, width, height } = this.ground.getBounds();
    // Rounding each follow step down stalls the last eight pixels of a smooth pan.
    camera.setRoundPixels(false);
    camera.setZoom(Math.max(camera.zoom, camera.width / width, camera.height / height));
    camera.setBounds(x, y, width, height);
  }

  updateView(time: number) {
    if (time - this.paintedAt < 1000 / 30) return;
    this.paintedAt = time;
    const ctx = this.surface.context;
    ctx.setTransform(2, 0, 0, 2, -608, 96);
    ctx.clearRect(304, -48, 416, 720);
    drawNorthFalls(ctx, time / 1000);
    this.surface.refresh();
  }

  nextGroup() {
    const { waveState, levelWaveSize } = this.scene;
    if (this.wave !== waveState.wave) {
      this.wave = waveState.wave;
      this.group = 0;
    }
    const groups = GROUPS[this.wave];
    if (this.group >= groups.length || waveState.waveSpawned / levelWaveSize < .89 * this.group / groups.length) return;
    return groups[this.group++];
  }

  enterCurrent(enemy: Enemy, slot: number) {
    const route = new NorthFallsCurrent((this.group + slot) % 3, this.scene.vTime + slot * 310);
    this.swimmers.set(enemy, route);
    enemy.once('destroy', () => this.swimmers.delete(enemy));
    enemy.shadow?.setVisible(false);
    enemy.play(`${enemy.dirPrefix()}-swim`);
    this.advanceSwimmer(enemy, this.scene.vTime, 0);
  }

  isSwimming(enemy: Enemy) {
    return this.swimmers.has(enemy);
  }

  cannonIntercept(enemy: Enemy, flightMs: (point: { x: number; y: number }) => number) {
    return this.swimmers.get(enemy)?.intercept(this.scene.vTime, this.scene.player, flightMs);
  }

  catchCoin(coin: Coin) {
    if (!inNorthFallsCurrent(coin.x, coin.y)) return;
    const scatter = { x: Math.random() * 24 - 12, y: Math.random() * 18 - 9 };
    this.floatingCoins.set(coin, new NorthFallsLoot({ x: coin.x, y: coin.y }, scatter));
  }

  advanceCoin(coin: Coin, delta: number): boolean {
    const route = this.floatingCoins.get(coin);
    if (!route) return false;
    const { x, y, angle, stage } = route.advance(delta, this.scene.player);
    coin.setPosition(x, y).setRotation(angle);
    if (stage === 'shore') {
      this.floatingCoins.delete(coin);
      coin.setDepth(100 + y * .1);
    } else if (stage !== 'fall') {
      const splash = stage === 'splash';
      this.wakes.lineStyle(1.2, 0xe1ffff, .85).strokeEllipse(x, y + 5, splash ? 24 : 15, splash ? 8 : 4);
      if (splash) {
        for (const side of [-1, 1]) this.wakes.fillStyle(0xeaffff, .93).fillCircle(x + side * 9, y - 3, 1.6);
      }
    }
    return true;
  }

  advanceSwimmer(enemy: Enemy, time: number, delta: number): boolean {
    const current = this.swimmers.get(enemy);
    if (!current) return false;
    const pose = current.sample(time, delta, this.scene.player);
    const body = enemy.body as Phaser.Physics.Arcade.Body;
    // Arcade reset uses the rotated sprite's top left, which pulls homing
    // arrows away from the swimmer's smaller, offset collision body.
    body.moves = false;
    enemy.setPosition(pose.x, pose.y);
    body.updateFromGameObject();
    enemy.setFlipX(northFallsBank(this.scene.player) === 0);
    enemy.setRotation(enemy.flipX ? -pose.tilt : pose.tilt);
    enemy.setVisible(pose.stage !== 'splash');
    body.enable = enemy.visible;
    if (pose.stage === 'land') {
      body.moves = true;
      body.reset(pose.x, pose.y);
      this.swimmers.delete(enemy);
      enemy.setCrop();
      enemy.shadow?.setVisible(true);
      enemy.play(`${enemy.dirPrefix()}-move`);
      this.resetWalker(enemy, time);
      return false;
    }
    if (pose.immersion > 0) {
      enemy.setCrop(0, 0, RIVER_WALKER_WIDTH, RIVER_WALKER_ORIGIN_Y + 10 - Math.round(19 * pose.immersion));
    } else enemy.setCrop();
    return true;
  }

  paintWakes(time: number) {
    const g = this.wakes.clear();
    for (const enemy of this.swimmers.keys()) {
      const { x, y } = enemy;
      if (y > 84 && y < 290) continue;
      const splash = !enemy.visible;
      const width = splash ? 51 : 32 + 3 * Math.sin(time / 110);
      g.lineStyle(1.5, 0xe2fffe, .87).strokeEllipse(x, y - 2, width, splash ? 15 : 7);
      g.lineStyle(1, 0xb9eae3, .72).strokeEllipse(x + (enemy.flipX ? 5 : -5), y - 3, width + 7, 10);
      if (splash) for (let i = 0; i < 12; i++) {
        const t = (time / 330 + i * .39) % 1;
        g.fillStyle(0xeeffff, 1 - t).fillCircle(x + (i - 5.5) * t * 6, y - t * (1 - t) * (90 + (i % 3) * 26), 1.9);
      }
    }
  }

  rescueWalker(enemy: Enemy, time: number) {
    const point = landingPoint(northFallsBank(this.scene.player));
    (enemy.body as Phaser.Physics.Arcade.Body).reset(point.x, point.y);
    this.resetWalker(enemy, time);
  }

  private resetWalker(enemy: Enemy, time: number) {
    enemy.path = [];
    enemy.pathIdx = 0;
    enemy.lastPath = -Infinity;
    enemy.lastMovingAt = enemy.windowStartedAt = time;
    enemy.prevX = enemy.windowStartX = enemy.x;
    enemy.prevY = enemy.windowStartY = enemy.y;
    enemy.stuckMsec = 0;
  }

  destroy() {
    this.scene.textures.remove(WATER);
  }
}
