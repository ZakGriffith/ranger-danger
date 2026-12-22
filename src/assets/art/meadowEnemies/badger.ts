import { CFG } from '../../../config';
import type { MeadowEnemyPose } from './pose';
import { oval, wash } from '../forestEnemies/paint';

export const BADGER_ART = { scale: 1.30, feetY: 48, frameScale: .49, spriteScale: .55 } as const;
export const BADGER_MOVE_FRAMES = Array.from({ length: 12 }, (_, index) => `move${index}`);
const STRIDES_PER_SECOND = 2;
export const BADGER_MOVE_FPS = STRIDES_PER_SECOND * BADGER_MOVE_FRAMES.length;

// A planted paw moves back through the drawing at the same rate the sprite travels forward.
const strideLength = CFG.enemy.badger.speed /
  (STRIDES_PER_SECOND * BADGER_ART.frameScale * BADGER_ART.spriteScale * BADGER_ART.scale);

function gallop(phase: number) {
  const wave = (t: number) => Math.cos(t * 2 * Math.PI);
  const compression = wave(phase - .32);
  const extension = wave(phase - .82);
  const pitch = .095 * wave(phase - .07);
  const bob = -2.5 + 4.3 * compression;
  const length = .986 + .061 * extension;
  const height = .96 + .046 * compression;
  const surge = .9 * wave(phase - .88);
  const tail = .28 * wave(phase - .26);
  const headX = 29 + 3.25 * extension;
  const headY = -29.6 + .77 * bob + pitch * 19;
  const headTilt = .095 + .52 * pitch;

  function leg(front: boolean, near: boolean) {
    const contact = (front ? .005 : .405) + (near ? .062 : -.062);
    const t = (phase - contact + 1) % 1;
    const stance = .31;
    const swing = Math.PI * Math.max(0, (t - stance) / (1 - stance));
    const air = Math.sin(swing);
    const half = strideLength * stance / 2;
    const step = t < stance ? half - strideLength * t : -half * Math.cos(swing) - 13.5 * Math.sin(2 * swing);
    const tip = (front ? .38 : .72) * air * (.56 + .75 * Math.cos(swing));
    const offset = (near ? -2 : 3) + step;
    const ankle = (front ? 15 : -26) + offset;
    const raised = (front ? 9.7 : 9.3) * air * (1 + .24 * Math.cos(swing));
    const root = (front ? 10 : -26) * length + (near ? 0 : 5) + surge + (front ? 1 : .88) * offset * .24;
    const shoulder = (front ? -19 : -23) + bob + pitch * root - (front ? 1.4 : 1.8) * air;
    return { root, shoulder, ankle, y: (near ? -.75 : -3.4) - raised, tip, air };
  }

  return { pitch, bob, length, height, surge, tail, headX, headY, headTilt, leg };
}

type Brush = string | CanvasGradient;
type BadgerVariant = 'silver' | 'earth' | 'honey';
const ink = '#231c29';
const black = '#282330';
const cream = '#fff0c9';
const white = '#fff9df';

function brush(c: CanvasRenderingContext2D) {
  function trace(path: string) {
    const tokens = path.split(' ');
    let i = 0;
    const n = () => Number(tokens[i++]);
    c.beginPath();
    while (i < tokens.length) {
      switch (tokens[i++]) {
        case 'M': c.moveTo(n(), n()); break;
        case 'L': c.lineTo(n(), n()); break;
        case 'Q': c.quadraticCurveTo(n(), n(), n(), n()); break;
        case 'C': c.bezierCurveTo(n(), n(), n(), n(), n(), n()); break;
      }
    }
  }
  const paint = (path: string, fill: Brush, width = 0, outline = ink) => {
    trace(path);
    c.closePath();
    c.fillStyle = fill;
    c.fill();
    if (width) {
      c.lineWidth = width;
      c.strokeStyle = outline;
      c.stroke();
    }
  };
  const line = (path: string, color: Brush, width = 1) => {
    trace(path);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  };
  const grad = (top: number, bottom: number, ...colors: string[]) =>
    wash(c, top, bottom, colors.map((color, i) => [i / (colors.length - 1), color] as const));
  const dot = (x: number,y: number,w: number,h: number, fill: Brush, angle = 0) =>
    oval(c, x, y, w, h, fill, angle);
  return { paint, line, grad, dot };
}

