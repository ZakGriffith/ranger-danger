import type Phaser from 'phaser';
import type { UIScene } from '../scenes/UIScene';
import { getRegistry, type GameEndState } from '../core/registry';
import { TOWERS, TOWER_KINDS } from '../state/towers';
import { rankProgress } from '../state/PlayerProgressState';
import { POINT_CAP } from '../state/PlayerUpgradeState';
import { SFX } from '../audio/sfx';
import {
  drawMenuProgressCanvas, drawMenuRankCanvas, drawMenuRuleCanvas,
  menuTexture, menuTextStyle, type MenuTextKind,
} from '../assets/art/menuChrome';

const ROW_HEIGHT = 23;
const ROW_DELAY = 250;
const COUNT_MS = 460;

function towerLines(s: GameEndState) {
  const gains = TOWER_KINDS.flatMap(kind => {
    const xp = Math.round(s.towerXp[kind]);
    return xp > 0 ? [TOWERS[kind].name + ' +' + xp] : [];
  });
  const lines: string[] = [];
  for (let i = 0; i < gains.length; i += 2) lines.push(gains.slice(i, i + 2).join('   ·   '));
  return lines;
}

export function tallyHeight(s: GameEndState) {
  return Math.max(1, s.xpBreakdown.rows.length) * ROW_HEIGHT + 156 + towerLines(s).length * 17;
}

