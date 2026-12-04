// Four rustic languages for the menus, drawn on the same four screens as
// menuStudies: worn leather, hewn oak and iron, mossy castle stone, and a
// ranger's field journal. Muted colours, grain and wear, no jewels.
//   R1 Ranger's Leather   R2 Hewn Oak   R3 Mossy Stone   R4 Field Journal
import type { Menu, Mood, BtnState } from './menuStudies';
export { drawPause, drawEnd, drawMission } from './menuStudies';

type Ctx = any;
export type RusticId = 'R1' | 'R2' | 'R3' | 'R4';
export const RUSTICS: Record<RusticId, { title: string; note: string }> = {
  R1: { title: "Ranger's Leather", note: 'Oiled leather with a stitched edge and brass grommets; buttons are straps with rivets; titles stamped into the hide.' },
  R2: { title: 'Hewn Oak', note: 'A rough walnut slab with bark edges, grain and knots, iron straps bolted across; buttons are plank ends with iron caps; titles branded into the wood.' },
  R3: { title: 'Mossy Stone', note: 'Weathered ashlar courses with moss in the joints, lit from above by torchlight; buttons are carved tablets; titles chiselled in.' },
  R4: { title: 'Field Journal', note: 'A linen-bound journal with a leather spine and a stained parchment page; buttons are ink-ruled boxes, the primary one sealed in wax.' },
};

const BONE = '#e6d9bd', BRASS = '#c2a05a', BRASS_DK = '#7d6230', INK = '#2b1d12', ASH = '#d9cfb8';
function hash(x: number, y: number, seed = 0) { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1103515245) | 0; return ((h ^ (h >>> 16)) >>> 0 & 0xfffff) / 0xfffff; }
function font(ctx: Ctx, size: number, weight = 700) { ctx.font = `${weight} ${size}px Cinzel`; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; }
function text(ctx: Ctx, s: string, x: number, y: number, size: number, color: string, align = 'center', weight = 700, shadow?: string) {
  font(ctx, size, weight); ctx.textAlign = align;
  if (shadow) { ctx.fillStyle = shadow; ctx.fillText(s, x + 0.8, y + 1); }
  ctx.fillStyle = color; ctx.fillText(s, x, y);
}
function spaced(ctx: Ctx, s: string, x: number, y: number, size: number, color: string, tracking: number, draw: (ch: string, cx: number) => void) {
  font(ctx, size, 700); ctx.textAlign = 'center';
  const widths = [...s].map(ch => ctx.measureText(ch).width), total = widths.reduce((a, b) => a + b, 0) + tracking * (s.length - 1);
  let cx = x - total / 2;
  [...s].forEach((ch, i) => { draw(ch, cx + widths[i] / 2); cx += widths[i] + tracking; });
}
function grain(ctx: Ctx, x: number, y: number, w: number, h: number, seed: number, n: number, dark: string, light: string, len = 2) {
  for (let i = 0; i < n; i++) { const px = x + hash(i, seed, 1) * w, py = y + hash(i, seed, 2) * h, v = hash(i, seed, 3); ctx.fillStyle = v > 0.5 ? light : dark; ctx.fillRect(px, py, len * (0.5 + v), 1); }
}
function shadow(ctx: Ctx, x: number, y: number, w: number, h: number) { ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(x + 4, y + 6, w, h); }
function rivet(ctx: Ctx, x: number, y: number, r: number, brass = false) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = brass ? '#8a6a2a' : '#3a3a3c'; ctx.fill(); ctx.lineWidth = 0.8; ctx.strokeStyle = '#141210'; ctx.stroke();
  ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.45, 0, Math.PI * 2); ctx.fillStyle = brass ? 'rgba(255,230,160,0.55)' : 'rgba(255,255,255,0.3)'; ctx.fill();
}
function crossGlyph(ctx: Ctx, x: number, y: number, r: number, color: string) { ctx.lineWidth = 1.8; ctx.strokeStyle = color; ctx.beginPath(); ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r); ctx.moveTo(x + r, y - r); ctx.lineTo(x - r, y + r); ctx.stroke(); }
function moodWash(ctx: Ctx, x: number, y: number, w: number, h: number, mood: Mood) {
  if (mood === 'neutral') return;
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, mood === 'win' ? 'rgba(255,200,110,0.22)' : 'rgba(90,20,20,0.3)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
}
const titleTone = (mood: Mood, neutral: string) => (mood === 'win' ? '#dcbf72' : mood === 'lose' ? '#8a2a22' : neutral);

