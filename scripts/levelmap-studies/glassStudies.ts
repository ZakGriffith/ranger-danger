// Three ways to push the leaded-glass HUD toward the pause panel that sold the
// material: jewelled panes, coloured lozenges, or one leaded window band. Each
// swaps parts into the shared HUD layout from styleStudies.
import type { Sprites } from './hudStudies';
import { type Style, type HudState, glassFill, leadStroke, haloText, plainText, coinDisc, skull, GLASS_BASE, JEWELS, GLASS_BLUE, LEAD, drawHud } from './styleStudies';

type Ctx = any;
export type GlassId = 'G1' | 'G2' | 'G3';
export const GLASS_VARIANTS: Record<GlassId, { title: string; note: string }> = {
  G1: { title: 'Jewelled Panes', note: 'Every pane gets the pause panel treatment: a strong diagonal sheen, an inner lead rule, jewel corners, capsule vials and faceted gems.' },
  G2: { title: 'Lozenges', note: 'The pointed glass lozenge from the pause buttons becomes the HUD shape: tabs coloured by role, lozenge vials, hexagonal gems, cut-corner slots.' },
  G3: { title: 'Leaded Window', note: 'One leaded band across the top holds the whole strip as three panes, and the hotbar sits in a leaded tray; the world shows through least.' },
};

const SMOKE = 'rgba(20,24,40,0.85)', AMBER = '#c98a1e', GOLD = '#f3d27a', CREAM = '#fff4d6';
const RUBY = 'rgba(155,28,42,0.88)', EMERALD = 'rgba(31,106,58,0.9)';

function streak(ctx: Ctx, x: number, y: number, w: number, h: number, a = 0.16) {
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  const g = ctx.createLinearGradient(x, y, x + w * 0.55, y + h * 1.6);
  g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(0.28, `rgba(255,255,255,${a})`); g.addColorStop(0.3, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h); ctx.restore();
}
function jewels(ctx: Ctx, x: number, y: number, w: number, h: number, c = 5) {
  JEWELS.forEach((j, i) => { const jx = i % 2 ? x + w - c : x, jy = i < 2 ? y : y + h - c; ctx.fillStyle = j; ctx.fillRect(jx, jy, c, c); ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillRect(jx + 1, jy + 1, c * 0.4, c * 0.4); ctx.lineWidth = 1; ctx.strokeStyle = LEAD; ctx.strokeRect(jx, jy, c, c); });
}
function innerRule(ctx: Ctx, x: number, y: number, w: number, h: number, inset: number) { ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(20,20,20,0.9)'; ctx.strokeRect(x + inset, y + inset, w - inset * 2, h - inset * 2); }

function capsule(ctx: Ctx, x: number, y: number, w: number, h: number) { const r = h / 2; ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.arc(x + w - r, y + r, r, -Math.PI / 2, Math.PI / 2); ctx.lineTo(x + r, y + h); ctx.arc(x + r, y + r, r, Math.PI / 2, Math.PI * 1.5); ctx.closePath(); }
function lozenge(ctx: Ctx, x: number, y: number, w: number, h: number, cut = h / 2) { ctx.beginPath(); ctx.moveTo(x + cut, y); ctx.lineTo(x + w - cut, y); ctx.lineTo(x + w, y + h / 2); ctx.lineTo(x + w - cut, y + h); ctx.lineTo(x + cut, y + h); ctx.lineTo(x, y + h / 2); ctx.closePath(); }
function octagon(ctx: Ctx, x: number, y: number, w: number, h: number, cut: number) { ctx.beginPath(); ctx.moveTo(x + cut, y); ctx.lineTo(x + w - cut, y); ctx.lineTo(x + w, y + cut); ctx.lineTo(x + w, y + h - cut); ctx.lineTo(x + w - cut, y + h); ctx.lineTo(x + cut, y + h); ctx.lineTo(x, y + h - cut); ctx.lineTo(x, y + cut); ctx.closePath(); }
function hexagon(ctx: Ctx, cx: number, cy: number, r: number) { ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + i * Math.PI / 3; ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } ctx.closePath(); }

