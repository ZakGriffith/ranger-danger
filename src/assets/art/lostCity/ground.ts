import { groundSurface, type GroundContext } from '../groundSurface';
import { desertHash as hash, desertNoise as noise } from '../desertNoise';
import { CFG } from '../../../config';
import { cityBlock, CITY_FOOTPRINTS } from '../../../terrain/lostCity';

function sunCourt(c: GroundContext, x: number, y: number) {
  c.save();
  c.translate(x, y);
  c.scale(1, .83);
  for (const [r, w, color] of [[106, 12, '#835f3a47'], [106, 8, '#ffe5ad96'],
    [89, 12, '#54776c7d'], [69, 3, '#ae773999'], [26, 5, '#77695089']] as const) {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.stroke();
  }
  for (let i = 0; i < 32; i++) {
    c.rotate(Math.PI / 16);
    c.fillStyle = '#fff2bb96';
    c.fillRect(-1, 81, 2, 16);
    if (i % 2) continue;
    c.fillStyle = i % 4 ? '#a65e346b' : '#49766b87';
    c.beginPath(); c.moveTo(-6, 34); c.lineTo(0, i % 4 ? 53 : 74); c.lineTo(7, 34); c.fill();
    c.fillStyle = '#ffeabe9e';
    c.beginPath(); c.moveTo(-6, 34); c.lineTo(0, i % 4 ? 53 : 74); c.lineTo(0, 34); c.fill();
  }
  c.restore();
}

export function createCityGround(x0: number, y0: number, extent: number) {
  const result = groundSurface(extent * 2, extent * 2);
  const c = result.getContext('2d')!;
  c.scale(2, 2); c.translate(-x0, -y0);
  const t = CFG.tile;
  const { sites, lane } = cityBlock(x0 / extent, y0 / extent);
  c.fillStyle = '#dba762'; c.fillRect(x0, y0, extent, extent);
  // Sample the same wind, paving courses and drift contours on either side of a chunk seam.
  for (let j = Math.floor(y0 / 24) - 1; j <= Math.ceil((y0 + extent) / 24); j++) {
    for (let i = Math.floor(x0 / 38) - 2; i <= Math.ceil((x0 + extent) / 38) + 1; i++) {
      const x = i * 38 + (j % 2 ? 19 : 0), y = j * 24;
      const dx = Math.abs(x + 19 - Math.round((x + 19) / extent) * extent);
      const dy = Math.abs(y + 12 - Math.round((y + 12) / extent) * extent);
      const avenue = Math.min(dx, dy, Math.abs(x + 19 - (lane + .5) * t) + 34);
      const wear = noise(x / 103, y / 84);
      const strength = Math.min(.95, (96 - avenue) / 58 + wear - .56);
      if (strength < .05) continue;
      c.globalAlpha = strength;
      const n = hash(i, j, 44);
      c.fillStyle = '#a47952';
      c.beginPath(); c.roundRect(x, y, 38, 24, 3); c.fill();
      c.fillStyle = n < .3 ? '#ceb186' : n < .7 ? '#dabf93' : '#e3c797';
      c.beginPath(); c.roundRect(x + 1, y + 1, 36.5, 22.5, 1 + n * 4); c.fill();
      c.fillStyle = '#ffedbe80'; c.fillRect(x + 4, y + 1, 30, 1.5);
      if (n < .18) {
        c.strokeStyle = '#84604077'; c.beginPath(); c.moveTo(x + 18, y);
        c.lineTo(x + 12, y + 10); c.lineTo(x + 16, y + 13); c.lineTo(x + 7, y + 23); c.stroke();
      }
    }
  }
  c.globalAlpha = 1;
  for (const x of [x0, x0 + extent]) for (const y of [y0, y0 + extent]) {
    if ((!x && !y) || (Math.hypot(x,y)>extent && hash(x, y, 17)<.10)) sunCourt(c, x, y);
  }
  for (let j = y0 / 128 - 2; j < (y0 + extent) / 128 + 2; j++) {
    for (let i = x0 / 128 - 2; i < (x0 + extent) / 128 + 2; i++) {
      const x = (i + hash(i, j, 6)) * 128, y = (j + hash(i, j, 7)) * 128;
      c.save(); c.translate(x, y); c.rotate(-.28 + .22 * Math.sin(y / 175)); c.scale(1, .45);
      const sand = c.createRadialGradient(0, 0, 4, 0, 0, 156);
      sand.addColorStop(0, '#efbc72dd'); sand.addColorStop(.5, '#e7b36687'); sand.addColorStop(1, '#dfa75500');
      c.fillStyle = sand; c.fillRect(-156, -156, 312, 312);
      for (let k = 0; k < (hash(i,j,15) < .48 ? 3 : 0); k++) {
        c.lineWidth = 2.2; c.strokeStyle = k % 2 ? '#ffda8e66' : '#b9754428';
        c.beginPath(); c.moveTo(-59 + k * 8, k * 14);
        c.quadraticCurveTo(1, 22 + k * 14, 48 - k * 4, k * 11); c.stroke();
      }
      c.restore();
    }
  }
  for (let i = 0; i < 460; i++) {
    const x = x0 + hash(x0, i, 33) * extent, y = y0 + hash(y0, i, 51) * extent;
    c.fillStyle = i % 3 ? '#915d383b' : '#ffe7a576';
    c.fillRect(x, y, i % 4 + 1, 1.3);
  }
  for (const site of sites) {
    const [w,h] = CITY_FOOTPRINTS[site.kind];
    const x = site.x * t, y = (site.y + h) * t;
    c.fillStyle = '#783e2e30';
    c.beginPath(); c.ellipse(x + w*t*.52, y - 3, w*t*.57, 13, 0, 0, 2*Math.PI); c.fill();
    for (let i = 0; i < 10; i++) {
      const px = x + hash(site.y, i, 24) * w*t, py = y + hash(site.x, i, 25)*15;
      const r = hash(site.x, i, 14) * 5 + 1;
      c.fillStyle = '#92643e91'; c.beginPath(); c.ellipse(px, py, r*.86, r*.51, .3, 0, 2*Math.PI); c.fill();
      c.fillStyle = '#eac88a'; c.beginPath(); c.ellipse(px-1, py-1, r*.79, r*.41, .3, 0, 2*Math.PI); c.fill();
    }
  }
  return result;
}