// --- R1 ranger's leather ----------------------------------------------------------
function leather(ctx: Ctx, x: number, y: number, w: number, h: number, seed: number, light = false) {
  const g = ctx.createLinearGradient(x, y, x + w * 0.3, y + h);
  g.addColorStop(0, light ? '#5e3d26' : '#4e3220'); g.addColorStop(1, light ? '#3f281a' : '#30200f');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  grain(ctx, x, y, w, h, seed, w * h / 14, 'rgba(0,0,0,0.18)', 'rgba(255,220,180,0.07)', 1.2);
  ctx.fillStyle = 'rgba(255,230,190,0.08)'; ctx.fillRect(x, y, w, 1.5);
}
function stitch(ctx: Ctx, x: number, y: number, w: number, h: number) { ctx.save(); ctx.setLineDash([4, 3]); ctx.lineWidth = 1.2; ctx.strokeStyle = '#b08a5a'; ctx.strokeRect(x, y, w, h); ctx.restore(); }
function strap(ctx: Ctx, x: number, y: number, w: number, h: number, state: BtnState | 'selected') {
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x + 2, y + 3, w, h);
  leather(ctx, x, y, w, h, Math.round(x + y), state === 'hover');
  if (state === 'disabled') { ctx.fillStyle = 'rgba(40,40,40,0.5)'; ctx.fillRect(x, y, w, h); }
  ctx.lineWidth = 1; ctx.strokeStyle = '#1a0e06'; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  if (state === 'primary' || state === 'selected') { ctx.lineWidth = 1.4; ctx.strokeStyle = BRASS; ctx.strokeRect(x + 3.5, y + 3.5, w - 7, h - 7); }
  rivet(ctx, x + 9, y + h / 2, 3.2, state === 'primary' || state === 'selected'); rivet(ctx, x + w - 9, y + h / 2, 3.2, state === 'primary' || state === 'selected');
}
const R1: Menu = {
  headroom: 0,
  panel(ctx, x, y, w, h, mood) {
    shadow(ctx, x, y, w, h); leather(ctx, x, y, w, h, 3); moodWash(ctx, x, y, w, h, mood);
    ctx.lineWidth = 2; ctx.strokeStyle = '#1a0e06'; ctx.strokeRect(x, y, w, h);
    stitch(ctx, x + 8, y + 8, w - 16, h - 16);
    for (const [gx, gy] of [[x + 14, y + 14], [x + w - 14, y + 14], [x + 14, y + h - 14], [x + w - 14, y + h - 14]]) { ctx.beginPath(); ctx.arc(gx, gy, 5, 0, Math.PI * 2); ctx.fillStyle = '#8a6a2a'; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = '#1a0e06'; ctx.stroke(); ctx.beginPath(); ctx.arc(gx, gy, 2.4, 0, Math.PI * 2); ctx.fillStyle = '#1a0e06'; ctx.fill(); }
  },
  title(ctx, s, cx, y, size, mood) { spaced(ctx, s, cx, y, size, '', 2.5, (ch, x) => { ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillText(ch, x + 1.2, y + 1.4); ctx.fillStyle = mood === 'lose' ? '#c86a5a' : mood === 'win' ? '#e3c57a' : BRASS; ctx.fillText(ch, x, y); ctx.fillStyle = 'rgba(255,240,200,0.25)'; ctx.fillText(ch, x - 0.4, y - 0.4); }); },
  button(ctx, cx, cy, w, h, label, state) { strap(ctx, cx - w / 2, cy - h / 2, w, h, state); text(ctx, label, cx, cy + 0.5, 12.5, state === 'disabled' ? '#8a7d6a' : BONE, 'center', 700, 'rgba(0,0,0,0.5)'); },
  label: (ctx, s, x, y, size, align = 'center') => text(ctx, s, x, y, size, BONE, align, 700, 'rgba(0,0,0,0.5)'),
  value: (ctx, s, x, y, size, align = 'center') => text(ctx, s, x, y, size, BRASS, align, 700, 'rgba(0,0,0,0.5)'),
  muted: (ctx, s, x, y, size, align = 'center') => text(ctx, s, x, y, size, '#b7a68a', align, 500),
  rule(ctx, x1, x2, y) { ctx.save(); ctx.setLineDash([4, 3]); ctx.lineWidth = 1.2; ctx.strokeStyle = '#b08a5a'; ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke(); ctx.restore(); },
  close(ctx, x, y) { rivet(ctx, x, y, 8, true); crossGlyph(ctx, x, y, 3, '#1a0e06'); },
  diffRow(ctx, x, y, w, h, label, state, earned) {
    strap(ctx, x, y, w, h, state === 'selected' ? 'selected' : state);
    text(ctx, label, x + 24, y + h / 2 + 0.5, 12, BONE, 'left', 700, 'rgba(0,0,0,0.5)');
    ctx.beginPath(); ctx.arc(x + w - 24, y + h / 2, 6.5, 0, Math.PI * 2); ctx.fillStyle = earned ? '#b08a3a' : '#2a1a10'; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = '#1a0e06'; ctx.stroke();
    if (earned) { ctx.fillStyle = 'rgba(255,235,180,0.5)'; ctx.beginPath(); ctx.arc(x + w - 26, y + h / 2 - 2, 2.2, 0, Math.PI * 2); ctx.fill(); }
  },
};

