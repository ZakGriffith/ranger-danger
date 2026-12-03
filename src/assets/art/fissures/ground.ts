import { FISSURES_PALETTE as palette } from './palette';
import { drawFissuresBone } from './paint';
import type { Point } from './quicksandGeometry';

const RESOLUTION = 2;
const CELL = 288;
function hash(x: number, y: number, salt = 0) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(salt, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}
function noise(x: number, y: number) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return (hash(ix, iy) * (1 - u) + hash(ix + 1, iy) * u) * (1 - v)
    + (hash(ix, iy + 1) * (1 - u) + hash(ix + 1, iy + 1) * u) * v;
}
function tone(x: number, y: number) {
  return .25 + noise(x / 125 + 2, y / 125 + 7) * .49 + noise(x / 35 + 20, y / 35 + 30) * .12
    + Math.sin(x * .019 + y * .011 + noise(x / 170, y / 170) * 5) * .03;
}
function node(x: number, y: number): Point {
  return [x * CELL + (hash(x, y, 41) - .5) * CELL * .55, y * CELL + (hash(x, y, 43) - .5) * CELL * .55];
}
function fracture(ctx: CanvasRenderingContext2D, points: Point[], width: number) {
  const trace = () => { ctx.beginPath(); ctx.moveTo(...points[0]); for (const p of points.slice(1)) ctx.lineTo(...p); };
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'bevel';
  trace(); ctx.strokeStyle = palette.crack; ctx.lineWidth = width + 4; ctx.globalAlpha = .12; ctx.stroke();
  trace(); ctx.strokeStyle = palette.crack; ctx.lineWidth = width; ctx.globalAlpha = .9; ctx.stroke();
  ctx.translate(0, -width * .45); trace(); ctx.strokeStyle = palette.rim; ctx.lineWidth = 1.2; ctx.globalAlpha = .7; ctx.stroke();
  ctx.translate(0, width * .45); trace(); ctx.strokeStyle = '#746b5d'; ctx.lineWidth = Math.max(.6, width * .28); ctx.globalAlpha = .6; ctx.stroke();
  ctx.restore();
}
function fissures(ctx: CanvasRenderingContext2D, x0: number, y0: number, width: number, height: number) {
  for (let y = Math.floor(y0 / CELL) - 2; y <= Math.ceil((y0 + height) / CELL) + 2; y++) {
    for (let x = Math.floor(x0 / CELL) - 2; x <= Math.ceil((x0 + width) / CELL) + 2; x++) {
      const a = node(x, y);
      for (const [dx, dy, salt] of [[1, 0, 83], [0, 1, 89]]) {
        if (hash(x, y, salt) < .18) continue;
        const b = node(x + dx, y + dy), vx = b[0] - a[0], vy = b[1] - a[1];
        const points: Point[] = [a];
        for (let i = 1; i < 4; i++) {
          const t = i / 4, jitter = (hash(x * 4 + i, y, salt + 2) - .5) * .1;
          points.push([a[0] + vx * t - vy * jitter, a[1] + vy * t + vx * jitter]);
        }
        points.push(b);
        const w = 1.2 + hash(x, y, salt + 4) * 1.8;
        fracture(ctx, points, w);
        if (hash(x, y, salt + 6) > .55) {
          const p = points[2], sign = hash(x, y, salt + 8) > .5 ? 1 : -1;
          fracture(ctx, [p, [p[0] + vy * .09 * sign, p[1] - vx * .09 * sign],
            [p[0] + vy * .16 * sign + 11, p[1] - vx * .16 * sign - 6]], w * .55);
        }
      }
      if (hash(x, y, 97) < .17) drawFissuresBone(ctx, a[0] + 54, a[1] + 75, .42);
      for (let i = 0; i < 7; i++) {
        const px = x * CELL + hash(x * 7 + i, y, 101) * CELL, py = y * CELL + hash(x, y * 7 + i, 103) * CELL;
        const r = .7 + hash(x + i, y, 107) * 2;
        ctx.fillStyle = palette.rock[2] + '35'; ctx.beginPath(); ctx.ellipse(px + .5, py + .5, r + .4, r * .45, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = palette.rock[0]; ctx.beginPath(); ctx.ellipse(px, py, r, r * .4, -.2, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
}

export function createFissuresGroundCanvas(x0: number, y0: number, width: number, height = width): HTMLCanvasElement {
  const pad = 8, w = width + pad * 2, h = height + pad * 2, left = x0 - pad, top = y0 - pad;
  const work = document.createElement('canvas'); work.width = w * RESOLUTION; work.height = h * RESOLUTION;
  const ctx = work.getContext('2d')!, pixels = ctx.createImageData(work.width, work.height);
  const gx = Math.floor(left / 8), gy = Math.floor(top / 8), cols = Math.ceil(w / 8) + 3, rows = Math.ceil(h / 8) + 3;
  const tones = new Float32Array(cols * rows);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) tones[y * cols + x] = tone((gx + x) * 8, (gy + y) * 8);
  for (let y = 0; y < work.height; y++) {
    const sy = (top + y / RESOLUTION) / 8 - gy, iy = Math.floor(sy), fy = sy - iy;
    for (let x = 0; x < work.width; x++) {
      const sx = (left + x / RESOLUTION) / 8 - gx, ix = Math.floor(sx), fx = sx - ix;
      const mix = (tones[iy * cols + ix] * (1 - fx) + tones[iy * cols + ix + 1] * fx) * (1 - fy)
        + (tones[(iy + 1) * cols + ix] * (1 - fx) + tones[(iy + 1) * cols + ix + 1] * fx) * fy;
      const i = (y * work.width + x) * 4;
      pixels.data[i] = 227 * mix + 190 * (1 - mix);
      pixels.data[i + 1] = 218 * mix + 180 * (1 - mix);
      pixels.data[i + 2] = 192 * mix + 154 * (1 - mix); pixels.data[i + 3] = 255;
    }
  }
  ctx.putImageData(pixels, 0, 0); ctx.scale(RESOLUTION, RESOLUTION); ctx.translate(-left, -top);
  fissures(ctx, left, top, w, h);
  const result = document.createElement('canvas'); result.width = width * RESOLUTION; result.height = height * RESOLUTION;
  result.getContext('2d')!.drawImage(work, pad * RESOLUTION, pad * RESOLUTION, result.width, result.height, 0, 0, result.width, result.height);
  return result;
}