/** Fills a path (already built by `shape`) with glass, a top-edge highlight and a lead stroke. */
function shapedGlass(ctx: Ctx, shape: () => void, x: number, y: number, w: number, h: number, color: string, t = 2.4, sheen = 0.16) {
  shape(); ctx.save(); ctx.clip(); glassFill(ctx, x, y, w, h, color); streak(ctx, x, y, w, h, sheen);
  ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fillRect(x, y + 1, w, 1.4); ctx.restore();
  shape(); ctx.lineWidth = t; ctx.strokeStyle = LEAD; ctx.stroke();
  shape(); ctx.lineWidth = 0.6; ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.stroke();
}
function vial(ctx: Ctx, shape: (x: number, y: number, w: number, h: number) => void, x: number, y: number, w: number, h: number, pct: number, fill: string) {
  shape(x, y, w, h); ctx.save(); ctx.clip();
  glassFill(ctx, x, y, w, h, SMOKE);
  if (pct > 0) { glassFill(ctx, x, y, w * pct, h, fill); ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(x, y, w * pct, h * 0.45); }
  ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fillRect(x + 3, y + 1.2, w - 6, 1.3);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x, y + h - 2, w, 2);
  ctx.restore();
  shape(x, y, w, h); ctx.lineWidth = 2.4; ctx.strokeStyle = LEAD; ctx.stroke();
  shape(x, y, w, h); ctx.lineWidth = 0.6; ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.stroke();
}
function gem(ctx: Ctx, shape: () => void, cx: number, cy: number, r: number, color: string) {
  shape(); ctx.fillStyle = color; ctx.fill();
  ctx.save(); shape(); ctx.clip();
  const g = ctx.createRadialGradient(cx - r * 0.4, cy - r * 0.45, 1, cx, cy, r * 1.1); g.addColorStop(0, 'rgba(255,255,255,0.5)'); g.addColorStop(0.45, 'rgba(255,255,255,0.05)'); g.addColorStop(1, 'rgba(0,0,0,0.35)');
  ctx.fillStyle = g; ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.moveTo(cx - r * 0.75, cy - r * 0.15); ctx.lineTo(cx - r * 0.2, cy - r * 0.8); ctx.lineTo(cx - r * 0.05, cy - r * 0.55); ctx.lineTo(cx - r * 0.5, cy + r * 0.05); ctx.closePath(); ctx.fill();
  ctx.restore();
  shape(); ctx.lineWidth = 2; ctx.strokeStyle = LEAD; ctx.stroke();
}
const nodeColor = (kind: string) => (kind === 'current' || kind === 'bossCurrent') ? AMBER : kind === 'done' ? '#1f6a3a' : kind === 'boss' ? '#9b1c2a' : '#2d4a8f';
const nodeFace = (ctx: Ctx, x: number, y: number, label: string, kind: string) => {
  const boss = kind === 'boss' || kind === 'bossCurrent';
  if (boss) skull(ctx, x, y, 5, CREAM, kind === 'bossCurrent' ? AMBER : '#9b1c2a'); else haloText(ctx, label, x, y + 0.5, 9.5, CREAM, 'rgba(8,10,20,0.6)');
};

