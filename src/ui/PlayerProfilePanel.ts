import Phaser from 'phaser';
import type { LevelSelectScene } from '../scenes/LevelSelectScene';
import { getRegistry } from '../core/registry';
import { UNLOCKS, type UnlockDef } from '../state/unlocks';
import { SOFT_CAP_LEVEL } from '../state/PlayerProgressState';
import { INK, drawMedalCheckCanvas, drawMedallionCanvas, drawXpTroughCanvas, drawLockCanvas } from '../assets/art/levelMap';
import { menuTexture, menuTextStyle, MENU_INSET, drawMenuPanelCanvas, drawMenuCloseCanvas, drawMenuRuleCanvas, type MenuTextKind } from '../assets/art/menuChrome';

const RED_INK = '#8c2a22';

/**
 * Modal opened from the Ranger tag on LevelSelect: the ranger's rank on a
 * brass medallion, an iron XP trough, and the unlock ledger written on the
 * menu chrome's panel. Backdrop click or the close button closes it.
 */
export class PlayerProfilePanel {
  private root: Phaser.GameObjects.Container;
  private destroyed = false;
  private onClose: () => void;

  constructor(scene: LevelSelectScene, onClose: () => void) {
    this.onClose = onClose;
    const p = (v: number) => scene.p(v);
    const fs = (v: number) => scene.fs(v);
    const bs = scene.sf;
    const W = scene.scale.width, H = scene.scale.height;

    const progress = getRegistry(scene.game).get('playerProgress');
    const rank = progress.level;
    const inLvl = progress.xpInCurrentLevel;
    const need = progress.xpToNextLevel;
    const total = progress.totalXp;
    const capped = rank >= SOFT_CAP_LEVEL;
    const earned: UnlockDef[] = UNLOCKS.filter((u) => u.requiredLevel <= rank);
    const upcoming: UnlockDef[] = UNLOCKS
      .filter((u) => u.requiredLevel > rank)
      .slice()
      .sort((a, b) => a.requiredLevel - b.requiredLevel);

    const inset = MENU_INSET;
    const rowGap = 22, headerH = 16;
    const sectionH = (rows: number) => headerH + Math.max(1, rows) * rowGap;
    const ledgerH = 20 + sectionH(earned.length) + 4 + sectionH(upcoming.length) + 8;
    const w = 320, ledgerTop = capped ? 178 : 166, h = ledgerTop + ledgerH + inset.b + 6;
    const x = -w / 2, y = -h / 2;
    const cx = (inset.l - inset.r) / 2;
    const items: Phaser.GameObjects.GameObject[] = [];
    const tex = (key: string, make: () => HTMLCanvasElement) => menuTexture(scene, key, make);
    const text = (tx: number, ty: number, s: string, size: number, kind: MenuTextKind, opts: { origin?: [number, number]; color?: string; stroke?: string } = {}) => {
      const style = menuTextStyle(kind, fs(size), bs);
      if (opts.color) style.color = opts.color;
      if (opts.stroke) { style.stroke = opts.stroke; style.strokeThickness = p(2); }
      const t = scene.add.text(p(tx), p(ty), s, style).setOrigin(...(opts.origin ?? [0.5, 0.5]));
      items.push(t);
      return t;
    };
    const image = (tx: number, ty: number, key: string, dw: number, dh: number) => {
      const img = scene.add.image(p(tx), p(ty), key).setDisplaySize(p(dw), p(dh));
      items.push(img);
      return img;
    };

    const backdrop = scene.add.rectangle(-W / 2, -H / 2, W, H, 0x000000, 0.55).setOrigin(0).setInteractive();
    backdrop.on('pointerdown', () => this.close());
    const blocker = scene.add.rectangle(0, 0, p(w + 6), p(h + 6), 0x000000, 0).setInteractive();
    const shadow = scene.add.graphics();
    shadow.fillStyle(0x000000, 0.45);
    shadow.fillRect(p(x + 4), p(y + 6), p(w), p(h));
    items.push(backdrop, blocker, shadow);
    image(0, 0, tex(`menu_panel_neutral_${w}x${h}_${bs}`, () => drawMenuPanelCanvas(w, h, bs)), w, h);

    text(cx, y + 30, 'RANGER', 18, 'title');

    const closeX = x + w - inset.r - 8, closeY = y + inset.t + 10;
    const closeIdle = tex(`menu_close_idle_${bs}`, () => drawMenuCloseCanvas(bs, false));
    const closeHover = tex(`menu_close_hover_${bs}`, () => drawMenuCloseCanvas(bs, true));
    const closeBtn = image(closeX, closeY, closeIdle, 24, 24);
    const closeHit = scene.add.rectangle(p(closeX), p(closeY), p(32), p(32), 0x000000, 0).setInteractive({ useHandCursor: true });
    closeHit.on('pointerover', () => closeBtn.setTexture(closeHover).setDisplaySize(p(24), p(24)));
    closeHit.on('pointerout', () => closeBtn.setTexture(closeIdle).setDisplaySize(p(24), p(24)));
    closeHit.on('pointerdown', () => this.close());
    items.push(closeHit);

    const mr = 27, my = y + 86;
    const medalShadow = scene.add.graphics();
    medalShadow.fillStyle(0x000000, 0.35);
    medalShadow.fillCircle(p(cx + 2), p(my + 3), p(mr));
    items.push(medalShadow);
    image(cx, my, tex('profile_medallion', () => drawMedallionCanvas(mr, bs)), mr * 2 + 4, mr * 2 + 4);
    text(cx, my - 11, 'RANK', 6.5, 'muted', { color: '#5a3e14' });
    text(cx, my + 5, String(rank), 26, 'title', { color: INK });

    const bw = w - inset.l - inset.r - 24, bh = 16, by = y + 126 + bh / 2;
    const pct = need > 0 ? Math.max(0, Math.min(1, inLvl / need)) : 1;
    image(cx, by, tex(`profile_trough_${Math.round(pct * 100)}`, () => drawXpTroughCanvas(bw, bh, bs, pct)), bw + 6, bh + 6);
    text(cx, by + 0.5, `${inLvl} / ${need} XP`, 9.5, 'label', { color: '#f6e7bf', stroke: '#1e140a' });
    text(cx, by + bh / 2 + 12, `${total.toLocaleString()} XP in all`, 7.5, 'muted');
    if (capped) text(cx, by + bh / 2 + 23, 'Soft cap reached. Every rank beyond is bragging rights.', 7, 'muted');

    const lx = x + inset.l + 8, lw = w - inset.l - inset.r - 16;
    const ruleKey = (light: boolean) => tex(`menu_rule_${light ? 'l' : 'h'}_${lw}_${bs}`, () => drawMenuRuleCanvas(lw, bs, light));
    let cursor = y + ledgerTop + 10;
    const section = (label: string, rows: UnlockDef[], isEarned: boolean, empty: string) => {
      text(lx, cursor, label, 8.5, 'value', { origin: [0, 0.5] });
      image(lx + lw / 2, cursor + 9, ruleKey(false), lw, 4);
      cursor += headerH;
      if (rows.length === 0) {
        text(lx + lw / 2, cursor + 2, empty, 9, 'muted');
        cursor += rowGap;
        return;
      }
      for (const def of rows) {
        const iconKey = isEarned
          ? tex(`profile_check`, () => drawMedalCheckCanvas('#8a6a1e', bs))
          : tex(`profile_lock`, () => drawLockCanvas(RED_INK, bs));
        image(lx + 7, cursor, iconKey, 14, 14);
        text(lx + 20, cursor + 0.5, def.label, 10.5, 'label', { origin: [0, 0.5] });
        text(lx + lw, cursor + 0.5, isEarned ? 'Unlocked' : `Rank ${def.requiredLevel}`, 9, isEarned ? 'value' : 'muted', { origin: [1, 0.5] });
        image(lx + lw / 2, cursor + 11, ruleKey(true), lw, 4);
        cursor += rowGap;
      }
    };
    section('UNLOCKED', earned, true, 'Nothing yet. Rank up to earn rewards.');
    cursor += 4;
    section('UPCOMING', upcoming, false, 'All current rewards collected.');

    this.root = scene.add.container(W / 2, H / 2, items).setDepth(3000).setAlpha(0);
    scene.tweens.add({ targets: this.root, alpha: 1, duration: 200 });
  }

  close() {
    if (this.destroyed) return;
    this.destroyed = true;
    this.root.destroy();
    this.onClose();
  }
}
