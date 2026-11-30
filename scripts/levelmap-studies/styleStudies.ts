// Whole-language studies for the in-game chrome: each style supplies the same
// set of parts (text, panel, button, bar, node, slot, badge, tab) and one
// shared layout draws the HUD and the pause menu from them, so the four
// materials can be compared like for like.
//   S1 Carved Stone   S2 Illuminated Manuscript   S3 Heraldic Cloth   S4 Leaded Glass
import type { Sprites } from './hudStudies';

type Ctx = any;
export type StyleId = 'S1' | 'S2' | 'S3' | 'S4';
export const STYLES: Record<StyleId, { title: string; note: string }> = {
  S1: { title: 'Carved Stone', note: 'Granite slabs with a chiselled bevel, lettering cut into the stone and gilded, bars as carved channels, hotbar slots as niches in the wall.' },
  S2: { title: 'Illuminated Manuscript', note: 'Vellum with red and blue rules and gold-leaf corners, titles in red ink, bars as inked rules filled with leaf, hotbar slots as framed miniatures.' },
  S3: { title: 'Heraldic Cloth', note: 'Woven banners in deep red, green and blue with gold braid and fringe, buttons as pennants, hotbar slots as small shields hung from a cord.' },
  S4: { title: 'Leaded Glass', note: 'Panes of deep blue glass in black lead with jewel corners, bars as glass vials, buttons as coloured lozenges, hotbar slots as smoky panes.' },
};

export type TextKind = 'label' | 'title' | 'value' | 'muted' | 'onButton';
export type ButtonState = 'idle' | 'hover' | 'primary' | 'disabled';
export type NodeKind = 'done' | 'current' | 'future' | 'boss' | 'bossCurrent';
export interface Style {
  text(ctx: Ctx, s: string, x: number, y: number, size: number, kind: TextKind, align?: string): void;
  panel(ctx: Ctx, x: number, y: number, w: number, h: number): void;
  button(ctx: Ctx, cx: number, cy: number, w: number, h: number, label: string, state: ButtonState): void;
  bar(ctx: Ctx, x: number, y: number, w: number, h: number, pct: number, fill: string): void;
  node(ctx: Ctx, x: number, y: number, label: string, kind: NodeKind): void;
  slot(ctx: Ctx, x: number, y: number, size: number, sel: boolean, locked: boolean): void;
  badge(ctx: Ctx, x: number, y: number, w: number, h: number, label: string): void;
  tab(ctx: Ctx, x: number, y: number, w: number, h: number, label: string): void;
  gold(ctx: Ctx, rightX: number, cy: number, amount: number): void;
  lockColor: string;
  slotIconHalo: string;
  slotIconInk: string;
}

const INK = '#2b1d12', CREAM = '#f6e7bf', GOLD = '#c9a24e', GOLD_HI = '#e6c06a';
function font(ctx: Ctx, size: number, weight = 700, family = 'Cinzel') { ctx.font = `${weight} ${size}px ${family}`; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; }
function haloText(ctx: Ctx, s: string, x: number, y: number, size: number, color: string, halo: string, align = 'center', family = 'Cinzel') {
  font(ctx, size, 700, family); ctx.textAlign = align;
  ctx.lineWidth = size * 0.28; ctx.strokeStyle = halo; ctx.strokeText(s, x, y);
  ctx.fillStyle = color; ctx.fillText(s, x, y);
}
function plainText(ctx: Ctx, s: string, x: number, y: number, size: number, color: string, align = 'center', family = 'Cinzel', weight = 700) {
  font(ctx, size, weight, family); ctx.textAlign = align; ctx.fillStyle = color; ctx.fillText(s, x, y);
}
function hash(x: number, y: number, seed = 0) { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1103515245) | 0; return ((h ^ (h >>> 16)) >>> 0 & 0xfffff) / 0xfffff; }
function coinDisc(ctx: Ctx, x: number, y: number, r: number) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = '#8a6a1a'; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = INK; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, r - 3, 0, Math.PI * 2); ctx.fillStyle = '#e0b43c'; ctx.fill(); ctx.lineWidth = 0.8; ctx.strokeStyle = '#8a6a1a'; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.22, 0, Math.PI * 2); ctx.fill();
  plainText(ctx, '$', x, y + 0.5, r * 1.1, INK);
}
function skull(ctx: Ctx, x: number, y: number, r: number, color: string, dark: string) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y - r * 0.15, r * 0.8, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(x - r * 0.5, y + r * 0.1, r, r * 0.55);
  ctx.fillStyle = dark;
  ctx.beginPath(); ctx.arc(x - r * 0.32, y - r * 0.2, r * 0.22, 0, Math.PI * 2); ctx.arc(x + r * 0.32, y - r * 0.2, r * 0.22, 0, Math.PI * 2); ctx.fill();
  for (const dx of [-0.25, 0, 0.25]) ctx.fillRect(x + dx * r - 0.5, y + r * 0.3, 1, r * 0.3);
}
function shieldPath(ctx: Ctx, x: number, y: number, w: number, h: number) {
  ctx.beginPath(); ctx.moveTo(x - w / 2, y - h / 2); ctx.lineTo(x + w / 2, y - h / 2); ctx.lineTo(x + w / 2, y + h * 0.1);
  ctx.quadraticCurveTo(x + w / 2, y + h * 0.4, x, y + h / 2); ctx.quadraticCurveTo(x - w / 2, y + h * 0.4, x - w / 2, y + h * 0.1); ctx.closePath();
}

