import { CFG } from '../config';
import { getRegistry } from '../core/registry';
import { getEvents } from '../core/events';
import { Tower } from '../entities/Tower';
import { SFX } from '../audio/sfx';
import { UNLOCKS, type UnlockId } from '../state/unlocks';
import type { GameScene } from '../scenes/GameScene';
import type { TowerKind } from '../entities/Tower';
import { menuTexture, menuTextStyle, menuLabelOffset, menuButtonTextKind, drawMenuPanelCanvas, drawMenuButtonCanvas, type MenuButtonState, type MenuTextKind } from '../assets/art/menuChrome';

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

    // Mobile gets a 1.5× larger panel so the buttons are tap-friendly. Every
    // literal pixel size below is multiplied by `ms` so the layout stays
    // proportional at the larger size (text included via fontSize: `${n*ms}px`).
    const isMobile = !!getRegistry(scene.game).get('isMobile');
    const ms = isMobile ? 1.5 : 1;

    const W = 184 * ms, H = 76 * ms;
    const towerHalfH = CFG.tile * t.size / 2;
    const standoff = 10 * ms;

    // Default: panel above the tower with the nub pointing down at it.
    let py = t.y - towerHalfH - H / 2 - standoff;
    let nubAtBottom = true;

    // Mobile: if the panel would clip off the top of the screen OR sit
    // underneath the HUD (which lives in the top ~80 design-pixels of the
    // canvas), flip below the tower with the nub pointing up. The HUD is
    // rendered in canvas pixels, so convert that vertical extent to world
    // units via uiScale / camera zoom before comparing against worldView.
    if (isMobile) {
      const view = scene.cameras.main.worldView;
      const sf = getRegistry(scene.game).get('sf') || 1;
      const camZoom = scene.cameras.main.zoom || 1;
      const hudClearWorld = (90 * sf) / camZoom; // 80px HUD region + a little padding
      if (py - H / 2 < view.y + hudClearWorld) {
        py = t.y + towerHalfH + H / 2 + standoff;
        nubAtBottom = false;
      }
    }

    const px = t.x;
    panel.setPosition(px, py);
    panel.setVisible(true);
    scene.towerPanelBounds = { x: px - W / 2, y: py - H / 2, w: W, h: H };

    // The note is drawn in base px at the camera's effective resolution so it
    // stays crisp whatever the zoom, then shown at world size.
    const res = Math.max(1, Math.round(scene.sf * (scene.cameras.main.zoom || 1) * 2) / 2) * ms;
    const bw = Math.round(W / ms), bh = Math.round(H / ms);
    const shadow = scene.add.graphics();
    shadow.fillStyle(0x000000, 0.35); shadow.fillRect(-W / 2 + 2 * ms, -H / 2 + 3 * ms, W, H);
    panel.add(shadow);
    const panelImg = scene.add.image(0, 0, menuTexture(scene, `menu_card_${bw}x${bh}_${res}`, () => drawMenuPanelCanvas(bw, bh, res, 'neutral', 'card'))).setDisplaySize(W, H);
    panel.add(panelImg);

    // Pointer nub, flush with the panel edge, in the note's own material.
    const nubHalfW = 6 * ms;
    const nubH = 8 * ms;
    const baseY = nubAtBottom ? H / 2 : -H / 2;
    const apexY = nubAtBottom ? baseY + nubH : baseY - nubH;
    const nubG = scene.add.graphics();
    nubG.fillStyle(nubAtBottom ? 0xeee6cf : 0xfbf6e6, 1);
    nubG.beginPath();
    nubG.moveTo(-nubHalfW, baseY);
    nubG.lineTo(nubHalfW, baseY);
    nubG.lineTo(0, apexY);
    nubG.closePath();
    nubG.fillPath();
    nubG.lineStyle(0.8 * ms, 0xd5c9a9, 1);
    nubG.beginPath();
    nubG.moveTo(-nubHalfW, baseY);
    nubG.lineTo(0, apexY);
    nubG.lineTo(nubHalfW, baseY);
    nubG.strokePath();
    panel.add(nubG);

    const tr = scene.sf;
    const text = (x: number, y: number, s: string, kind: MenuTextKind, size: number) =>
      scene.add.text(x, y, s, menuTextStyle(kind, `${size * ms}px`, ms)).setResolution(tr);
    panel.add(text(-W / 2 + 10 * ms, -H / 2 + 7 * ms, `${t.kind.toUpperCase()}  LVL ${t.level + 1}`, 'title', 11));

    const sellVal = Math.floor(t.totalSpent * 0.5);
    const st = t.stats();
    const splashLine = st.splashRadius > 0 ? `  AOE ${st.splashRadius}` : '';
    panel.add(text(-W / 2 + 10 * ms, -H / 2 + 26 * ms,
      `DMG ${st.damage}  RNG ${st.range}${splashLine}\nFIRE ${(1000 / st.fireRate).toFixed(1)}/s  HP ${t.hp}/${t.maxHp}`, 'muted', 9.5));

    const btnW = 80 * ms, btnH = 22 * ms;
    const btnY = H / 2 - btnH / 2 - 6 * ms;
    const btnTex = (state: MenuButtonState) => menuTexture(scene, `menu_btn_${state}_80x22_${res}`, () => drawMenuButtonCanvas(80, 22, res, state));
    const button = (cx: number, label: string, idle: MenuButtonState, hot: MenuButtonState, enabled: boolean, onClick: () => void) => {
      const img = scene.add.image(cx, btnY, btnTex(idle)).setDisplaySize(btnW, btnH);
      const txt = scene.add.text(cx + menuLabelOffset(idle, 80) * ms, btnY + 0.5 * ms, label,
        menuTextStyle(enabled ? menuButtonTextKind(idle) : 'onButtonDisabled', `${9.5 * ms}px`, ms)).setOrigin(0.5).setResolution(tr);
      panel.add([img, txt]);
      if (!enabled) return;
      const hit = scene.add.rectangle(cx, btnY, btnW, btnH, 0x000000, 0).setInteractive({ useHandCursor: true });
      hit.on('pointerdown', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, ev: Phaser.Types.Input.EventData) => {
        ev?.stopPropagation?.();
        onClick();
      });
      hit.on('pointerover', () => { img.setTexture(btnTex(hot)).setDisplaySize(btnW, btnH); txt.setX(cx + menuLabelOffset(hot, 80) * ms); });
      hit.on('pointerout', () => { img.setTexture(btnTex(idle)).setDisplaySize(btnW, btnH); txt.setX(cx + menuLabelOffset(idle, 80) * ms); });
      panel.add(hit);
    };

    // Upgrade — selected tier jumps may be gated behind a player-level unlock.
    const tierGate = tierUnlockInfo(scene, t);
    const tierLocked = !!tierGate && !tierGate.unlocked;
    const canUp = t.canUpgrade() && !tierLocked;
    const upCost = t.upgradeCost();
    const affordable = canUp && scene.player.money >= upCost;
    const upLabel = tierLocked
      ? `LVL ${tierGate!.required} TO UNLOCK`
      : canUp ? `UPGRADE $${upCost}` : 'MAX LEVEL';
    button(-W / 2 + 8 * ms + btnW / 2, upLabel, affordable ? 'primary' : canUp ? 'idle' : 'disabled', affordable ? 'primaryHover' : 'hover', canUp, () => this.doUpgradeSelected());
    button(W / 2 - 8 * ms - btnW / 2, `SELL $${sellVal}`, 'idle', 'hover', true, () => {
      if (getRegistry(scene.game).get('tutorialActive')) return;
      this.doSellSelected();
    });
  }

  doUpgradeSelected() {
    const scene = this.scene;
    const t = scene.selectedTower;
    if (!t) return;
    if (!t.canUpgrade()) return;
    // Tier-3 jump requires the player-level unlock.
    const tierGate = tierUnlockInfo(scene, t);
    if (tierGate && !tierGate.unlocked) {
      scene.hud.floatText(t.x, t.y - 40, `LVL ${tierGate.required} TO UNLOCK`, '#b4a8ff');
      return;
    }
    const cost = t.upgradeCost();
    if (scene.player.money < cost) {
      scene.hud.floatText(t.x, t.y - 40, `NEED $${cost}`, '#ff6a6a');
      return;
    }
    scene.player.money -= cost;
    scene.runStats.coinsSpent += cost;
    t.totalSpent += cost;
    t.upgrade();
    // Track highest tower level reached and count max-tier upgrades.
    if (t.level > scene.runStats.highestTowerLevel) scene.runStats.highestTowerLevel = t.level;
    if (!t.canUpgrade()) scene.runStats.towersUpgradedToMax++;
    SFX.play('upgrade');
    scene.hud.floatText(t.x, t.y - 40, `LVL ${t.level + 1}`, '#7cf29a');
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
    // Start the same red-pie countdown walls use, then close the panel
    // immediately so the world resumes — towers no longer sell instantly.
    scene.sell.startSellTimer(t);
    this.deselectTower();
  }
}
