import Phaser from 'phaser';
import { CFG } from '../config';
import { CITY_FOOTPRINTS, cityBlock, type CityProp, type CitySite } from '../terrain/lostCity';
import { CITY_TOP, cityCanvas } from '../assets/art/lostCity/architecture';
import { SFX } from '../audio/sfx';
import { gridSet } from './Pathfinding';
import type { Enemy } from '../entities/Enemy';
import type { GameScene } from '../scenes/GameScene';

type Seal = { site: CitySite; body: Phaser.GameObjects.Zone; image: Phaser.GameObjects.Image };

export class LostCitySystem {
  private generated = new Set<string>();
  private seals = new Set<Seal>();
  private wave = 1;
  private entries = new WeakMap<Enemy, { x: number; y: number; until: number }>();
  private roofs = new Map<string, Phaser.GameObjects.Image[]>();
  private faded = new Set<Phaser.GameObjects.Image>();

  constructor(private scene: GameScene) {}

  private texture(kind: CityProp, variant: number) {
    const key = `city_${kind}_${variant}`;
    if (!this.scene.textures.exists(key)) {
      this.scene.textures.addCanvas(key, cityCanvas(kind, variant))!.setFilter(Phaser.Textures.FilterMode.LINEAR);
    }
    return key;
  }

  private footprint(site: CitySite, blocked: boolean) {
    const [w,h] = CITY_FOOTPRINTS[site.kind];
    for (let y = site.y; y < site.y + h; y++) for (let x = site.x; x < site.x + w; x++) {
      gridSet(this.scene.grid, x, y, blocked ? 10 : 0);
      this.scene.pathing.syncWallTile(x, y, blocked);
    }
  }

  generateChunk(cx: number, cy: number) {
    const key = `${cx},${cy}`;
    if (this.generated.has(key)) return;
    this.generated.add(key);
    const s = this.scene, t = CFG.tile;
    const roofs: Phaser.GameObjects.Image[] = [];
    this.roofs.set(key,roofs);
    for (const site of cityBlock(cx,cy).sites) {
      const [w,h] = CITY_FOOTPRINTS[site.kind];
      const x = (site.x + w/2)*t, y = (site.y + h)*t;
      const open = site.opensAt !== undefined && this.wave >= site.opensAt;
      const image = s.add.image(x,y,this.texture(open ? 'rubble' : site.kind, site.variant));
      image.setOrigin(.5,CITY_TOP*2/image.height).setScale(.5).setDepth(open ? -1 : 100 + y*.1);
      if (open) continue;
      if (site.kind === 'shrine' || site.kind === 'watch' || site.kind === 'palm') roofs.push(image);
      this.footprint(site,true);
      const body = s.add.zone(x,y-h*t/2,w*t,h*t);
      s.physics.add.existing(body,true);
      s.wallGroup.add(body);
      if (site.kind === 'breach') this.seals.add({ site, body, image });
    }
    s.gridVersion++;
    s._wallCheckCache.clear();
  }

  private revealRanger() {
    const { x,y } = this.scene.player;
    const size = CFG.chunkSize * CFG.tile;
    for (const image of this.faded) image.setAlpha(1);
    this.faded.clear();
    for (let cx=Math.floor((x-70)/size);cx<=Math.floor((x+70)/size);cx++) {
      for (let cy=Math.floor(y/size);cy<=Math.floor((y+148)/size);cy++) {
        const roofs = this.roofs.get(`${cx},${cy}`);
        if (!roofs) continue;
        for (const image of roofs) {
          const dy = image.y-y;
          if (Math.abs(image.x-x)<55 && dy>0 && dy<133) {
            image.setAlpha(.38);
            this.faded.add(image);
          }
        }
      }
    }
  }

  update() {
    this.revealRanger();
    const s = this.scene, wave = s.waveState.wave + 1;
    if (wave === this.wave) return;
    this.wave = wave;
    let changed = false, visible = false;
    for (const seal of this.seals) {
      const { site, body, image } = seal;
      if (wave < site.opensAt!) continue;
      this.seals.delete(seal);
      changed = true;
      this.footprint(site,false);
      body.destroy();
      image.setTexture(this.texture('rubble', site.variant)).setDepth(-1);
      if (s.cameras.main.worldView.contains(image.x,image.y)) {
        this.dust(image.x,image.y);
        visible = true;
      }
    }
    if (changed) {
      s.gridVersion++;
      s._wallCheckCache.clear();
      s.pathing.rebuildGapBlockers();
    }
    if (visible) {
      SFX.play('structDestroy');
      s.cameras.main.shake(200,.0025);
    }
  }

  private dust(x: number, y: number) {
    const s = this.scene;
    for (let i=0; i<14; i++) {
      const px = x - 46 + i*7;
      const cloud = s.add.circle(px,y-6-Math.random()*22,9+Math.random()*11,i%2 ? 0xffdc98 : 0xd59863,.58)
        .setDepth(110+y*.1);
      s.tweens.add({ targets: cloud, scale: 1.8, alpha: 0, x: px + (px-x)*.48, y: y-32-Math.random()*37,
        duration: 480 + Math.random()*320, onComplete: () => cloud.destroy() });
    }
  }

  guidePack(enemy: Enemy, entry: { x: number; y: number }) {
    const { player, vTime } = this.scene;
    const y = player.y + Math.sign(entry.y-player.y)*2*CFG.tile;
    const until = vTime + 1000*Math.abs(entry.y-y)/enemy.speed + 1200;
    this.entries.set(enemy, { x: entry.x, y, until });
  }

  alleyExit(enemy: Enemy) {
    const exit = this.entries.get(enemy);
    if (!exit) return;
    const { player, vTime, pathing } = this.scene;
    const body = enemy.body as Phaser.Physics.Arcade.Body;
    const { x,y } = body.center;
    // Yield immediately to normal pursuit if a defense cuts across the lane or the Ranger doubles back.
    if (vTime >= exit.until || Math.abs(y-exit.y) < 6 || Math.abs(player.y-y) < 64 ||
        pathing.bodyLineBlocked(x,y,exit.x,exit.y,body.halfWidth+.5,body.halfHeight+.5)) {
      this.entries.delete(enemy);
      return;
    }
    return exit;
  }

  packEntry(side: number) {
    const s = this.scene, t = CFG.tile, view = s.cameras.main.worldView;
    const y = side % 2 === 0 ? view.top - 2*t : view.bottom + 2*t;
    const size = CFG.chunkSize*t;
    // When the ranger holds a crossroads both flanking alleys can send packs.
    const cx = Math.floor((s.player.x + (side < 2 ? -1 : 1)*size/4)/size);
    const { lane } = cityBlock(cx,Math.floor(y/size));
    return { x: (lane+.5)*t, y };
  }
}
