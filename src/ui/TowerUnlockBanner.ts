import Phaser from 'phaser';
import { drawHotbarIconCanvas } from '../assets/art/equipmentChrome';
import { menuTexture } from '../assets/art/menuChrome';
import { BANNER_H, BANNER_W, CREST_X, drawTowerBanner } from '../assets/art/towerBanner';
import { SFX } from '../audio/sfx';
import type { GameScene } from '../scenes/GameScene';
import { TOWERS, type TowerKind } from '../state/towers';

type Unlock = { kind: TowerKind; tier: 2 | 3 };

const clamp = (x: number) => Phaser.Math.Clamp(x, 0, 1);
const pop = (x: number) => Phaser.Math.Easing.Back.Out(clamp(x));

function star(g: Phaser.GameObjects.Graphics, x: number, y: number, size: number, alpha: number) {
  g.fillStyle(0xffb327, alpha * .35).fillCircle(x, y, size * .9);
  g.fillStyle(0xffdf62, alpha);
  g.fillTriangle(x - size, y, x, y - size * .3, x + size, y);
  g.fillTriangle(x - size, y, x, y + size * .3, x + size, y);
  g.fillStyle(0xfff9c8, alpha);
  g.fillTriangle(x, y - size * 1.5, x - size * .28, y, x + size * .28, y);
  g.fillTriangle(x, y + size * 1.5, x - size * .28, y, x + size * .28, y);
}

export class TowerUnlockBanner {
  private readonly queue: Unlock[] = [];
  private current?: {
    kind: TowerKind;
    banner: Phaser.GameObjects.Container;
    icon: Phaser.GameObjects.Image;
    sparks: Phaser.GameObjects.Graphics;
    rings: Phaser.GameObjects.Graphics;
    elapsed: number;
  };

  constructor(private ui: Phaser.Scene, private game: GameScene, private scale: number, private top: number) {}

  readonly enqueue = (kind: TowerKind, tier: 2 | 3) => {
    this.queue.push({ kind, tier });
  };

  private show({ kind, tier }: Unlock) {
    const ui = this.ui;
    const key = 'tower_unlock_' + kind + tier;
    const plate = ui.add.image(0, 0, menuTexture(ui, key, () => drawTowerBanner(TOWERS[kind].name, tier)))
      .setOrigin(0, .5).setDisplaySize(BANNER_W, BANNER_H);
    const icon = ui.add.image(CREST_X, 0, menuTexture(ui, key + '_portrait',
      () => drawHotbarIconCanvas(kind, 66, 3, tier === 2 ? 1 : 2)));
    const sparks = ui.add.graphics();
    const banner = ui.add.container((ui.scale.width - BANNER_W * this.scale) / 2, 0, [plate, icon, sparks])
      .setScale(this.scale).setDepth(952);
    const rings = this.game.add.graphics().setDepth(90);
    this.current = { kind, banner, icon, sparks, rings, elapsed: 0 };
    SFX.play('towerUnlock');
  }

  // Run all three effects on the HUD clock so 2x combat stays in sync with the fanfare.
  update(delta: number) {
    if (!this.current && this.queue.length) this.show(this.queue.shift()!);
    if (!this.current) return;
    const { banner, icon, sparks, rings, kind } = this.current;
    this.current.elapsed += delta;
    const t = this.current.elapsed;
    if (t >= 3000) {
      this.dismiss();
      return;
    }
    const exit = clamp((t - 2740) / 260) ** 2;
    const drop = pop(t / 355) - exit;
    banner.y = this.top + (drop - .5) * BANNER_H * this.scale;
    banner.alpha = clamp((drop - .46) * 2.4);
    icon.setScale(pop((t - 150) / 320) / 3);
    sparks.clear();
    const burst = clamp((t - 220) / 840);
    if (burst > 0 && burst < 1) {
      for (let i = 0; i < 22; i++) {
        const angle = i * 2.4;
        const radius = 23 + (1 - (1 - burst) ** 3) * (24 + i % 5 * 6);
        star(sparks, CREST_X + Math.cos(angle) * radius, Math.sin(angle) * radius * .83 + burst ** 2 * 12,
          (3 + i % 4) * (1 - burst), 1 - burst ** 2);
      }
    }
    const glint = clamp((t - 510) / 1260);
    if (glint > 0 && glint < 1) {
      star(sparks, 103 + 194 * glint, -26, 5, Math.sin(glint * Math.PI));
    }
    rings.clear();
    const wave = clamp((t - 210) / 960);
    if (wave > 0 && wave < 1) {
      const radius = 21 + 46 * (1 - (1 - wave) ** 2);
      const alpha = 1 - wave ** 2;
      for (const tower of this.game.towers) {
        if (!tower.active || tower.kind !== kind) continue;
        const { x, y } = tower;
        rings.lineStyle(9, 0xffae23, .35 * alpha).strokeEllipse(x, y + 12, radius * 2, radius * 1.28);
        rings.lineStyle(3, 0xffd04a, alpha).strokeEllipse(x, y + 12, radius * 2, radius * 1.28);
        rings.lineStyle(1.4, 0xfffcc1, alpha).strokeEllipse(x, y + 12, radius * 2 - 2, radius * 1.28 - 2);
        for (let i = 0; i < 9; i++) {
          const a = i * Math.PI * 2 / 9 + wave * .45;
          star(rings, x + radius * Math.cos(a), y + 12 + radius * .64 * Math.sin(a) - wave * (16 + (i % 3) * 19), 3, alpha);
        }
      }
    }
  }

  get visible() { return !!this.current; }

  private dismiss() {
    this.current?.banner.destroy();
    this.current?.rings.destroy();
    this.current = undefined;
  }

  clear() {
    this.queue.length = 0;
    this.dismiss();
  }
}
