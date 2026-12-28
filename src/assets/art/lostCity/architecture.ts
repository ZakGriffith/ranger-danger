import { CITY_FOOTPRINTS, type CityProp } from '../../../terrain/lostCity';
import { CFG } from '../../../config';
import { desertHash } from '../desertNoise';

const ink = '#503039', umber = '#845042', light = '#ffe4a4', jade = '#33746e';

function palette(c: CanvasRenderingContext2D) {
  function path(d: string, fill: string | CanvasGradient | null, width = 1.6, stroke = ink) {
    const p = new Path2D(d);
    if (fill) { c.fillStyle = fill; c.fill(p); }
    if (width) { c.lineWidth = width; c.strokeStyle = stroke; c.stroke(p); }
  }
  function box(x: number, y: number, w: number, h: number, color: string, edge = 1.5) {
    c.beginPath(); c.roundRect(x, y, w, h, Math.min(2, h / 2)); c.fillStyle = color; c.fill();
    if (edge) { c.lineWidth = edge; c.strokeStyle = ink; c.stroke(); }
  }
  function block(x: number, y: number, w: number, h: number, color: string) {
    box(x, y, w, h, color);
    box(x + 1, y + 1, w - 2, 2, light, 0);
    box(x + w - 5, y + 2, 4, h - 3, '#74394760', 0);
  }
  function at(x: number, y: number, draw: () => void) {
    c.save(); c.translate(x,y); draw(); c.restore();
  }
  return { path, box, block, at };
}

type Pen = ReturnType<typeof palette>;

function arch(p: Pen, x: number, small: boolean) {
  p.at(x, -5, () => {
    p.path('M-13 0 V-18 Q-13 -28 0 -35 Q13 -28 13 -18 V0', '#efd394', 1.6, umber);
    p.path('M-10 0 V-17 Q-10 -26 0 -31 Q10 -26 10 -17 V0', '#412d38');
    p.path('M-9 0 V-12 Q-8 -22 -2 -22 V-1 Z', '#684344', 0);
    p.block(-4, -36, 8, 6, '#e6ab5a');
    if (small) {
      p.box(-11, -10, 22, 11, '#a66746');
      for (let i = -7; i < 10; i += 5) p.box(i, -9, 1, 9, umber, 0);
    }
  });
}

function dome(c: CanvasRenderingContext2D, p: Pen, color: string) {
  const g = c.createLinearGradient(-27, -10, 24, 3);
  g.addColorStop(0, '#b7dbc1'); g.addColorStop(.34, color); g.addColorStop(1, '#234654');
  p.block(-30,-8,60,15,'#dba757');
  p.path('M-28 -6 Q-28 -24 -13 -32 L0 -42 L12 -33 Q28 -25 28 -6 Q0 7 -28 -6Z',g,2.3);
  p.path('M0 -39 Q23 -18 8 -2 L23 -6 Q25 -25 0 -39', '#203c505f',0);
  p.path('M-23 -16 Q-21 -26 -6 -31 L-14 -19Z','#fff8baab',0);
  p.path('M-28 -8 Q0 2 28 -8 L28 -3 Q1 8 -28 -3Z','#efb960');
  p.path('M-3 -39 L0 -56 L4 -39Z','#ffc85e');
  p.box(-5,-43,10,5,'#e0a448');
}

function watchtower(p: Pen) {
  p.path('M2 0 L8 -62 H87 L94 0Z','#c1804f',2.5);
  p.path('M48 -62 H87 L94 0 H54Z','#955347',0);
  for (let j=0;j<4;j++) {
    p.block(3+j,-14*j-15,19,14,'#dca260');
    p.block(74-j,-14*j-15,18,14,'#ae6c50');
  }
  p.block(-1,-9,98,10,'#ce915e');
  p.block(4,-63,88,9,'#e3b375');
  p.box(9,-54,78,6,jade);
  p.at(47,-1,()=>arch(p,0,false));
  p.block(16,-103,63,40,'#d59459');
  p.path('M56 -102 H78 V-64 H52Z','#a55d44',0);
  for (const x of [24,43,62]) {
    p.at(x,-72,()=>p.path('M0 0 V-12 L5 -17 L10 -12 V0Z','#47313c'));
  }
  p.block(10,-108,74,11,'#e6ae6a');
  for (const x of [11,31,51,71]) p.block(x,-119,12,13,'#cf8c54');
  for (const x of [7,74]) p.block(x,-72,13,12,'#edbc7b');
  p.path('M63 -94 L78 -94 L76 -47 L69 -55 L65 -39 L59 -47Z','#a83630',2);
  p.path('M64 -84 L76 -84 M62 -60 L74 -60 M69 -80 L73 -72 L68 -64 L64 -72Z','#ffc45e',1.2,'#f6ce70');
  p.path('M22 -66 L31 -56 L28 -41 L17 -29 L24 -21',null,2,umber);
  p.path('M2 -6 L17 -16 L31 -12 L63 1 H0Z','#d4a15c',0);
}

