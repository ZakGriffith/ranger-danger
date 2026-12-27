import Phaser from 'phaser';
import type { LevelSelectScene } from '../scenes/LevelSelectScene';
import { getRegistry } from '../core/registry';
import { LEVELS } from '../levels';
import { TOWERS, TOWER_KINDS } from '../state/towers';
import { KILL_BONUS } from '../state/TowerProgressState';
import { pointsSpent } from '../state/PlayerProgressState';
import { POINT_CAP, POINT_PERCENT, POINTS_PER_STAT, UPGRADABLE_STATS, UPGRADE_INFO } from '../state/PlayerUpgradeState';
import { SFX } from '../audio/sfx';
import { drawRangerPortrait } from '../assets/art/ranger/portrait';
import {
  menuTexture, menuTextStyle, menuButtonTextKind, drawMenuProgressCanvas,
  journalPanel, drawMenuCloseCanvas, drawMenuRuleCanvas, drawMenuButtonCanvas,
  type MenuTextKind, type MenuButtonState,
} from '../assets/art/menuChrome';

export class PlayerProfilePanel {
  private root: Phaser.GameObjects.Container;

  constructor(scene: LevelSelectScene, private onClose: () => void) {
    const progress = getRegistry(scene.game).get('playerProgress');
    const draft = { ...progress.points };
    const available = () => progress.earnedPoints - pointsSpent(draft);
    const sf = scene.sf, p = (v: number) => scene.p(v);
    const w = 402, h = 504;
    const x = (scene.scale.width - p(w)) / 2, y = (scene.scale.height - p(h)) / 2;
    const items: Phaser.GameObjects.GameObject[] = [];
    const text = (tx: number, ty: number, label: string, size: number, kind: MenuTextKind, origin = 0) => {
      const t = scene.add.text(p(tx), p(ty), label, menuTextStyle(kind, scene.fs(size), sf)).setOrigin(origin, .5);
      items.push(t);
      return t;
    };
    const texture = (key: string, draw: () => HTMLCanvasElement) => menuTexture(scene, key + '_' + sf, draw);
    const image = (tx: number, ty: number, key: string, width: number, height: number) => {
      const img = scene.add.image(p(tx), p(ty), key).setDisplaySize(p(width), p(height));
      items.push(img);
      return img;
    };
    const rule = (cy: number) => image(207, cy, texture('profile_rule', () => drawMenuRuleCanvas(330, sf)), 330, 4);
    const refreshers: (() => void)[] = [];
    const refresh = () => refreshers.forEach(fn => fn());
    const button = (cx: number, cy: number, width: number, label: string, click: () => void,
      enabled: () => boolean, primary = false) => {
      const tex = (state: MenuButtonState) => texture('profile_btn_' + state + width,
        () => drawMenuButtonCanvas(width, 32, sf, state));
      const bg = image(cx, cy, tex('idle'), width, 32);
      const caption = text(cx, cy - 1.25, label, width < 40 ? 18 : 12, 'onButton', .5);
      const hit = scene.add.rectangle(p(cx), p(cy), p(width), p(32), 0, 0).setInteractive({ useHandCursor: true });
      let hover = false;
      const paint = () => {
        const state: MenuButtonState = !enabled() ? 'disabled' :
          primary ? (hover ? 'primaryHover' : 'primary') : (hover ? 'hover' : 'idle');
        bg.setTexture(tex(state)).setDisplaySize(p(width), p(32));
        caption.setStyle(menuTextStyle(menuButtonTextKind(state), scene.fs(width < 40 ? 18 : 12), sf));
        hit.input!.cursor = enabled() ? 'pointer' : 'default';
      };
      hit.on('pointerover', () => { hover = true; paint(); });
      hit.on('pointerout', () => { hover = false; paint(); });
      hit.on('pointerdown', () => {
        if (!enabled()) return;
        SFX.play('click');
        click();
      });
      items.push(hit);
      refreshers.push(paint);
    };
    const backdrop = scene.add.rectangle(-x, -y, scene.scale.width, scene.scale.height, 0x000000, .55)
      .setOrigin(0).setInteractive().on('pointerdown', () => this.close());
    items.push(backdrop, journalPanel(scene, p(w / 2), p(h / 2), p(w), p(h), sf).setInteractive());
    const close = (hot: boolean) => texture('profile_close_' + hot, () => drawMenuCloseCanvas(sf, hot));
    const cross = image(375, 28, close(false), 22, 22);
    items.push(scene.add.rectangle(p(375), p(28), p(32), p(32), 0, 0).setInteractive({ useHandCursor: true })
      .on('pointerover', () => cross.setTexture(close(true)))
      .on('pointerout', () => cross.setTexture(close(false)))
      .on('pointerdown', () => this.close()));

    image(78, 64, texture('ranger_portrait', () => drawRangerPortrait(sf)), 78, 78);
    text(129, 36, 'Ranger', 23, 'title');
    text(341, 39, 'Rank ' + progress.level, 14, 'label', 1);
    const ratio = progress.xpInCurrentLevel / progress.xpToNextLevel;
    image(235, 56, texture('profile_track', () => drawMenuProgressCanvas(212, 8, sf, 0)), 212, 8);
    const fill = image(129, 56, texture('profile_fill', () => drawMenuProgressCanvas(212, 8, sf, 1)), 212, 8);
    fill.setOrigin(0, .5).setCrop(0, 0, fill.width * ratio, fill.height);
    text(129, 72, progress.xpInCurrentLevel + ' / ' + progress.xpToNextLevel + ' XP', 11, 'value');
    text(341, 72, progress.totalXp.toLocaleString() + ' total XP', 10, 'muted', 1);

    text(129, 91, progress.earnedPoints === POINT_CAP
      ? 'All ' + POINT_CAP + ' Ranger points earned' : 'Earn one point per rank through rank ' + POINT_CAP + '.', 10.5, 'muted');
    rule(110);
    text(42, 132, 'Permanent upgrades', 16, 'title');
    const balance = text(372, 132, '', 12, 'value', 1);
    refreshers.push(() => balance.setText(available() + (available() === 1 ? ' point' : ' points') + ' available'));
    text(42, 153, '+' + POINT_PERCENT + '% per point in every mission. Reassign freely on the map.', 10.5, 'muted');
    const pip = (n: number) => texture('profile_pip_' + n, () => drawMenuProgressCanvas(16, 7, sf, n));
    UPGRADABLE_STATS.forEach((stat, i) => {
      const cy = 185 + i * 40;
      text(42, cy, UPGRADE_INFO[stat].label, 13, 'label');
      const pips = Array.from({ length: POINTS_PER_STAT }, (_, j) => image(161 + 20 * j, cy, pip(0), 16, 7));
      const bonus = text(282, cy, '', 13, 'value', 1);
      refreshers.push(() => {
        bonus.setText('+' + draft[stat] * POINT_PERCENT + '%');
        pips.forEach((img, j) => img.setTexture(pip(Number(j < draft[stat]))));
      });
      button(313, cy, 32, '−', () => { draft[stat]--; refresh(); }, () => draft[stat] > 0);
      button(356, cy, 32, '+', () => { draft[stat]++; refresh(); },
        () => available() > 0 && draft[stat] < POINTS_PER_STAT, true);
    });
    rule(332);
    text(42, 349, 'Tower progress', 15, 'title');
    text(372, 349, `Damage dealt + ${KILL_BONUS} XP per kill`, 10, 'muted', 1);
    const mastery = progress.towers;
    const unlocked = getRegistry(scene.game).get('unlockedTowers');
    TOWER_KINDS.forEach((kind, i) => {
      const y = 369 + i * 18;
      const tier = mastery.tier(kind), target = mastery.nextThreshold(kind);
      const xp = mastery.displayXp(kind);
      if (!unlocked.has(kind)) {
        const debut = LEVELS[TOWERS[kind].mission - 1];
        text(42, y, TOWERS[kind].name, 11, 'muted');
        text(372, y, 'Unlocks in ' + debut.name, 10, 'muted', 1);
        return;
      }
      text(42, y, TOWERS[kind].name, 11, 'label');
      text(116, y, 'Tier ' + tier, 10.5, 'value');
      const fill = target ? Math.min(xp / target, 1) : 1;
      const bar = (value: number) => texture('tower_xp_' + value, () => drawMenuProgressCanvas(91, 6, sf, value));
      image(210, y, bar(0), 91, 6);
      const earned = image(210, y, bar(1), 91, 6);
      earned.setCrop(0, 0, earned.width * fill, earned.height);
      text(372, y, target ? `${xp} / ${target} XP` : 'All tiers unlocked', 10, 'value', 1);
    });
    rule(437);
    button(110, 464, 136, 'Clear points', () => {
      for (const stat of UPGRADABLE_STATS) draft[stat] = 0;
      refresh();
    }, () => pointsSpent(draft) > 0);
    button(283, 464, 178, 'Apply points', () => {
      if (progress.allocate(draft)) this.close();
    }, () => UPGRADABLE_STATS.some(stat => draft[stat] !== progress.points[stat]), true);
    refresh();
    this.root = scene.add.container(x, y, items).setDepth(3000);
    scene.tweens.add({ targets: this.root.setAlpha(0), alpha: 1, duration: 160 });
  }

  close() {
    this.root.destroy();
    this.onClose();
  }
}
