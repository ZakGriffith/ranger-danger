import Phaser from 'phaser';
import type { GameScene } from '../scenes/GameScene';
import { contourBounds, pointInContour, type Point } from '../assets/art/fissures/quicksandGeometry';
import { QuicksandState } from '../state/QuicksandState';
import { RANGER_FEET_OFFSET } from '../assets/art/ranger/textures';

export class QuicksandSystem {
  readonly state = new QuicksandState();
  private surfaces: { contour: readonly Point[]; bounds: ReturnType<typeof contourBounds> }[] = [];
  private meter: Phaser.GameObjects.Graphics;
  private label: Phaser.GameObjects.Text;
  private ripples: Phaser.GameObjects.Graphics;

  constructor(private scene: GameScene) {
    this.meter = scene.add.graphics().setDepth(2000).setVisible(false);
    this.label = scene.add.text(0, 0, '', { fontFamily: 'Arial', fontSize: '9px', color: '#ffe4a0',
      stroke: '#332c20', strokeThickness: 3 }).setOrigin(.5, 1).setDepth(2001).setVisible(false);
    this.ripples = scene.add.graphics().setVisible(false);
  }

  addSurface(contour: readonly Point[]) {
    this.surfaces.push({ contour, bounds: contourBounds(contour) });
  }

  addRoundedSurface(x: number, y: number, width: number, height: number, radius: number) {
    const contour: Point[] = [];
    for (let corner = 0; corner < 4; corner++) {
      const cx = x + (corner === 0 || corner === 3 ? 1 : -1) * (width / 2 - radius);
      const cy = y + (corner < 2 ? 1 : -1) * (height / 2 - radius);
      for (let step = 0; step <= 8; step++) {
        const angle = (corner + step / 8) * Math.PI / 2;
        contour.push([cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius]);
      }
    }
    this.addSurface(contour);
  }

  contains(x: number, y: number) {
    return this.surfaces.some(({ contour, bounds: b }) => x >= b.left && x <= b.right && y >= b.top && y <= b.bottom
      && pointInContour(contour, x, y));
  }

  update(delta: number) {
    const scene = this.scene;
    if (scene.biome !== 'desert' || scene.physics.world.isPaused || scene.endState.dying || scene.endState.gameOver) return;
    const player = scene.player, feetY = player.y + RANGER_FEET_OFFSET;
    const drowned = this.state.advance(this.contains(player.x, feetY), delta);
    player.sinkDepth = this.state.inside ? this.state.progress : 0;
    const visible = this.state.progress > 0 && !drowned;
    this.meter.clear().setVisible(visible);
    this.label.setVisible(visible);
    this.ripples.clear().setVisible(this.state.inside);
    if (this.state.inside) {
      this.ripples.setDepth(100 + player.y * .1 + .1).lineStyle(1, 0xe7cf97, .65);
      const pulse = Math.sin(scene.vTime * .004) * 1.5;
      this.ripples.strokeEllipse(player.x, feetY, 19 + pulse, 6 + pulse * .25);
      this.ripples.lineStyle(1, 0x756140, .4).strokeEllipse(player.x, feetY, 26 + pulse, 9);
    }
    if (visible) {
      const x = player.x - 20, y = player.y - 35;
      this.meter.fillStyle(0x302b22, .95).fillRoundedRect(x - 1, y - 1, 42, 6, 2);
      this.meter.fillStyle(this.state.progress > .7 ? 0xd86b49 : 0xe2bd69).fillRoundedRect(x, y, 40 * this.state.progress, 4, 1);
      this.label.setPosition(player.x, y - 3).setText(this.state.inside ? `SINKING · ${this.state.secondsLeft}s` : 'RECOVERING');
    }
    if (drowned) {
      player.hp = 0;
      player.paintPose(scene.vTime);
      scene.hud.pushHud();
      scene.end.lose('quicksand');
    }
  }
}
