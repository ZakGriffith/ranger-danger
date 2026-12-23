import type Phaser from 'phaser';
import type { Step } from './Step';

export class TipCountdown {
  private readonly track: Phaser.GameObjects.Rectangle;
  private readonly fill: Phaser.GameObjects.Rectangle;
  private step?: Step;
  private startedAt = 0;
  private fraction = 1;

  constructor(private scene: Phaser.Scene) {
    this.track = scene.add.rectangle(0, 0, 1, 1, 0x674721, .25).setOrigin(0, .5).setDepth(102);
    this.fill = scene.add.rectangle(0, 0, 1, 1, 0x53733f).setOrigin(0, .5).setDepth(102);
    this.hide();
  }

  start(now: number) {
    this.startedAt = now;
    this.fraction = 1;
  }

  show(step: Step, card: Phaser.GameObjects.Image, sf: number) {
    this.step = step;
    const x = card.x - card.displayWidth / 2 + 12 * sf;
    const y = card.y + card.displayHeight / 2 - 7 * sf;
    for (const bar of [this.track, this.fill]) {
      bar.setPosition(x, y).setDisplaySize(card.displayWidth - 24 * sf, 2.5 * sf).setVisible(true);
    }
    this.update(this.scene.time.now);
  }

  update(now: number) {
    const end = this.step?.tipEndsAt;
    if (end === undefined) return;
    // The movement tip can gain reading time. Hold its fill instead of growing backwards.
    this.fraction = end <= now ? 0 : Math.min(this.fraction, (end - now) / (end - this.startedAt));
    this.fill.displayWidth = this.track.displayWidth * this.fraction;
  }

  hide() {
    this.step = undefined;
    this.track.setVisible(false);
    this.fill.setVisible(false);
  }
}