// --- G1 jewelled panes ---------------------------------------------------------
const G1: Style = {
  ...GLASS_BASE,
  tab(ctx, x, y, w, h, label) { shapedGlass(ctx, () => ctx.rect(x, y, w, h), x, y, w, h, GLASS_BLUE, 2.4, 0.2); innerRule(ctx, x, y, w, h, 3.5); jewels(ctx, x, y, w, h); plainText(ctx, label, x + w / 2, y + h / 2 + 0.5, 10, CREAM); },
  gold(ctx, rightX, cy, amount) { const x = rightX - 98, y = cy - 12, w = 84, h = 24; shapedGlass(ctx, () => ctx.rect(x, y, w, h), x, y, w, h, GLASS_BLUE, 2.4, 0.2); innerRule(ctx, x, y, w, h, 3.5); jewels(ctx, x, y, w, h); this.text(ctx, String(amount), rightX - 22, cy + 0.5, 14, 'value', 'right'); coinDisc(ctx, rightX, cy, 12); },
  bar(ctx, x, y, w, h, pct, fill) { vial(ctx, (a, b, c, d) => capsule(ctx, a, b, c, d), x, y - 1, w, h + 2, pct, fill); },
  node(ctx, x, y, label, kind) { gem(ctx, () => { ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); }, x, y, 10, nodeColor(kind)); nodeFace(ctx, x, y, label, kind); },
  slot(ctx, x, y, size, sel) {
    shapedGlass(ctx, () => ctx.rect(x, y, size, size), x, y, size, size, SMOKE, 2.4, 0.12); innerRule(ctx, x, y, size, size, 3.5);
    if (sel) { ctx.lineWidth = 1.8; ctx.strokeStyle = GOLD; ctx.strokeRect(x + 3.5, y + 3.5, size - 7, size - 7); JEWELS.forEach((_, i) => { const c = 6, jx = i % 2 ? x + size - c : x, jy = i < 2 ? y : y + size - c; ctx.fillStyle = AMBER; ctx.fillRect(jx, jy, c, c); ctx.lineWidth = 1; ctx.strokeStyle = LEAD; ctx.strokeRect(jx, jy, c, c); }); }
  },
  badge(ctx, x, y, w, h, label) { shapedGlass(ctx, () => ctx.rect(x, y, w, h), x, y, w, h, AMBER, 1.6, 0.25); plainText(ctx, label, x + w / 2, y + h / 2 + 0.5, 7.5, '#1a1200'); },
};

// --- G2 lozenges ----------------------------------------------------------------
const G2: Style = {
  ...GLASS_BASE,
  tab(ctx, x, y, w, h, label) { const color = label.startsWith('MENU') ? RUBY : EMERALD; shapedGlass(ctx, () => lozenge(ctx, x, y, w, h, 9), x, y, w, h, color, 2.4, 0.2); plainText(ctx, label, x + w / 2, y + h / 2 + 0.5, 10, CREAM); },
  gold(ctx, rightX, cy, amount) { const x = rightX - 104, y = cy - 12, w = 92, h = 24; shapedGlass(ctx, () => lozenge(ctx, x, y, w, h, 9), x, y, w, h, GLASS_BLUE, 2.4, 0.2); this.text(ctx, String(amount), rightX - 22, cy + 0.5, 14, 'value', 'right'); coinDisc(ctx, rightX, cy, 12); },
  bar(ctx, x, y, w, h, pct, fill) { vial(ctx, (a, b, c, d) => lozenge(ctx, a, b, c, d), x, y - 1, w, h + 2, pct, fill); },
  node(ctx, x, y, label, kind) { gem(ctx, () => hexagon(ctx, x, y, 11), x, y, 11, nodeColor(kind)); nodeFace(ctx, x, y, label, kind); },
  slot(ctx, x, y, size, sel) {
    shapedGlass(ctx, () => octagon(ctx, x, y, size, size, 7), x, y, size, size, SMOKE, 2.4, 0.12);
    if (sel) { octagon(ctx, x + 3.5, y + 3.5, size - 7, size - 7, 5); ctx.lineWidth = 1.8; ctx.strokeStyle = GOLD; ctx.stroke(); }
  },
  badge(ctx, x, y, w, h, label) { const ww = w + 8; shapedGlass(ctx, () => lozenge(ctx, x, y, ww, h, 5), x, y, ww, h, AMBER, 1.6, 0.25); plainText(ctx, label, x + ww / 2, y + h / 2 + 0.5, 7.5, '#1a1200'); },
};

