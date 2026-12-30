import { clearOfHud } from './hudVisibility';
import { groundDistance } from '../state/groundImpact';
import Phaser from 'phaser';
import { CFG } from '../config';
import type { GameScene } from '../scenes/GameScene';
import { FRONTIER, frontierRoster } from '../state/frontier';
import { isChapterEnemy } from '../state/chapterEnemies';
import { FrontierWaveState } from '../state/FrontierWaveState';
import { FrontierStrikeState, STRIKES } from '../state/FrontierStrikeState';
import { ensureChapterArt } from '../assets/art/chapterEnemies/textures';
import { ensureFrontierBoss } from '../assets/art/frontier/bosses';
import { frontierBlock, frostVents, type Site } from '../terrain/frontier/layout';
import { landmarkCanvas, FEET } from '../assets/art/frontier/landmarks';
import { createVentPainter } from '../assets/art/frontier/frost';
import { paintStrike } from '../assets/art/frontier/strike';
import { gridGet, gridSet } from './Pathfinding';

export class FrontierSystem {
  private blocks = new Map<string, Phaser.GameObjects.Image[]>();
  private faded = new Set<Phaser.GameObjects.Image>();
  readonly encounters?: FrontierWaveState;
  private strike?: FrontierStrikeState;
  private cue?: Phaser.GameObjects.Graphics;
  private ground?: Phaser.GameObjects.Graphics;
  private readonly sources = new Map<string, { x: number; y: number }[]>();
  private readonly paintVent?: (strike: FrontierStrikeState) => void;
  private chilledUntil = 0;

  get speedMultiplier() { return this.scene.vTime < this.chilledUntil ? .7 : 1; }

  constructor(private scene: GameScene) {
    const plan = FRONTIER[scene.levelId]!;
    if (plan.assaults && scene.difficulty !== 'endless') {
      this.encounters = new FrontierWaveState(plan.assaults, scene.levelWaveSize, scene.levelMinInterval, scene.levelRampFactor);
    }
    for (const kind of frontierRoster(plan)) {
      if (isChapterEnemy(kind)) ensureChapterArt(scene, kind);
    }
    if (plan.boss && scene.biome !== 'infected') ensureFrontierBoss(scene, scene.biome);
    if (plan.strike) {
      this.strike = new FrontierStrikeState(plan.strike);
      if (plan.strike === 'vent') this.paintVent = createVentPainter(scene);
      this.ground = scene.add.graphics().setDepth(4).setName('frontier-ground-effect');
      this.cue = scene.add.graphics().setDepth(1600).setName('frontier-strike');
    }
  }

  private block(site: Site) {
    const s = this.scene, t = CFG.tile;
    for (let y = site.y; y < site.y + site.h; y++) for (let x = site.x; x < site.x + site.w; x++) {
      gridSet(s.grid, x, y, 10);
      s.pathing.syncWallTile(x, y, true);
    }
    const x = (site.x + site.w / 2) * t, y = (site.y + site.h / 2) * t;
    const zone = s.add.zone(x, y, site.w * t, site.h * t);
    s.physics.add.existing(zone, true);
    s.wallGroup.add(zone);
  }

  generateChunk(cx: number, cy: number) {
    const key = `${cx},${cy}`;
    if (this.blocks.has(key)) return;
    const s = this.scene, images: Phaser.GameObjects.Image[] = [];
    this.blocks.set(key, images);
    const sites = frontierBlock(s.levelId, cx, cy);
    if (this.strike?.kind === 'vent') this.sources.set(key, frostVents(cx, cy, sites));
    if (this.strike?.kind === 'wave') {
      this.sources.set(key, sites.filter(site => site.prop === 'shrine' || site.prop === 'ice' || site.prop === 'cairn').map(site => ({
        x: (site.x + site.w / 2) * CFG.tile, y: (site.y + site.h) * CFG.tile - 54,
      })));
    }
    for (const site of sites) {
      this.block(site);
      if (!site.prop) continue;
      const texture = `frontier_${site.prop}_${site.variant}`;
      if (!s.textures.exists(texture)) {
        s.textures.addCanvas(texture, landmarkCanvas(site.prop, site.variant))!.setFilter(Phaser.Textures.FilterMode.LINEAR);
      }
      const x = (site.x + site.w / 2) * CFG.tile, y = (site.y + site.h) * CFG.tile;
      const sprite = s.add.image(x, y, texture);
      sprite.setOrigin(.5, FEET * 2 / sprite.height).setScale(.5).setDepth(100 + y * .1);
      images.push(sprite);
    }
    s.gridVersion++;
    s._wallCheckCache.clear();
  }

