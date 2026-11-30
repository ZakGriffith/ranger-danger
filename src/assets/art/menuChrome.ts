/**
 * The menu chrome: the ranger's field journal. A linen-bound cover with a
 * hide spine and a stained parchment page, and everything on the page in
 * ink: ruled boxes for buttons, pen rules between rows, a wax seal on the
 * primary button and on earned medals. Used by the pause, controls, end,
 * upgrade, tower, mission and profile screens, and the tutorial prompts.
 * Everything is drawn in base px on a ctx scaled by sf.
 */

export type MenuMood = 'neutral' | 'win' | 'lose';
export type MenuButtonState = 'idle' | 'hover' | 'primary' | 'primaryHover' | 'disabled' | 'selected';
export type MenuTextKind = 'title' | 'label' | 'value' | 'muted' | 'onButton' | 'onButtonDisabled';

/** Content inset inside a panel: the spine on the left, the page margin elsewhere. */
export const MENU_INSET = { l: 28, t: 16, r: 16, b: 16 };

export const MENU_FONT = 'Cinzel, Georgia, serif';
export const INK = '#2b1d12';
const PALETTE: Record<MenuTextKind, string> = { title: INK, label: INK, value: '#7a4a1a', muted: '#7a6a52', onButton: INK, onButtonDisabled: '#9a8a74' };
const MOOD_TITLE: Record<MenuMood, string> = { neutral: INK, win: INK, lose: '#5a1a12' };

/** A Phaser text style in ink; fontSize is the already-scaled value the scene's fs() gives. */
export function menuTextStyle(kind: MenuTextKind, fontSize: string | number, sf: number, mood: MenuMood = 'neutral'): Phaser.Types.GameObjects.Text.TextStyle {
  const style: Phaser.Types.GameObjects.Text.TextStyle = {
    fontFamily: MENU_FONT, fontSize, color: kind === 'title' ? MOOD_TITLE[mood] : PALETTE[kind],
    fontStyle: kind === 'muted' ? 'normal' : 'bold',
  };
  if (kind === 'title') style.letterSpacing = 2.5 * sf;
  return style;
}

/** How far a button label shifts right so it clears the wax seal. */
export function menuLabelOffset(state: MenuButtonState): number {
  return state === 'primary' || state === 'primaryHover' ? 8 : 0;
}

function canvasOf(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  return [c, c.getContext('2d')!];
}
function hash(x: number, y: number, seed = 0) { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1103515245) | 0; return ((h ^ (h >>> 16)) >>> 0 & 0xfffff) / 0xfffff; }
function grain(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, seed: number, n: number, dark: string, light: string, len = 2) {
  for (let i = 0; i < n; i++) { const px = x + hash(i, seed, 1) * w, py = y + hash(i, seed, 2) * h, v = hash(i, seed, 3); ctx.fillStyle = v > 0.5 ? light : dark; ctx.fillRect(px, py, len * (0.5 + v), 1); }
}
function moodWash(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, mood: MenuMood) {
  if (mood === 'neutral') return;
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, mood === 'win' ? 'rgba(255,200,110,0.22)' : 'rgba(90,20,20,0.3)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
}
function cross(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) { ctx.lineWidth = 1.8; ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r); ctx.moveTo(x + r, y - r); ctx.lineTo(x - r, y + r); ctx.stroke(); }

