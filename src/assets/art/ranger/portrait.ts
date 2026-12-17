import { drawMenuRankCanvas } from '../menuChrome';
import { drawRangerBody, drawRangerHead } from './body';
import type { RangerPose } from './pose';

export function drawRangerPortrait(sf: number) {
  const canvas = drawMenuRankCanvas(38, sf);
  const ctx = canvas.getContext('2d')!;
  ctx.save();
  ctx.translate(40, 40);
  ctx.beginPath();
  ctx.arc(0, 0, 33, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(0, 57);
  ctx.scale(1.16, 1.16);
  const pose: RangerPose = { view: 'south', phase: 0, run: 0, bob: 0, draw: 0, recoil: 0, angle: 0, loaded: false };
  drawRangerBody(ctx, pose);
  drawRangerHead(ctx, pose);
  ctx.restore();
  return canvas;
}