// --- R2 hewn oak --------------------------------------------------------------------
function oak(ctx: Ctx, x: number, y: number, w: number, h: number, seed: number, light = false) {
  ctx.fillStyle = light ? '#5c3e22' : '#432b16'; ctx.fillRect(x, y, w, h);
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.lineWidth = 1;
  for (let i = 0; i < h / 5; i++) {
    const yy = y + i * 5 + hash(i, seed, 1) * 4, a = hash(i, seed, 2);
    ctx.strokeStyle = a > 0.5 ? 'rgba(20,10,4,0.35)' : 'rgba(255,200,140,0.08)';
    ctx.beginPath(); ctx.moveTo(x - 4, yy); ctx.bezierCurveTo(x + w * 0.3, yy + 2 + a * 3, x + w * 0.6, yy - 2 - a * 2, x + w + 4, yy + 1); ctx.stroke();
  }
  for (let k = 0; k < Math.max(1, Math.round(w * h / 40000)); k++) {
    const kx = x + 0.15 * w + hash(k, seed, 4) * w * 0.7, ky = y + 0.2 * h + hash(k, seed, 5) * h * 0.6;
    for (let r = 7; r > 1; r -= 2) { ctx.beginPath(); ctx.ellipse(kx, ky, r * 1.3, r, 0.3, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(20,10,4,0.4)'; ctx.stroke(); }
  }
  ctx.restore();
}
function barkEdge(ctx: Ctx, x: number, y: number, w: number, h: number, seed: number) {
  ctx.fillStyle = '#23150a'; ctx.fillRect(x, y, w, 7); ctx.fillRect(x, y + h - 7, w, 7); ctx.fillRect(x, y, 7, h); ctx.fillRect(x + w - 7, y, 7, h);
  ctx.fillStyle = '#2f1d0e';
  for (let i = 0; i < w; i += 6) { const d = 4 + hash(i, seed, 7) * 5; ctx.fillRect(x + i, y + 7 - d + 4, 6, d); ctx.fillRect(x + i, y + h - 11, 6, 4 + hash(i, seed, 8) * 5); }
  ctx.lineWidth = 2; ctx.strokeStyle = '#140b04'; ctx.strokeRect(x, y, w, h);
}
function ironStrap(ctx: Ctx, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = '#3b3b3e'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(x, y, w, 1.5); ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(x, y + h - 2, w, 2);
  ctx.lineWidth = 1; ctx.strokeStyle = '#141210'; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  for (let px = x + 10; px < x + w - 6; px += Math.max(28, (w - 20) / 6)) rivet(ctx, px, y + h / 2, 2.6);
}
function plank(ctx: Ctx, x: number, y: number, w: number, h: number, state: BtnState | 'selected') {
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(x + 2, y + 3, w, h);
  oak(ctx, x, y, w, h, Math.round(x * 3 + y), state === 'hover');
  if (state === 'disabled') { ctx.fillStyle = 'rgba(30,30,30,0.5)'; ctx.fillRect(x, y, w, h); }
  ctx.lineWidth = 1.2; ctx.strokeStyle = '#140b04'; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.fillStyle = '#3b3b3e'; ctx.fillRect(x, y, 14, h); ctx.fillRect(x + w - 14, y, 14, h);
  ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.fillRect(x, y, 14, 1.5); ctx.fillRect(x + w - 14, y, 14, 1.5);
  const brass = state === 'primary' || state === 'selected';
  rivet(ctx, x + 7, y + 7, 2.4, brass); rivet(ctx, x + 7, y + h - 7, 2.4, brass); rivet(ctx, x + w - 7, y + 7, 2.4, brass); rivet(ctx, x + w - 7, y + h - 7, 2.4, brass);
  if (brass) { ctx.lineWidth = 1.2; ctx.strokeStyle = BRASS; ctx.strokeRect(x + 16.5, y + 3.5, w - 33, h - 7); }
}
const R2: Menu = {
  headroom: 0,
  panel(ctx, x, y, w, h, mood) {
    shadow(ctx, x, y, w, h); oak(ctx, x, y, w, h, 9); barkEdge(ctx, x, y, w, h, 2); moodWash(ctx, x, y, w, h, mood);
    ironStrap(ctx, x - 6, y + 9, w + 12, 11); ironStrap(ctx, x - 6, y + h - 20, w + 12, 11);
  },
  title(ctx, s, cx, y, size, mood) { spaced(ctx, s, cx, y, size, '', 2.5, (ch, x) => { ctx.fillStyle = 'rgba(0,0,0,0.65)'; for (const [dx, dy] of [[1.4, 1.4], [-1, 1], [1, -1], [-1, -1]]) ctx.fillText(ch, x + dx, y + dy); ctx.fillStyle = mood === 'lose' ? '#c86a5a' : mood === 'win' ? '#e3c57a' : ASH; ctx.fillText(ch, x, y); }); },
  button(ctx, cx, cy, w, h, label, state) { plank(ctx, cx - w / 2, cy - h / 2, w, h, state); text(ctx, label, cx, cy + 0.5, 12.5, state === 'disabled' ? '#8a7d6a' : ASH, 'center', 700, 'rgba(0,0,0,0.55)'); },
  label: (ctx, s, x, y, size, align = 'center') => text(ctx, s, x, y, size, ASH, align, 700, 'rgba(0,0,0,0.55)'),
  value: (ctx, s, x, y, size, align = 'center') => text(ctx, s, x, y, size, BRASS, align, 700, 'rgba(0,0,0,0.55)'),
  muted: (ctx, s, x, y, size, align = 'center') => text(ctx, s, x, y, size, '#b3a38a', align, 500),
  rule(ctx, x1, x2, y) { ctx.fillStyle = '#140b04'; ctx.fillRect(x1, y - 1, x2 - x1, 2); ctx.fillStyle = 'rgba(255,200,140,0.15)'; ctx.fillRect(x1, y + 1, x2 - x1, 1); },
  close(ctx, x, y) { rivet(ctx, x, y, 8); crossGlyph(ctx, x, y, 3, ASH); },
  diffRow(ctx, x, y, w, h, label, state, earned) {
    plank(ctx, x, y, w, h, state === 'selected' ? 'selected' : state);
    text(ctx, label, x + 24, y + h / 2 + 0.5, 12, ASH, 'left', 700, 'rgba(0,0,0,0.55)');
    rivet(ctx, x + w - 26, y + h / 2, 5.5, earned);
  },
};

// --- R3 mossy stone ------------------------------------------------------------------
function ashlar(ctx: Ctx, x: number, y: number, w: number, h: number, seed: number) {
  ctx.fillStyle = '#2b2a27'; ctx.fillRect(x, y, w, h);
  const course = 26;
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  for (let r = 0, yy = y; yy < y + h; r++, yy += course) {
    let xx = x - (r % 2 ? 30 : 0);
    while (xx < x + w) {
      const bw = 44 + hash(r, Math.round(xx), seed) * 40, v = hash(r, Math.round(xx), seed + 1);
      ctx.fillStyle = `rgb(${86 + v * 18},${84 + v * 16},${78 + v * 14})`; ctx.fillRect(xx + 1.5, yy + 1.5, bw - 3, course - 3);
      ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(xx + 1.5, yy + 1.5, bw - 3, 1.5);
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(xx + 1.5, yy + course - 3, bw - 3, 1.5);
      grain(ctx, xx + 2, yy + 2, bw - 4, course - 4, seed + r * 7 + Math.round(xx), 24, 'rgba(0,0,0,0.12)', 'rgba(255,255,255,0.06)', 1.5);
      xx += bw;
    }
  }
  for (let k = 0; k < Math.round(w * h / 9000); k++) {
    const mx = x + hash(k, seed, 11) * w, my = y + hash(k, seed, 12) * h, mr = 6 + hash(k, seed, 13) * 14;
    const g = ctx.createRadialGradient(mx, my, 1, mx, my, mr); g.addColorStop(0, 'rgba(78,112,44,0.55)'); g.addColorStop(1, 'rgba(78,112,44,0)');
    ctx.fillStyle = g; ctx.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
  }
  const torch = ctx.createLinearGradient(0, y, 0, y + h); torch.addColorStop(0, 'rgba(255,170,80,0.16)'); torch.addColorStop(0.5, 'rgba(255,170,80,0.02)'); torch.addColorStop(1, 'rgba(0,0,20,0.28)');
  ctx.fillStyle = torch; ctx.fillRect(x, y, w, h);
  ctx.restore();
}
function tablet(ctx: Ctx, x: number, y: number, w: number, h: number, state: BtnState | 'selected') {
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(x, y, w, h);
  const v = state === 'hover' ? '#6e6c66' : state === 'disabled' ? '#45443f' : '#5c5a55';
  ctx.fillStyle = v; ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  grain(ctx, x + 2, y + 2, w - 4, h - 4, Math.round(x + y * 3), w * h / 30, 'rgba(0,0,0,0.14)', 'rgba(255,255,255,0.07)', 1.5);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x + 2, y + 2, w - 4, 2); ctx.fillRect(x + 2, y + 2, 2, h - 4);
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(x + 2, y + h - 4, w - 4, 2); ctx.fillRect(x + w - 4, y + 2, 2, h - 4);
  if (state === 'primary' || state === 'selected') { ctx.fillStyle = 'rgba(255,170,80,0.12)'; ctx.fillRect(x + 4, y + 4, w - 8, h - 8); ctx.lineWidth = 1.2; ctx.strokeStyle = BRASS; ctx.strokeRect(x + 5.5, y + 5.5, w - 11, h - 11); }
}
function carved(ctx: Ctx, s: string, cx: number, y: number, size: number, tone: string, tracking = 2.5) {
  spaced(ctx, s, cx, y, size, '', tracking, (ch, x) => { ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillText(ch, x + 1.2, y + 1.2); ctx.fillStyle = '#1c1b19'; ctx.fillText(ch, x, y); ctx.fillStyle = tone === '#1c1b19' ? '#d2b36a' : tone; ctx.globalAlpha = 0.75; ctx.fillText(ch, x + 0.4, y - 0.4); ctx.globalAlpha = 1; });
}
const R3: Menu = {
  headroom: 0,
  panel(ctx, x, y, w, h, mood) {
    shadow(ctx, x, y, w, h); ashlar(ctx, x, y, w, h, 5);
    const i = 14;
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(x + i, y + i, w - i * 2, h - i * 2);
    ctx.fillStyle = '#6a6760'; ctx.fillRect(x + i + 2, y + i + 2, w - i * 2 - 4, h - i * 2 - 4);
    grain(ctx, x + i + 2, y + i + 2, w - i * 2 - 4, h - i * 2 - 4, 31, w * h / 16, 'rgba(0,0,0,0.1)', 'rgba(255,255,255,0.06)', 1.5);
    for (let k = 0; k < 3; k++) { const mx = x + i + hash(k, 3, 1) * (w - i * 2), my = y + h - i - hash(k, 3, 2) * 30, mr = 8 + hash(k, 3, 3) * 10; const g = ctx.createRadialGradient(mx, my, 1, mx, my, mr); g.addColorStop(0, 'rgba(78,112,44,0.4)'); g.addColorStop(1, 'rgba(78,112,44,0)'); ctx.fillStyle = g; ctx.fillRect(mx - mr, my - mr, mr * 2, mr * 2); }
    const torch = ctx.createLinearGradient(0, y, 0, y + h); torch.addColorStop(0, 'rgba(255,170,80,0.14)'); torch.addColorStop(1, 'rgba(0,0,20,0.22)'); ctx.fillStyle = torch; ctx.fillRect(x + i + 2, y + i + 2, w - i * 2 - 4, h - i * 2 - 4);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x + i + 2, y + i + 2, w - i * 2 - 4, 2); ctx.fillRect(x + i + 2, y + i + 2, 2, h - i * 2 - 4);
    ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(x + i + 2, y + h - i - 4, w - i * 2 - 4, 2); ctx.fillRect(x + w - i - 4, y + i + 2, 2, h - i * 2 - 4);
    moodWash(ctx, x, y, w, h, mood);
    ctx.lineWidth = 3; ctx.strokeStyle = '#1c1b19'; ctx.strokeRect(x, y, w, h);
  },
  title(ctx, s, cx, y, size, mood) { carved(ctx, s, cx, y, size, mood === 'win' ? '#dcbf72' : mood === 'lose' ? '#8a2a22' : '#1c1b19'); },
  button(ctx, cx, cy, w, h, label, state) { tablet(ctx, cx - w / 2, cy - h / 2, w, h, state); text(ctx, label, cx, cy + 0.5, 12.5, state === 'disabled' ? '#8a877e' : '#e5ddc8', 'center', 700, 'rgba(0,0,0,0.55)'); },
  label: (ctx, s, x, y, size, align = 'center') => text(ctx, s, x, y, size, '#e5ddc8', align, 700, 'rgba(0,0,0,0.6)'),
  value: (ctx, s, x, y, size, align = 'center') => text(ctx, s, x, y, size, '#d2b36a', align, 700, 'rgba(0,0,0,0.6)'),
  muted: (ctx, s, x, y, size, align = 'center') => text(ctx, s, x, y, size, '#c2b9a6', align, 500, 'rgba(0,0,0,0.5)'),
  rule(ctx, x1, x2, y) { ctx.fillStyle = '#1c1b19'; ctx.fillRect(x1, y - 1, x2 - x1, 2); ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(x1, y + 1, x2 - x1, 1); },
  close(ctx, x, y) { tablet(ctx, x - 10, y - 10, 20, 20, 'idle'); crossGlyph(ctx, x, y, 3, '#e5ddc8'); },
  diffRow(ctx, x, y, w, h, label, state, earned) {
    tablet(ctx, x, y, w, h, state === 'selected' ? 'selected' : state);
    text(ctx, label, x + 22, y + h / 2 + 0.5, 12, '#e5ddc8', 'left', 700, 'rgba(0,0,0,0.55)');
    ctx.beginPath(); ctx.arc(x + w - 22, y + h / 2, 6.5, 0, Math.PI * 2); ctx.fillStyle = earned ? '#b08a3a' : '#3a3936'; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = '#1c1b19'; ctx.stroke();
    if (!earned) { ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.arc(x + w - 22, y + h / 2 + 1, 5, 0, Math.PI); ctx.fill(); }
  },
};

