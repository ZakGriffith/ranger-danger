import { CFG } from '../../config';
import { drawArrowTowerBase } from './arrowTower/base';
import { drawArrowTowerArcher } from './arrowTower/archer';
import { drawFoundryBase } from './cannonTower/foundry';
import { drawCannonTowerGun } from './cannonTower/gun';
import { CANNON_TOWER_DECK_Y, CANNON_TOWER_WEAPON_SIZE_MULTIPLIER } from './cannonTower/base';
import { drawFieldstoneWall, WALL_TEXTURE_SIZE } from './fieldstone';

/**
 * Leaded glass: the in-game chrome. Panes of coloured glass held in black
 * lead, drawn in base px on a ctx scaled by sf, so the HUD stays crisp at
 * any canvas size.
 */

export const GLASS = {
  lead: '#141414',
  blue: 'rgba(28,46,92,0.88)',
  blueHover: 'rgba(58,79,168,0.9)',
  smoke: 'rgba(20,24,40,0.85)',
  smokeHover: 'rgba(34,40,64,0.88)',
  amber: '#c98a1e',
  ruby: '#9b1c2a',
  emerald: '#1f6a3a',
  sapphire: '#3a4fa8',
  gold: '#f3d27a',
  cream: '#fff4d6',
  halo: '#080a14',
  muted: '#9aa6c4',
} as const;

/** The same tints as packed ints, for Graphics fills. */
export const GLASS_INT = {
  lead: 0x141414,
  blue: 0x1c2e5c,
  smoke: 0x141828,
  amber: 0xc98a1e,
  ruby: 0x9b1c2a,
  rubyLit: 0xd93a3a,
  emerald: 0x1f6a3a,
  sapphire: 0x3a4fa8,
  wave: 0x4f7fb0,
} as const;

export const HUD_FONT = 'Cinzel, Georgia, serif';

function canvasOf(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  return [c, c.getContext('2d')!];
}

function glass(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color; ctx.fillRect(x, y, w, h);
  const g = ctx.createLinearGradient(x, y, x + w * 0.4, y + h);
  g.addColorStop(0, 'rgba(255,255,255,0.22)'); g.addColorStop(0.35, 'rgba(255,255,255,0.04)'); g.addColorStop(1, 'rgba(0,0,0,0.18)');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
}
function lead(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, t = 2.4) {
  ctx.lineWidth = t; ctx.strokeStyle = GLASS.lead; ctx.strokeRect(x, y, w, h);
  ctx.lineWidth = 0.6; ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.strokeRect(x - t / 2 + 0.3, y - t / 2 + 0.3, w + t - 0.6, h + t - 0.6);
}

/** A pane of glass in its lead; w x h is the pane, the canvas adds 2 px of lead all round. */
export function drawGlassPaneCanvas(w: number, h: number, sf: number, color: string, inner?: string): HTMLCanvasElement {
  const [c, ctx] = canvasOf((w + 4) * sf, (h + 4) * sf);
  ctx.scale(sf, sf);
  glass(ctx, 2, 2, w, h, color);
  lead(ctx, 2, 2, w, h);
  if (inner) { ctx.lineWidth = 1.6; ctx.strokeStyle = inner; ctx.strokeRect(4.5, 4.5, w - 5, h - 5); }
  return c;
}

/** A round glass gem in lead; r in base px. */
export function drawGlassGemCanvas(r: number, sf: number, color: string): HTMLCanvasElement {
  const [c, ctx] = canvasOf((r * 2 + 4) * sf, (r * 2 + 4) * sf);
  ctx.scale(sf, sf);
  const cx = r + 2, cy = r + 2;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill();
  const g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.35, 1, cx, cy, r);
  g.addColorStop(0, 'rgba(255,255,255,0.35)'); g.addColorStop(0.6, 'rgba(255,255,255,0.02)'); g.addColorStop(1, 'rgba(0,0,0,0.25)');
  ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = GLASS.lead; ctx.stroke();
  return c;
}

/** The gold coin beside the purse. */
export function drawGoldCoinCanvas(r: number, sf: number): HTMLCanvasElement {
  const [c, ctx] = canvasOf((r * 2 + 4) * sf, (r * 2 + 4) * sf);
  ctx.scale(sf, sf);
  const cx = r + 2, cy = r + 2;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = '#8a6a1a'; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = '#2b1d12'; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, r - 3, 0, Math.PI * 2); ctx.fillStyle = '#e0b43c'; ctx.fill(); ctx.lineWidth = 0.8; ctx.strokeStyle = '#8a6a1a'; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.arc(cx - r * 0.35, cy - r * 0.35, r * 0.22, 0, Math.PI * 2); ctx.fill();
  ctx.font = `700 ${r * 1.1}px ${HUD_FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#2b1d12'; ctx.fillText('$', cx, cy + 0.5);
  return c;
}

export type HotbarIcon = 'arrow' | 'cannon' | 'wall';

/** A hotbar icon: the tower or wall drawn from its own art at a size that fits a px square. */
export function drawHotbarIconCanvas(kind: HotbarIcon, px: number, sf: number): HTMLCanvasElement {
  const D = 4;
  const [big, b] = canvasOf(80 * D, 100 * D);
  if (kind === 'arrow') {
    b.translate(40 * D, 88 * D);
    b.save(); b.scale(0.4 * D, 0.4 * D); drawArrowTowerBase(b, 0); b.restore();
    b.translate(0, -33.6 * D); b.scale(0.4 * D, 0.4 * D); drawArrowTowerArcher(b, 0, -Math.PI / 2, 0, 0);
  } else if (kind === 'cannon') {
    b.translate(40 * D, 90 * D); b.scale(0.4 * D, 0.4 * D);
    drawFoundryBase(b, 0);
    b.translate(0, CANNON_TOWER_DECK_Y); b.scale(CANNON_TOWER_WEAPON_SIZE_MULTIPLIER, CANNON_TOWER_WEAPON_SIZE_MULTIPLIER);
    drawCannonTowerGun(b, 0, -Math.PI / 2, 0);
  } else {
    b.scale(D, D); b.translate(40 - WALL_TEXTURE_SIZE / 2 + (WALL_TEXTURE_SIZE - CFG.tile) / 2, 50 - WALL_TEXTURE_SIZE / 2 + (WALL_TEXTURE_SIZE - CFG.tile) / 2);
    drawFieldstoneWall(b, 0, false);
  }
  const d = b.getImageData(0, 0, big.width, big.height).data;
  let x0 = big.width, y0 = big.height, x1 = 0, y1 = 0;
  for (let y = 0; y < big.height; y++) for (let x = 0; x < big.width; x++) {
    if (d[(y * big.width + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
  const fit = (kind === 'wall' ? 0.78 : 1.08) * px / Math.max(bw, bh);
  const [c, ctx] = canvasOf(px * sf, px * sf);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  const dw = bw * fit * sf, dh = bh * fit * sf;
  ctx.drawImage(big, x0, y0, bw, bh, (px * sf - dw) / 2, (px * sf - dh) / 2 + (kind === 'wall' ? 0 : 2 * sf), dw, dh);
  return c;
}
