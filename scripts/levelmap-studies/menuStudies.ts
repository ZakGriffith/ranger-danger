// Four languages for the menus and panels, each drawn on the same four
// screens: the pause menu, victory, defeat and the mission panel on the map.
//   M1 Leaded Glass   M2 Glass in Timber   M3 Cathedral Window   M4 Stone and Glass
import { glassFill, leadStroke, haloText, plainText, font, GLASS_BASE, STONE_BASE, stoneFill, stoneBevel, stoneGroove, JEWELS, GLASS_BLUE, LEAD } from './styleStudies';
import { drawPlankBoardCanvas, drawBrassPlateCanvas, drawIronButtonCanvas } from '../../src/assets/art/levelMap';

type Ctx = any;
export type MenuId = 'M1' | 'M2' | 'M3' | 'M4';
export type Mood = 'neutral' | 'win' | 'lose';
export type BtnState = 'idle' | 'hover' | 'primary' | 'disabled';
export const MENUS: Record<MenuId, { title: string; note: string }> = {
  M1: { title: 'Leaded Glass', note: 'The pause panel from the material study, everywhere: blue glass in lead with jewel corners, lozenge buttons, gold titles with a glow.' },
  M2: { title: 'Glass in Timber', note: 'The level-select timber frame holds a leaded glass pane; brass title plate, iron close button, glass lozenge buttons set in the pane.' },
  M3: { title: 'Cathedral Window', note: 'A pointed-arch window in a stone surround, with a rose in the head; buttons are panes between cames; victory glows amber, defeat goes dark.' },
  M4: { title: 'Stone and Glass', note: 'The carved stone slab from the material study with glass set into it: lozenge buttons in stone niches, gems in stone rings, gilded carved titles.' },
};

const GOLD = '#f3d27a', CREAM = '#fff4d6', MUTED = '#b9c4e0', SMOKE = 'rgba(20,24,40,0.85)';
const SMOKE_PANE = 'rgba(14,18,34,0.9)';
const AMBER = '#c98a1e', RUBY = 'rgba(155,28,42,0.88)', EMERALD = 'rgba(31,106,58,0.9)', SAPPHIRE = 'rgba(58,79,168,0.9)', DISABLED = 'rgba(60,62,70,0.8)';
const titleColor = (m: Mood) => (m === 'lose' ? '#ff9a8a' : m === 'win' ? '#b6f0c0' : GOLD);
const glowColor = (m: Mood) => (m === 'lose' ? 'rgba(220,60,60,0.7)' : m === 'win' ? 'rgba(120,230,140,0.7)' : 'rgba(255,210,90,0.7)');
function lozenge(ctx: Ctx, x: number, y: number, w: number, h: number, cut = 10) { ctx.beginPath(); ctx.moveTo(x + cut, y); ctx.lineTo(x + w - cut, y); ctx.lineTo(x + w, y + h / 2); ctx.lineTo(x + w - cut, y + h); ctx.lineTo(x + cut, y + h); ctx.lineTo(x, y + h / 2); ctx.closePath(); }
function stateColor(state: BtnState) { return state === 'primary' ? EMERALD : state === 'hover' ? SAPPHIRE : state === 'disabled' ? DISABLED : RUBY; }
function glassShape(ctx: Ctx, shape: () => void, x: number, y: number, w: number, h: number, color: string, t = 2.4) {
  shape(); ctx.save(); ctx.clip(); glassFill(ctx, x, y, w, h, color); ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fillRect(x, y + 1, w, 1.4); ctx.restore();
  shape(); ctx.lineWidth = t; ctx.strokeStyle = LEAD; ctx.stroke();
  shape(); ctx.lineWidth = 0.6; ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.stroke();
}
function gem(ctx: Ctx, x: number, y: number, r: number, color: string) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill();
  const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.45, 1, x, y, r * 1.1); g.addColorStop(0, 'rgba(255,255,255,0.5)'); g.addColorStop(0.45, 'rgba(255,255,255,0.05)'); g.addColorStop(1, 'rgba(0,0,0,0.35)');
  ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = LEAD; ctx.stroke();
}
function glowTitle(ctx: Ctx, s: string, cx: number, y: number, size: number, mood: Mood) {
  font(ctx, size, 700, 'Cinzel Decorative'); ctx.textAlign = 'center'; ctx.shadowColor = glowColor(mood); ctx.shadowBlur = 10; ctx.fillStyle = titleColor(mood); ctx.fillText(s, cx, y); ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
}
function lozengeButton(ctx: Ctx, cx: number, cy: number, w: number, h: number, label: string, state: BtnState) {
  const x = cx - w / 2, y = cy - h / 2;
  glassShape(ctx, () => lozenge(ctx, x, y, w, h), x, y, w, h, stateColor(state));
  plainText(ctx, label, cx, cy + 0.5, 13, state === 'disabled' ? '#9aa0ae' : CREAM);
}
function lozengeRow(ctx: Ctx, x: number, y: number, w: number, h: number, label: string, state: 'idle' | 'hover' | 'selected', earned: boolean) {
  glassShape(ctx, () => lozenge(ctx, x, y, w, h), x, y, w, h, state === 'selected' ? EMERALD : state === 'hover' ? SAPPHIRE : GLASS_BLUE);
  if (state === 'selected') { lozenge(ctx, x + 3.5, y + 3.5, w - 7, h - 7, 8); ctx.lineWidth = 1.4; ctx.strokeStyle = GOLD; ctx.stroke(); }
  plainText(ctx, label, x + 22, y + h / 2 + 0.5, 12, CREAM, 'left');
  gem(ctx, x + w - 22, y + h / 2, 7, earned ? '#1f6a3a' : SMOKE_PANE);
  if (earned) { ctx.lineWidth = 2; ctx.strokeStyle = CREAM; ctx.beginPath(); ctx.moveTo(x + w - 25.5, y + h / 2); ctx.lineTo(x + w - 23, y + h / 2 + 2.5); ctx.lineTo(x + w - 18.5, y + h / 2 - 3); ctx.stroke(); }
}
function crossGlyph(ctx: Ctx, x: number, y: number, r: number, color: string) { ctx.lineWidth = 2; ctx.strokeStyle = color; ctx.beginPath(); ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r); ctx.moveTo(x + r, y - r); ctx.lineTo(x - r, y + r); ctx.stroke(); }

