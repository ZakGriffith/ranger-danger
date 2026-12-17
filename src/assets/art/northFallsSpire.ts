import { polygon, seeded, stone } from './deepwood/paint';
import { line, oval, shape, wash } from './forestEnemies/paint';

export function drawNorthFallsSpire(c: CanvasRenderingContext2D, east: boolean) {
  const random = seeded(east ? 948 : 535);
  const ink = '#292a33';
  c.lineJoin = c.lineCap = 'round';
  const base = east ? 91 : 72;
  const ledge = [[-44, 10], [-33, 23], [-14, 31], [12, 31], [34, 25], [44, 10]];
  const faces = ['#868981', '#656c6d', '#767a79', '#535b65', '#454953'];
  const seams = ledge.map(([x, y], i) => {
    const lean = (east ? 1 : -1) * (3 + random() * 5);
    return [[x,y], [x + lean * .4, y + 14], [x + lean + random() * 3, base - 9],
      [x + lean + (i === 0 ? -4 : 1), base + random() * 6]];
  });
  oval(c, 0, base - 1, 48, 8, '#101a2755');
  faces.forEach((color, i) => {
    const a = seams[i], b = seams[i + 1];
    const face = [...a, ...b.slice().reverse()];
    shape(c, wash(c, 23, base, [[0, color], [.67, '#424853'], [1, '#252c39']]), 1.4, p => {
      for (const [x, y] of face) p.lineTo(x, y);
    });
    polygon(c, [a[0], [b[0][0] - 2, b[0][1]], [a[1][0] + 4, a[1][1] + 6], a[2]], '#c6c8b12e');
    polygon(c, [b[1], b[2], b[3], [a[3][0] + 2, a[3][1]], [b[2][0] - 3, b[2][1] - 9]], '#191c2d48');
    line(c, '#232634ad', 1, p => {
      p.moveTo(a[0][0] + 1, a[0][1]);
      p.lineTo(a[1][0] + 1, a[1][1]);
      p.lineTo(a[2][0], a[2][1]);
    });
  });
  const rubble = seeded(east ? 923 : 435);
  for (const [x, h] of [[-32, 8], [-23, 5], [-16, 10], [9, 6], [26, 12], [35, 6]]) {
    stone(c, east ? -x : x, base + rubble() * 5, h, rubble);
  }
  polygon(c, [...ledge, [40, -3], [24, -10], [-21, -12], [-38,-5]], '#657741', ink, 1.7);
  polygon(c, [[-43,9],[-34,-4],[-18,-10],[13,-9],[39,-3],[41,11],[24,21],[-27,20]], '#9ca858');
  oval(c, 0, 11, 32, 14, '#41432488');
  oval(c, 0, 10, 28, 12, '#b19b6e');
  for (let i = 0; i < 38; i++) {
    const x = random() * 46 - 23, y = 3 + random() * 14;
    oval(c, x, y, .5 + random() * 1.8, .4 + random() * .65, i % 2 ? '#ecd39388' : '#65543b66');
  }

  function block(x: number, y: number, w: number, d: number, h: number) {
    const chip = 1 + random() * 2;
    const top = y - h;
    const rim = [[x-w,top], [x-w+chip,top+d], [x+w-2,top+d], [x+w,top+d-2]];
    polygon(c, [...rim, [x+w,y+d-2], [x+w-2,y+d], [x-w+chip,y+d], [x-w,y]], '#887962', ink, 1.2);
    polygon(c, [[x+w-2,top+d],[x+w,top+d-2],[x+w,y+d-2],[x+w-2,y+d]], '#554d48');
    polygon(c, [...rim,[x+w-1,top-d+1],[x+w-chip,top-d],[x-w+2,top-d]],
      random() > .5 ? '#d3c49b' : '#c0b48f', '#483f37', .85);
    line(c, '#fff0ba', 1, p => {
      p.moveTo(x-w+1, top);
      p.lineTo(x-w+chip, top+d-1);
      p.lineTo(x+w-3, top+d-1);
    });
    if (h > 5 || random() < .4) {
      line(c, '#635b4c', .85, p => {
        p.moveTo(x+2, top-d); p.lineTo(x-1, top); p.lineTo(x, top+2);
      });
    }
  }
  for (const x of [-17, -6, 5, 16]) block(x, 0, 5.6, 3.1, 3 + random());
  for (const sign of [-1, 1]) {
    const x = sign * 27;
    block(x, 0, 6, 4, east === (sign > 0) ? 10 : 7);
    block(sign * 28, 8, 4, 4.2, 3);
    block(sign * 29, 15, 4, 3.7, 3.5);
  }
  for (const x of [-18, -6, 6, 18]) block(x, 23, 6, 3.5, 3 + random());
  for (const sign of [-1, 1]) block(sign * 29, 22, 6, 4.5, east === (sign < 0) ? 8 : 6);

  for (const [x, y, length] of [[-36, 15, 14], [36, 14, 23], [east ? 17 : -19, 27, 15]]) {
    for (let j = 0; j < 4; j++) {
      const start = x + random() * 9 - 4, h = length * (.4 + .7 * random());
      line(c, '#343a2e', 1.2, p => { p.moveTo(start,y); p.lineTo(start-2,y+h); });
      for (let k = 0; k < h; k += 3.5) {
        const side = random() > .5 ? 1 : -1;
        oval(c, start + side - 2*k/h, y+k, 2.6, 1.5, random() > .5 ? '#758d43' : '#455e37', -side*.65);
      }
      oval(c, start, y, 4.3, 2.6, '#465933');
      oval(c, start-1, y-1, 3.6, 1.9, '#96ac50');
    }
  }
}