/** All XP is already banked. Skipping or reconstructing this panel only changes the presentation. */
export function drawRewardTally(scene: UIScene, s: GameEndState, cx: number, top: number, width: number) {
  const items: Phaser.GameObjects.GameObject[] = [];
  const sf = scene.uiScale, p = (v: number) => scene.p(v);
  const left = cx - width / 2, right = cx + width / 2;
  const text = (x: number, y: number, label: string, kind: MenuTextKind, size: number, origin = 0) => {
    const node = scene.add.text(x, top + p(y), label, menuTextStyle(kind, scene.fs(size), sf)).setOrigin(origin, .5);
    items.push(node);
    return node;
  };
  const ruleKey = menuTexture(scene, 'tally_rule_' + width + '_' + sf, () => drawMenuRuleCanvas(width / sf, sf));
  const rule = (y: number) => items.push(scene.add.image(cx, top + p(y), ruleKey).setDisplaySize(width, p(4)));
  const { rows, total } = s.xpBreakdown;
  const progress = getRegistry(scene.game).get('playerProgress');
  const startXp = progress.totalXp - total;
  rule(0);
  const lines = rows.map(({ label, value }, i) => {
    const y = 18 + i * ROW_HEIGHT;
    const title = text(left, y, label, 'label', 12);
    const number = text(right, y, '', 'value', 13, 1);
    return { value, title, number, done: false };
  });
  if (!rows.length) {
    text(cx, 18, s.runStats ? 'No waves cleared' : 'No new mission progress', 'muted', 12, .5);
  }
  const base = Math.max(1, rows.length) * ROW_HEIGHT + 13;
  rule(base);
  text(left, base + 21, 'Ranger XP', 'title', 16);
  const sum = text(right, base + 21, '', 'label', 17, 1).setColor('#855916');
  const cy = base + 65;
  const medal = scene.add.image(left + p(23), top + p(cy),
    menuTexture(scene, 'tally_rank_' + sf, () => drawMenuRankCanvas(22, sf))).setDisplaySize(p(48), p(48));
  items.push(medal);
  const numeral = text(medal.x, cy, '', 'title', 22, .5).setLetterSpacing(0);
  const rank = text(left + p(57), cy - 9, '', 'label', 12);
  const xp = text(right, cy - 9, '', 'value', 11, 1);
  const trackWidth = width - p(57);
  const track = (filled: number) => scene.add.image(left + p(57), top + p(cy + 9),
    menuTexture(scene, 'tally_bar_' + filled + '_' + trackWidth + '_' + sf,
      () => drawMenuProgressCanvas(trackWidth / sf, 9, sf, filled)))
    .setDisplaySize(trackWidth, p(9)).setOrigin(0, .5);
  const fill = track(1);
  items.push(track(0), fill);

  const before = rankProgress(startXp).level;
  const points = progress.earnedPoints - Math.min(POINT_CAP, before);
  const news = points > 0 ? 'Rank up!   +' + points + ' Ranger point' + (points === 1 ? '' : 's')
    : progress.level > before ? 'Rank ' + progress.level + ' reached'
    : !s.win && !s.runStats && total ? 'New best   ·   ' + total + ' XP banked'
    : total ? total + ' XP banked' : 'Rank progress saved';
  const status = text(cx, base + 109, 'Click to skip tally', 'muted', 11, .5);
  const towerRows = towerLines(s).flatMap((line, i) => {
    const y = base + 129 + i * 17;
    const row = text(right, y, line, 'value', 11, 1).setVisible(false);
    return i ? [row] : [text(left, y, 'Tower XP', 'label', 11).setVisible(false), row];
  });
  const pop = (target: Phaser.GameObjects.Text) => {
    scene.tweens.add({ targets: target, scale: { from: 1.18, to: 1 }, duration: 190, ease: 'Quad.Out' });
  };
  let lastRank = before;
  let lastTick = 0;
  const duration = (rows.length - 1) * ROW_DELAY + COUNT_MS;
  const render = (elapsed: number, animate: boolean) => {
    let earned = 0;
    lines.forEach((row, i) => {
      const t = Math.max(0, Math.min(1, (elapsed - i * ROW_DELAY) / COUNT_MS));
      const value = Math.floor(row.value * (1 - (1 - t) ** 2));
      earned += value;
      row.title.setAlpha(Math.min(1, t * 4));
      row.number.setAlpha(row.title.alpha).setText('+' + value + ' XP');
      if (t === 1 && !row.done) {
        row.done = true;
        if (animate) pop(row.number);
      }
    });
    if (animate && elapsed - lastTick >= 115) {
      lastTick = elapsed;
      SFX.play('hover');
    }
    sum.setText('+' + earned + ' XP');
    const { level, current, needed } = rankProgress(startXp + earned);
    if (numeral.text !== String(level)) {
      numeral.setText(String(level));
      // Georgia's digits have different ascenders and descenders. Center the
      // visible glyphs so the rank-up animation also scales around their center.
      const bounds = numeral.context.measureText(numeral.text);
      numeral.setDisplayOrigin(
        (bounds.actualBoundingBoxRight - bounds.actualBoundingBoxLeft) / 2,
        numeral.getTextMetrics().ascent + (bounds.actualBoundingBoxDescent - bounds.actualBoundingBoxAscent) / 2,
      );
    }
    rank.setText('Ranger rank ' + level);
    xp.setText(current + ' / ' + needed + ' XP');
    fill.setCrop(0, 0, fill.width * current / needed, fill.height);
    if (level !== lastRank && animate) {
      pop(numeral);
      SFX.play('levelUp');
    }
    lastRank = level;
    if (elapsed >= duration) {
      status.setText(news).setStyle(menuTextStyle('value', scene.fs(13), sf));
      for (const row of towerRows) row.setVisible(true);
      if (animate) { pop(status); pop(sum); }
    }
  };

  if (!total || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    render(duration, false);
  } else {
    render(0, false);
    const skip = scene.add.rectangle(cx, top, width, p(tallyHeight(s)), 0, 0)
      .setOrigin(.5, 0).setInteractive({ useHandCursor: true });
    items.push(skip);
    const animation = scene.tweens.addCounter({
      from: 0, to: duration, duration,
      onUpdate: tween => render(tween.getValue()!, true),
      onComplete: () => skip.disableInteractive(),
    });
    skip.once('pointerdown', () => {
      animation.stop();
      skip.disableInteractive();
      render(duration, false);
    });
  }
  return items;
}