export interface Menu {
  panel(ctx: Ctx, x: number, y: number, w: number, h: number, mood: Mood): void;
  title(ctx: Ctx, s: string, cx: number, y: number, size: number, mood: Mood): void;
  button(ctx: Ctx, cx: number, cy: number, w: number, h: number, label: string, state: BtnState): void;
  label(ctx: Ctx, s: string, x: number, y: number, size: number, align?: string): void;
  value(ctx: Ctx, s: string, x: number, y: number, size: number, align?: string): void;
  muted(ctx: Ctx, s: string, x: number, y: number, size: number, align?: string): void;
  rule(ctx: Ctx, x1: number, x2: number, y: number): void;
  close(ctx: Ctx, x: number, y: number): void;
  diffRow(ctx: Ctx, x: number, y: number, w: number, h: number, label: string, state: 'idle' | 'hover' | 'selected', earned: boolean): void;
  /** Extra height the panel takes above its box (the arch). */
  headroom: number;
}

// --- M1 leaded glass ------------------------------------------------------------
const M1: Menu = {
  headroom: 0,
  panel(ctx, x, y, w, h) { GLASS_BASE.panel(ctx, x, y, w, h); },
  title: (ctx, s, cx, y, size, mood) => glowTitle(ctx, s, cx, y, size, mood),
  button: lozengeButton,
  label: (ctx, s, x, y, size, align = 'center') => haloText(ctx, s, x, y, size, CREAM, 'rgba(8,10,20,0.9)', align),
  value: (ctx, s, x, y, size, align = 'center') => plainText(ctx, s, x, y, size, GOLD, align),
  muted: (ctx, s, x, y, size, align = 'center') => plainText(ctx, s, x, y, size, MUTED, align, 'Cinzel', 400),
  rule(ctx, x1, x2, y) { ctx.lineWidth = 1.4; ctx.strokeStyle = LEAD; ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke(); ctx.lineWidth = 0.6; ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.beginPath(); ctx.moveTo(x1, y + 1); ctx.lineTo(x2, y + 1); ctx.stroke(); },
  close(ctx, x, y) { glassShape(ctx, () => lozenge(ctx, x - 11, y - 9, 22, 18, 6), x - 11, y - 9, 22, 18, RUBY, 2); crossGlyph(ctx, x, y, 3.5, CREAM); },
  diffRow: lozengeRow,
};

