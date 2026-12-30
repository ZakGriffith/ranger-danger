import type { MeadowKind } from '../../state/MeadowPackState';
import { HUD_FONT } from './equipmentChrome';
import { drawSnake } from './meadowEnemies/snake';
import { drawBadger } from './meadowEnemies/badger';
import { drawRat } from './meadowEnemies/rat';
import { meadowEnemyPose } from './meadowEnemies/pose';

const portraits = {
  snake: { paint: drawSnake, scale: .67, x: 30, y: -23 },
  badger: { paint: drawBadger, scale: .57, x: 33, y: -30 },
  rat: { paint: drawRat, scale: .61, x: 21, y: -25 },
};

export const PACK_ICON_SIZE = 46;

export function drawPackIcon(kind: MeadowKind, count: number) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = PACK_ICON_SIZE * 3;
  const c = canvas.getContext('2d')!;
  c.scale(3, 3);
  c.translate(20, 21);
  const { paint, scale, x, y } = portraits[kind];
  const circle = new Path2D();
  circle.arc(0, 0, 17, 0, Math.PI * 2);
  const light = c.createLinearGradient(0, -17, 0, 17);
  light.addColorStop(0, '#ca8445');
  light.addColorStop(1, '#ffe4a6');
  c.fillStyle = light;
  c.fill(circle);
  c.lineWidth = 5;
  c.strokeStyle = '#291817';
  c.stroke(circle);
  c.save();
  c.clip(circle);
  c.scale(scale, scale);
  c.translate(-x, -y);
  paint(c, meadowEnemyPose('move', .04));
  c.restore();
  c.lineWidth = 1.5;
  c.strokeStyle = '#edc985';
  c.stroke(circle);

  c.fillStyle = '#fff4d4';
  c.strokeStyle = '#241518';
  c.font = 'bold 19px ' + HUD_FONT;
  c.lineJoin = 'round';
  c.lineWidth = 4;
  c.textAlign = 'right';
  c.strokeText(String(count), 23, 20);
  c.fillText(String(count), 23, 20);
  return canvas;
}
