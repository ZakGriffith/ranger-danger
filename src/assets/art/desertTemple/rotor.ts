export const TEMPLE_ROTOR_FRAMES = 64;
export const TEMPLE_ROTOR_LIFT = 25;
export const TEMPLE_ROTOR_MOUTH = 19;
const TAU = Math.PI * 2;

export function templeRotorKey(angle: number) {
  const index = Math.round(angle / TAU * TEMPLE_ROTOR_FRAMES);
  return `temple_rotor_${(index % TEMPLE_ROTOR_FRAMES + TEMPLE_ROTOR_FRAMES) % TEMPLE_ROTOR_FRAMES}`;
}

export function drawTempleRotor(ctx: CanvasRenderingContext2D, x: number, y: number, frame: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const ink = '#49342e';
  const shape = (points: number[][], fill: string | CanvasGradient | null, stroke: string | null = ink, width = 1.3) => {
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (const [x1, y1, x2, y2] of points.slice(1)) {
      if (x2 === undefined) ctx.lineTo(x1, y1);
      else ctx.quadraticCurveTo(x1, y1, x2, y2);
    }
    if (fill) {
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke();
    }
  };
  const ellipse = (x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient, stroke: string | null = ink) => {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }
  };
  const shade = (top: number, bottom: number, light = '#f3d49d', dark = '#be8957') => {
    const gradient = ctx.createLinearGradient(0, top, 0, bottom);
    gradient.addColorStop(0, light);
    gradient.addColorStop(1, dark);
    return gradient;
  };

  ellipse(1, 3, 30, 9, '#4d3b365c', null);
  const rim = [
    [-25, -6], [-25, -11, -19, -12], [-14, -20, 0, -17], [14, -20, 19, -12],
    [26, -10, 25, -5], [30, 0, 23, 6], [12, 11, 0, 9], [-12, 11, -23, 7], [-29, 3, -25, -6],
  ];
  ctx.save();
  ctx.translate(0, 3);
  shape(rim, '#765044');
  ctx.restore();
  shape(rim, shade(-16, 13));
  ellipse(0, -3, 21, 10, shade(-12, 6, '#dcb477', '#936137'), '#6c4535');
  ellipse(0, -5, 16.5, 8, '#c78e56', '#f4c279');
  shape([[-19, 5], [-11, 8, -5, 8]], null, '#fed594');
  shape([[13, 5], [18, 3], [19, 0]], null, '#764938');

  shape([[-12, -6], [-10, -11], [-7, -22], [7, -22], [10, -11], [12, -6], [5, -3], [-5, -3]],
    shade(-22, -3, '#d59c60', '#985e3d'));
  shape([[-9, -7], [-5, -12], [-4, -21]], null, '#edba7b');

  ctx.translate(0, -TEMPLE_ROTOR_LIFT);
  ctx.rotate(frame / TEMPLE_ROTOR_FRAMES * TAU);
  ctx.scale(1, .76);
  shape([
    [-17, 0], [-22, -9], [-17, -14], [-12, -17], [-5, -16], [1, -14], [7, -13], [11, -8],
    [18, -7], [22, -4], [22, 4], [18, 7], [11, 8], [7, 13], [-5, 16], [-14, 15], [-19, 10],
  ], '#765044');
  shape([
    [-18, -1], [-19, -8], [-12, -14], [-6, -10], [-1, -14], [7, -10], [10, -6], [18, -6],
    [21, -2], [21, 4], [16, 6], [10, 5], [6, 11], [-3, 13], [-7, 9], [-13, 12], [-18, 7],
  ], shade(-13, 12));
  shape([[-16, -6], [-12, -11], [-8, -7], [-11, -1], [-13, 7]], null, '#926341');
  shape([[-4, -10], [2, -7], [6, -7], [10, -5]], null, '#fff1ba', 1.7);
  shape([[4, -5], [9, -4], [7, -1]], '#6d432d', null);
  shape([[4, 5], [9, 4], [7, 1]], '#6d432d', null);
  ellipse(TEMPLE_ROTOR_MOUTH, 0, 3.9, 3.6, '#46292c');
  shape([[15.5, -3], [17, -1], [18, -3]], '#ffe2a2', null);
  shape([[18, 3], [20, 1], [20.5, 3]], '#ffe2a2', null);
  ctx.restore();
}
