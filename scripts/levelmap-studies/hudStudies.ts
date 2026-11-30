// In-game HUD and hotbar studies in the scroll's hand. Each draws the whole
// HUD over a live frame in the UI scene's design units (1024 x 640 on a
// desktop canvas), on a ctx already scaled.
//   H1 Field Kit   H2 Timber Rail   H3 Parchment Scraps
import { INK, PARCHMENT_LIGHT, drawRibbonCanvas, drawTagCanvas, drawWoodTabCanvas, drawBrassPlateCanvas } from '../../src/assets/art/levelMap';
import { text, parchmentFill, plank, bracket, nail, ribbonButton } from './panelStudies';

type Ctx = any;
export type HudId = 'H1' | 'H2' | 'H3';
export const HUDS: Record<HudId, { title: string; note: string }> = {
  H1: { title: 'Field Kit', note: 'No boards. Cinzel in cream with an ink halo straight on the world, iron troughs for health and wave, brass rivets for the wave strip, the gold on a brass plate, and the hotbar as five plank squares with the real tower sprites.' },
  H2: { title: 'Timber Rail', note: 'A plank rail across the top and a plank shelf under the hotbar, both iron-cornered like the mission panel. The heaviest frame and the most like a board game table.' },
  H3: { title: 'Parchment Scraps', note: 'Every cluster is a pinned parchment tag from the map: name and health on one, gold on another, the wave on the red ribbon, and the hotbar as five small tags with the sprite inked on each.' },
};
export type Sprites = { arrow: any; cannon: any; wall: any };
export type HudState = { name: string; hp: number; money: number; wave: number; nodes: number; waveProgress: number; selected?: number };

const CREAM = '#f6e7bf', GOLD = '#e6c06a', HALO = 'rgba(20,12,6,0.9)';
const SLOTS = [
  { key: '1', name: 'ARROW', cost: '$60', sprite: 'arrow' },
  { key: '2', name: 'CANNON', cost: '$60', sprite: 'cannon', locked: true },
  { key: '3', name: 'MAGE', cost: '$80', sprite: null, locked: true },
  { key: '4', name: 'WALL', cost: '$3', sprite: 'wall' },
  { key: 'SPC', name: 'SPEED', cost: '', sprite: 'speed' },
];

const hpColor = (pct: number) => (pct > 0.5 ? '#5cb85c' : pct > 0.25 ? '#d9a84a' : '#c9443a');

function trough(ctx: Ctx, x: number, y: number, w: number, h: number, pct: number, fill: string, studs = true) {
  ctx.fillStyle = '#3f3e42'; ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  ctx.lineWidth = 1; ctx.strokeStyle = '#1e1d20'; ctx.strokeRect(x - 2.5, y - 2.5, w + 5, h + 5);
  ctx.fillStyle = '#1e1a16'; ctx.fillRect(x, y, w, h);
  const f = Math.max(0, Math.min(1, pct)) * w;
  if (f > 0) { ctx.fillStyle = fill; ctx.fillRect(x, y, f, h); ctx.fillStyle = 'rgba(255,245,210,0.3)'; ctx.fillRect(x, y, f, 2); }
  if (studs) for (const [nx, ny] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) nail(ctx, nx, ny);
}
function coin(ctx: Ctx, x: number, y: number, r: number) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = '#8a6a1a'; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = INK; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, r - 3, 0, Math.PI * 2); ctx.fillStyle = '#e0b43c'; ctx.fill(); ctx.lineWidth = 0.8; ctx.strokeStyle = '#8a6a1a'; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.22, 0, Math.PI * 2); ctx.fill();
  text(ctx, '$', x, y + 0.5, r * 1.1, INK);
}
function skull(ctx: Ctx, x: number, y: number, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y - r * 0.15, r * 0.8, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(x - r * 0.5, y + r * 0.1, r, r * 0.55);
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.arc(x - r * 0.32, y - r * 0.2, r * 0.22, 0, Math.PI * 2); ctx.arc(x + r * 0.32, y - r * 0.2, r * 0.22, 0, Math.PI * 2); ctx.fill();
  for (const dx of [-0.25, 0, 0.25]) ctx.fillRect(x + dx * r - 0.5, y + r * 0.3, 1, r * 0.3);
}
function padlock(ctx: Ctx, x: number, y: number, c: string) {
  ctx.fillStyle = c; ctx.fillRect(x - 6, y - 1, 12, 9);
  ctx.lineWidth = 2.2; ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(x, y - 2, 4.2, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x, y + 3, 1.6, 0, Math.PI * 2); ctx.fill();
}
function chevrons(ctx: Ctx, x: number, y: number, n: number, color: string, halo: string) {
  text(ctx, '›'.repeat(n), x, y - 1, 26, color, { halo });
}
function slotIcon(ctx: Ctx, sp: Sprites, slot: typeof SLOTS[number], cx: number, cy: number, size: number, iconColor: string, halo: string) {
  if (slot.sprite === 'speed') { chevrons(ctx, cx, cy, 1, iconColor, halo); return; }
  if (!slot.sprite) return;
  const img = (sp as any)[slot.sprite];
  const s = size / Math.max(img.width, img.height) * (slot.sprite === 'wall' ? 0.78 : 1.08);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(img, cx - img.width * s / 2, cy - img.height * s / 2 + (slot.sprite === 'wall' ? 0 : 2), img.width * s, img.height * s);
}
function lockOverlay(ctx: Ctx, x: number, y: number, w: number, h: number, c: string) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x, y, w, h);
  padlock(ctx, x + w / 2, y + h / 2 - 1, c);
}

