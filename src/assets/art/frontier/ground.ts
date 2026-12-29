import { CFG } from '../../../config';
import { paintVent } from './frost';
import { frontierBlock, frostVents, type Site, type Rift } from '../../../terrain/frontier/layout';
import { desertHash as hash, desertNoise as noise } from '../desertNoise';
import { groundSurface, type GroundContext } from '../groundSurface';

type Trio = [string, string, string];
const floors: Record<number, Trio> = {
  9: ['#826043', '#cba164', '#eec889'],
  23: ['#302b45', '#57425a', '#806078'],
  24: ['#212335', '#3f394c', '#62516b'],
  10: ['#285179', '#517ea0', '#81b4c9'],
  11: ['#4593af', '#8cc8d8', '#d5edf1'],
  12: ['#6790ac', '#b3cdde', '#e5f2f3'],
  13: ['#233c61', '#386382', '#6089a0'],
  14: ['#392e3e', '#76504a', '#a97856'],
  15: ['#302538', '#584049', '#805247'],
  16: ['#241d32', '#4b313b', '#764043'],
  17: ['#201e31', '#3e3548', '#5d4850'],
};

const banks: Record<Rift, string[]> = {
  lake: ['#45698a', '#e9ffff', '#92d3df', '#194470', '#18658a', '#0c375c', '#67c6d5'],
  abyss: ['#182039', '#95e8ff', '#4379a2', '#223957', '#132440', '#0d142b', '#476489'],
  lava: ['#251728', '#93604b', '#452534', '#ff893a', '#ff681f', '#c33019', '#ffda52'],
  mire: ['#262339', '#72614d', '#43403a', '#b8cd4e', '#768833', '#3d562f', '#cced71'],
};

function fissure(c: GroundContext, site: Site, kind: Rift) {
  const w = site.w * CFG.tile, h = site.h * CFG.tile;
  const [edge, lip, cliff, rim, high, low, glint] = banks[kind];
  c.save(); c.translate(site.x * CFG.tile + w / 2, site.y * CFG.tile + h / 2);
  const outline = new Path2D();
  const seed = site.x * 17 + site.y;
  const points = Math.ceil((w + h) / 6);
  // Round the corners without eroding the centres of blocked tiles.
  for (let i = 0; i < points; i++) {
    const a = i * 2 * Math.PI / points;
    const u = Math.cos(a), v = Math.sin(a);
    const scale = 1 / Math.pow(u ** 4 + v ** 4, .25);
    const jitter = 5 * Math.sin(a * 5 + seed) + 9 * hash(i, 2, seed) - 5;
    const x = u * scale * (w / 2 - 5 + jitter);
    const y = v * scale * (h / 2 - 5 + jitter);
    if (i === 0) outline.moveTo(x, y); else outline.lineTo(x, y);
  }
  outline.closePath();
  c.lineJoin = 'round';
  for (const [width, color] of [[38, edge + '1a'], [21, edge + '32'], [12, edge], [8, lip], [3, cliff]] as const) {
    c.lineWidth = width; c.strokeStyle = color; c.stroke(outline);
  }
  c.clip(outline);
  const g = c.createLinearGradient(0, -h / 2, 0, h / 2);
  g.addColorStop(0, low); g.addColorStop(.4, high); g.addColorStop(1, low);
  c.fillStyle = g; c.fill(outline);
  c.fillStyle = cliff;
  for (let i = 0; i < w; i += 10) {
    const length = 9 + hash(i, 7, seed) * 19;
    c.beginPath(); c.moveTo(i - w / 2 - 6, -h / 2); c.lineTo(i - w / 2 + 2, length - h / 2);
    c.lineTo(i - w / 2 + 9, -h / 2); c.fill();
  }
  c.lineWidth = 10; c.strokeStyle = cliff; c.stroke(outline);
  c.lineWidth = 4; c.strokeStyle = rim; c.stroke(outline);
  if (kind === 'lava') {
    for (let i = 0; i < w * h / 310; i++) {
      const x = (hash(i, 5, seed) - .5) * w, y = (hash(i, 6, seed) - .5) * h;
      const r = hash(i, 8, seed) * 16 + 5;
      c.beginPath();
      c.ellipse(x, y, r, r * .47, hash(i, 2, seed) - .5, 0, 2 * Math.PI);
      c.fillStyle = i % 3 ? '#ed401a99' : '#ffbc3499';
      c.fill();
    }
  }
  // Break up the surface with drifting ice, cooled basalt, or lily pads.
  for (let i = 0; i < w * h / 620; i++) {
    const x = (hash(i, 9, seed) - .5) * w, y = (hash(i, 10, seed) - .5) * h;
    const radius = hash(i, 11, seed) * 12 + 4;
    const burn = kind === 'lava', pool = kind === 'mire';
    c.save(); c.translate(x, y); c.rotate(hash(i, 3, seed) * .9 - .45);
    c.scale(radius, radius * .58);
    const chip = new Path2D(pool ? 'M0 0 L1 -.35 Q.3 -1.5 -1 -.3 Q-1 1.6 .8 .35Z' :
      'M-1 -.15 L-.6 -.93 L.28 -1 L1 -.3 L.55 .6 L-.62 .75Z');
    c.fillStyle = burn ? '#ffcc42' : edge;
    c.translate(0, .34); c.fill(chip);
    c.translate(0, -.34); c.fillStyle = burn ? '#9c3027' : cliff;
    c.fill(chip);
    c.scale(.78, .75);
    c.fillStyle = burn ? '#542234' : lip;
    c.fill(chip);
    c.restore();
  }
  for (let i = 0; i < 34; i++) {
    const x = (hash(i, 1, seed) - .5) * w, y = (hash(i, 2, seed) - .5) * h;
    const r = hash(i, 3, seed) * 6 + 2;
    c.fillStyle = i % 3 === 0 ? glint + '99' : low + 'a4';
    c.beginPath(); c.ellipse(x, y, r, kind === 'mire' ? r * .62 : 1.5, 0, 0, 2 * Math.PI); c.fill();
  }
  c.restore();
}

