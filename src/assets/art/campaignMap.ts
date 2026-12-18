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
  20: [123, 411],
  21: [187, 323],
  5: [376, 182],
  6: [569, 100],
  7: [832, 131],
  8: [1162, 116],
  22: [1306, 152],
  9: [1380, 258],
  3: [1428, 365],
  23: [1261, 411],
  24: [1390, 538],
  10: [1430, 650],
  11: [1258, 780],
  12: [1102, 856],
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