// --- H1 field kit ---------------------------------------------------------
export function drawH1(ctx: Ctx, W: number, H: number, st: HudState, sp: Sprites) {
  const T = 20;
  text(ctx, st.name, 12, T, 13, CREAM, { align: 'left', halo: HALO });
  trough(ctx, 15, T + 18, 176, 9, st.hp, hpColor(st.hp));

  const spacing = 36, startX = W / 2 - ((st.nodes - 1) * spacing) / 2;
  ctx.lineWidth = 3; ctx.strokeStyle = '#1e1d20'; ctx.beginPath(); ctx.moveTo(startX, T); ctx.lineTo(startX + (st.nodes - 1) * spacing, T); ctx.stroke();
  ctx.lineWidth = 1; ctx.strokeStyle = '#6a6970'; ctx.beginPath(); ctx.moveTo(startX, T - 1); ctx.lineTo(startX + (st.nodes - 1) * spacing, T - 1); ctx.stroke();
  for (let i = 0; i < st.nodes; i++) {
    const nx = startX + i * spacing, boss = i === st.nodes - 1, cur = i === st.wave - 1, done = i < st.wave - 1;
    ctx.beginPath(); ctx.arc(nx, T, 9, 0, Math.PI * 2); ctx.fillStyle = cur ? GOLD : done ? '#c9a24e' : '#4b4a4e'; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = INK; ctx.stroke();
    if (cur) { ctx.beginPath(); ctx.arc(nx, T, 11.5, 0, Math.PI * 2); ctx.lineWidth = 1.5; ctx.strokeStyle = GOLD; ctx.stroke(); }
    if (boss) skull(ctx, nx, T, 5.5, cur || done ? INK : '#cfc6b4');
    else text(ctx, String(i + 1), nx, T + 0.5, 10, cur || done ? INK : '#cfc6b4');
  }
  text(ctx, `WAVE ${st.wave}`, W / 2, T + 24, 12, CREAM, { halo: HALO });
  trough(ctx, W / 2 - 210, T + 38, 420, 9, st.waveProgress, '#5f87b8');

  const coinX = W - 24, coinY = T + 14;
  ctx.drawImage(drawBrassPlateCanvas(84, 24, 2, 'lit'), coinX - 14 - 84, coinY - 12, 84, 24);
  text(ctx, String(st.money), coinX - 22, coinY + 0.5, 14, INK, { align: 'right' });
  coin(ctx, coinX, coinY, 12);
  const upW = 96, upX = coinX - 14 - 84 - 8 - upW;
  ctx.drawImage(drawWoodTabCanvas(upW, 24, 2, 'idle'), upX, coinY - 12, upW, 24);
  text(ctx, 'UPGRADES', upX + upW / 2 + 5, coinY + 0.5, 10, CREAM, { halo: HALO });

  ctx.drawImage(drawWoodTabCanvas(82, 26, 2, 'idle'), 12, H - 44 - 13, 82, 26);
  text(ctx, 'MENU (M)', 12 + 41 + 5, H - 44 + 0.5, 10, CREAM, { halo: HALO });

  const size = 48, gap = 10, y0 = H - size - 32, x0 = W / 2 - (5 * size + 4 * gap) / 2;
  SLOTS.forEach((slot, i) => {
    const x = x0 + i * (size + gap), cx = x + size / 2, cy = y0 + size / 2, sel = st.selected === i;
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x + 2, y0 + 3, size, size);
    plank(ctx, x, y0, size, size, i + 2);
    ctx.lineWidth = sel ? 1.8 : 1.1; ctx.strokeStyle = sel ? GOLD : '#2a1608'; ctx.strokeRect(x + 0.5, y0 + 0.5, size - 1, size - 1);
    for (const [nx, ny] of [[x + 5, y0 + 5], [x + size - 5, y0 + 5], [x + 5, y0 + size - 5], [x + size - 5, y0 + size - 5]]) nail(ctx, nx, ny);
    slotIcon(ctx, sp, slot, cx, cy, 44, GOLD, HALO);
    if (slot.locked) lockOverlay(ctx, x, y0, size, size, '#cfc6b4');
    ctx.fillStyle = '#c9a24e'; ctx.fillRect(x + 2, y0 + 2, slot.key.length > 2 ? 22 : 13, 11); ctx.lineWidth = 0.7; ctx.strokeStyle = INK; ctx.strokeRect(x + 2.5, y0 + 2.5, (slot.key.length > 2 ? 22 : 13) - 1, 10);
    text(ctx, slot.key, x + 2 + (slot.key.length > 2 ? 11 : 6.5), y0 + 8, 7.5, INK);
    text(ctx, slot.name, cx, y0 + size + 9, 8, CREAM, { halo: HALO });
    if (slot.cost) text(ctx, slot.cost, cx, y0 + size + 19, 8, GOLD, { halo: HALO });
  });
}

