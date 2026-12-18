import { fbm, MAP_FRAME } from './levelMap';

const ART_WIDTH = 1536;
const ART_HEIGHT = 1024;

// Anchors are measured in the map artwork, keyed by the persistent mission ID.
const MISSION_ANCHORS: Readonly<Record<number, readonly [number, number]>> = {
  1: [178, 915],
  2: [460, 846],
  18: [229, 771],
  19: [340, 622],
  4: [258, 496],
  20: [117, 417],
  21: [192, 309],
  5: [376, 182],
  6: [569, 100],
  7: [832, 131],
  8: [1137, 116],
  22: [1351, 117],
  9: [1370, 249],
  3: [1428, 371],
  23: [1261, 411],
  24: [1383, 533],
  10: [1432, 663],
  11: [1258, 780],
  12: [1102, 869],
  13: [956, 803],
  14: [731, 671],
  15: [1045, 591],
  16: [546, 523],
  17: [832, 441]
};

export function campaignMapPoint(levelId: number) {
  const [x, y] = MISSION_ANCHORS[levelId];
  const { x0, x1, y0, y1 } = MAP_FRAME;
  return {
    x: x0 + (x / ART_WIDTH) * (x1 - x0),
    y: y0 + (y / ART_HEIGHT) * (y1 - y0),
  };
}

// Extra points follow the bends and ridgelines between shields in the painting.
// They keep the road inside the revealed region as the campaign winds back on itself.
const LANDMARKS: Partial<Record<number, [number, number][]>> = {
  1: [[46, 916], [297, 905]],
  2: [[368, 837], [512, 958]],
  18: [[117, 740], [256, 687]],
  19: [[429, 688]],
  4: [[266, 565], [94, 606]],
  20: [[71, 339]],
  21: [[201, 239], [151, 118]],
  5: [[321, 80], [465, 166]],
  6: [[683, 111]],
  8: [[1033, 104], [1256, 65]],
  22: [[1410, 130]],
  23: [[1192, 466]],
  10: [[1310, 623]],
  11: [[1262, 829]],
  12: [[1071, 933]],
  13: [[834, 757], [805, 951]],
  14: [[841, 693], [693, 779]],
  15: [[1011, 646], [926, 559]],
  16: [[696, 553], [515, 381]],
  17: [[709, 463], [823, 298]],
};

function smooth(t: number) {
  t = Math.max(0, Math.min(1, t));
  return t * t * (3 - 2 * t);
}

export function drawCampaignFogCanvas(map: HTMLImageElement, revealed: ReadonlySet<number>) {
  const sites = Object.entries(MISSION_ANCHORS).flatMap(([key, anchor]) => {
    const id = Number(key);
    return [anchor, ...(LANDMARKS[id] ?? [])].map(([x, y]) => ({ x, y, open: revealed.has(id) }));
  });

  // Only the mist needs softer detail. The original full-resolution art shows
  // through its transparent areas, including all newly discovered territory.
  const canvas = document.createElement('canvas');
  canvas.width = ART_WIDTH / 2;
  canvas.height = ART_HEIGHT / 2;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(map, 0, 0, canvas.width, canvas.height);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const rgba = pixels.data;
  for (let y = 1, i = 0; y < ART_HEIGHT; y += 2) {
    for (let x = 1; x < ART_WIDTH; x += 2, i += 4) {
      let clear = Infinity, locked = Infinity;
      for (const site of sites) {
        const d = (x - site.x) ** 2 + (y - site.y) ** 2;
        if (site.open) clear = Math.min(clear, d);
        else locked = Math.min(locked, d);
      }
      // Signed distance to the frontier lets adjoining reveals merge without
      // rings or seams. Stable noise keeps clouds in place across map visits.
      const openDistance = Math.sqrt(clear);
      const lockedDistance = Math.sqrt(locked);
      const edge = openDistance - lockedDistance;
      if (edge < -156) {
        rgba[i + 3] = 0;
        continue;
      }
      const billows = fbm(x, y * 1.5, 115, 42, 4);
      const haze = fbm(x, y * 1.8, 320, 73, 3);
      // Keep the cloud edge out of each landmark, even at tight switchbacks.
      const drift = smooth(Math.min(openDistance, lockedDistance) / 85);
      const t = smooth(0.5 + edge / 156 + (billows - 0.5) * drift);
      const light = rgba[i] * 0.25 + rgba[i + 1] * 0.65 + rgba[i + 2] * 0.10;
      const cloud = smooth((billows * 0.6 + haze * 0.4 - 0.26) * 2.25);
      const grey = 53 + light * (0.40 - cloud * 0.21) + cloud * 82 + 122 * t * (1 - t);
      rgba[i] = grey - 8;
      rgba[i + 1] = grey + 1;
      rgba[i + 2] = grey + 8;
      rgba[i + 3] = Math.round(250 * t);
    }
  }
  ctx.putImageData(pixels, 0, 0);
  return canvas;
}

// Bend long, fine strands around broader pockets of mist. Blend the two ends
// of the field so it can drift indefinitely without a visible join.
function wispPattern(ctx: CanvasRenderingContext2D) {
  const tile = document.createElement('canvas');
  tile.width = ctx.canvas.width;
  tile.height = ctx.canvas.height + 16;
  const paint = tile.getContext('2d')!;
  const pixels = paint.createImageData(tile.width, tile.height);
  const strand = (x: number, y: number) => {
    const curl = fbm(x, y * 1.6, 48, 67, 3);
    const density = fbm(x, y * 4 + curl * 48, 32, 83, 4);
    return smooth((density - 0.42) * 3.2) * smooth((curl - 0.2) * 2.1);
  };
  for (let y = 0, i = 0; y < tile.height; y++) {
    for (let x = 0; x < tile.width; x++, i += 4) {
      const seam = smooth(1 - x / 60);
      const alpha = strand(x, y) * (1 - seam) + (seam ? strand(tile.width + x, y) * seam : 0);
      pixels.data[i] = 227;
      pixels.data[i + 1] = 236;
      pixels.data[i + 2] = 240;
      pixels.data[i + 3] = Math.round(76 * alpha);
    }
  }
  paint.putImageData(pixels, 0, 0);
  return ctx.createPattern(tile, 'repeat')!;
}

export function createMistPainter(ctx: CanvasRenderingContext2D, fog: HTMLCanvasElement) {
  const { width, height } = ctx.canvas;
  const pattern = wispPattern(ctx);
  return (seconds: number) => {
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.fillStyle = pattern;
    const dx = (seconds * 2.2) % width;
    const dy = -8 + 3 * Math.sin(seconds * 0.38);
    ctx.translate(dx, dy);
    ctx.fillRect(-dx, -dy, width, height);
    ctx.setTransform(1.35, 0, 0, -1.4, (seconds * 3.9) % (width * 1.35), height + 23 + 5 * Math.sin(seconds * 0.24));
    ctx.globalAlpha = 0.65;
    ctx.fillRect(-width, 0, width * 2, height);
    ctx.restore();

    // Keep the painted terrain stationary and all playable ground clear.
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(fog, 0, 0, width, height);
    ctx.globalCompositeOperation = 'source-over';
  };
}