function flagstones(c: GroundContext, left: number, top: number, right: number, bottom: number, id: number) {
  const frozen = id === 13;
  for (let j = Math.floor(top / 37); j <= bottom / 37; j++) for (let i = Math.floor(left / 54) - 1; i <= right / 54; i++) {
    const x = i * 54 + (j % 2 ? 27 : 0), y = j * 37;
    const wear = noise(x / 120, y / 120);
    if (frozen && wear < .48) continue;
    c.globalAlpha = frozen ? .32 : .4 + wear * .44;
    c.fillStyle = frozen ? '#132f49' : '#231d31';
    c.beginPath(); c.roundRect(x, y, 54, 37, 4); c.fill();
    c.fillStyle = frozen ? '#6490a6' : hash(i, j, 53) < .5 ? '#534458' : '#4b3f54';
    c.beginPath(); c.roundRect(x + 1, y + 1, 52, 33, 4); c.fill();
    c.fillStyle = frozen ? '#93c9df' : '#7e6473'; c.fillRect(x + 5, y + 1, 42, 1.5);
    if (hash(i, j, 57) > .73) {
      c.beginPath(); c.moveTo(x + 28, y); c.lineTo(x + 19, y + 11); c.lineTo(x + 23, y + 14); c.lineTo(x + 17, y + 19);
      c.lineWidth = 1.4; c.strokeStyle = frozen ? '#375c75' : '#302737'; c.stroke();
    }
  }
  c.globalAlpha = 1;
}

function groundMarks(c: GroundContext, id: number, x: number, y: number, seed: number) {
  c.save(); c.translate(x, y);
  const ice = id >= 10 && id <= 13, ash = id >= 14 && id <= 17;
  if (ice && id !== 12 || ash) {
    c.rotate(seed * 6.28);
    const bright = ice ? '#edffff88' : id === 14 ? '#e5a46a55' : '#ff6c3577';
    for (let i = 0; i < 3; i++) {
      c.rotate(1.85 + seed * .7);
      c.beginPath(); c.moveTo(0, 0); c.lineTo(19, -5); c.lineTo(27, -2); c.lineTo(43, -10);
      if (id === 11) { c.lineTo(62, -5); c.lineTo(91, -17); }
      c.strokeStyle = ice ? '#1634594d' : '#19132799'; c.lineWidth = 2.2; c.stroke();
      c.translate(0, 1.5); c.lineWidth = .95; c.strokeStyle = bright; c.stroke();
    }
  } else if (id === 23 || id === 24 || id === 9 && seed > .5) {
    c.rotate(seed * 5); c.scale(.5 + seed, .6 + seed * .5);
    for (let i = 0; i < 5; i++) {
      c.rotate(.93 + seed * .5);
      c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-15, -34, 28, -22, 12, -70);
      c.bezierCurveTo(28, -32, -10, -15, 6, 0);
      c.fillStyle = id === 9 ? '#7345635e' : '#281e3699'; c.fill();
      c.strokeStyle = '#bd73a135'; c.lineWidth = 1; c.stroke();
    }
    for (let j = 0; j < 10; j++) {
      c.fillStyle = j % 3 ? '#a5934363' : '#aaba586e'; c.beginPath();
      c.arc(Math.cos(j * 2) * j * 3, Math.sin(j * 2) * j * 3, 1 + j % 3, 0, Math.PI * 2); c.fill();
    }
  } else {
    c.rotate(-.18 - seed * .28); c.scale(.55 + seed * .6, .45 + seed * .67);
    for (let j = 0; j < 4; j++) {
      c.beginPath(); c.moveTo(-57 + j * 6, j * 6); c.quadraticCurveTo(2, j * 6 + 10, 57 - j * 3, j * 6);
      c.strokeStyle = id === 9 ? '#ffdd9a77' : '#f7ffff99'; c.lineWidth = 2; c.stroke();
    }
  }
  c.restore();
}