// --- H2 timber rail ---------------------------------------------------------
export function drawH2(ctx: Ctx, W: number, H: number, st: HudState, sp: Sprites) {
  const railH = 52;
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(0, railH, W, 4);
  plank(ctx, 0, 0, W, railH / 2, 1); plank(ctx, 0, railH / 2, W, railH / 2, 2);
  ctx.fillStyle = '#3f3e42'; ctx.fillRect(0, railH - 4, W, 4); ctx.fillStyle = '#1e1d20'; ctx.fillRect(0, railH, W, 1);
  for (let x = 24; x < W; x += 48) nail(ctx, x, railH - 2);
  bracket(ctx, 1, 1, 1, 1); bracket(ctx, W - 1, 1, -1, 1);

  const cy = railH / 2;
  text(ctx, st.name, 44, cy - 11, 12, CREAM, { align: 'left', halo: HALO });
  trough(ctx, 47, cy + 3, 150, 9, st.hp, hpColor(st.hp));

  const spacing = 32, startX = W / 2 - ((st.nodes - 1) * spacing) / 2, ny0 = 14;
  ctx.lineWidth = 3; ctx.strokeStyle = '#1e1d20'; ctx.beginPath(); ctx.moveTo(startX, ny0); ctx.lineTo(startX + (st.nodes - 1) * spacing, ny0); ctx.stroke();
  for (let i = 0; i < st.nodes; i++) {
    const nx = startX + i * spacing, boss = i === st.nodes - 1, cur = i === st.wave - 1, done = i < st.wave - 1;
    ctx.beginPath(); ctx.arc(nx, ny0, 8, 0, Math.PI * 2); ctx.fillStyle = cur ? GOLD : done ? '#c9a24e' : '#4b4a4e'; ctx.fill(); ctx.lineWidth = 1.1; ctx.strokeStyle = INK; ctx.stroke();
    if (boss) skull(ctx, nx, ny0, 5, cur || done ? INK : '#cfc6b4');
    else text(ctx, String(i + 1), nx, ny0 + 0.5, 9, cur || done ? INK : '#cfc6b4');
  }
  text(ctx, `WAVE ${st.wave}`, W / 2 - 212, 36, 10, CREAM, { align: 'right', halo: HALO });
  trough(ctx, W / 2 - 200, 32, 400, 8, st.waveProgress, '#5f87b8', false);

  const coinX = W - 48, coinY = cy;
  ctx.drawImage(drawBrassPlateCanvas(84, 24, 2, 'lit'), coinX - 14 - 84, coinY - 12, 84, 24);
  text(ctx, String(st.money), coinX - 22, coinY + 0.5, 14, INK, { align: 'right' });
  coin(ctx, coinX, coinY, 12);
  const upW = 96, upX = coinX - 14 - 84 - 8 - upW;
  ctx.drawImage(drawWoodTabCanvas(upW, 24, 2, 'selected'), upX, coinY - 12, upW, 24);
  text(ctx, 'UPGRADES', upX + upW / 2 + 5, coinY + 0.5, 10, CREAM, { halo: HALO });

  const size = 44, gap = 12, shelfW = 5 * size + 4 * gap + 40, shelfH = 82, sx = W / 2 - shelfW / 2, sy = H - shelfH;
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(sx - 4, sy - 4, shelfW + 8, 6);
  plank(ctx, sx, sy, shelfW, shelfH / 2, 3); plank(ctx, sx, sy + shelfH / 2, shelfW, shelfH / 2, 4);
  ctx.lineWidth = 1.2; ctx.strokeStyle = '#2a1608'; ctx.strokeRect(sx + 0.5, sy + 0.5, shelfW - 1, shelfH);
  bracket(ctx, sx + 1, sy + 1, 1, 1); bracket(ctx, sx + shelfW - 1, sy + 1, -1, 1);
  const y0 = sy + 8, x0 = sx + 20;
  SLOTS.forEach((slot, i) => {
    const x = x0 + i * (size + gap), cx = x + size / 2, cy2 = y0 + size / 2, sel = st.selected === i;
    ctx.fillStyle = '#3f3e42'; ctx.fillRect(x - 3, y0 - 3, size + 6, size + 6); ctx.lineWidth = 1; ctx.strokeStyle = '#1e1d20'; ctx.strokeRect(x - 2.5, y0 - 2.5, size + 5, size + 5);
    ctx.fillStyle = '#1e1a16'; ctx.fillRect(x, y0, size, size);
    if (sel) { ctx.lineWidth = 1.6; ctx.strokeStyle = GOLD; ctx.strokeRect(x + 1, y0 + 1, size - 2, size - 2); }
    for (const [nx, ny] of [[x - 1, y0 - 1], [x + size + 1, y0 - 1], [x - 1, y0 + size + 1], [x + size + 1, y0 + size + 1]]) nail(ctx, nx, ny);
    slotIcon(ctx, sp, slot, cx, cy2, 40, GOLD, HALO);
    if (slot.locked) lockOverlay(ctx, x, y0, size, size, '#cfc6b4');
    ctx.fillStyle = '#c9a24e'; ctx.fillRect(x + 1, y0 + 1, slot.key.length > 2 ? 22 : 13, 11);
    text(ctx, slot.key, x + 1 + (slot.key.length > 2 ? 11 : 6.5), y0 + 7, 7.5, INK);
    text(ctx, slot.name + (slot.cost ? `  ${slot.cost}` : ''), cx, y0 + size + 14, 7.5, slot.cost ? CREAM : CREAM, { halo: HALO });
  });
  ctx.drawImage(drawWoodTabCanvas(82, 26, 2, 'idle'), 12, H - 44 - 13, 82, 26);
  text(ctx, 'MENU (M)', 12 + 41 + 5, H - 44 + 0.5, 10, CREAM, { halo: HALO });
}

