import { drawCrystalTower } from './crystalTowers';
import { CFG } from '../../config';
import { drawArrowTowerBase } from './arrowTower/base';
import { drawArrowTowerArcher } from './arrowTower/archer';
import { drawFoundryBase } from './cannonTower/foundry';
import { drawCannonTowerGun } from './cannonTower/gun';
import { CANNON_TOWER_DECK_Y, CANNON_TOWER_WEAPON_SIZE_MULTIPLIER } from './cannonTower/base';
import { drawFieldstoneWall, WALL_TEXTURE_SIZE } from './fieldstone';

export const EQUIPMENT = {
  frame: '#241e17', panel: '#3a3e2b', panelHover: '#526044',
  slot: '#343d2a', slotHover: '#536444', key: '#d6c398',
  boss: '#79443a', complete: '#819253', gold: '#dfc58a', cream: '#efe1bb',
  halo: '#192014', muted: '#b7ad8e',
} as const;

export const EQUIPMENT_INT = {
  frame: 0x241e17, panel: 0x343c2b, slot: 0x252e21, brass: 0xa48c54,
  boss: 0x79443a, bossActive: 0xb86a4f, complete: 0x819253, wave: 0x83985b,
} as const;

export const HUD_FONT = 'Georgia, Times New Roman, serif';

function canvasOf(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  return [c, c.getContext('2d')!];
}

export function drawEquipmentPaneCanvas(w: number, h: number, sf: number, color: string, selected?: string): HTMLCanvasElement {
  const [c, ctx] = canvasOf((w + 4) * sf, (h + 4) * sf);
  ctx.scale(sf, sf);
  ctx.fillStyle = '#1a2117'; ctx.beginPath(); ctx.roundRect(2, 4, w, h, 3); ctx.fill();
  ctx.beginPath(); ctx.roundRect(2, 2, w, h, 3);
  ctx.fillStyle = color; ctx.fill();
  const light = ctx.createLinearGradient(0, 2, w, h);
  light.addColorStop(0, 'rgba(204,175,111,0.16)'); light.addColorStop(0.5, 'rgba(0,0,0,0)'); light.addColorStop(1, 'rgba(0,0,0,0.2)');
  ctx.fillStyle = light; ctx.fill();
  ctx.lineWidth = 1.8; ctx.strokeStyle = selected ?? EQUIPMENT.frame; ctx.stroke();
  ctx.lineWidth = 0.7; ctx.strokeStyle = selected ? '#e0ce97' : '#a08a5b';
  ctx.beginPath(); ctx.roundRect(3.5, 3.5, w - 3, h - 3, 2); ctx.stroke();
  ctx.strokeStyle = '#151d12'; ctx.beginPath(); ctx.moveTo(5, h); ctx.lineTo(w - 1, h); ctx.stroke();
  if (w > 60 && h > 18) {
    for (const x of [7, w - 3]) {
      ctx.fillStyle = '#171d13'; ctx.beginPath(); ctx.arc(x, 7.5, 1.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#bfa26a'; ctx.beginPath(); ctx.arc(x, 7, 0.8, 0, Math.PI * 2); ctx.fill();
    }
  }
  return c;
}

export function drawWaveMarkerCanvas(sf: number, color: number): HTMLCanvasElement {
  const [c, ctx] = canvasOf(30 * sf, 14 * sf);
  ctx.scale(sf, sf);
  ctx.fillStyle = '#172014'; ctx.beginPath(); ctx.roundRect(1, 3, 28, 10, 5); ctx.fill();
  ctx.beginPath(); ctx.roundRect(1, 1, 28, 10, 5);
  ctx.fillStyle = `#${color.toString(16).padStart(6, '0')}`; ctx.fill();
  ctx.save(); ctx.clip();
  const light = ctx.createLinearGradient(0, 1, 0, 11);
  light.addColorStop(0, 'rgba(246,225,170,0.36)');
  light.addColorStop(0.4, 'rgba(246,225,170,0.06)');
  light.addColorStop(1, 'rgba(14,23,11,0.38)');
  ctx.fillStyle = light; ctx.fillRect(1, 1, 28, 10);
  ctx.restore();
  ctx.strokeStyle = '#27271a'; ctx.lineWidth = 1; ctx.stroke();
  ctx.beginPath(); ctx.roundRect(2.2, 2.2, 25.6, 7.6, 3.8);
  ctx.lineWidth = 0.6; ctx.strokeStyle = '#baa16b'; ctx.stroke();
  ctx.strokeStyle = 'rgba(246,228,186,0.5)'; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(7, 3.3); ctx.lineTo(23, 3.3); ctx.stroke();
  return c;
}

export function drawEquipmentKeyCanvas(w: number, sf: number): HTMLCanvasElement {
  const [c, ctx] = canvasOf((w + 4) * sf, 15 * sf); ctx.scale(sf, sf);
  const fill = ctx.createLinearGradient(0, 0, 0, 15);
  fill.addColorStop(0, '#f0e0b7'); fill.addColorStop(1, '#baa477');
  ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(1, 1, w + 2, 13, 2); ctx.fill();
  ctx.lineWidth = 0.8; ctx.strokeStyle = '#433d28'; ctx.stroke();
  return c;
}

export function drawGoldCoinCanvas(r: number, sf: number): HTMLCanvasElement {
  const [c, ctx] = canvasOf((r * 2 + 4) * sf, (r * 2 + 4) * sf);
  ctx.scale(sf, sf);
  const cx = r + 2, cy = r + 2;
  const metal = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, 0, cx, cy, r);
  metal.addColorStop(0, '#f1d68a'); metal.addColorStop(0.7, '#bd984e'); metal.addColorStop(1, '#8e692c');
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = metal; ctx.fill();
  ctx.lineWidth = 1; ctx.strokeStyle = '#6d512a'; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, r - 2, 0, Math.PI * 2); ctx.strokeStyle = '#f1dca0'; ctx.lineWidth = 0.7; ctx.stroke();
  ctx.fillStyle = '#8b6b31'; ctx.beginPath();
  ctx.moveTo(cx, cy - r * 0.6); ctx.lineTo(cx + r * 0.2, cy - r * 0.2); ctx.lineTo(cx + r * 0.55, cy);
  ctx.lineTo(cx + r * 0.2, cy + r * 0.2); ctx.lineTo(cx, cy + r * 0.6);
  ctx.lineTo(cx - r * 0.2, cy + r * 0.2); ctx.lineTo(cx - r * 0.55, cy); ctx.lineTo(cx - r * 0.2, cy - r * 0.2); ctx.closePath(); ctx.fill();
  return c;
}