// --- M2 glass in timber -----------------------------------------------------------
const boards = new Map<string, any>();
function cached(key: string, make: () => any) { if (!boards.has(key)) boards.set(key, make()); return boards.get(key); }
const M2: Menu = {
  headroom: 0,
  panel(ctx, x, y, w, h) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(x + 4, y + 6, w, h);
    ctx.drawImage(cached(`board${w}x${h}`, () => drawPlankBoardCanvas(w, h, 2)), x, y, w, h);
    const i = 16;
    glassFill(ctx, x + i, y + i, w - i * 2, h - i * 2, GLASS_BLUE);
    const c = 10; JEWELS.forEach((j, k) => { const jx = k % 2 ? x + w - i - c : x + i, jy = k < 2 ? y + i : y + h - i - c; glassFill(ctx, jx, jy, c, c, j); leadStroke(ctx, jx, jy, c, c, 1.6); });
    leadStroke(ctx, x + i, y + i, w - i * 2, h - i * 2, 3);
  },
  title(ctx, s, cx, y, size, mood) {
    const w = Math.max(150, s.length * size * 0.78 + 40), h = size + 14;
    ctx.drawImage(cached(`brass${w}x${h}`, () => drawBrassPlateCanvas(Math.round(w), Math.round(h), 2, 'lit')), cx - w / 2, y - h / 2, w, h);
    font(ctx, size, 700, 'Cinzel Decorative'); ctx.textAlign = 'center'; ctx.fillStyle = mood === 'lose' ? '#6a1a1a' : '#2b1d12'; ctx.fillText(s, cx, y + 0.5);
  },
  button: lozengeButton,
  label: M1.label, value: M1.value, muted: M1.muted, rule: M1.rule,
  close(ctx, x, y) { ctx.drawImage(cached('iron9', () => drawIronButtonCanvas(9, 2, false)), x - 11, y - 11, 22, 22); crossGlyph(ctx, x, y, 3.5, '#f3d27a'); },
  diffRow: lozengeRow,
};