// --- H3 parchment scraps --------------------------------------------------
export function drawH3(ctx: Ctx, W: number, H: number, st: HudState, sp: Sprites) {
  const tag = (x: number, y: number, w: number, h: number) => ctx.drawImage(drawTagCanvas(w, h, 2), x - 1, y - 2, w + 4, h + 5);
  tag(10, 8, 196, 46);
  text(ctx, st.name, 22, 24, 12, INK, { align: 'left' });
  ctx.fillStyle = 'rgba(43,29,18,0.15)'; ctx.fillRect(22, 36, 172, 9);
  ctx.fillStyle = hpColor(st.hp); ctx.fillRect(22, 36, 172 * st.hp, 9);
  ctx.lineWidth = 1; ctx.strokeStyle = INK; ctx.strokeRect(22.5, 36.5, 171, 8);

  const rib = drawRibbonCanvas(150, 22, 2);
  ctx.drawImage(rib, W / 2 - rib.width / 4, 6, rib.width / 2, rib.height / 2);
  text(ctx, `WAVE ${st.wave}`, W / 2, 19, 12, CREAM, { family: 'Cinzel Decorative', halo: 'rgba(60,10,8,0.9)' });
  const spacing = 34, startX = W / 2 - ((st.nodes - 1) * spacing) / 2, ny0 = 44;
  ctx.lineWidth = 1.2; ctx.strokeStyle = INK; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(startX, ny0); ctx.lineTo(startX + (st.nodes - 1) * spacing, ny0); ctx.stroke(); ctx.setLineDash([]);
  for (let i = 0; i < st.nodes; i++) {
    const nx = startX + i * spacing, boss = i === st.nodes - 1, cur = i === st.wave - 1, done = i < st.wave - 1;
    ctx.beginPath(); ctx.arc(nx, ny0, 8.5, 0, Math.PI * 2); ctx.fillStyle = cur ? '#c23a2f' : done ? '#e0b43c' : boss ? INK : PARCHMENT_LIGHT; ctx.fill(); ctx.lineWidth = 1.1; ctx.strokeStyle = INK; ctx.stroke();
    if (boss) skull(ctx, nx, ny0, 5.5, cur || !done ? CREAM : INK);
    else text(ctx, String(i + 1), nx, ny0 + 0.5, 9.5, cur ? CREAM : INK);
  }
  parchmentFill(ctx, W / 2 - 210, 60, 420, 10, 3);
  ctx.fillStyle = '#b8862e'; ctx.fillRect(W / 2 - 210, 60, 420 * st.waveProgress, 10);
  ctx.lineWidth = 1; ctx.strokeStyle = INK; ctx.strokeRect(W / 2 - 209.5, 60.5, 419, 9);

  tag(W - 122, 8, 112, 30);
  coin(ctx, W - 26, 23, 10);
  text(ctx, String(st.money), W - 42, 23.5, 14, INK, { align: 'right' });
  ribbonButton(ctx, W - 122 - 10 - 52, 23, 92, 22, 'UPGRADES', true);

  tag(10, H - 58, 84, 26);
  text(ctx, 'MENU (M)', 52, H - 44.5, 10, INK);

  const tw = 50, th = 64, gap = 10, y0 = H - th - 12, x0 = W / 2 - (5 * tw + 4 * gap) / 2;
  SLOTS.forEach((slot, i) => {
    const x = x0 + i * (tw + gap), cx = x + tw / 2, sel = st.selected === i;
    tag(x, y0, tw, th);
    if (sel) { ctx.lineWidth = 1.6; ctx.strokeStyle = '#c23a2f'; ctx.strokeRect(x + 1, y0 + 1, tw - 2, th - 2); }
    slotIcon(ctx, sp, slot, cx, y0 + 24, 38, INK, 'rgba(255,240,210,0.9)');
    if (slot.locked) { ctx.fillStyle = 'rgba(43,29,18,0.35)'; ctx.fillRect(x + 1, y0 + 1, tw - 2, 42); padlock(ctx, cx, y0 + 22, PARCHMENT_LIGHT); }
    ctx.lineWidth = 0.7; ctx.strokeStyle = INK; ctx.strokeRect(x + 3.5, y0 + 3.5, slot.key.length > 2 ? 20 : 11, 10);
    text(ctx, slot.key, x + 3.5 + (slot.key.length > 2 ? 10 : 5.5), y0 + 9, 7, INK);
    text(ctx, slot.name, cx, y0 + 49, 7.5, INK);
    if (slot.cost) text(ctx, slot.cost, cx, y0 + 58, 7.5, '#8c2a22');
  });
}

export const DRAW: Record<HudId, (ctx: Ctx, W: number, H: number, st: HudState, sp: Sprites) => void> = { H1: drawH1, H2: drawH2, H3: drawH3 };
