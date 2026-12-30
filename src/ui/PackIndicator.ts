import type Phaser from 'phaser';
import { drawPackIcon, PACK_ICON_SIZE } from '../assets/art/packIcon';
import { drawTutorialArrowCanvas, menuTexture } from '../assets/art/menuChrome';
import { getRegistry } from '../core/registry';
import type { IncomingPack } from '../state/CampaignPackState';
import type { GameScene } from '../scenes/GameScene';

const MAX_ARROW_SIZE = 29;

export class PackIndicator {
  private current?: IncomingPack;
  private icons?: Phaser.GameObjects.Container;
  private arrow!: Phaser.GameObjects.Image;
  private portraits: Phaser.GameObjects.Image[] = [];
  private bearing = NaN;
  private tip = 0;
  private padX = 0;
  private padY = 0;
  private hud: Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom'>[] = [];

  constructor(private ui: Phaser.Scene, private scale: number) {}

  show(pack?: IncomingPack) {
    if (this.current === pack) return;
    this.icons?.destroy();
    this.icons = undefined;
    this.portraits = [];
    this.bearing = NaN;
    this.current = pack;
    if (!pack) return;

    const { ui, scale } = this;
    const size = PACK_ICON_SIZE * scale;
    this.portraits = pack.groups.map(({ kind, count }) => {
      const key = menuTexture(ui, 'pack_' + kind + count, () => drawPackIcon(ui, kind, count));
      return ui.add.image(0, 0, key).setDisplaySize(size, size);
    });
    const key = menuTexture(ui, 'tutorial_arrow', drawTutorialArrowCanvas);
    this.arrow = ui.add.image(0, 0, key).setOrigin(.5, 30 / 32);
    // The mute button lives above the canvas, outside the Phaser HUD.
    const mute = document.getElementById('muteButton')!.getBoundingClientRect();
    this.hud = [...getRegistry(ui.game).get('hudBounds'), {
      left: ui.scale.transformX(mute.left), right: ui.scale.transformX(mute.right),
      top: ui.scale.transformY(mute.top), bottom: ui.scale.transformY(mute.bottom),
    }];
    this.icons = ui.add.container(0, 0, [...this.portraits, this.arrow]).setDepth(953).setName('incoming-pack');
    this.update(ui.scene.get('Game') as GameScene);
  }

  private orient(angle: number) {
    if (angle === this.bearing) return;
    this.bearing = angle;
    const { ui, scale, portraits } = this;
    const size = PACK_ICON_SIZE * scale;
    const dx = Math.cos(angle), dy = Math.sin(angle);
    const side = Math.abs(dx) * ui.scale.height > Math.abs(dy) * ui.scale.width;
    portraits.forEach((icon, i) => {
      const offset = (i - (portraits.length - 1) / 2) * size;
      icon.setPosition(side ? 0 : offset, side ? offset : 0);
    });
    const halfW = (side ? 1 : portraits.length) * size / 2;
    const halfH = (side ? portraits.length : 1) * size / 2;
    const max = MAX_ARROW_SIZE * scale;
    // Scale around the point so the arrow stays aimed while it pulses.
    this.tip = Math.min(halfW / Math.abs(dx), halfH / Math.abs(dy)) + max + 2 * scale;
    this.arrow.setPosition(this.tip * dx, this.tip * dy).setRotation(angle - Math.PI / 2);
    this.icons!.setPosition(0, 0);
    const bounds = this.arrow.setDisplaySize(max, max).getBounds();
    this.padX = Math.max(halfW, Math.abs(bounds.left), Math.abs(bounds.right)) + 5 * scale;
    this.padY = Math.max(halfH, Math.abs(bounds.top), Math.abs(bounds.bottom)) + 5 * scale;
  }

  update(game: GameScene) {
    if (!this.icons || !this.current) return;
    const { entry, angle } = this.current;
    const { player } = game;
    this.orient(entry ? Math.atan2(entry.y - player.y, entry.x - player.x) : angle);
    const { ui, scale, padX, padY } = this;
    const size = scale * (MAX_ARROW_SIZE - 4 + 4 * Math.sin(game.vTime * 2 * Math.PI / 1100));
    this.arrow.setDisplaySize(size, size);

    // Camera follow lags behind the Ranger. Use the same origin as the spawn arc.
    const camera = game.cameras.main;
    const cx = (game.player.x - camera.worldView.x) * camera.zoom;
    const cy = (game.player.y - camera.worldView.y) * camera.zoom;
    const dx = Math.cos(this.bearing), dy = Math.sin(this.bearing);
    const edgeX = dx > 0 ? ui.scale.width - cx : cx;
    const edgeY = dy > 0 ? ui.scale.height - cy : cy;
    let d = Math.min((edgeX - padX) / Math.abs(dx), (edgeY - padY) / Math.abs(dy));
    if (entry) {
      const distance = Math.hypot(entry.x - player.x, entry.y - player.y) * camera.zoom;
      d = Math.min(d, distance - this.tip);
    }
    const covered = (x: number, y: number) => this.hud.some(r =>
      x + padX > r.left && x - padX < r.right && y + padY > r.top && y - padY < r.bottom);
    while (d > 0 && covered(cx + dx * d, cy + dy * d)) d -= 4 * scale;
    this.icons.setPosition(cx + dx * d, cy + dy * d);
  }
}