// --- journal ---------------------------------------------------------------------
function linen(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = '#4f5a3f'; ctx.fillRect(x, y, w, h);
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.lineWidth = 0.6;
  for (let i = 0; i < w; i += 3) { ctx.strokeStyle = i % 6 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.06)'; ctx.beginPath(); ctx.moveTo(x + i, y); ctx.lineTo(x + i, y + h); ctx.stroke(); }
  for (let j = 0; j < h; j += 3) { ctx.strokeStyle = j % 6 ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.05)'; ctx.beginPath(); ctx.moveTo(x, y + j); ctx.lineTo(x + w, y + j); ctx.stroke(); }
  ctx.restore();
}
function parchment(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, seed: number) {
  ctx.fillStyle = '#d9c59a'; ctx.fillRect(x, y, w, h);
  grain(ctx, x, y, w, h, seed, Math.min(5000, w * h / 20), 'rgba(120,90,40,0.1)', 'rgba(255,255,255,0.18)', 1.5);
  for (let k = 0; k < 5; k++) { const sx = x + hash(k, seed, 21) * w, sy = y + hash(k, seed, 22) * h, sr = 10 + hash(k, seed, 23) * 26; const g = ctx.createRadialGradient(sx, sy, 1, sx, sy, sr); g.addColorStop(0, 'rgba(120,80,30,0.14)'); g.addColorStop(1, 'rgba(120,80,30,0)'); ctx.fillStyle = g; ctx.fillRect(sx - sr, sy - sr, sr * 2, sr * 2); }
  const edge = ctx.createLinearGradient(x, y, x + w, y); edge.addColorStop(0, 'rgba(90,60,20,0.22)'); edge.addColorStop(0.12, 'rgba(90,60,20,0)'); edge.addColorStop(0.9, 'rgba(90,60,20,0)'); edge.addColorStop(1, 'rgba(90,60,20,0.18)');
  ctx.fillStyle = edge; ctx.fillRect(x, y, w, h);
  ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(70,45,15,0.5)'; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}
function inkLine(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, wgt = 1.2) { ctx.lineWidth = wgt; ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.bezierCurveTo(x1 + (x2 - x1) * 0.3, y1 + 0.6, x1 + (x2 - x1) * 0.7, y2 - 0.6, x2, y2); ctx.stroke(); }
function inkBox(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, state: MenuButtonState) {
  if (state === 'hover' || state === 'primaryHover' || state === 'selected') { ctx.fillStyle = 'rgba(60,40,20,0.1)'; ctx.fillRect(x, y, w, h); }
  ctx.lineWidth = state === 'disabled' ? 0.8 : 1.4; ctx.strokeStyle = state === 'disabled' ? 'rgba(43,29,18,0.4)' : INK; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  if (state !== 'disabled') { ctx.lineWidth = 0.7; ctx.strokeRect(x + 3.5, y + 3.5, w - 7, h - 7); }
}
function waxSeal(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath(); for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, rr = r * (0.9 + hash(i, 1, 1) * 0.2); ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath();
  ctx.fillStyle = '#8a1c1c'; ctx.fill(); ctx.lineWidth = 0.8; ctx.strokeStyle = '#4a0e0e'; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, r * 0.62, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(255,200,200,0.45)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(255,220,220,0.5)'; ctx.beginPath(); ctx.moveTo(x - r * 0.3, y + r * 0.25); ctx.lineTo(x, y - r * 0.3); ctx.lineTo(x + r * 0.3, y + r * 0.25); ctx.stroke();
}

// --- the kit ----------------------------------------------------------------------
/** The panel body, w x h base px. A 'card' is a loose page for the small world-space tower note. */
export function drawMenuPanelCanvas(w: number, h: number, sf: number, mood: MenuMood = 'neutral', variant: 'panel' | 'card' = 'panel'): HTMLCanvasElement {
  const [c, ctx] = canvasOf(w * sf, h * sf);
  ctx.scale(sf, sf);
  if (variant === 'panel') {
    linen(ctx, 0, 0, w, h);
    ctx.fillStyle = '#4a2e1c'; ctx.fillRect(0, 0, 14, h); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(12, 0, 3, h);
    for (let k = 0; k < 3; k++) { ctx.fillStyle = INK; ctx.fillRect(3, 16 + k * (h - 32) / 2 - 1, 8, 2); }
    ctx.lineWidth = 2; ctx.strokeStyle = '#23150a'; ctx.strokeRect(1, 1, w - 2, h - 2);
    parchment(ctx, 22, 10, w - 32, h - 20, Math.round(w + h));
    moodWash(ctx, 22, 10, w - 32, h - 20, mood);
    for (const [cx, cy, sy] of [[w - 10, 10, 1], [w - 10, h - 10, -1]]) { ctx.fillStyle = '#8a6a2a'; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx - 14, cy); ctx.lineTo(cx, cy + sy * 14); ctx.closePath(); ctx.fill(); ctx.lineWidth = 0.8; ctx.strokeStyle = INK; ctx.stroke(); }
  } else {
    parchment(ctx, 0, 0, w, h, Math.round(w * 3 + h)); moodWash(ctx, 0, 0, w, h, mood);
    ctx.lineWidth = 1.2; ctx.strokeStyle = INK; ctx.strokeRect(1, 1, w - 2, h - 2);
  }
  return c;
}

export function drawMenuButtonCanvas(w: number, h: number, sf: number, state: MenuButtonState): HTMLCanvasElement {
  const [c, ctx] = canvasOf(w * sf, h * sf);
  ctx.scale(sf, sf);
  inkBox(ctx, 0, 0, w, h, state);
  if (state === 'primary' || state === 'primaryHover') waxSeal(ctx, 16, h / 2, Math.min(10, h * 0.3));
  return c;
}

/** A 24 px close button. */
export function drawMenuCloseCanvas(sf: number, hover: boolean): HTMLCanvasElement {
  const [c, ctx] = canvasOf(24 * sf, 24 * sf);
  ctx.scale(sf, sf);
  if (hover) { ctx.beginPath(); ctx.arc(12, 12, 9, 0, Math.PI * 2); ctx.fillStyle = 'rgba(60,40,20,0.12)'; ctx.fill(); }
  ctx.beginPath(); ctx.arc(12, 12, 8.5, 0, Math.PI * 2); ctx.lineWidth = 1.2; ctx.strokeStyle = INK; ctx.stroke(); cross(ctx, 12, 12, 3.2, INK);
  return c;
}

/** A 20 px medal mark: a wax seal when earned, an empty ring otherwise. */
export function drawMenuMedalCanvas(sf: number, earned: boolean): HTMLCanvasElement {
  const [c, ctx] = canvasOf(20 * sf, 20 * sf);
  ctx.scale(sf, sf);
  if (earned) waxSeal(ctx, 10, 10, 9);
  else { ctx.beginPath(); ctx.arc(10, 10, 6.5, 0, Math.PI * 2); ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(43,29,18,0.6)'; ctx.stroke(); }
  return c;
}

/** A pen rule w px wide and 4 px tall. */
export function drawMenuRuleCanvas(w: number, sf: number, light = false): HTMLCanvasElement {
  const [c, ctx] = canvasOf(w * sf, 4 * sf);
  ctx.scale(sf, sf);
  inkLine(ctx, 0, 2, w, 2, light ? 0.7 : 1.1);
  return c;
}

/** Adds a canvas as a texture once; the key carries the sf so a resize gets fresh art. */
export function menuTexture(scene: Phaser.Scene, key: string, make: () => HTMLCanvasElement): string {
  if (!scene.textures.exists(key)) scene.textures.addCanvas(key, make());
  return key;
}