// --- S1 carved stone ---------------------------------------------------------
function stoneFill(ctx: Ctx, x: number, y: number, w: number, h: number, base = '#6f6c66', seed = 1) {
  ctx.fillStyle = base; ctx.fillRect(x, y, w, h);
  for (let i = 0; i < w * h / 18; i++) {
    const px = x + hash(i, seed, 1) * w, py = y + hash(i, seed, 2) * h, v = hash(i, seed, 3);
    ctx.fillStyle = v > 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.12)'; ctx.fillRect(px, py, 1.5 + v * 2, 1 + v);
  }
}
function stoneBevel(ctx: Ctx, x: number, y: number, w: number, h: number, b = 3) {
  ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(x, y, w, b); ctx.fillRect(x, y, b, h);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x, y + h - b, w, b); ctx.fillRect(x + w - b, y, b, h);
  ctx.lineWidth = 1; ctx.strokeStyle = '#2a2824'; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}
function stoneGroove(ctx: Ctx, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = '#2e2c29'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(x, y, w, 2); ctx.fillRect(x, y, 2, h);
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(x, y + h - 1, w, 1); ctx.fillRect(x + w - 1, y, 1, h);
}
const S1: Style = {
  lockColor: '#d9d2c3', slotIconHalo: 'rgba(20,18,16,0.9)', slotIconInk: GOLD_HI,
  text(ctx, s, x, y, size, kind, align = 'center') {
    if (kind === 'title') { font(ctx, size, 700, 'Cinzel Decorative'); ctx.textAlign = align; ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillText(s, x, y + 1.5); ctx.fillStyle = '#1f1d1a'; ctx.fillText(s, x, y); ctx.fillStyle = GOLD; ctx.fillText(s, x + 0.6, y - 0.6); return; }
    if (kind === 'onButton') { plainText(ctx, s, x, y, size, GOLD_HI, align); return; }
    if (kind === 'value') { plainText(ctx, s, x, y, size, GOLD_HI, align); return; }
    if (kind === 'muted') { plainText(ctx, s, x, y, size, '#bdb6a8', align, 'Cinzel', 400); return; }
    haloText(ctx, s, x, y, size, CREAM, 'rgba(20,18,16,0.9)', align);
  },
  panel(ctx, x, y, w, h) { ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(x + 4, y + 6, w, h); stoneFill(ctx, x, y, w, h, '#6f6c66', 7); stoneBevel(ctx, x, y, w, h, 4); ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.strokeRect(x + 9.5, y + 9.5, w - 19, h - 19); ctx.strokeStyle = 'rgba(255,255,255,0.15)'; ctx.strokeRect(x + 10.5, y + 10.5, w - 19, h - 19); },
  button(ctx, cx, cy, w, h, label, state) {
    const x = cx - w / 2, y = cy - h / 2;
    stoneFill(ctx, x, y, w, h, state === 'hover' ? '#817d75' : state === 'disabled' ? '#5a5853' : '#6f6c66', 11 + w);
    stoneBevel(ctx, x, y, w, h, 2.5);
    if (state === 'primary') { ctx.lineWidth = 1.2; ctx.strokeStyle = GOLD; ctx.strokeRect(x + 4.5, y + 4.5, w - 9, h - 9); }
    font(ctx, 13, 700); ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillText(label, cx, cy + 1.2); ctx.fillStyle = state === 'disabled' ? '#3a3835' : '#1f1d1a'; ctx.fillText(label, cx, cy); if (state !== 'disabled') { ctx.fillStyle = state === 'primary' ? GOLD_HI : '#e8e0cc'; ctx.fillText(label, cx + 0.5, cy - 0.5); }
  },
  bar(ctx, x, y, w, h, pct, fill) { stoneFill(ctx, x - 4, y - 4, w + 8, h + 8, '#6f6c66', 3); stoneBevel(ctx, x - 4, y - 4, w + 8, h + 8, 2); stoneGroove(ctx, x, y, w, h); if (pct > 0) { ctx.fillStyle = fill; ctx.fillRect(x + 1, y + 1, (w - 2) * pct, h - 2); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(x + 1, y + 1, (w - 2) * pct, 2); } },
  node(ctx, x, y, label, kind) {
    const cur = kind === 'current' || kind === 'bossCurrent', done = kind === 'done';
    ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fillStyle = '#5c5953'; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = '#2a2824'; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 6.5, 0, Math.PI * 2); ctx.fillStyle = cur ? GOLD_HI : done ? GOLD : '#3a3835'; ctx.fill();
    if (kind === 'boss' || kind === 'bossCurrent') skull(ctx, x, y, 4.5, cur ? INK : '#d9d2c3', cur ? GOLD_HI : '#3a3835'); else plainText(ctx, label, x, y + 0.5, 8.5, cur || done ? INK : '#d9d2c3');
  },
  slot(ctx, x, y, size, sel) { stoneFill(ctx, x - 4, y - 4, size + 8, size + 8, '#6f6c66', 5 + x); stoneBevel(ctx, x - 4, y - 4, size + 8, size + 8, 2.5); stoneGroove(ctx, x, y, size, size); ctx.fillStyle = '#44413c'; ctx.fillRect(x + 2, y + 2, size - 4, size - 4); if (sel) { ctx.lineWidth = 1.6; ctx.strokeStyle = GOLD_HI; ctx.strokeRect(x + 1.5, y + 1.5, size - 3, size - 3); } },
  badge(ctx, x, y, w, h, label) { ctx.fillStyle = GOLD; ctx.fillRect(x, y, w, h); ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillRect(x, y, w, 1.5); ctx.lineWidth = 0.7; ctx.strokeStyle = INK; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); plainText(ctx, label, x + w / 2, y + h / 2 + 0.5, 7.5, INK); },
  tab(ctx, x, y, w, h, label) { stoneFill(ctx, x, y, w, h, '#6f6c66', 9 + x); stoneBevel(ctx, x, y, w, h, 2.5); font(ctx, 10, 700); ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillText(label, x + w / 2, y + h / 2 + 1.2); ctx.fillStyle = '#1f1d1a'; ctx.fillText(label, x + w / 2, y + h / 2); ctx.fillStyle = GOLD_HI; ctx.fillText(label, x + w / 2 + 0.5, y + h / 2 - 0.5); },
  gold(ctx, rightX, cy, amount) { stoneFill(ctx, rightX - 98, cy - 12, 84, 24, '#6f6c66', 13); stoneBevel(ctx, rightX - 98, cy - 12, 84, 24, 2.5); this.text(ctx, String(amount), rightX - 22, cy + 0.5, 14, 'value', 'right'); coinDisc(ctx, rightX, cy, 12); },
};