// --- R4 field journal -------------------------------------------------------------------
function linen(ctx: Ctx, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = '#4f5a3f'; ctx.fillRect(x, y, w, h);
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.lineWidth = 0.6;
  for (let i = 0; i < w; i += 3) { ctx.strokeStyle = i % 6 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.06)'; ctx.beginPath(); ctx.moveTo(x + i, y); ctx.lineTo(x + i, y + h); ctx.stroke(); }
  for (let j = 0; j < h; j += 3) { ctx.strokeStyle = j % 6 ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.05)'; ctx.beginPath(); ctx.moveTo(x, y + j); ctx.lineTo(x + w, y + j); ctx.stroke(); }
  ctx.restore();
}
function parchment(ctx: Ctx, x: number, y: number, w: number, h: number, seed: number) {
  ctx.fillStyle = '#d9c59a'; ctx.fillRect(x, y, w, h);
  grain(ctx, x, y, w, h, seed, w * h / 20, 'rgba(120,90,40,0.1)', 'rgba(255,255,255,0.18)', 1.5);
  for (let k = 0; k < 5; k++) { const sx = x + hash(k, seed, 21) * w, sy = y + hash(k, seed, 22) * h, sr = 10 + hash(k, seed, 23) * 26; const g = ctx.createRadialGradient(sx, sy, 1, sx, sy, sr); g.addColorStop(0, 'rgba(120,80,30,0.14)'); g.addColorStop(1, 'rgba(120,80,30,0)'); ctx.fillStyle = g; ctx.fillRect(sx - sr, sy - sr, sr * 2, sr * 2); }
  const edge = ctx.createLinearGradient(x, y, x + w, y); edge.addColorStop(0, 'rgba(90,60,20,0.22)'); edge.addColorStop(0.12, 'rgba(90,60,20,0)'); edge.addColorStop(0.9, 'rgba(90,60,20,0)'); edge.addColorStop(1, 'rgba(90,60,20,0.18)');
  ctx.fillStyle = edge; ctx.fillRect(x, y, w, h);
  ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(70,45,15,0.5)'; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}
function inkLine(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, wgt = 1.2) { ctx.lineWidth = wgt; ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.bezierCurveTo(x1 + (x2 - x1) * 0.3, y1 + 0.6, x1 + (x2 - x1) * 0.7, y2 - 0.6, x2, y2); ctx.stroke(); }
function inkBox(ctx: Ctx, x: number, y: number, w: number, h: number, state: BtnState | 'selected') {
  if (state === 'hover' || state === 'selected') { ctx.fillStyle = 'rgba(60,40,20,0.1)'; ctx.fillRect(x, y, w, h); }
  ctx.lineWidth = state === 'disabled' ? 0.8 : 1.4; ctx.strokeStyle = state === 'disabled' ? 'rgba(43,29,18,0.4)' : INK; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  if (state !== 'disabled') { ctx.lineWidth = 0.7; ctx.strokeRect(x + 3.5, y + 3.5, w - 7, h - 7); }
}
function waxSeal(ctx: Ctx, x: number, y: number, r: number) {
  ctx.beginPath(); for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, rr = r * (0.9 + hash(i, 1, 1) * 0.2); ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath();
  ctx.fillStyle = '#8a1c1c'; ctx.fill(); ctx.lineWidth = 0.8; ctx.strokeStyle = '#4a0e0e'; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, r * 0.62, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(255,200,200,0.45)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(255,220,220,0.5)'; ctx.beginPath(); ctx.moveTo(x - r * 0.3, y + r * 0.25); ctx.lineTo(x, y - r * 0.3); ctx.lineTo(x + r * 0.3, y + r * 0.25); ctx.stroke();
}
const R4: Menu = {
  headroom: 0,
  panel(ctx, x, y, w, h, mood) {
    shadow(ctx, x, y, w, h); linen(ctx, x, y, w, h);
    ctx.fillStyle = '#4a2e1c'; ctx.fillRect(x, y, 14, h); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x + 12, y, 3, h);
    for (let k = 0; k < 3; k++) { ctx.fillStyle = '#2b1d12'; ctx.fillRect(x + 3, y + 16 + k * (h - 32) / 2 - 1, 8, 2); }
    ctx.lineWidth = 2; ctx.strokeStyle = '#23150a'; ctx.strokeRect(x, y, w, h);
    parchment(ctx, x + 22, y + 10, w - 32, h - 20, Math.round(w + h));
    moodWash(ctx, x + 22, y + 10, w - 32, h - 20, mood);
    for (const [cx, cy, sx, sy] of [[x + w - 10, y + 10, -1, 1], [x + w - 10, y + h - 10, -1, -1]]) { ctx.fillStyle = '#8a6a2a'; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + sx * 14, cy); ctx.lineTo(cx, cy + sy * 14); ctx.closePath(); ctx.fill(); ctx.lineWidth = 0.8; ctx.strokeStyle = '#2b1d12'; ctx.stroke(); }
  },
  title(ctx, s, cx, y, size, mood) { spaced(ctx, s, cx, y, size, '', 2, (ch, x) => { ctx.fillStyle = mood === 'lose' ? '#5a1a12' : INK; ctx.fillText(ch, x, y); }); const hw = s.length * size * 0.42; inkLine(ctx, cx - hw, y + size * 0.72, cx + hw, y + size * 0.72, 1); inkLine(ctx, cx - hw * 0.6, y + size * 0.72 + 3, cx + hw * 0.6, y + size * 0.72 + 3, 0.7); },
  button(ctx, cx, cy, w, h, label, state) { const x = cx - w / 2, y = cy - h / 2; inkBox(ctx, x, y, w, h, state); if (state === 'primary') waxSeal(ctx, x + 18, cy, 10); text(ctx, label, cx + (state === 'primary' ? 8 : 0), cy + 0.5, 12.5, state === 'disabled' ? 'rgba(43,29,18,0.45)' : INK, 'center', 700); },
  label: (ctx, s, x, y, size, align = 'center') => text(ctx, s, x, y, size, INK, align, 700),
  value: (ctx, s, x, y, size, align = 'center') => text(ctx, s, x, y, size, '#7a4a1a', align, 700),
  muted: (ctx, s, x, y, size, align = 'center') => text(ctx, s, x, y, size, '#7a6a52', align, 500),
  rule(ctx, x1, x2, y) { inkLine(ctx, x1, y, x2, y, 1); },
  close(ctx, x, y) { ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.lineWidth = 1.2; ctx.strokeStyle = INK; ctx.stroke(); crossGlyph(ctx, x, y, 3, INK); },
  diffRow(ctx, x, y, w, h, label, state, earned) {
    inkBox(ctx, x, y, w, h, state === 'selected' ? 'selected' : state);
    text(ctx, label, x + 16, y + h / 2 + 0.5, 12, INK, 'left', 700);
    if (earned) waxSeal(ctx, x + w - 20, y + h / 2, 9); else { ctx.beginPath(); ctx.arc(x + w - 20, y + h / 2, 6.5, 0, Math.PI * 2); ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(43,29,18,0.6)'; ctx.stroke(); }
  },
};

export const MENU_IMPL: Record<RusticId, Menu> = { R1, R2, R3, R4 };
