import type { GroundContext } from './groundSurface';
import { forestLandmarkTile } from '../../terrain/forestLandmarks';

function polygon(ctx: GroundContext, points: number[][], fill: string) {
  ctx.fillStyle = fill; ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath(); ctx.fill();
}

function moss(ctx: GroundContext, random: () => number, count: number) {
  for (let i = 0; i < count; i++) {
    const x = random() * 32, y = random() * 32;
    ctx.fillStyle = ['#3b4c32', '#52633d', '#70804d'][i % 3];
    ctx.beginPath(); ctx.ellipse(x, y, 2 + random() * 4, 1 + random() * 2, random() * 2, 0, Math.PI * 2); ctx.fill();
  }
}

export function paintForestLandmarks(ctx: GroundContext, levelId: number, chunkX: number, chunkY: number, chunkSize: number, tilePx: number) {
  ctx.save();
  ctx.scale(tilePx / 32, tilePx / 32);
  for (let y = 0; y < chunkSize; y++) for (let x = 0; x < chunkSize; x++) {
    const gx = chunkX * chunkSize + x, gy = chunkY * chunkSize + y;
    const tile = forestLandmarkTile(levelId, gx, gy);
    if (tile === 'forest') continue;
    const px = x * 32, py = y * 32;
    const seed = (Math.imul(gx, 73856093) ^ Math.imul(gy, 19349669)) >>> 0;
    let state = seed;
    const random = () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 4294967296;
    };
    ctx.save(); ctx.translate(px, py);
    if (tile === 'clearing') {
      const distance = Math.hypot(gx, gy);
      ctx.fillStyle = `rgba(43,45,38,${.5 * Math.max(0, 1 - distance / 13)})`;
      ctx.fillRect(0, 0, 32, 32);
      if (distance < 7 && seed % 7 === 0) {
        ctx.strokeStyle = '#837d65'; ctx.lineWidth = 1.1;
        const x = 5 + random() * 20, y = 5 + random() * 20;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 5, y - 3); ctx.lineTo(x + 9, y - 2); ctx.stroke();
      }
    } else if (tile === 'stone') {
      ctx.fillStyle = 'rgba(23,27,26,.55)'; ctx.beginPath(); ctx.ellipse(17, 24, 15, 8, .2, 0, Math.PI * 2); ctx.fill();
      polygon(ctx, [[1,12],[5,3],[16,0],[28,4],[31,14],[29,30],[7,32],[1,25]], '#33383a');
      polygon(ctx, [[3,12],[7,4],[16,2],[25,5],[29,15],[26,28],[8,29],[3,24]], '#747b70');
      polygon(ctx, [[7,4],[16,2],[25,5],[21,12],[8,15],[3,12]], '#adb09a');
      polygon(ctx, [[21,12],[25,5],[29,15],[26,28],[18,28]], '#505951');
      ctx.strokeStyle = '#3b4540'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(15,13); ctx.lineTo(15,25); ctx.moveTo(15,18); ctx.lineTo(8,14); ctx.lineTo(7,9); ctx.moveTo(15,18); ctx.lineTo(21,13); ctx.lineTo(22,9); ctx.stroke();
      ctx.strokeStyle = '#b6b49a'; ctx.lineWidth = .6;
      ctx.beginPath(); ctx.moveTo(16,14); ctx.lineTo(16,24); ctx.stroke();
      moss(ctx, random, 4);
    }
    ctx.restore();
  }
  ctx.restore();
}
