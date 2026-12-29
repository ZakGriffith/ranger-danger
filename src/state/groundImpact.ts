// Project a ground circle onto the same 40-degree plane for the cue and its hit test.
export const GROUND_ASPECT = .64;

export function groundDistance(x: number, y: number, tx: number, ty: number) {
  return Math.hypot(tx - x, (ty - y) / GROUND_ASPECT);
}