  // Flying enemies can die too far from the shore for the coin magnet.
  coinLanding(x: number, y: number) {
    const { grid } = this.scene, tile = CFG.tile;
    const tx = Math.floor(x / tile), ty = Math.floor(y / tile);
    if (gridGet(grid, tx, ty) !== 10) return { x, y };
    for (let r = 1; ; r++) {
      let bestDistance = Infinity, landing;
      for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== r || gridGet(grid, tx + i, ty + j)) continue;
        const px = (tx + i + .5) * tile, py = (ty + j + .5) * tile;
        const distance = Math.hypot(px - x, py - y);
        if (distance < bestDistance) {
          bestDistance = distance;
          landing = { x: px, y: py };
        }
      }
      if (landing) return landing;
    }
  }

  private revealRanger() {
    const { x, y } = this.scene.player, span = CFG.tile * CFG.chunkSize;
    for (const image of this.faded) image.setAlpha(1);
    this.faded.clear();
    for (let cy = Math.floor(y / span); cy <= Math.floor((y + FEET) / span); cy++) {
      for (let cx = Math.floor((x - 60) / span); cx <= Math.floor((x + 60) / span); cx++) {
        const images = this.blocks.get(`${cx},${cy}`);
        if (!images) continue;
        for (const image of images) {
          if (Math.abs(image.x - x) < 48 && image.y > y && image.y - y < 112) {
            image.setAlpha(.36);
            this.faded.add(image);
          }
        }
      }
    }
  }

  private nearestSource = () => {
    const s = this.scene, { x, y } = s.player, span = CFG.tile * CFG.chunkSize;
    const view = s.cameras.main.worldView;
    const vent = this.strike!.kind === 'vent';
    let nearest, best = Infinity;
    for (let cy = Math.floor(y / span) - 1; cy <= Math.floor(y / span) + 1; cy++) {
      for (let cx = Math.floor(x / span) - 1; cx <= Math.floor(x / span) + 1; cx++) {
        const points = this.sources.get(`${cx},${cy}`);
        if (!points) continue;
        for (const point of points) {
          if (!view.contains(point.x, point.y) || !clearOfHud(s, point, 32)) continue;
          if (vent && gridGet(s.grid, Math.floor(point.x / CFG.tile), Math.floor(point.y / CFG.tile))) continue;
          const distance = vent ? groundDistance(x, y, point.x, point.y) : Math.hypot(point.x - x, point.y - y);
          if (distance < best && (vent || distance > 95)) {
            nearest = point;
            best = distance;
          }
        }
      }
    }
    return nearest;
  };

  update(delta: number) {
    this.revealRanger();
    if (!this.strike || this.scene.physics.world.isPaused) return;
    const s = this.scene, w = s.waveState, time = s.vTime;
    const { kind } = this.strike;
    const boss = s.bossState.boss;
    const awaitingMatriarch = kind === 'wave' && (boss?.animPrefix !== 'matriarch' || boss.dying || !boss.active);
    if (awaitingMatriarch || time < w.waveStartAt || time < w.waveBreakUntil || w.bossCountdownUntil > time ||
      s.endState.winDelayUntil > 0 || (s.levelId === 17 && w.wave < 2)) {
      this.strike.reset();
      this.paintVent?.(this.strike);
      this.cue!.clear();
      this.ground!.clear();
      return;
    }
    if (this.encounters?.recovering && this.strike.phase === 'rest') return;
    const { x, y } = (s.player.body as Phaser.Physics.Arcade.Body).center;
    const source = kind === 'vent' || kind === 'wave' ? this.nearestSource : undefined;
    const hit = this.strike.advance(delta, s.timeMult, x, y, source);
    this.paintVent?.(this.strike);
    paintStrike(this.cue!, this.ground!, this.strike);
    if (hit) {
      const hp = s.player.hp;
      s.player.hurt(STRIKES[kind].damage, s);
      if (kind === 'vent' && s.player.hp < hp) this.chilledUntil = time + 1250;
      s.hud.pushHud();
      if (s.player.hp <= 0) s.end.lose();
    }
  }
}