// --- S2 illuminated manuscript --------------------------------------------------
const VELLUM = '#f1e4c4', RED = '#a8321f', BLUE = '#2f4f8f';
function vellum(ctx: Ctx, x: number, y: number, w: number, h: number, seed = 1) {
  ctx.fillStyle = VELLUM; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(150,110,60,0.07)';
  for (let i = 0; i < 30; i++) { ctx.beginPath(); ctx.ellipse(x + hash(i, seed, 1) * w, y + hash(i, seed, 2) * h, 8 + hash(i, seed, 3) * 16, 4 + hash(i, seed, 4) * 6, i, 0, Math.PI * 2); ctx.fill(); }
}
function rules(ctx: Ctx, x: number, y: number, w: number, h: number, inset: number, outer: string, inner: string) {
  ctx.lineWidth = 1.6; ctx.strokeStyle = outer; ctx.strokeRect(x + inset, y + inset, w - inset * 2, h - inset * 2);
  ctx.lineWidth = 0.8; ctx.strokeStyle = inner; ctx.strokeRect(x + inset + 3.5, y + inset + 3.5, w - inset * 2 - 7, h - inset * 2 - 7);
}
function leafCorner(ctx: Ctx, x: number, y: number, s: number) {
  ctx.fillStyle = GOLD; ctx.fillRect(x - s / 2, y - s / 2, s, s); ctx.lineWidth = 0.8; ctx.strokeStyle = RED; ctx.strokeRect(x - s / 2 + 0.5, y - s / 2 + 0.5, s - 1, s - 1);
  ctx.fillStyle = BLUE; ctx.beginPath(); ctx.arc(x, y, s * 0.22, 0, Math.PI * 2); ctx.fill();
}
const S2: Style = {
  lockColor: VELLUM, slotIconHalo: 'rgba(255,245,220,0.9)', slotIconInk: RED,
  text(ctx, s, x, y, size, kind, align = 'center') {
    if (kind === 'title') { plainText(ctx, s, x, y, size, RED, align, 'Cinzel Decorative'); return; }
    if (kind === 'onButton') { plainText(ctx, s, x, y, size, INK, align); return; }
    if (kind === 'value') { plainText(ctx, s, x, y, size, INK, align); return; }
    if (kind === 'muted') { plainText(ctx, s, x, y, size, 'rgba(43,29,18,0.6)', align, 'Cinzel', 400); return; }
    haloText(ctx, s, x, y, size, INK, 'rgba(241,228,196,0.95)', align);
  },
  panel(ctx, x, y, w, h) { ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(x + 4, y + 6, w, h); vellum(ctx, x, y, w, h, 7); ctx.lineWidth = 1; ctx.strokeStyle = INK; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); rules(ctx, x, y, w, h, 8, RED, BLUE); for (const [cx, cy] of [[x + 8, y + 8], [x + w - 8, y + 8], [x + 8, y + h - 8], [x + w - 8, y + h - 8]]) leafCorner(ctx, cx, cy, 12); },
  button(ctx, cx, cy, w, h, label, state) {
    const x = cx - w / 2, y = cy - h / 2;
    if (state === 'primary') { ctx.fillStyle = RED; ctx.fillRect(x, y, w, h); ctx.lineWidth = 1; ctx.strokeStyle = INK; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); ctx.lineWidth = 0.8; ctx.strokeStyle = GOLD; ctx.strokeRect(x + 3.5, y + 3.5, w - 7, h - 7); plainText(ctx, label, cx, cy + 0.5, 13, GOLD_HI); return; }
    vellum(ctx, x, y, w, h, 3 + w); ctx.lineWidth = 1; ctx.strokeStyle = INK; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    ctx.lineWidth = 1.4; ctx.strokeStyle = state === 'hover' ? BLUE : state === 'disabled' ? 'rgba(43,29,18,0.3)' : RED; ctx.strokeRect(x + 3.5, y + 3.5, w - 7, h - 7);
    plainText(ctx, label, cx, cy + 0.5, 13, state === 'disabled' ? 'rgba(43,29,18,0.4)' : INK);
    for (const sx of [-1, 1]) { ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(cx + sx * (w / 2 - 12), cy, 2.5, 0, Math.PI * 2); ctx.fill(); }
  },
  bar(ctx, x, y, w, h, pct, fill) { vellum(ctx, x - 2, y - 2, w + 4, h + 4, 5); if (pct > 0) { ctx.fillStyle = fill; ctx.fillRect(x, y, w * pct, h); } ctx.lineWidth = 1; ctx.strokeStyle = INK; ctx.strokeRect(x - 1.5, y - 1.5, w + 3, h + 3); ctx.lineWidth = 0.6; ctx.strokeStyle = RED; ctx.strokeRect(x - 0.5, y - 0.5, w + 1, h + 1); },
  node(ctx, x, y, label, kind) {
    const cur = kind === 'current' || kind === 'bossCurrent', done = kind === 'done', boss = kind === 'boss' || kind === 'bossCurrent';
    ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fillStyle = cur ? RED : done ? GOLD : VELLUM; ctx.fill(); ctx.lineWidth = 1.1; ctx.strokeStyle = INK; ctx.stroke();
    if (!cur && !done) { ctx.beginPath(); ctx.arc(x, y, 6.5, 0, Math.PI * 2); ctx.lineWidth = 0.6; ctx.strokeStyle = BLUE; ctx.stroke(); }
    if (boss) skull(ctx, x, y, 5, cur ? VELLUM : INK, cur ? RED : done ? GOLD : VELLUM); else plainText(ctx, label, x, y + 0.5, 9, cur ? VELLUM : INK);
  },
  slot(ctx, x, y, size, sel, locked) { vellum(ctx, x - 3, y - 3, size + 6, size + 6, 9 + x); if (locked) { ctx.fillStyle = 'rgba(43,29,18,0.18)'; ctx.fillRect(x - 3, y - 3, size + 6, size + 6); } ctx.lineWidth = 1; ctx.strokeStyle = INK; ctx.strokeRect(x - 2.5, y - 2.5, size + 5, size + 5); ctx.lineWidth = 1.3; ctx.strokeStyle = sel ? BLUE : RED; ctx.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1); for (const [cx, cy] of [[x - 1, y - 1], [x + size + 1, y - 1], [x - 1, y + size + 1], [x + size + 1, y + size + 1]]) leafCorner(ctx, cx, cy, 6); },
  badge(ctx, x, y, w, h, label) { ctx.fillStyle = GOLD; ctx.fillRect(x, y, w, h); ctx.lineWidth = 0.7; ctx.strokeStyle = RED; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); plainText(ctx, label, x + w / 2, y + h / 2 + 0.5, 7.5, INK); },
  tab(ctx, x, y, w, h, label) { vellum(ctx, x, y, w, h, 15 + x); ctx.lineWidth = 1; ctx.strokeStyle = INK; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); ctx.lineWidth = 1.2; ctx.strokeStyle = RED; ctx.strokeRect(x + 3.5, y + 3.5, w - 7, h - 7); plainText(ctx, label, x + w / 2, y + h / 2 + 0.5, 10, INK); },
  gold(ctx, rightX, cy, amount) { vellum(ctx, rightX - 98, cy - 12, 84, 24, 17); ctx.lineWidth = 1; ctx.strokeStyle = INK; ctx.strokeRect(rightX - 97.5, cy - 11.5, 83, 23); ctx.lineWidth = 1.2; ctx.strokeStyle = RED; ctx.strokeRect(rightX - 94.5, cy - 8.5, 77, 17); this.text(ctx, String(amount), rightX - 22, cy + 0.5, 14, 'value', 'right'); coinDisc(ctx, rightX, cy, 12); },
};