const coats = {
  silver: ['#f4ddaf','#c9bba5','#89868a','#5d5665','#393141'],
  earth: ['#ffda8b','#da9b5d','#a26146','#714042','#422b36'],
  honey: ['#fff3c3','#efc98d','#68505a','#433649','#2a2435'],
};

export function drawBadger(c: CanvasRenderingContext2D, pose: MeadowEnemyPose, variant: BadgerVariant = 'earth') {
  const { paint, line, grad, dot } = brush(c);
  const { phase, mode, anticipation: wind, strike, lunge, recovery } = pose;
  const [light, top, mid, shade, dark] = coats[variant];
  const earth = variant === 'earth', honey = variant === 'honey';
  const run = mode === 'move' && earth ? gallop(phase) : undefined;
  const walking = mode === 'move' && !earth;
  const stride = walking ? Math.sin(phase * Math.PI * 2) : 0;
  const bob = run?.bob ?? (walking ? -1.7 * stride ** 2 : 2.8 * wind - 2.6 * lunge + 2 * recovery);
  const push = run?.surge ?? ((honey ? 10 : 6) * lunge - (honey ? 5 : 3) * wind);
  const angle = run?.pitch ?? (.028 * stride + .065 * wind - .056 * lunge);
  const lift = earth ? -5 : honey ? -2 : -1.5;
  const swipe = earth ? strike : 0;
  c.save();
  c.lineJoin = c.lineCap = 'round';

  function plantedLeg(front: boolean, near: boolean, reach: boolean) {
    const cycle = (phase + (front ? .27 : 0) + (near ? 0 : .5)) % 1;
    const swing = Math.max(0, (cycle - .6) / .4);
    const step = walking ? (swing > 0 ? 2 * swing - 1 : 1 - cycle / .3) * (honey ? 9 : 7) : 0;
    const raising = walking ? 5 * Math.sin(swing * Math.PI) : 0;
    const root = (front ? 9 : -27) + (near ? 0 : 8) + push;
    const ankle = (front ? (near ? 12 : 26) : (near ? -32 : -19)) + step
      + (front ? (reach ? swipe * 40 - wind * 2 : (earth ? -3 : 11) * lunge - wind * 3) : -2 * lunge);
    const y = (near ? -.6 : -3.6) - raising - (reach ? wind * 8 + swipe * 9 : front && !earth ? 1.5 * lunge : 0);
    const shoulder = -23 + bob + (reach ? 4 : 0);
    const tip = reach ? -.6 * wind - .25 * swipe : 0;
    return { root, shoulder, ankle, y, tip, air: 0 };
  }

  function foot(front: boolean, near: boolean) {
    const reach = front && near && earth;
    const { root, shoulder, ankle, y, tip, air } = run ? run.leg(front, near) : plantedLeg(front, near, reach);
    const dx = ankle - root;
    const dy = y - shoulder;
    c.save();
    c.translate(root, shoulder);
    const elbowX = dx * .45 + (front ? -3 : 5) + air * (front ? -4 : 3);
    const elbowY = dy * .53 - (reach ? 4 * wind - swipe * 3 : 0);
    const extension = reach ? swipe : 0;
    const leg = near ? grad(-7, dy, dark, '#332b3b', '#201c29') : '#2b2130';
    paint(`M -8 -2 Q -12 ${elbowY} ${elbowX-6} ${elbowY+2+2*extension} L ${dx-6+4*extension} ${dy-4+4*extension} Q ${dx-9} ${dy+1} ${dx} ${dy} L ${dx+7} ${dy-1} Q ${dx+8} ${dy-5} ${dx+4} ${dy-6-1.5*extension} L ${elbowX+6} ${elbowY+1-8*extension} Q 12 -1 7 -6 Q 0 -12 -8 -2`, leg, 2.3);
    if (near) {
      paint(`M -8 -2 Q -2 -9 6 -4 Q 6 0 ${elbowX+4} ${elbowY-1-7*extension} L ${elbowX+3} ${elbowY-4-5*extension} Q ${elbowX-3} ${elbowY-1} ${dx-4} ${dy-5-2*extension} Q ${elbowX-6} ${elbowY} -8 -2`, front ? shade : mid);
      paint(`M -7 -2 Q -2 -8 4 -4 Q 0 -4 -4 2 L -4 0 L -7 3`, front || honey ? mid : top);
      line(`M ${elbowX-4} ${elbowY} Q ${elbowX-3} ${elbowY+2} ${dx-3} ${dy-6}`, '#796178', .9);
    }
    if (near && !front) {
      paint('M -9 -3 Q -10 -10 -2 -9 Q 5 -9 8 -2 L 6 -3 L 7 2 Q 4 -1 1 0 L 2 -2 L -3 2 L -3 0 Q -6 2 -7 6 L -8 2 L -10 4', grad(-10,6, honey ? shade : mid, honey ? mid : top, honey ? shade : mid));
      line('M -7 -4 Q -4 -8 1 -7 M 2 -5 L 5 -4', honey ? '#897083' : light, 1.1);
      line('M -6 5 Q -5 2 -3 2 M -3 6 L 0 3 M 3 3 L 5 2',honey ? '#564556' : shade,1.05);
    }
    c.translate(dx,dy);
    c.rotate(tip);
    c.scale((front ? (earth ? 1.2 : 1) : .84) * (near ? 1 : .88), near ? 1 : .88);
    paint('M -6 -4 Q -3 -9 0 -6 Q 4 -8 6 -5 Q 12 -5 10 -1 Q 7 1 -3 0 Q -9 0 -6 -4', near ? '#393040' : '#281f2b', 1.85);
    for (let i=2; i>=0; --i) {
      c.save();
      c.translate(i*3.1, -.35*i);
      dot(0,-3,2.7,2.1, near ? '#524355' : '#322636', .45);
      const len = front ? (earth ? 7.6 : 6.1) : 4;
      paint(`M -.7 -3.2 Q 2 -6 ${len} .9 Q 2 -.7 .1 0`, near ? grad(-4,1, cream, '#d9ac79') : '#a88b78', 1.1);
      c.restore();
    }
    c.restore();
  }

  foot(false,false);
  foot(true,false);
  c.save();
  c.translate(push, bob);
  c.rotate(angle);
  if (run) c.scale(run.length, run.height);
  c.save();
  c.translate(-36,-24);
  c.rotate(run?.tail ?? (.13 * stride + .22 * wind));
  if (honey) {
    paint('M 1 2 Q -12 1 -18 -15 Q -22 -25 -17 -32 L -16 -27 L -12 -29 Q -14 -17 -6 -14 Q -1 -12 4 -9',grad(-28,1,'#191a28','#443447','#262132'),2.4);
    paint('M -17 -27 Q -18 -14 -4 -10 Q 0 -10 4 -5 L -6 -6 L -4 -4 Q -18 -10 -17 -27',top);
  } else {
    paint('M 5 -6 C -2 -11 -11 -9 -16 -2 L -13 -2 Q -17 3 -19 4 L -15 4 L -16 7 Q -4 6 3 0',grad(-9,6,top,mid,dark),2.3);
    paint('M -12 -1 Q -8 -7 1 -6 L -4 -3 L -4 -5',light);
  }
  c.restore();
  c.scale(1,earth ? 1.16 : honey ? .94 : 1);
  const back = earth
    ? 'M -42 -21 Q -44 -35 -29 -38 L -32 -40 Q -22 -40 -14 -44 L -19 -46 Q -11 -47 -5 -46 L -8 -50 Q 2 -49 6 -46 L 5 -50 Q 16 -49 23 -40 Q 34 -37 33 -23'
    : 'M -42 -21 C -45 -34 -35 -42 -21 -42 Q -11 -42 -1 -45 L -4 -47 Q 6 -47 12 -44 L 11 -46 Q 30 -43 33 -23';
  const outline = back+' Q 32 -14 25 -11 L 25 -14 L 19 -10 L 13 -12 Q 0 -7 -8 -12 L -8 -10 Q -16 -13 -25 -11 Q -39 -9 -42 -21';
  paint(outline,grad(-45,-11,...(honey ? ['#776070','#4b4055','#332a3b',black] : [top,mid,shade,dark])),2.75);
  paint('M -40 -21 Q -32 -25 -23 -21 Q -15 -17 -6 -20 L -8 -18 Q 0 -20 7 -29 L 6 -25 L 19 -32 L 23 -13 Q 6 -12 -3 -12 L -11 -14 L -9 -12 L -26 -14 Q -36 -12 -40 -21', dark);
  paint(back+(honey
    ? ' Q 28 -23 13 -32 L 15 -29 Q 2 -35 -10 -31 L -8 -33 Q -18 -32 -28 -29 L -26 -31 Q -36 -30 -41 -23'
    : ' Q 21 -39 3 -31 L 7 -35 Q -3 -29 -12 -28 L -8 -32 Q -15 -28 -26 -30 L -24 -32 Q -35 -32 -41 -23'),grad(-46,-24,light,top,honey ? '#bd865a' : mid));
  paint('M -36 -34 Q -32 -40 -19 -40 Q -11 -40 -2 -43 Q 5 -46 14 -42 Q 6 -43 -4 -38 L -2 -40 Q -13 -36 -21 -37 L -19 -39 Q -30 -38 -36 -34',honey ? white : light);
  line(outline,ink,2.6);
  if(earth) {
    paint('M -12 -41 Q -7 -44 3 -42 L 0 -46 Q 9 -44 11 -40 L 11 -44 Q 22 -43 25 -32 L 15 -33 Q 9 -27 3 -26 L 7 -31 Q 0 -26 -10 -25 L -7 -28 L -16 -27 Q -4 -33 -2 -39', '#b86e44');
    paint('M -10 -33 Q -5 -36 0 -36 L -3 -38 Q 5 -38 14 -42 L 10 -34 L 9 -37 Q 2 -32 -5 -30 L -3 -33', '#ecad66');
  }
  line('M -34 -30 Q -30 -34 -26 -34 M -23 -34 L -18 -35 M -13 -36 Q -9 -36 -7 -38 M 1 -39 L 5 -41', light, 1.2);
  line('M -23 -26 Q -19 -25 -16 -27 M -15 -24 L -11 -25 M -8 -26 L -4 -28 M -17 -20 L -14 -21 M -1 -30 L 2 -32', honey ? '#655266' : mid, 1.45);
  line('M -23 -24 L -19 -24 M -11 -23 L -8 -24 M -18 -19 L -16 -19 M -6 -21 L -3 -23',dark,1.05);
  c.restore();
  foot(false,true);
  if(!earth) foot(true,true);
  c.save();
  if (run) {
    c.translate(run.headX, run.headY);
    c.rotate(run.headTilt);
  } else {
    c.translate(28+push+(earth ? -1 : 5)*lunge-2*wind, -27 + bob + lift + (walking ? 1.2*Math.sin(phase*Math.PI*4+.6) : -2*wind+(earth ? -3 : honey ? -1 : 2)*strike+2*recovery));
    c.rotate(.06 + angle + .025*stride - .22*wind + (earth ? -.09 : honey ? -.08 : .12)*strike);
  }
  if (earth) broadHead();
  else longHead();
  c.restore();
  if (earth) foot(true,true);
  c.restore();

  function ear(x: number, y: number, size: number, angle: number) {
    c.save();
    c.translate(x,y); c.rotate(angle-wind*.2); c.scale(size,size);
    paint('M -4 4 C -8 0 -8 -7 -2 -7 C 4 -8 6 -4 4 2 L 2 4',grad(-7,4,cream,'#c6a487',shade),2.1);
    paint('M -3 3 Q -7 -4 -2 -5 Q 2 -6 3 0 L 0 -1 L 0 1',black);
    paint('M -4 -1 Q -4 -5 0 -3 L -1 0', '#ad6960');
    line('M -5 -5 Q -3 -7 0 -6',white,.9);
    c.restore();
  }

  function eye(x: number, y: number, size: number) {
    c.save();
    c.translate(x,y); c.scale(size,size);
    paint('M -5 -2 Q -3 5 2 3 L 4 .5 Q -1 -3 -5 -2','#191621',1);
    paint('M -3.6 -1.1 Q -1 4.8 3.2 .8 Q -.2 -.9 -3.6 -1.1',grad(-1,3,'#f6812f','#ffdf77'));
    dot(earth ? 1.15 : .6,1,.95,1.6,'#231522');
    dot(earth ? -.35 : -1.3,.55,.78,.75, white);
    paint('M -7 -3 C -2 -5 1 -.2 5 -1 Q 3 1 1 .2 L -3 -1.3', ink);
    line('M -6 -3 Q -4 -4 -1 -2.6 L 3 -.9',honey ? '#aa8170' : '#75616a',1.15);
    c.restore();
  }

  function nose(x:number, y:number, size:number) {
    c.save();
    c.translate(x,y); c.scale(size,size);
    paint('M -5 -1 Q -5 -4 -.4 -4 Q 5 -4 5 -1 Q 5 1 1 3 Q -1 4 -5 -1',grad(-4,3,'#655466',black,'#191621'),1.45);
    line('M -3 -2 Q -1 -3 2 -2.5','#ad99a0',1.2);
    dot(-2.6,.2,1.2,.75,'#130f18',.35);
    dot(3,.15,.85,.65,'#130f18',-.55);
    c.restore();
  }

  function longHead() {
    const gape = (honey ? .47 : -.09) + .51 * wind + (honey ? .24 : .55) * strike;
    const muzzle = honey ? '#ab7860' : '#efe0bd';
    ear(8,-14,honey ? .46 : .81,.52);
    paint('M -18 2 Q -13 -17 2 -18 Q 13 -18 17 -9 L 21 0 L 25 5 Q 28 11 19 14 Q 11 18 4 14 L -7 14 L -6 11 L -14 10 L -11 8 L -18 7 L -15 4 L -21 3', grad(-16,14,top,mid,dark),2.4);
    c.save();
    c.translate(5,7); c.rotate(gape*.68);
    if (!honey) c.scale(1, .65 + .6 * gape);
    paint('M -3 1 Q 0 11 9 9 Q 18 9 19 2 L 11 -3 L 0 -5',grad(0,9,'#381e2b','#77414a','#d09f7e'),2);
    if (gape > .05) paint('M 2 4 Q 5 .8 14 4 Q 12 8 6 7','#e38172');
    if (gape > .05) paint('M 12 7 L 15 2 L 15 6',cream,.9);
    c.restore();
    paint('M 1 6 L 10 8 L 22 8 L 20 12 L 16 11 L 15 14 L 11 11 L 8 12 L 4 9',ink,1);
    paint('M 14 9 Q 14 12 17 13 L 18 9 M 7 8 L 9 11 L 10 9',cream,.7);
    if (honey) {
      paint('M -17 -9 Q -4 -20 9 -15 Q 13 -14 17 -5 Q 19 0 25 5 L 20 9 Q 13 8 8 7 L 4 6 Q -3 11 -13 8 L -10 6 L -18 5 L -13 2 L -18 1',grad(-14,10,'#655060','#43374a','#211e2d'));
      paint('M -19 -11 C -14 -17 -6 -22 3 -19 Q 14 -18 17 -8 L 19 -3 Q 11 -8 6 -9 L 7 -7 Q -2 -11 -11 -7 L -8 -10 L -19 -7',grad(-19,-6,white,top,'#dba265'),2.2);
      paint('M -15 -10 Q -8 -16 4 -16 Q 9 -16 14 -10 L 9 -10 Q -1 -13 -8 -10 L -7 -12',cream);
      line('M -4 -15 Q 4 -17 10 -13',white,1.5);
      paint('M -6 5 L 3 1 L 9 5 L 3 4 L -1 7 L 0 5','#7d5960');
      paint('M 5 4 Q 12 6 13 1 Q 15 -3 17 -3 L 24 4 L 20 10 L 11 8',grad(-3,11,'#b58b73','#754e50','#472f40'));
    } else {
      paint('M -15 -5 Q -9 -17 2 -17 Q 11 -18 16 -8 L 22 3 L 16 9 Q 4 11 -4 10 L -2 8 L -12 8 L -8 5 L -15 5 L -11 1 L -17 1',grad(-16,12,white,'#f2dfba','#ac8581'));
      paint('M 7 -16 Q 17 -14 18 -4 L 23 3 L 18 3 Q 14 -9 7 -16',black);
      paint('M -16 -9 Q -5 -16 6 -7 Q 9 -5 12 -1 Q 14 3 20 5 L 16 8 Q 7 4 3 3 Q -4 1 -11 3 L -8 0 L -17 0 L -13 -3 L -17 -4',grad(-9,4,'#534250','#282432','#1b1a26'));
      paint('M -9 -6 Q -4 -9 2 -5 L -2 -5 L 0 -3 L -6 -4 L -5 -6','#69566a');
      paint('M -9 -13 Q -5 -19 2 -18 Q 11 -17 16 -6 L 22 3 L 19 6 Q 14 4 9 -4 Q 1 -13 -9 -13',grad(-17,6,white,cream,'#d5b69d'));
      line('M -6 -14 Q 2 -16 8 -9 M 10 -8 L 13 -4',white,1.55);
      paint('M -12 4 Q -5 1 4 4 L 0 4 L 3 6 L -5 5 L -4 4',cream);
      paint('M 3 5 Q 13 8 16 4 L 20 3 L 25 5 Q 24 12 16 10 Q 9 8 3 5',grad(3,11,white,muzzle,'#d29a7e'));
    }
    line('M 4 6 Q 7 5 11 8 Q 20 13 24 8',ink,1.6);
    ear(-10.5,-11,honey ? .58 : .96,-.45);
    eye(7,-2.8,1.18);
    nose(22,4,1.02);
    dot(15,6,.7,.6,shade);
    dot(12.5,6,.55,.5,shade);
    line('M 13 7 L 7 8 M 15 8 L 11 10', '#ffe2ad', .52);
  }

  function broadHead() {
    const gape = .22 * wind + .13 * strike;
    ear(6, -16, .72, .3);
    paint('M -19 -6 L -23 -8 L -18 -13 L -22 -13 Q -13 -21 -7 -20 L -10 -23 Q -3 -23 2 -20 L 1 -22 Q 12 -20 16 -10 Q 18 -5 25 -2 L 28 4 L 19 8 L 13 14 L 4 16 L 5 13 L -11 14 L -8 11 L -20 8 L -16 6 L -25 3 L -20 0 L -25 -2', grad(-20,14,top,mid,shade,dark), 2.6);
    paint('M -19 -10 Q -8 -16 5 -14 L 13 -6 L 21 5 L 10 11 L -2 9 L 0 11 L -14 6 L -10 5 L -21 2 L -15 0 L -22 -2 L -15 -5',grad(-14,10,cream,'#fbd59c','#b06e53'));
    c.save();
    c.translate(5,5);
    c.rotate(gape);
    paint('M -4 -2 Q -1 12 9 12 Q 18 12 20 6 Q 21 4 18 3 L 10 -2',grad(4,13,ink,'#6d3841','#daa073'),2.1);
    paint('M -1 -1 Q 3 11 13 9 Q 17 8 19 5 L 15 1', '#311d2a');
    paint('M 3 6 Q 8 3 15 8 Q 9 11 3 6', '#e88773');
    paint('M 13 8 L 17 3 L 17 7 Q 16 9 13 8', cream,.85);
    c.restore();
    paint('M -15 -13 Q -6 -13 5 -9 Q 11 -8 15 -2 L 22 2 L 18 6 L 7 3 L 1 3 L -12 -1 L -9 -2 L -18 -5 L -14 -6 L -20 -9',grad(-10,6,'#624050','#322635','#201a27'));
    paint('M -16 0 L -5 1 L 2 4 L -5 4 L -1 6 L -11 4 L -9 3',cream);
    paint('M -15 -15 Q -10 -19 -5 -18 L -7 -21 Q 1 -19 5 -16 L 5 -18 Q 12 -14 15 -8 L 15 -6 Q 10 -9 4 -9 L 6 -11 L -3 -10 L -1 -12 L -14 -11',grad(-20,-9,light,mid,shade));
    paint('M -6 -20 Q 2 -19 5 -16 L 4 -19 Q 11 -17 16 -7 Q 17 -5 25 0 L 23 4 Q 17 2 13 -4 Q 9 -12 2 -13 L 4 -14 Q 1 -17 -6 -20',grad(-19,4,white,cream,'#e2a26c'));
    line('M 3 -17 Q 9 -15 12 -10 M 14 -8 L 16 -5',white,1.15);
    ear(-12,-14,.97,-.64);
    line('M -9 -7 L -4 -5 M -6 -9 L -2 -7',ink,1.25);
    line('M -7 -9 L -4 -3 M -4 -10 L -2 -5','#cb8371',1.1);
    eye(7,-4.4,1.32);
    paint('M 15 7 L 21 7 Q 20 12 18 13 Q 16 11 15 7',white,1.1);
    paint('M 1 4 Q 6 5 11 3 L 10 5 Q 15 4 17 0 Q 20 -2 25 0 L 29 4 Q 29 9 22 9 Q 14 9 8 6 L 4 6',grad(0,9,white,'#f8da9f','#c28865'),1.6);
    paint('M 21 -.3 Q 23 -4 30 -3 Q 33 -2 30 3 Q 29 6 26 5 Q 23 4 21 -.3',grad(-3,5,'#755967',black,'#191621'),1.7);
    line('M 24 -1 Q 26 -2 29 -1.6','#bea1a1',1.18);
    dot(25.7,1.3,1.7,.95,'#130f18',.28);
    dot(19,5,.78,.65,shade);
    dot(16,6,.55,.52,shade);
    line('M 17 5 Q 12 3 8 4 M 18 6.7 L 12 7.3','#fff1c1',.44);
  }
}
