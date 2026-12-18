import type { GroundContext } from '../groundSurface';
export function seeded(seed: number) {
  let state = seed >>> 0;
  return () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
}

export function polygon(c: GroundContext, points: number[][], fill: string, stroke?: string, width = 1) {
  c.beginPath(); points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath();
  c.fillStyle = fill; c.fill();
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.lineJoin = 'round'; c.stroke(); }
}

export function stone(c: GroundContext, x: number, y: number, size: number, random: () => number, embedded=false) {
  const family=Math.floor(random()*3), w=size*(.8+random()*.3), h=size*(.4+random()*.22);
  const depth=embedded ? .6+random() : size*(family===1?.16:.3+random()*.2);
  const chip=.1+random()*.2;
  const top=family===2
    ? [[-w,h*.35],[-w*.6,-h*.8],[w*.65,-h],[w,h*.15],[w*.18,h],[-w*.3,h*.72]]
    : [[-w,-h*.45],[-w*(1-chip),-h],[-w*.1,-h*.85],[w*.6,-h],[w,-h*.35],[w*.86,h*.62],[w*.3,h],[-w*.72,h*.8]];
  c.save(); c.translate(x,y); c.rotate((random()-.5)*(embedded?.3:1.5));
  c.fillStyle=embedded?'rgba(68,57,42,.18)':'rgba(39,34,32,.25)';
  c.beginPath(); c.ellipse(.7,depth+1,w*.96,h*.9,0,0,Math.PI*2); c.fill();
  const face=top.slice(family===2?3:4);
  polygon(c,[...face,...face.slice().reverse().map(([px,py])=>[px+.7,py+depth])],embedded?'#797661':'#626a60','#555c50',.5);
  c.beginPath(); top.forEach(([px,py],i)=>i?c.lineTo(px,py):c.moveTo(px,py)); c.closePath();
  const tone=random();
  const shade=c.createLinearGradient(-w,-h,w,h);
  shade.addColorStop(0,embedded?'#aaa38c':tone>.5?'#b8b19c':'#a9ac97');
  shade.addColorStop(.6,embedded?'#92917b':tone>.5?'#959c8b':'#8d9687');
  shade.addColorStop(1,embedded?'#858672':'#788373');
  c.fillStyle=shade; c.fill(); c.strokeStyle=embedded?'#817c64':'#596154'; c.lineWidth=.65; c.stroke();
  c.strokeStyle=embedded?'rgba(204,190,153,.45)':'#c9c1a5'; c.lineWidth=.65;
  c.beginPath(); c.moveTo(top[0][0]+.5,top[0][1]+.6); c.lineTo(top[1][0]+1,top[1][1]+.6); c.lineTo(top[2][0],top[2][1]+.5); c.stroke();
  if(size>6) {
    c.save(); c.beginPath(); top.forEach(([px,py],i)=>i?c.lineTo(px,py):c.moveTo(px,py)); c.closePath(); c.clip();
    c.fillStyle=embedded?'rgba(119,104,72,.35)':'rgba(203,194,163,.25)';
    c.beginPath(); c.ellipse(-w*.32,-h*.1,w*.32,h*.25,-.3,0,Math.PI*2); c.fill();
    if(random()<.5) {
      c.strokeStyle='#656c5b'; c.lineWidth=.65;
      c.beginPath(); c.moveTo(w*.45,-h); c.lineTo(w*.1,-h*.2); c.lineTo(w*.25,h*.25); c.lineTo(-w*.15,h*.55); c.stroke();
      c.strokeStyle='rgba(197,190,157,.5)'; c.lineWidth=.45;
      c.beginPath(); c.moveTo(w*.45+.7,-h); c.lineTo(w*.1+.7,-h*.2); c.stroke();
    }
    if(random()<.3) {
      c.fillStyle='#6d7853'; c.beginPath(); c.ellipse(-w*.65,h*.5,w*.28,h*.32,-.3,0,Math.PI*2); c.fill();
    }
    c.restore();
  }
  c.restore();
}

export function rubblePile(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, count: number, seed: number) {
  const random=seeded(seed);
  c.save(); c.translate(x,y); c.scale(1,ry/rx);
  const dust=c.createRadialGradient(0,0,rx*.1,0,0,rx);
  dust.addColorStop(0,'rgba(84,77,58,.24)'); dust.addColorStop(.65,'rgba(100,91,65,.13)'); dust.addColorStop(1,'rgba(100,91,65,0)');
  c.fillStyle=dust; c.fillRect(-rx,-rx,rx*2,rx*2); c.restore();
  const pieces=Array.from({length:count},()=>{
    const angle=random()*Math.PI*2, radius=Math.sqrt(random());
    return {x:x+Math.cos(angle)*rx*radius,y:y+Math.sin(angle)*ry*radius,size:2+(1-radius)*8+random()*3,seed:Math.floor(random()*4294967296)};
  }).sort((a,b)=>a.y-b.y);
  for(const piece of pieces) stone(c,piece.x,piece.y,piece.size,seeded(piece.seed));
  for(let i=0;i<count;i++) {
    const angle=random()*Math.PI*2, radius=.55+random()*.45;
    const px=x+Math.cos(angle)*rx*radius, py=y+Math.sin(angle)*ry*radius;
    polygon(c,[[px-1,py],[px+1,py-1],[px+2,py+1],[px,py+1.5]],i%2?'#90937c':'#777f69');
  }
}

export function ivy(c: CanvasRenderingContext2D, x: number, y: number, length: number, random: () => number) {
  c.strokeStyle='#3c4a2e'; c.lineWidth=2; c.beginPath(); c.moveTo(x,y);
  c.bezierCurveTo(x-9,y+length*.3,x+10,y+length*.65,x-5,y+length); c.stroke();
  for(let i=0;i<Math.ceil(length/5);i++) {
    const yy=y+i*5, xx=x+Math.sin(i*.8)*4, side=i%2?1:-1;
    c.fillStyle=random()>.5?'#738354':'#4e633e';
    c.beginPath(); c.moveTo(xx,yy+3); c.quadraticCurveTo(xx+side*10,yy-5,xx+side*9,yy+2);
    c.quadraticCurveTo(xx+side*7,yy+8,xx,yy+3); c.fill();
    c.strokeStyle='#93a16a'; c.lineWidth=.5; c.beginPath(); c.moveTo(xx,yy+3); c.lineTo(xx+side*7,yy+1); c.stroke();
  }
}

export function timber(c: CanvasRenderingContext2D, x: number, y: number, length: number, angle: number, thickness=9) {
  c.save(); c.translate(x,y); c.rotate(angle);
  c.fillStyle='rgba(29,23,28,.3)'; c.fillRect(3,4,length,thickness);
  polygon(c,[[0,0],[length-5,-1],[length,3],[length-7,5],[length,thickness],[3,thickness+1]],'#66513b','#392e29',1.3);
  polygon(c,[[0,0],[length-5,-1],[length-3,2],[4,4]],'#aa8960');
  c.strokeStyle='#40352b'; c.lineWidth=1;
  for(let i=0;i<3;i++) { c.beginPath(); c.moveTo(7,4+i*2); c.bezierCurveTo(length*.4,2+i*2,length*.7,8+i,length-9,3+i*2); c.stroke(); }
  c.fillStyle='#4f5149'; c.fillRect(length*.25,0,4,thickness); c.fillRect(length*.75,0,4,thickness);
  c.fillStyle='#a09a7d'; c.fillRect(length*.25+1,1,1,1); c.fillRect(length*.75+1,1,1,1);
  c.restore();
}