// --- S3 heraldic cloth ---------------------------------------------------------
const CLOTH_RED = '#7a1f1f', CLOTH_GREEN = '#2f5f33', CLOTH_BLUE = '#2b437a';
function cloth(ctx: Ctx, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color; ctx.fillRect(x, y, w, h);
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.strokeStyle = 'rgba(0,0,0,0.16)'; ctx.lineWidth = 0.6;
  for (let d = -h; d < w; d += 3) { ctx.beginPath(); ctx.moveTo(x + d, y); ctx.lineTo(x + d + h, y + h); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(255,255,255,0.07)';
  for (let d = 0; d < w + h; d += 3) { ctx.beginPath(); ctx.moveTo(x + d, y); ctx.lineTo(x + d - h, y + h); ctx.stroke(); }
  ctx.restore();
}
function braid(ctx: Ctx, x: number, y: number, w: number, h: number, inset: number) {
  ctx.lineWidth = 2.2; ctx.strokeStyle = GOLD; ctx.strokeRect(x + inset, y + inset, w - inset * 2, h - inset * 2);
  ctx.setLineDash([2, 2]); ctx.lineWidth = 0.9; ctx.strokeStyle = '#7a5a14'; ctx.strokeRect(x + inset, y + inset, w - inset * 2, h - inset * 2); ctx.setLineDash([]);
}
function fringe(ctx: Ctx, x: number, y: number, w: number, len: number) {
  for (let fx = x + 1; fx < x + w; fx += 3) { ctx.strokeStyle = (fx / 3) % 2 ? GOLD : '#a8842e'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(fx, y); ctx.lineTo(fx + (hash(fx, 1) - 0.5) * 2, y + len); ctx.stroke(); }
}
function tassel(ctx: Ctx, x: number, y: number) { ctx.strokeStyle = '#7a5a14'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 6); ctx.stroke(); ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(x, y + 7, 2.5, 0, Math.PI * 2); ctx.fill(); fringe(ctx, x - 4, y + 9, 8, 7); }
const S3: Style = {
  lockColor: CREAM, slotIconHalo: 'rgba(30,10,8,0.9)', slotIconInk: GOLD_HI,
  text(ctx, s, x, y, size, kind, align = 'center') {
    if (kind === 'title') { haloText(ctx, s, x, y, size, GOLD_HI, 'rgba(40,10,8,0.9)', align, 'Cinzel Decorative'); return; }
    if (kind === 'onButton') { haloText(ctx, s, x, y, size, CREAM, 'rgba(20,10,8,0.8)', align); return; }
    if (kind === 'value') { plainText(ctx, s, x, y, size, GOLD_HI, align); return; }
    if (kind === 'muted') { plainText(ctx, s, x, y, size, '#d9c6a0', align, 'Cinzel', 400); return; }
    haloText(ctx, s, x, y, size, CREAM, 'rgba(30,10,8,0.9)', align);
  },
  panel(ctx, x, y, w, h) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(x + 4, y + 8, w, h);
    cloth(ctx, x, y, w, h, CLOTH_RED); braid(ctx, x, y, w, h, 7); fringe(ctx, x + 4, y + h, w - 8, 10);
    ctx.fillStyle = '#3a2414'; ctx.fillRect(x - 10, y - 6, w + 20, 7); ctx.fillStyle = '#6b4526'; ctx.fillRect(x - 10, y - 5, w + 20, 3);
    for (const ex of [x - 10, x + w + 10]) { ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(ex, y - 2.5, 5, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 0.8; ctx.strokeStyle = INK; ctx.stroke(); }
    tassel(ctx, x + 10, y + h); tassel(ctx, x + w - 10, y + h);
  },
  button(ctx, cx, cy, w, h, label, state) {
    const x = cx - w / 2, y = cy - h / 2, color = state === 'primary' ? CLOTH_GREEN : state === 'hover' ? CLOTH_BLUE : state === 'disabled' ? '#4a4440' : '#5a2a2a';
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x + 2, y + 3, w, h);
    const shape = () => { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w / 2 + 10, y + h); ctx.lineTo(x + w / 2, y + h + 6); ctx.lineTo(x + w / 2 - 10, y + h); ctx.lineTo(x, y + h); ctx.closePath(); };
    shape(); ctx.save(); ctx.clip(); cloth(ctx, x, y, w, h + 6, color); ctx.restore();
    shape(); ctx.lineWidth = 1.8; ctx.strokeStyle = GOLD; ctx.stroke();
    plainText(ctx, label, cx, cy + 0.5, 13, state === 'disabled' ? '#9a8f84' : CREAM);
  },
  bar(ctx, x, y, w, h, pct, fill) { cloth(ctx, x - 3, y - 3, w + 6, h + 6, '#2a1a14'); if (pct > 0) { cloth(ctx, x, y, w * pct, h, fill); } ctx.lineWidth = 1.6; ctx.strokeStyle = GOLD; ctx.strokeRect(x - 2, y - 2, w + 4, h + 4); ctx.lineWidth = 0.6; ctx.strokeStyle = INK; ctx.strokeRect(x - 3.5, y - 3.5, w + 7, h + 7); },
  node(ctx, x, y, label, kind) {
    const cur = kind === 'current' || kind === 'bossCurrent', done = kind === 'done', boss = kind === 'boss' || kind === 'bossCurrent';
    shieldPath(ctx, x, y + 1, 16, 19); ctx.fillStyle = cur ? GOLD_HI : done ? CLOTH_GREEN : boss ? '#2a1a14' : CLOTH_RED; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = cur ? INK : GOLD; ctx.stroke();
    if (boss) skull(ctx, x, y, 4.8, cur ? INK : CREAM, cur ? GOLD_HI : '#2a1a14'); else plainText(ctx, label, x, y + 1, 9, cur ? INK : CREAM);
  },
  slot(ctx, x, y, size, sel) {
    ctx.strokeStyle = '#b89457'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + size / 2, y - 14); ctx.lineTo(x + size / 2, y); ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.save(); ctx.translate(2, 3); shieldPath(ctx, x + size / 2, y + size / 2, size + 2, size + 10); ctx.fill(); ctx.restore();
    shieldPath(ctx, x + size / 2, y + size / 2, size + 2, size + 10); ctx.save(); ctx.clip(); cloth(ctx, x - 2, y - 6, size + 4, size + 12, CLOTH_RED); ctx.restore();
    shieldPath(ctx, x + size / 2, y + size / 2, size + 2, size + 10); ctx.lineWidth = sel ? 2.4 : 1.6; ctx.strokeStyle = sel ? GOLD_HI : GOLD; ctx.stroke();
  },
  badge(ctx, x, y, w, h, label) { ctx.fillStyle = GOLD; ctx.fillRect(x, y, w, h); ctx.lineWidth = 0.7; ctx.strokeStyle = INK; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); plainText(ctx, label, x + w / 2, y + h / 2 + 0.5, 7.5, INK); },
  tab(ctx, x, y, w, h, label) { const shape = () => { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w - 8, y); ctx.lineTo(x + w, y + h / 2); ctx.lineTo(x + w - 8, y + h); ctx.lineTo(x, y + h); ctx.closePath(); }; shape(); ctx.save(); ctx.clip(); cloth(ctx, x, y, w, h, CLOTH_BLUE); ctx.restore(); shape(); ctx.lineWidth = 1.6; ctx.strokeStyle = GOLD; ctx.stroke(); plainText(ctx, label, x + w / 2 - 3, y + h / 2 + 0.5, 10, CREAM); },
  gold(ctx, rightX, cy, amount) { cloth(ctx, rightX - 98, cy - 12, 84, 24, CLOTH_RED); braid(ctx, rightX - 98, cy - 12, 84, 24, 2); this.text(ctx, String(amount), rightX - 22, cy + 0.5, 14, 'value', 'right'); coinDisc(ctx, rightX, cy, 12); },
};