function house(c: CanvasRenderingContext2D, p: Pen, w: number, kind: CityProp, variant: number) {
  const market = kind === 'bazaar', shrine = kind === 'shrine';
  const accent = [jade,'#b84335','#3d6481'][variant];
  if (kind === 'watch') { watchtower(p); return; }
  p.box(2,-75,w-4,74,'#b9754a',2.4);
  for (let j=0; j<3; j++) for (let x=4; x<w-6; x+=26) {
    p.box(x,-40+j*12,Math.min(25,w-x-4),11, (j+x)%3 ? '#cd8f57' : '#e4ad6c',0);
  }
  p.block(0,-9,w,10,'#bb794d');
  const bays = shrine ? 2 : 3;
  const space = (w-16)/bays;
  for (let i=0; i<bays; i++) arch(p,8+(i+.5)*space,market);
  for (let i=0; i<=bays; i++) {
    const x = 8 + i*space;
    p.block(x-5,-42,10,39,'#edbd80');
    p.block(x-7,-10,14,10,'#c78a5d');
    p.block(x-7,-44,14,8,'#e1ac68');
    p.box(x-5,-34,10,4,accent,1);
  }
  p.block(0,-51,w,8,'#e9b267');
  p.box(2,-74,w-4,22,'#a66c49');
  p.box(8,-69,w-16,14,'#cd9459',0);
  for (let x=2; x<w-10; x+=18) p.block(x,-79,12,11,'#dfb066');
  if (shrine) {
    p.at(w/2,-62,()=>dome(c,p,variant === 2 ? '#417f98' : '#3f9e92'));
    p.at(w/2,-46,()=>{
      p.path('M-10 0 L0 -10 L10 0 L0 11Z',jade,2);
      p.path('M-4 0 L0 -5 L4 0 L0 5Z',light,0);
    });
  } else if (market) {
    p.block(13,-74,37,12,'#b9784b');
    p.block(54,-66,20,8,'#e9b572');
    p.path('M8 -33 H117 V-11 Q64 -14 8 -9Z','#341e327a',0);
    p.at(8,-41,()=>{
      for (let i=0;i<9;i++) p.at(i*12,0,()=>{
        const cloth = i%2 ? '#ffe6af' : accent;
        p.path('M0 0 H12 L15 17 Q9 25 3 17 Z',cloth,1.2);
        p.path('M2 3 Q7 6 11 1 L13 12 L4 11Z','#ffedb827',0);
        p.path('M3 17 L14 17 Q10 25 3 17','#72344266',0);
      });
    });
    p.at(15,0,()=>{
      p.path('M-4 -17 Q-3 -12 -9 -10 Q-12 1 0 1 Q12 1 7 -10 L3 -14 L4 -17Z','#b55336');
      p.box(-5,-18,10,4,'#f69a58');
      p.box(-8,-9,15,3,'#ffcf7a',0);
    });
  } else {
    p.path('M16 -77 L47 -78 L61 -69 L76 -73 L89 -59 L43 -57Z','#bd8455',0);
    p.path('M73 -74 L69 -63 L57 -58 L62 -48 L57 -41',null,2,umber);
    p.block(70,-65,18,9,'#ebb976');
    p.block(95,-68,22,13,'#dc9c61');
    p.path('M1 -12 Q22 -14 40 -3 L61 2 H-2Z','#ddac67',0);
  }
  for (const x of [0,w-17]) {
    p.block(x,-68,17,18,'#da9859');
    p.block(x-1,-71,19,9,'#efc381');
  }
}

function palm(c: CanvasRenderingContext2D, p: Pen) {
  p.path('M-9 0 Q4 -32 -7 -67 L4 -69 Q14 -30 6 0Z','#a2643e',2.4);
  for (let j=0;j<7;j++) p.at(Math.sin(j*.51)*5,-j*8,()=>p.path('M-8 -8 L0 -5 L7 -9 L4 -1 L-2 0Z','#cd9651',1.2));
  p.at(0,-62,()=>{
    for (let i=0;i<9;i++) {
      c.save(); c.rotate([-2.8,-.5,-1.9,.2,-3.46,-1.2,-3.92,.88,1.9][i]);
      c.scale([.93,1.1,.95,1,.9,.7,.84,.78,.58][i],i%2?.85:.78);
      p.path('M-4 1 Q10 -25 32 -9 Q42 -1 43 12 L35 3 L33 7 L26 1 L24 7 L17 1 L14 6 L10 2 L5 6Z',
        ['#34675a','#69904c','#8ea345'][i%3],2);
      p.path('M0 1 Q22 -15 37 -1 Q20 -11 0 3','#d3d568',0);
      c.restore();
    }
    p.path('M-4 -5 Q4 -13 13 -7 Q3 -5 -1 9 Q-3 0 -14 -2Z','#96ad54');
    p.path('M-9 6 Q-8 -4 -2 3 Q7 -4 7 5 Q12 11 2 13 Q-10 13 -9 6Z','#b76531');
    p.box(-6,3,4,4,'#ffbc4c',0);
  });
}

