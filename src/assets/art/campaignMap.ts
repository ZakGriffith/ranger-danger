import { MAP_FRAME } from './levelMap';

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