// --- S4 leaded glass -----------------------------------------------------------
const GLASS_BLUE = 'rgba(28,46,92,0.88)', LEAD = '#141414';
const JEWELS = ['#9b1c2a', '#1f6a3a', '#c98a1e', '#3a4fa8'];
function glass(ctx: Ctx, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color; ctx.fillRect(x, y, w, h);
  const g = ctx.createLinearGradient(x, y, x + w * 0.4, y + h); g.addColorStop(0, 'rgba(255,255,255,0.22)'); g.addColorStop(0.35, 'rgba(255,255,255,0.04)'); g.addColorStop(1, 'rgba(0,0,0,0.18)');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
}
function lead(ctx: Ctx, x: number, y: number, w: number, h: number, t = 2.4) { ctx.lineWidth = t; ctx.strokeStyle = LEAD; ctx.strokeRect(x, y, w, h); ctx.lineWidth = 0.6; ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.strokeRect(x - t / 2 + 0.3, y - t / 2 + 0.3, w + t - 0.6, h + t - 0.6); }
const S4: Style = {
  lockColor: '#e8e0cc', slotIconHalo: 'rgba(8,10,20,0.9)', slotIconInk: '#f3d27a',
  text(ctx, s, x, y, size, kind, align = 'center') {
    if (kind === 'title') { font(ctx, size, 700, 'Cinzel Decorative'); ctx.textAlign = align; ctx.shadowColor = 'rgba(255,210,90,0.7)'; ctx.shadowBlur = 8; ctx.fillStyle = '#f3d27a'; ctx.fillText(s, x, y); ctx.shadowBlur = 0; ctx.shadowColor = 'transparent'; return; }
    if (kind === 'onButton') { haloText(ctx, s, x, y, size, '#fff4d6', 'rgba(8,10,20,0.75)', align); return; }
    if (kind === 'value') { plainText(ctx, s, x, y, size, '#f3d27a', align); return; }
    if (kind === 'muted') { plainText(ctx, s, x, y, size, '#b9c4e0', align, 'Cinzel', 400); return; }
    haloText(ctx, s, x, y, size, '#fff4d6', 'rgba(8,10,20,0.9)', align);
  },
  panel(ctx, x, y, w, h) {
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(x + 4, y + 6, w, h);
    glass(ctx, x, y, w, h, GLASS_BLUE);
    const c = 16;
    JEWELS.forEach((j, i) => { const jx = i % 2 ? x + w - c : x, jy = i < 2 ? y : y + h - c; glass(ctx, jx, jy, c, c, j); lead(ctx, jx, jy, c, c, 2); });
    ctx.lineWidth = 1.6; ctx.strokeStyle = LEAD; ctx.beginPath(); ctx.moveTo(x + c, y + c); ctx.lineTo(x + w - c, y + c); ctx.lineTo(x + w - c, y + h - c); ctx.lineTo(x + c, y + h - c); ctx.closePath(); ctx.stroke();
    lead(ctx, x, y, w, h, 3);
  },
  button(ctx, cx, cy, w, h, label, state) {
    const x = cx - w / 2, y = cy - h / 2, color = state === 'primary' ? 'rgba(31,106,58,0.9)' : state === 'hover' ? 'rgba(58,79,168,0.9)' : state === 'disabled' ? 'rgba(60,62,70,0.8)' : 'rgba(155,28,42,0.85)';
    ctx.beginPath(); ctx.moveTo(x + 10, y); ctx.lineTo(x + w - 10, y); ctx.lineTo(x + w, cy); ctx.lineTo(x + w - 10, y + h); ctx.lineTo(x + 10, y + h); ctx.lineTo(x, cy); ctx.closePath();
    ctx.save(); ctx.clip(); glass(ctx, x, y, w, h, color); ctx.restore();
    ctx.lineWidth = 2.4; ctx.strokeStyle = LEAD; ctx.stroke();
    plainText(ctx, label, cx, cy + 0.5, 13, state === 'disabled' ? '#9aa0ae' : '#fff4d6');
  },
  bar(ctx, x, y, w, h, pct, fill) { glass(ctx, x, y, w, h, 'rgba(20,24,40,0.85)'); if (pct > 0) glass(ctx, x, y, w * pct, h, fill); ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillRect(x + 2, y + 1.5, w - 4, 1.5); lead(ctx, x, y, w, h, 2.4); },
  node(ctx, x, y, label, kind) {
    const cur = kind === 'current' || kind === 'bossCurrent', done = kind === 'done', boss = kind === 'boss' || kind === 'bossCurrent';
    ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fillStyle = cur ? '#c98a1e' : done ? '#1f6a3a' : boss ? '#9b1c2a' : 'rgba(28,46,92,0.9)'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = LEAD; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.beginPath(); ctx.arc(x - 3, y - 3, 2.5, 0, Math.PI * 2); ctx.fill();
    if (boss) skull(ctx, x, y, 4.8, '#fff4d6', cur ? '#c98a1e' : '#9b1c2a'); else plainText(ctx, label, x, y + 0.5, 9, '#fff4d6');
  },
  slot(ctx, x, y, size, sel) { glass(ctx, x, y, size, size, 'rgba(20,24,40,0.85)'); lead(ctx, x, y, size, size, 2.4); if (sel) { ctx.lineWidth = 1.6; ctx.strokeStyle = '#f3d27a'; ctx.strokeRect(x + 2.5, y + 2.5, size - 5, size - 5); } },
  badge(ctx, x, y, w, h, label) { glass(ctx, x, y, w, h, '#c98a1e'); lead(ctx, x, y, w, h, 1.6); plainText(ctx, label, x + w / 2, y + h / 2 + 0.5, 7.5, '#1a1200'); },
  tab(ctx, x, y, w, h, label) { glass(ctx, x, y, w, h, GLASS_BLUE); lead(ctx, x, y, w, h, 2.4); plainText(ctx, label, x + w / 2, y + h / 2 + 0.5, 10, '#fff4d6'); },
  gold(ctx, rightX, cy, amount) { glass(ctx, rightX - 98, cy - 12, 84, 24, GLASS_BLUE); lead(ctx, rightX - 98, cy - 12, 84, 24, 2.4); this.text(ctx, String(amount), rightX - 22, cy + 0.5, 14, 'value', 'right'); coinDisc(ctx, rightX, cy, 12); },
};