export function frontierGround(id: number, cx: number, cy: number, size: number) {
  const [dark, base, pale] = floors[id], x0 = cx * size, y0 = cy * size;
  const canvas = groundSurface(size * 2, size * 2), c = canvas.getContext('2d')!;
  c.scale(2, 2); c.translate(-x0, -y0);
  c.fillStyle = base; c.fillRect(x0, y0, size, size);
  // Sample beyond every edge so the soft color fields and surface details continue across chunks.
  for (let j = cy * 4 - 2; j <= cy * 4 + 5; j++)for (let i = cx * 4 - 2; i <= cx * 4 + 5; i++) {
    const x = (i + hash(i, j, 78)) * 128, y = (j + hash(i, j, 80)) * 128;
    const shade = hash(i, j, id) < .47 ? dark : pale;
    c.save(); c.translate(x, y); c.rotate(-.3 + Math.sin(y / 170) * .22); c.scale(1, .60);
    const cloud = c.createRadialGradient(0, 0, 10, 0, 0, 216);
    cloud.addColorStop(0, shade + 'a0'); cloud.addColorStop(.58, shade + '68'); cloud.addColorStop(1, shade + '00');
    c.fillStyle = cloud; c.fillRect(-216, -216, 432, 432);
    c.restore();
  }
  if (id === 17 || id === 13) flagstones(c, x0, y0, x0 + size, y0 + size, id);
  for (let j = cy * 4 - 1; j <= cy * 4 + 4; j++)for (let i = cx * 4 - 1; i <= cx * 4 + 4; i++) {
    if (hash(i, j, 2) < .54) continue;
    groundMarks(c, id, (i + hash(i, j, 91)) * 128, (j + hash(i, j, 40)) * 128, hash(i, j, id + 7));
  }
  for (let i = 0; i < 430; i++) {
    const x = x0 + hash(i, cx, cy + 48) * size, y = y0 + hash(i, cy, cx + 77) * size;
    c.fillStyle = (i % 3 === 0 ? pale : dark) + '5f';
    c.fillRect(x, y, i % 4 + 1, .7 + i % 2);
    if (i % 12 === 0) {
      c.fillStyle = dark + 'ae'; c.beginPath(); c.ellipse(x, y, 4, 2, -.25, 0, 2 * Math.PI); c.fill();
      c.fillStyle = pale + 'aa'; c.fillRect(x - 2, y - 2, 4, 1.6);
    }
  }
  const sites = frontierBlock(id, cx, cy);
  if (id === 10) for (const vent of frostVents(cx, cy, sites)) paintVent(c, vent.x, vent.y);
  for (const site of sites) {
    if (site.rift) { fissure(c, site, site.rift); continue; }
    const x = (site.x + site.w / 2) * CFG.tile, y = (site.y + site.h / 2) * CFG.tile;
    for (let j = 0; j < 23; j++) {
      const a = hash(j, site.x, site.y) * 6.28, radius = hash(j, site.y, site.x + 99);
      const dx = Math.cos(a) * (site.w * 15 + radius * 23);
      const dy = Math.sin(a) * (site.h * 11 + radius * 24);
      c.beginPath();
      c.ellipse(x + dx, y + dy, 4 + 10 * (1 - radius), 3 + 6 * (1 - radius), a * .4, 0, Math.PI * 2);
      c.fillStyle = dark + '45'; c.fill();
      c.beginPath(); c.ellipse(x + dx, y + dy, 2 + j % 6, 1 + j % 4, -.3, 0, Math.PI * 2);
      c.fillStyle = dark + 'cd'; c.fill();
      c.fillStyle = pale + 'b5'; c.fillRect(x + dx - 1, y + dy - 1 - j % 4, 2 + j % 4, 1.5);
      if (j % 3 === 0 && (id === 9 || id === 23 || id === 24)) {
        c.save(); c.translate(x + dx, y + dy);
        for (let k = 0; k < 4; k++) {
          c.rotate(1.6);
          c.fillStyle = k % 2 ? '#605344' : '#8b8751'; c.beginPath();
          c.ellipse(6, 0, 7, 2.5, 0, 0, Math.PI * 2); c.fill();
        }
        c.restore();
      }
    }
    c.fillStyle = dark + '86'; c.beginPath();
    c.ellipse(x + 6, y + 5, site.w * 18, site.h * 18, 0, 0, Math.PI * 2); c.fill();
  }
  return canvas;
}