export type HotbarIcon = 'arrow' | 'cannon' | 'laser' | 'lightning' | 'wall';

/** A hotbar icon: the tower or wall drawn from its own art at a size that fits a px square. */
export function drawHotbarIconCanvas(kind: HotbarIcon, px: number, sf: number, tier: 0 | 1 | 2 = 0): HTMLCanvasElement {
  const D = 4;
  const [big, b] = canvasOf(80 * D, 100 * D);
  if (kind === 'arrow') {
    b.translate(40 * D, 88 * D);
    b.save(); b.scale(0.4 * D, 0.4 * D); drawArrowTowerBase(b, tier); b.restore();
    b.translate(0, -33.6 * D); b.scale(0.4 * D, 0.4 * D); drawArrowTowerArcher(b, tier, 0, 0, 0);
  } else if (kind === 'cannon') {
    b.translate(40 * D, 90 * D); b.scale(0.4 * D, 0.4 * D);
    drawFoundryBase(b, tier);
    b.translate(0, CANNON_TOWER_DECK_Y); b.scale(CANNON_TOWER_WEAPON_SIZE_MULTIPLIER, CANNON_TOWER_WEAPON_SIZE_MULTIPLIER);
    drawCannonTowerGun(b, tier, 0, 0);
  } else if (kind === 'laser' || kind === 'lightning') {
    b.scale(D, D); b.translate(40, 54);
    drawCrystalTower(b, kind, tier, 'full');
  } else {
    b.scale(D, D); b.translate(40 - WALL_TEXTURE_SIZE / 2 + (WALL_TEXTURE_SIZE - CFG.tile) / 2, 50 - WALL_TEXTURE_SIZE / 2 + (WALL_TEXTURE_SIZE - CFG.tile) / 2);
    drawFieldstoneWall(b, 0);
  }
  const d = b.getImageData(0, 0, big.width, big.height).data;
  let x0 = big.width, y0 = big.height, x1 = 0, y1 = 0;
  for (let y = 0; y < big.height; y++) for (let x = 0; x < big.width; x++) {
    if (d[(y * big.width + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
  const contentSize = kind === 'wall' ? px * 0.78 : px - 6;
  const fit = contentSize / Math.max(bw, bh);
  const [c, ctx] = canvasOf(px * sf, px * sf);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  const dw = bw * fit * sf, dh = bh * fit * sf;
  ctx.drawImage(big, x0, y0, bw, bh, (px * sf - dw) / 2, (px * sf - dh) / 2 + (kind === 'wall' ? 0 : -sf), dw, dh);
  return c;
}