// --- M3 cathedral window ---------------------------------------------------------
function archPath(ctx: Ctx, x: number, y: number, w: number, h: number, rise: number) {
  const cx = x + w / 2, r = w * 0.78;
  ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x, y);
  ctx.arcTo(x, y - rise * 0.4, cx, y - rise, r); ctx.lineTo(cx, y - rise);
  ctx.arcTo(x + w, y - rise * 0.4, x + w, y, r); ctx.lineTo(x + w, y + h); ctx.closePath();
}
function arch(ctx: Ctx, x: number, y: number, w: number, h: number, rise: number) {
  const cx = x + w / 2;
  ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x, y);
  ctx.quadraticCurveTo(x + w * 0.1, y - rise * 0.9, cx, y - rise);
  ctx.quadraticCurveTo(x + w * 0.9, y - rise * 0.9, x + w, y);
  ctx.lineTo(x + w, y + h); ctx.closePath();
}
const M3: Menu = {
  headroom: 56,
  panel(ctx, x, y, w, h, mood) {
    const rise = 56, s = 12;
    ctx.save(); ctx.shadowColor = mood === 'win' ? 'rgba(255,200,90,0.75)' : mood === 'lose' ? 'rgba(160,20,30,0.7)' : 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 28;
    arch(ctx, x - s, y, w + s * 2, h + s, rise + s); ctx.fillStyle = '#5a5650'; ctx.fill(); ctx.restore();
    arch(ctx, x - s, y, w + s * 2, h + s, rise + s); ctx.save(); ctx.clip(); stoneFill(ctx, x - s, y - rise - s, w + s * 2, h + rise + s * 2, '#5f5b55', 5); ctx.restore();
    arch(ctx, x - s, y, w + s * 2, h + s, rise + s); ctx.lineWidth = 2; ctx.strokeStyle = '#2a2824'; ctx.stroke();
    arch(ctx, x, y, w, h, rise); ctx.save(); ctx.clip();
    glassFill(ctx, x, y - rise, w, h + rise, mood === 'lose' ? 'rgba(40,18,34,0.92)' : GLASS_BLUE);
    if (mood === 'win') { const g = ctx.createRadialGradient(x + w / 2, y - rise * 0.2, 4, x + w / 2, y - rise * 0.2, w * 0.6); g.addColorStop(0, 'rgba(255,210,110,0.45)'); g.addColorStop(1, 'rgba(255,210,110,0)'); ctx.fillStyle = g; ctx.fillRect(x, y - rise, w, h + rise); }
    const cx = x + w / 2, ry = y - rise * 0.25, rr = 20;
    ctx.lineWidth = 2.4; ctx.strokeStyle = LEAD;
    ctx.beginPath(); ctx.arc(cx, ry, rr, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ctx.beginPath(); ctx.moveTo(cx, ry); ctx.lineTo(cx + Math.cos(a) * rr, ry + Math.sin(a) * rr); ctx.stroke(); }
    const petal = ['#9b1c2a', '#c98a1e', '#1f6a3a', '#3a4fa8'];
    for (let i = 0; i < 8; i++) { const a0 = i * Math.PI / 4, a1 = a0 + Math.PI / 4; ctx.beginPath(); ctx.moveTo(cx, ry); ctx.arc(cx, ry, rr - 1.5, a0, a1); ctx.closePath(); ctx.fillStyle = petal[i % 4].replace(')', ''); ctx.fillStyle = petal[i % 4]; ctx.globalAlpha = 0.85; ctx.fill(); ctx.globalAlpha = 1; }
    ctx.beginPath(); ctx.arc(cx, ry, 5, 0, Math.PI * 2); ctx.fillStyle = GOLD; ctx.fill(); ctx.lineWidth = 1.6; ctx.strokeStyle = LEAD; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, y + 8); ctx.lineTo(x + w, y + 8); ctx.lineWidth = 2.4; ctx.strokeStyle = LEAD; ctx.stroke();
    if (mood === 'lose') { ctx.lineWidth = 1.4; ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.moveTo(x + w * 0.72, y - rise * 0.6); ctx.lineTo(x + w * 0.6, y + h * 0.3); ctx.lineTo(x + w * 0.66, y + h * 0.5); ctx.lineTo(x + w * 0.5, y + h * 0.9); ctx.stroke(); }
    ctx.restore();
    arch(ctx, x, y, w, h, rise); ctx.lineWidth = 3; ctx.strokeStyle = LEAD; ctx.stroke();
  },
  title: (ctx, s, cx, y, size, mood) => glowTitle(ctx, s, cx, y, size, mood),
  button(ctx, cx, cy, w, h, label, state) { const x = cx - w / 2, y = cy - h / 2; glassShape(ctx, () => ctx.rect(x, y, w, h), x, y, w, h, stateColor(state), 2.8); plainText(ctx, label, cx, cy + 0.5, 13, state === 'disabled' ? '#9aa0ae' : CREAM); },
  label: M1.label, value: M1.value, muted: M1.muted, rule: M1.rule,
  close(ctx, x, y) { glassShape(ctx, () => ctx.rect(x - 9, y - 9, 18, 18), x - 9, y - 9, 18, 18, RUBY, 2); crossGlyph(ctx, x, y, 3.5, CREAM); },
  diffRow(ctx, x, y, w, h, label, state, earned) {
    glassShape(ctx, () => ctx.rect(x, y, w, h), x, y, w, h, state === 'selected' ? EMERALD : state === 'hover' ? SAPPHIRE : 'rgba(22,34,70,0.9)', 2.8);
    if (state === 'selected') { ctx.lineWidth = 1.4; ctx.strokeStyle = GOLD; ctx.strokeRect(x + 4, y + 4, w - 8, h - 8); }
    plainText(ctx, label, x + 16, y + h / 2 + 0.5, 12, CREAM, 'left');
    gem(ctx, x + w - 20, y + h / 2, 7, earned ? '#1f6a3a' : SMOKE_PANE);
  },
};

// --- M4 stone and glass -----------------------------------------------------------
const M4: Menu = {
  headroom: 0,
  panel(ctx, x, y, w, h) { STONE_BASE.panel(ctx, x, y, w, h); },
  title(ctx, s, cx, y, size) { STONE_BASE.text(ctx, s, cx, y, size, 'title'); },
  button(ctx, cx, cy, w, h, label, state) { stoneGroove(ctx, cx - w / 2 - 5, cy - h / 2 - 4, w + 10, h + 8); lozengeButton(ctx, cx, cy, w, h, label, state); },
  label: (ctx, s, x, y, size, align = 'center') => haloText(ctx, s, x, y, size, '#f6e7bf', 'rgba(20,18,16,0.9)', align),
  value: (ctx, s, x, y, size, align = 'center') => plainText(ctx, s, x, y, size, '#e6c06a', align),
  muted: (ctx, s, x, y, size, align = 'center') => { plainText(ctx, s, x + 0.5, y + 0.5, size, 'rgba(255,255,255,0.3)', align, 'Cinzel', 600); plainText(ctx, s, x, y, size, '#2e2a26', align, 'Cinzel', 600); },
  rule(ctx, x1, x2, y) { stoneGroove(ctx, x1, y - 1, x2 - x1, 3); },
  close(ctx, x, y) { stoneFill(ctx, x - 11, y - 11, 22, 22, '#6f6c66', 9); stoneBevel(ctx, x - 11, y - 11, 22, 22, 2); crossGlyph(ctx, x, y, 3.5, '#1f1d1a'); crossGlyph(ctx, x + 0.5, y - 0.5, 3.5, '#e6c06a'); },
  diffRow(ctx, x, y, w, h, label, state, earned) { stoneGroove(ctx, x - 4, y - 3, w + 8, h + 6); lozengeRow(ctx, x, y, w, h, label, state, earned); },
};

