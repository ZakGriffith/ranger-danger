import Phaser from 'phaser';
import type { UIScene } from '../scenes/UIScene';
import { getRegistry } from '../core/registry';
import { EQUIPMENT, HUD_FONT, drawEquipmentPaneCanvas } from '../assets/art/equipmentChrome';
import { menuTexture } from '../assets/art/menuChrome';

export class CharacterXpTooltip {
  private root: Phaser.GameObjects.Container;
  private rankText: Phaser.GameObjects.Text;
  private xpText: Phaser.GameObjects.Text;
  private remainingText: Phaser.GameObjects.Text;

  constructor(private scene: UIScene, anchor: { x: number; y: number; width: number; tooltipY: number }) {
    const p = (value: number) => scene.p(value);
    const width = p(210), height = p(76);
    const x = Phaser.Math.Clamp(anchor.x - p(8), p(8), scene.scale.width - width - p(8));
    const background = scene.add.image(width / 2, height / 2,
      menuTexture(scene, `hud_xp_tooltip_${scene.uiScale}`, () => drawEquipmentPaneCanvas(210, 76, scene.uiScale, EQUIPMENT.panel)))
      .setDisplaySize(width + p(4), height + p(4));
    this.rankText = scene.add.text(p(14), p(12), '', {
      fontFamily: HUD_FONT, fontSize: scene.fs(12), fontStyle: 'bold', color: EQUIPMENT.cream,
    });
    this.xpText = scene.add.text(p(14), p(34), '', {
      fontFamily: 'system-ui, sans-serif', fontSize: scene.fs(11), color: EQUIPMENT.gold,
    });
    this.remainingText = scene.add.text(p(14), p(54), '', {
      fontFamily: 'system-ui, sans-serif', fontSize: scene.fs(9), color: EQUIPMENT.muted,
    });
    this.root = scene.add.container(x, anchor.tooltipY, [background, this.rankText, this.xpText, this.remainingText])
      .setDepth(980).setVisible(false);
    const hit = scene.add.rectangle(anchor.x + anchor.width / 2, anchor.y + p(1.5), anchor.width, p(7), 0x000000, 0)
      .setDepth(961).setInteractive();
    hit.on('pointerover', () => { this.refresh(); this.root.setVisible(true); });
    hit.on('pointerout', () => this.root.setVisible(false));
  }

  refresh() {
    const progress = getRegistry(this.scene.game).get('playerProgress');
    const current = progress.xpInCurrentLevel;
    const required = progress.xpToNextLevel;
    this.rankText.setText(`Rank ${progress.level}  →  Rank ${progress.level + 1}`);
    this.xpText.setText(`${current.toLocaleString()} / ${required.toLocaleString()} XP`);
    this.remainingText.setText(`${(required - current).toLocaleString()} XP to next rank`);
  }
}
