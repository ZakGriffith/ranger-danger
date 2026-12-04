import { desertHash as hash, desertNoise as noise } from '../desertNoise';
import { CFG } from '../../../config';
import { templeMosaicTile } from './layout';

export function createTempleGroundCanvas(x0: number, y0: number, width: number, height = width): HTMLCanvasElement {
  const pad = 12, left = x0 - pad, top = y0 - pad, w = width + pad * 2, h = height + pad * 2;
  const canvas = document.createElement('canvas'); canvas.width = w * 2; canvas.height = h * 2;
  const ctx = canvas.getContext('2d')!; ctx.scale(2, 2); ctx.translate(-left, -top);
  ctx.fillStyle = '#c7b486'; ctx.fillRect(left, top, w, h);
  const sx = 80, sy = 64;
  for (let gy = Math.floor(top / sy) - 1; gy <= Math.ceil((top + h) / sy); gy++) {
    for (let gx = Math.floor(left / sx) - 1; gx <= Math.ceil((left + w) / sx); gx++) {
      const x = gx * sx + (gy % 2 ? sx / 2 : 0), y = gy * sy;
      const n = hash(gx, gy, 501), warmth = Math.round(n * 12);
      ctx.fillStyle = `rgb(${186 + warmth},${175 + warmth},${145 + warmth})`;
      ctx.beginPath(); ctx.roundRect(x + 1.3, y + 1.2, sx - 2.6, sy - 2.4, 2); ctx.fill();
      ctx.strokeStyle = '#f1e3bf48'; ctx.lineWidth = 1.2; ctx.beginPath();
      ctx.moveTo(x + 3, y + sy - 3); ctx.lineTo(x + 3, y + 3); ctx.lineTo(x + sx - 3, y + 3); ctx.stroke();
      ctx.strokeStyle = '#756d5738'; ctx.lineWidth = 1; ctx.beginPath();
      ctx.moveTo(x + 2, y + sy - 1); ctx.lineTo(x + sx - 1, y + sy - 1); ctx.lineTo(x + sx - 1, y + 2); ctx.stroke();
      if (n < .3) {
        ctx.strokeStyle = '#7d755b75'; ctx.lineWidth = .85; ctx.beginPath();
        ctx.moveTo(x + sx * .25, y + 2); ctx.lineTo(x + sx * .32, y + 17); ctx.lineTo(x + sx * .27, y + 24);
        ctx.lineTo(x + sx * .39, y + 36); if (n < .12) ctx.lineTo(x + sx * .31, y + sy); ctx.stroke();
      }
      const erosion = noise(x / 150 + 4, y / 150 + 9);
      if (erosion > .57) {
        const g = ctx.createRadialGradient(x + sx / 2, y + sy / 2, 5, x + sx / 2, y + sy / 2, sx * .75);
        g.addColorStop(0, '#e4cc96b0'); g.addColorStop(1, '#e4cc9600'); ctx.fillStyle = g; ctx.fillRect(x - 18, y - 18, sx + 36, sy + 36);
      }
    }
  }
  const chunkWidth = CFG.chunkSize * CFG.tile;
  for (let cy = Math.floor(top / chunkWidth) - 1; cy <= Math.ceil((top + h) / chunkWidth); cy++) {
    for (let cx = Math.floor(left / chunkWidth) - 1; cx <= Math.ceil((left + w) / chunkWidth); cx++) {
      const mosaic = templeMosaicTile(cx, cy);
      const x = (mosaic.x + .5) * CFG.tile, y = (mosaic.y + .5) * CFG.tile;
      ctx.save(); ctx.translate(x, y);
      ctx.strokeStyle = '#8f876955'; ctx.lineWidth = 3; ctx.strokeRect(-112, -112, 224, 224);
      ctx.strokeStyle = '#eadab055'; ctx.lineWidth = 2; ctx.strokeRect(-107, -107, 214, 214);
      ctx.fillStyle = '#8e9a8740'; ctx.beginPath();
      for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = i % 2 ? 29 : 58;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#f0dfb470'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 68, 0, Math.PI * 2); ctx.strokeStyle = '#987e5655'; ctx.lineWidth = 3; ctx.stroke();
      ctx.restore();
      for (let i = 0; i < 3; i++) {
        const px = (cx + hash(cx * 3 + i, cy, 511)) * chunkWidth;
        const py = (cy + hash(cx, cy * 3 + i, 513)) * chunkWidth;
        const g = ctx.createRadialGradient(px, py, 4, px, py, 72); g.addColorStop(0, '#e6ce9b80'); g.addColorStop(1, '#e6ce9b00');
        ctx.fillStyle = g; ctx.fillRect(px - 72, py - 72, 144, 144);
      }
    }
  }
  const result = document.createElement('canvas'); result.width = width * 2; result.height = height * 2;
  result.getContext('2d')!.drawImage(canvas, pad * 2, pad * 2, result.width, result.height, 0, 0, result.width, result.height);
  return result;
}
