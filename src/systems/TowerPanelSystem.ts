import { CFG } from '../config';
import { getRegistry } from '../core/registry';
import { getEvents } from '../core/events';
import { Tower } from '../entities/Tower';
import { SFX } from '../audio/sfx';
import { UNLOCKS, type UnlockId } from '../state/unlocks';
import type { GameScene } from '../scenes/GameScene';
import type { TowerKind } from '../entities/Tower';
import { centerGoldPrice, goldCoinTexture } from '../ui/goldPrice';
import { menuTexture, menuTextStyle, menuButtonTextKind, journalCard, drawMenuButtonCanvas, type MenuButtonState, type MenuTextKind } from '../assets/art/menuChrome';

/** Lookup table: which player-level unlock gates the NEXT upgrade for
 *  a tower of the given kind sitting at the given level. Absent
 *  entries (e.g. arrow level 0 → 1) are always free. */
const TIER_UNLOCK: Partial<Record<TowerKind, Record<number, UnlockId>>> = {
  arrow: {
    1: 'tower_arrow_tier3',
  },
  cannon: {
    0: 'tower_cannon_tier2',
    1: 'tower_cannon_tier3',
  },
};

function tierUnlockInfo(scene: GameScene, t: Tower): { id: UnlockId; required: number; unlocked: boolean } | null {
  const id = TIER_UNLOCK[t.kind]?.[t.level];
  if (!id) return null;
  const def = UNLOCKS.find((u) => u.id === id);
  if (!def) return null;
  const progress = getRegistry(scene.game).get('playerProgress');
  return { id, required: def.requiredLevel, unlocked: progress.isUnlocked(id) };
}

/**
 * Tower selection ring + the upgrade/sell panel that appears above (or
 * below, on mobile near the screen top) a tapped tower. Owns the panel
 * geometry, the upgrade and sell button handlers, and the deselect/freeze
 * lifecycle.
 */
export class TowerPanelSystem {
  upgradeButtonBounds!: Phaser.Geom.Rectangle;

  constructor(private scene: GameScene) {}

  selectTower(t: Tower) {
    const scene = this.scene;
    scene.selectedTower = t;
    this.drawSelectionRing(t);
    this.buildPanel(t);
    getEvents(scene.game.events).emit('tutorial-tower-selected');
    // Freeze game while tower panel is open
    if (!scene.buildState.paused) {
      scene.buildState.paused = true;
      scene.physics.pause();
      scene.tweens.pauseAll();
      scene.anims.pauseAll();
    }
  }

  deselectTower() {
    const scene = this.scene;
    scene.selectedTower = null;
    scene.selectionRing.clear().setVisible(false);
    scene.towerPanel.removeAll(true);
    scene.towerPanel.setVisible(false);
    getEvents(scene.game.events).emit('tutorial-tower-deselected');
    // Unfreeze if no build mode active either
    if (scene.buildState.paused && scene.buildState.kind === 'none') {
      scene.buildState.paused = false;
      scene.physics.resume();
      scene.tweens.resumeAll();
      scene.anims.resumeAll();
    }
  }

  drawSelectionRing(t: Tower) {
    const st = t.stats();
    const g = this.scene.selectionRing;
    g.clear();
    g.lineStyle(2, 0x7cc4ff, 0.8);
    g.strokeCircle(t.x, t.y, st.range);
    g.lineStyle(1, 0x7cc4ff, 0.25);
    g.strokeCircle(t.x, t.y, st.range - 3);
    g.setVisible(true);
  }

  pointInPanel(wx: number, wy: number): boolean {
    const scene = this.scene;
    if (!scene.towerPanel.visible) return false;
    const b = scene.towerPanelBounds;
    return wx >= b.x && wx <= b.x + b.w && wy >= b.y && wy <= b.y + b.h;
  }