function parapet(p: Pen, variant: number) {
  p.path('M2 0 V-94 L9 -114 H28 L31 -99 V0Z','#99583c',2);
  for (let j=0;j<5;j++) {
    const y = -108+j*19;
    const chipped = (j+variant)%4 === 1;
    p.block(4,y,25,19,chipped?'#bd7651':'#dca467');
    p.block(1,y-4,chipped?23:30,16,chipped?'#e0b171':'#f3c886');
    if (chipped) p.path(`M13 ${y-3} l-4 5 5 3 -2 6`,null,1.5,umber);
  }
  p.block(1,-25,30,24,'#cf8653');
  p.block(-1,-32,34,13,'#edba70');
  p.box(4,-17,24,4, jade,1);
}

function masonry(p: Pen, broken: boolean, variant: number) {
  for (let i=0;i<4;i++) {
    const high = broken ? [2,1,1,3][(i+variant)%4] : 3;
    for (let j=0;j<high;j++) {
      p.block(24*i,-12*(j+1),24,13,j===high-1?'#e6b673':'#bc7851');
    }
  }
  if (broken) {
    p.path('M-3 -5 Q19 -19 53 -5 L96 -3 V3 H-3Z','#e3b369',0);
    p.block(34,-14,19,10,'#d2955d');
    return;
  }
  p.block(0,-45,35,10,'#e7b36a');
  p.block(35,-43,27,9,'#d09257');
  p.block(62,-45,34,10,'#e7b36a');
  for (const x of [0,79]) {
    p.block(x,-47,17,46,'#c58b55');
    p.block(x-2,-53,21,10,'#edbf7e');
    p.box(x,-39,17,5,'#a03627');
  }
  p.path('M32 -45 L42 -35 L28 -21 L37 -14 L32 -2 M70 -45 L60 -27 L70 -21 L65 -4',null,3.2);
  p.path('M38 -45 L51 -36 L44 -23 L52 -19 L43 -3 M52 -19 L67 -15',null,4);
  p.path('M38 -45 L51 -36 L44 -23 L52 -19 L43 -3',null,1.6,'#ffe19b');
}

export const CITY_PAD = 52;
export const CITY_TOP = 134;
export function cityCanvas(kind: CityProp, variant: number, scale = 2) {
  const w = CITY_FOOTPRINTS[kind][0] * CFG.tile;
  const canvas = document.createElement('canvas');
  canvas.width = (w + CITY_PAD*2)*scale; canvas.height = (CITY_TOP+20)*scale;
  const c = canvas.getContext('2d')!;
  c.scale(scale,scale);
  c.translate(CITY_PAD,CITY_TOP);
  c.lineCap = c.lineJoin = 'round';
  const p = palette(c);
  if (kind !== 'rubble') {
    c.fillStyle = '#743c3240';
    c.beginPath(); c.moveTo(1,-8); c.lineTo(3,-CITY_FOOTPRINTS[kind][1]*30);
    c.lineTo(w+12,-CITY_FOOTPRINTS[kind][1]*27); c.lineTo(w+23,-5);
    c.lineTo(w-4,9); c.lineTo(6,6); c.fill();
    c.fillStyle = '#62333255'; c.beginPath(); c.ellipse(w*.54, -4, w*.56, 11, 0, 0, 2*Math.PI); c.fill();
  }
  if (kind === 'palm') p.at(16,0,()=>palm(c,p));
  else if (kind === 'parapet') parapet(p,variant);
  else if (kind === 'ruin' || kind === 'breach') masonry(p,kind==='ruin',variant);
  else if (kind !== 'rubble') house(c,p,w,kind,variant);
  if (kind !== 'rubble' && kind !== 'palm') {
    c.save();
    if (variant===1) { c.translate(w,0); c.scale(-1,1); }
    if (kind==='parapet') c.scale(.48,.8);
    else if (kind==='ruin') c.scale(1.22,.64);
    else if (kind==='watch') c.scale(.78,1.1);
    const sand = c.createLinearGradient(0,-21,0,9);
    sand.addColorStop(0,'#ffe0a0'); sand.addColorStop(.65,'#ebb768'); sand.addColorStop(1,'#dba76200');
    p.path('M-10 3 Q-2 -3 2 -12 Q11 -22 24 -11 Q42 2 71 3 L82 11 H-16Z',sand,0);
    p.path('M-8 1 Q9 -23 22 -11 Q34 -3 53 1 Q30 -2 21 -8 Q9 -17 -8 1','#ffdf97',0);
    p.path('M2 1 Q16 -8 38 1 Q20 -3 2 1','#bf845194',0);
    c.restore();
  }
  if (kind !== 'palm' && kind !== 'breach') {
    for (let i=0;i<(kind==='rubble'?28:8);i++) {
      const x = desertHash(variant,i,31)*w;
      const y = kind==='rubble'? -desertHash(variant,i,41)*27 : 3;
      if (kind==='rubble' && x>28 && x<67) continue;
      p.at(x,y,()=>{
        c.rotate(desertHash(variant,i,63)-.5);
        p.block(-4,-6,6+desertHash(variant,i,12)*9,7,i%2?'#d19053':'#ebb46e');
      });
    }
  }
  return canvas;
}