export const STYLE_IMPL: Record<StyleId, Style> = { S1, S2, S3, S4 };

// --- shared layouts ------------------------------------------------------------
export type HudState = { name: string; hp: number; money: number; wave: number; nodes: number; waveProgress: number };
const SLOTS = [
  { key: '1', name: 'ARROW', cost: '$60', sprite: 'arrow' },
  { key: '2', name: 'CANNON', cost: '$60', sprite: 'cannon', locked: true },
  { key: '3', name: 'MAGE', cost: '$80', sprite: null, locked: true },
  { key: '4', name: 'WALL', cost: '$3', sprite: 'wall' },
  { key: 'SPC', name: 'SPEED', cost: '', sprite: 'speed' },
];
const hpColor = (pct: number) => (pct > 0.5 ? '#5cb85c' : pct > 0.25 ? '#d9a84a' : '#c9443a');
function padlock(ctx: Ctx, x: number, y: number, c: string) {
  ctx.fillStyle = c; ctx.fillRect(x - 6, y - 1, 12, 9);
  ctx.lineWidth = 2.2; ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(x, y - 2, 4.2, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x, y + 3, 1.6, 0, Math.PI * 2); ctx.fill();
}

export function drawHud(ctx: Ctx, W: number, H: number, st: HudState, sp: Sprites, S: Style) {
  const T = 20;
  S.text(ctx, st.name, 12, T, 13, 'label', 'left');
  S.bar(ctx, 15, T + 18, 176, 9, st.hp, hpColor(st.hp));

  const spacing = 36, startX = W / 2 - ((st.nodes - 1) * spacing) / 2;
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(10,8,6,0.8)'; ctx.beginPath(); ctx.moveTo(startX, T); ctx.lineTo(startX + (st.nodes - 1) * spacing, T); ctx.stroke();
  for (let i = 0; i < st.nodes; i++) {
    const boss = i === st.nodes - 1, cur = i === st.wave - 1, done = i < st.wave - 1;
    S.node(ctx, startX + i * spacing, T, String(i + 1), boss ? (cur ? 'bossCurrent' : 'boss') : cur ? 'current' : done ? 'done' : 'future');
  }
  S.text(ctx, `WAVE ${st.wave}`, W / 2, T + 24, 12, 'label');
  S.bar(ctx, W / 2 - 210, T + 38, 420, 9, st.waveProgress, '#4f7fb0');

  S.gold(ctx, W - 24, T + 14, st.money);
  S.tab(ctx, W - 24 - 14 - 84 - 8 - 96, T + 2, 96, 24, 'UPGRADES');
  S.tab(ctx, 12, H - 57, 82, 26, 'MENU (M)');

  const size = 48, gap = 10, y0 = H - size - 32, x0 = W / 2 - (5 * size + 4 * gap) / 2;
  SLOTS.forEach((slot, i) => {
    const x = x0 + i * (size + gap), cx = x + size / 2, cy = y0 + size / 2;
    S.slot(ctx, x, y0, size, i === 0, !!slot.locked);
    if (slot.sprite === 'speed') haloText(ctx, '›', cx, cy - 1, 26, S.slotIconInk, S.slotIconHalo);
    else if (slot.sprite) {
      const img = (sp as any)[slot.sprite], s = 44 / Math.max(img.width, img.height) * (slot.sprite === 'wall' ? 0.78 : 1.08);
      ctx.imageSmoothingEnabled = true; ctx.drawImage(img, cx - img.width * s / 2, cy - img.height * s / 2 + (slot.sprite === 'wall' ? 0 : 2), img.width * s, img.height * s);
    }
    if (slot.locked) { ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(x + 1, y0 + 1, size - 2, size - 2); padlock(ctx, cx, cy - 1, S.lockColor); }
    S.badge(ctx, x + 2, y0 + 2, slot.key.length > 2 ? 22 : 13, 11, slot.key);
    S.text(ctx, slot.name, cx, y0 + size + 10, 8, 'label');
    if (slot.cost) S.text(ctx, slot.cost, cx, y0 + size + 20, 8, 'value');
  });
}