  buildPanel(t: Tower) {
    const scene = this.scene;
    const panel = scene.towerPanel;
    panel.removeAll(true);

    const camera = scene.cameras.main;
    const view = camera.worldView;
    const scale = scene.sf / camera.zoom;
    const current = t.stats();
    const next = CFG.tower.kinds[t.kind].levels[t.level + 1];
    const gate = tierUnlockInfo(scene, t);
    const cost = t.upgradeCost();
    const selling = scene.sellTimers.has(t);
    const tutorial = getRegistry(scene.game).get('tutorialActive');
    const refund = Math.floor(t.totalSpent * 0.5);
    const message = selling ? 'Sale pending • Cancel to keep this tower'
      : gate && !gate.unlocked ? `Unlock Tier ${t.level + 2} at Ranger rank ${gate.required}`
      : next && scene.player.money < cost ? `Need ${cost - scene.player.money} more gold to upgrade` : '';
    const width = 268;
    const height = 180 + (current.splashRadius ? 20 : 0) + (message ? 22 : 0);
    const w = width * scale, h = height * scale;
    const margin = 10 * scale;
    const top = view.top + 84 * scale;
    const bottom = view.bottom - 102 * scale;
    const gap = CFG.tile * t.size / 2 + margin;
    const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
    let x = clamp(t.x - w / 2, view.left + margin, view.right - w - margin);
    let y = t.y - gap - h;
    if (y < top) {
      y = t.y + gap;
      if (y + h > bottom) {
        // In the middle of the screen use the side with the most room.
        x = clamp(t.x < view.centerX ? t.x + gap : t.x - gap - w, view.left + margin, view.right - w - margin);
        y = clamp(t.y - h / 2, top, bottom - h);
      }
    }
    panel.setPosition(x, y).setScale(scale).setVisible(true);
    scene.towerPanelBounds = { x, y, w, h };

    const res = scene.sf;
    const paper = journalCard(scene, width, height, res);
    panel.add([
      scene.add.rectangle(3, 4, width, height, 0x000000, 0.3).setOrigin(0),
      scene.add.image(0, 0, paper).setOrigin(0).setDisplaySize(width, height),
    ]);
    const text = (x: number, y: number, label: string, kind: MenuTextKind, size = 12, align = 0) => {
      // Phaser's Canvas renderer scales container text twice with setResolution.
      const item = scene.add.text(x, y, label, menuTextStyle(kind, Math.round(size * res), res))
        .setOrigin(align, 0.5).setScale(1 / res);
      panel.add(item);
      return item;
    };
    const rule = (y: number) => panel.add(scene.add.rectangle(width / 2, y, width - 28, 1, 0xcfc3a4));
    const left = 15, right = width - left;
    const now = next ? 171 : right;
    text(left, 20, t.kind === 'arrow' ? 'Arrow Tower' : 'Cannon Tower', 'title', 18);
    text(right, 20, `Tier ${t.level + 1}`, 'label', 13, 1);
    rule(36);
    text(now, 49, 'Now', 'label', 11, 1);
    if (next) text(right, 49, `Tier ${t.level + 2}`, 'label', 11, 1);
    let rowY = 68;
    const stat = (label: string, format: (stats: typeof current) => string) => {
      text(left, rowY, label, 'label');
      text(now, rowY, format(current), 'label', 12, 1);
      if (next) text(right, rowY, format(next), 'value', 13, 1);
      rowY += 20;
    };
    stat('Damage per hit', s => String(s.damage));
    stat('Shots per sec', s => (1000 / s.fireRate).toFixed(2));
    stat('Range', s => `${(s.range / CFG.tile).toFixed(1)} tiles`);
    if (current.splashRadius) stat('Blast radius', s => `${(s.splashRadius / CFG.tile).toFixed(1)} tiles`);
    stat('Health', s => `${s === current ? t.hp : Math.ceil(s.hp * (t.hp / t.maxHp))} / ${s.hp}`);
    if (message) text(width / 2, rowY + 1, message, 'label', 11, .5).setColor('#884329');

    const button = (x: number, bw: number, label: string, primary: boolean, enabled: boolean, onClick: () => void, gold?: number) => {
      const cx = x + bw / 2, cy = height - 25, bh = 30;
      const idle = !enabled ? 'disabled' : primary ? 'primary' : 'idle';
      const hot = primary ? 'primaryHover' : 'hover';
      const texture = (state: MenuButtonState) => menuTexture(scene, `menu_btn_${state}_${bw}x${bh}_${res}`,
        () => drawMenuButtonCanvas(bw, bh, res, state));
      const img = scene.add.image(cx, cy, texture(idle)).setDisplaySize(bw, bh);
      panel.add(img);
      if (primary) this.upgradeButtonBounds = img.getBounds();
      const kind = menuButtonTextKind(idle);
      const caption = text(cx, cy - 1.25, label, kind, 12, .5);
      if (gold !== undefined) {
        const amount = text(0, caption.y, String(gold), kind, 12, .5);
        const coin = scene.add.image(0, caption.y, goldCoinTexture(scene, res)).setDisplaySize(16, 16);
        centerGoldPrice(cx, coin, amount, caption);
        panel.add(coin);
      }
      if (!enabled) return;
      const hit = scene.add.rectangle(cx, cy, bw, bh, 0x000000, 0).setInteractive({ useHandCursor: true });
      hit.on('pointerdown', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, ev: Phaser.Types.Input.EventData) => {
        ev.stopPropagation();
        onClick();
      });
      hit.on('pointerover', () => img.setTexture(texture(hot)).setDisplaySize(bw, bh));
      hit.on('pointerout', () => img.setTexture(texture(idle)).setDisplaySize(bw, bh));
      panel.add(hit);
    };
    button(left, 133, next ? 'Upgrade' : 'Max tier', true, !!next && !message,
      () => this.doUpgradeSelected(), next ? cost : undefined);
    button(156, right - 156, selling ? 'Cancel sale' : 'Sell', false, !tutorial,
      () => this.doSellSelected(), selling ? undefined : refund);
  }

  doUpgradeSelected() {
    const scene = this.scene;
    const t = scene.selectedTower;
    if (!t) return;
    if (!t.canUpgrade() || scene.sellTimers.has(t)) return;
    const gate = tierUnlockInfo(scene, t);
    if (gate && !gate.unlocked) return;
    const cost = t.upgradeCost();
    if (scene.player.money < cost) return;
    scene.player.money -= cost;
    scene.runStats.coinsSpent += cost;
    t.totalSpent += cost;
    t.upgrade();
    // Track highest tower level reached and count max-tier upgrades.
    if (t.level > scene.runStats.highestTowerLevel) scene.runStats.highestTowerLevel = t.level;
    if (!t.canUpgrade()) scene.runStats.towersUpgradedToMax++;
    SFX.play('upgrade');
    scene.hud.floatText(t.x, t.y - 40, `Tier ${t.level + 1}`, '#7cf29a');
    getEvents(scene.game.events).emit('tutorial-tower-upgraded');
    scene.hud.pushHud();
    // Auto-close the panel — the upgrade succeeded so the player isn't
    // about to do anything else with this tower.
    this.deselectTower();
  }

  doSellSelected() {
    const scene = this.scene;
    const t = scene.selectedTower;
    if (!t) return;
    scene.sell.startSellTimer(t);
    this.deselectTower();
  }
}