// --- G3 leaded window -------------------------------------------------------------
function came(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, t = 2.4) { ctx.lineWidth = t; ctx.strokeStyle = LEAD; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.lineWidth = 0.6; ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.beginPath(); ctx.moveTo(x1 + t / 2, y1); ctx.lineTo(x2 + t / 2, y2); ctx.stroke(); }
function subPane(ctx: Ctx, x: number, y: number, w: number, h: number, color = 'rgba(58,79,168,0.55)') { glassFill(ctx, x, y, w, h, color); streak(ctx, x, y, w, h, 0.18); leadStroke(ctx, x, y, w, h, 2); }
const G3: Style = {
  ...GLASS_BASE,
  tab(ctx, x, y, w, h, label) { subPane(ctx, x, y, w, h); plainText(ctx, label, x + w / 2, y + h / 2 + 0.5, 10, CREAM); },
  gold(ctx, rightX, cy, amount) { subPane(ctx, rightX - 98, cy - 12, 84, 24); this.text(ctx, String(amount), rightX - 22, cy + 0.5, 14, 'value', 'right'); coinDisc(ctx, rightX, cy, 12); },
  bar(ctx, x, y, w, h, pct, fill) { vial(ctx, (a, b, c, d) => capsule(ctx, a, b, c, d), x, y - 1, w, h + 2, pct, fill); },
  node(ctx, x, y, label, kind) { gem(ctx, () => { ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); }, x, y, 10, nodeColor(kind)); nodeFace(ctx, x, y, label, kind); },
  slot(ctx, x, y, size, sel) { glassFill(ctx, x, y, size, size, 'rgba(14,16,28,0.9)'); streak(ctx, x, y, size, size, 0.12); leadStroke(ctx, x, y, size, size, 2.4); if (sel) { ctx.lineWidth = 1.8; ctx.strokeStyle = GOLD; ctx.strokeRect(x + 3.5, y + 3.5, size - 7, size - 7); } },
  badge(ctx, x, y, w, h, label) { glassFill(ctx, x, y, w, h, AMBER); leadStroke(ctx, x, y, w, h, 1.6); plainText(ctx, label, x + w / 2, y + h / 2 + 0.5, 7.5, '#1a1200'); },
};
function windowBand(ctx: Ctx, W: number, H: number) {
  const T = 20, bandH = T + 38 + 9 + 12, BAND = 'rgba(28,46,92,0.82)';
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(0, bandH, W, 4);
  glassFill(ctx, 0, 0, W, bandH, BAND); streak(ctx, 0, 0, W, bandH, 0.1);
  const l = W * 0.21, r = W * 0.76;
  came(ctx, l, 0, l, bandH); came(ctx, r, 0, r, bandH);
  ctx.lineWidth = 3; ctx.strokeStyle = LEAD; ctx.beginPath(); ctx.moveTo(0, bandH); ctx.lineTo(W, bandH); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillRect(0, bandH + 1.5, W, 0.8);
  const c = 11; [[0, 0], [W - c, 0], [0, bandH - c], [W - c, bandH - c]].forEach(([jx, jy], i) => { glassFill(ctx, jx, jy, c, c, JEWELS[i]); leadStroke(ctx, jx, jy, c, c, 2); });
  const size = 48, gap = 10, y0 = H - size - 32, x0 = W / 2 - (5 * size + 4 * gap) / 2;
  const tx = x0 - 14, ty = y0 - 12, tw = 5 * size + 4 * gap + 28, th = size + 42;
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(tx + 3, ty + 4, tw, th);
  glassFill(ctx, tx, ty, tw, th, BAND); streak(ctx, tx, ty, tw, th, 0.1);
  for (let i = 1; i < 5; i++) { const cx = x0 + i * (size + gap) - gap / 2; came(ctx, cx, ty, cx, ty + th, 2); }
  leadStroke(ctx, tx, ty, tw, th, 3);
  [[tx, ty], [tx + tw - c, ty], [tx, ty + th - c], [tx + tw - c, ty + th - c]].forEach(([jx, jy], i) => { glassFill(ctx, jx, jy, c, c, JEWELS[i]); leadStroke(ctx, jx, jy, c, c, 2); });
}

export const GLASS_IMPL: Record<GlassId, { style: Style; before?: (ctx: Ctx, W: number, H: number) => void }> = {
  G1: { style: G1 }, G2: { style: G2 }, G3: { style: G3, before: windowBand },
};

export function drawGlassHud(ctx: Ctx, W: number, H: number, st: HudState, sp: Sprites, id: GlassId) {
  const v = GLASS_IMPL[id];
  v.before?.(ctx, W, H);
  drawHud(ctx, W, H, st, sp, v.style);
}