export function drawPause(ctx: Ctx, W: number, H: number, S: Style) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, W, H);
  const w = 360, h = 282, x = W / 2 - w / 2, y = H / 2 - h / 2;
  S.panel(ctx, x, y, w, h);
  S.text(ctx, 'PAUSED', W / 2, y + 44, 26, 'title');
  S.button(ctx, W / 2, y + 105, 190, 40, 'RESUME', 'primary');
  S.button(ctx, W / 2, y + 158, 190, 40, 'CONTROLS', 'idle');
  S.button(ctx, W / 2, y + 211, 190, 40, 'RETURN TO MAP', 'hover');
  S.text(ctx, 'hover shown on the last button', W / 2, y + h - 22, 8, 'muted');
}

export function drawButtons(ctx: Ctx, x: number, y: number, S: Style) {
  (['idle', 'hover', 'primary', 'disabled'] as ButtonState[]).forEach((state, i) => S.button(ctx, x + 70 + i * 150, y, 130, 36, state.toUpperCase(), state));
}

export { glass as glassFill, lead as leadStroke, haloText, plainText, coinDisc, skull, S4 as GLASS_BASE, S1 as STONE_BASE, stoneFill, stoneBevel, stoneGroove, JEWELS, GLASS_BLUE, LEAD, SLOTS, hpColor, padlock, font };
