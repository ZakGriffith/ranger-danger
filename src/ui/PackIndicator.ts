import type Phaser from 'phaser';
import { drawPackIcon, PACK_ICON_SIZE } from '../assets/art/packIcon';
import { menuTexture } from '../assets/art/menuChrome';
import { getRegistry } from '../core/registry';
import type { IncomingPack } from '../state/MeadowPackState';

export class PackIndicator {
  private current?: IncomingPack;
  private icons?: Phaser.GameObjects.Container;

  constructor(private ui: Phaser.Scene, private scale: number) {}

  show(pack?: IncomingPack) {
    if (this.current === pack) return;
    this.icons?.destroy();
    this.icons = undefined;
    this.current = pack;
    if (!pack) return;

    const { ui, scale } = this;
    const size = PACK_ICON_SIZE * scale;
    const dx = Math.cos(pack.angle), dy = Math.sin(pack.angle);
    const side = Math.abs(dx) * ui.scale.height > Math.abs(dy) * ui.scale.width;
    const icons = pack.groups.map(({ kind, count }, i) => {
      const key = menuTexture(ui, 'pack_' + kind + count, () => drawPackIcon(kind, count));
      const offset = (i - (pack.groups.length - 1) / 2) * size;
      return ui.add.image(side ? 0 : offset, side ? offset : 0, key).setDisplaySize(size, size);
    });

    const cx = ui.scale.width / 2, cy = ui.scale.height / 2;
    const padX = (side ? 1 : icons.length) * size / 2 + 8 * scale;
    const padY = (side ? icons.length : 1) * size / 2 + 8 * scale;
    let d = Math.min((cx - padX) / Math.abs(dx), (cy - padY) / Math.abs(dy));
    const hud = getRegistry(ui.game).get('hudBounds');
    const covered = (x: number, y: number) => hud.some(r =>
      x + padX > r.left && x - padX < r.right && y + padY > r.top && y - padY < r.bottom);
    while (d > 0 && covered(cx + dx * d, cy + dy * d)) d -= 4 * scale;
    this.icons = ui.add.container(cx + dx * d, cy + dy * d, icons).setDepth(953).setName('incoming-pack');
  }
}