export const MENU_IMPL: Record<MenuId, Menu> = { M1, M2, M3, M4 };

// --- shared layouts ------------------------------------------------------------
export function drawPause(ctx: Ctx, W: number, H: number, M: Menu) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, W, H);
  const w = 360, h = 282, x = W / 2 - w / 2, y = H / 2 - h / 2 + M.headroom / 2;
  M.panel(ctx, x, y, w, h, 'neutral');
  M.title(ctx, 'PAUSED', W / 2, y + 44, 26, 'neutral');
  M.button(ctx, W / 2, y + 105, 190, 40, 'RESUME', 'primary');
  M.button(ctx, W / 2, y + 158, 190, 40, 'CONTROLS', 'idle');
  M.button(ctx, W / 2, y + 211, 190, 40, 'RETURN TO MAP', 'hover');
}

const XP_ROWS: [string, string][] = [['Level cleared', '+100'], ['No towers lost', '+25'], ['Coins collected', '+12'], ['Coins remaining', '+6'], ['Less hits taken', '+15']];
export function drawEnd(ctx: Ctx, W: number, H: number, M: Menu, win: boolean) {
  ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(0, 0, W, H);
  const w = 380, h = win ? 375 : 200, x = W / 2 - w / 2, y = H / 2 - h / 2 + M.headroom / 2;
  const mood: Mood = win ? 'win' : 'lose';
  M.panel(ctx, x, y, w, h, mood);
  M.title(ctx, win ? 'VICTORY' : 'DEFEAT', W / 2, y + 44, 28, mood);
  M.label(ctx, 'Ranger', x + 60, y + 78, 12, 'left'); M.label(ctx, 'Kills: 23', W / 2, y + 78, 12); M.value(ctx, '$ 140', x + w - 60, y + 78, 12, 'right');
  if (win) {
    M.muted(ctx, 'XP THIS RUN', W / 2, y + 104, 9);
    M.rule(ctx, x + 40, x + w - 40, y + 116);
    XP_ROWS.forEach(([l, v], i) => { M.muted(ctx, l, x + 44, y + 132 + i * 16, 10, 'left'); M.value(ctx, v, x + w - 44, y + 132 + i * 16, 10, 'right'); });
    M.rule(ctx, x + 40, x + w - 40, y + 132 + 5 * 16 - 2);
    M.label(ctx, 'TOTAL', x + 44, y + 132 + 5 * 16 + 12, 11, 'left'); M.value(ctx, '+158 XP', x + w - 44, y + 132 + 5 * 16 + 12, 12, 'right');
    M.value(ctx, 'LEVEL UP!  LVL 2 → 3  ·  Cannon Tower Tier 2', W / 2, y + 132 + 5 * 16 + 40, 10);
  }
  M.button(ctx, W / 2, y + h - 38, 190, 40, 'RETURN TO MAP', win ? 'primary' : 'idle');
}

const DIFFS = ['EASY', 'MEDIUM', 'HARD', 'EHP', 'ENDLESS'];
export function drawMission(ctx: Ctx, W: number, H: number, M: Menu) {
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(0, 0, W, H);
  const w = 300, h = 350, x = W / 2 - w / 2, y = H / 2 - h / 2 + M.headroom / 2;
  M.panel(ctx, x, y, w, h, 'neutral');
  M.title(ctx, 'FOREST', W / 2, y + 36, 20, 'neutral');
  M.muted(ctx, 'CAMPAIGN  ·  LEVEL 2', W / 2, y + 60, 8.5);
  M.close(ctx, x + w - 22, y + 22);
  DIFFS.forEach((d, i) => M.diffRow(ctx, x + 24, y + 82 + i * 42, w - 48, 34, d, i === 1 ? 'selected' : i === 2 ? 'hover' : 'idle', i < 2));
  M.button(ctx, W / 2, y + h - 32, 170, 36, 'START', 'primary');
}
