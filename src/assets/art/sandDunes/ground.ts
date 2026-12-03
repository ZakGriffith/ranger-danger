import { desertHash as hash, desertNoise as noise } from '../desertNoise';
import { drawFissuresBone } from '../fissures/paint';

function tone(x: number, y: number) {
  const sweep = x / 175 + y / 112 + Math.sin(y / 290) * .8 + noise(x / 320, y / 320) * 1.7;
  const wave = Math.sin(sweep), leeward = Math.pow(Math.max(0, wave), 5);
  return .56 + wave * .24 - leeward * .27 + noise(x / 110 + 8, y / 110 + 4) * .14;
}

export function createDunesGroundCanvas(x0: number, y0: number, width: number, height = width): HTMLCanvasElement {
  const pad = 8, left = x0 - pad, top = y0 - pad, w = width + pad * 2, h = height + pad * 2;
  const work = document.createElement('canvas'); work.width = w * 2; work.height = h * 2;
  const ctx = work.getContext('2d')!, pixels = ctx.createImageData(work.width, work.height);
  const gx = Math.floor(left / 4), gy = Math.floor(top / 4), cols = Math.ceil(w / 4) + 3, rows = Math.ceil(h / 4) + 3;
  const tones = new Float32Array(cols * rows);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) tones[y * cols + x] = tone((gx + x) * 4, (gy + y) * 4);
  for (let y = 0; y < work.height; y++) {
    const sy = (top + y / 2) / 4 - gy, iy = Math.floor(sy), fy = sy - iy;
    for (let x = 0; x < work.width; x++) {
      const sx = (left + x / 2) / 4 - gx, ix = Math.floor(sx), fx = sx - ix;
      const mix = (tones[iy * cols + ix] * (1 - fx) + tones[iy * cols + ix + 1] * fx) * (1 - fy)
        + (tones[(iy + 1) * cols + ix] * (1 - fx) + tones[(iy + 1) * cols + ix + 1] * fx) * fy;
      const i = (y * work.width + x) * 4;
      pixels.data[i] = 239 * mix + 182 * (1 - mix);
      pixels.data[i + 1] = 215 * mix + 151 * (1 - mix);
      pixels.data[i + 2] = 164 * mix + 103 * (1 - mix); pixels.data[i + 3] = 255;
    }
  }
  ctx.putImageData(pixels, 0, 0); ctx.scale(2, 2); ctx.translate(-left, -top);
  for (let cy = Math.floor(top / 192) - 1; cy <= Math.ceil((top + h) / 192) + 1; cy++) {
    for (let cx = Math.floor(left / 192) - 1; cx <= Math.ceil((left + w) / 192) + 1; cx++) {
      const x = cx * 192 + hash(cx, cy, 201) * 150, y = cy * 192 + hash(cx, cy, 203) * 150;
      ctx.lineCap = 'round';
      for (let i = 0; i < 5; i++) {
        const yy = y + i * 7, length = 19 + Math.sin(i * .8) * 11;
        ctx.beginPath(); ctx.moveTo(x, yy); ctx.bezierCurveTo(x + length * .5, yy - 3, x + length, yy - 1, x + length + 7, yy + 1);
        ctx.strokeStyle = '#f5dfaf60'; ctx.lineWidth = 1; ctx.stroke();
      }
      if (hash(cx, cy, 205) < .13) drawFissuresBone(ctx, x + 70, y + 50, .5);
      if (hash(cx, cy, 207) < .24) {
        ctx.fillStyle = '#8a765935'; ctx.beginPath(); ctx.ellipse(x + 45, y + 95, 11, 3, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#96774d'; ctx.lineWidth = 1;
        for (let i = 0; i < 5; i++) {
          ctx.beginPath(); ctx.moveTo(x + 45, y + 95); ctx.quadraticCurveTo(x + 42 + i * 2, y + 85, x + 35 + i * 5, y + 81 + i % 2 * 4); ctx.stroke();
        }
      }
      ctx.fillStyle = '#f0d9a7';
      for (let i = 0; i < 4; i++) {
        const px = x + hash(cx * 4 + i, cy, 211) * 110, py = y + hash(cx, cy * 4 + i, 213) * 110;
        ctx.beginPath(); ctx.ellipse(px, py, 1.6, .8, -.2, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  const result = document.createElement('canvas'); result.width = width * 2; result.height = height * 2;
  result.getContext('2d')!.drawImage(work, pad * 2, pad * 2, result.width, result.height, 0, 0, result.width, result.height);
  return result;
}
