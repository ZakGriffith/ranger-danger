import { DEEPWOOD_SITES, type RuinKind } from '../../terrain/deepwoodRuins';
import { polygon, seeded, rubblePile, ivy, timber } from './deepwood/paint';
import { wall, roundTower, arch } from './deepwood/stonework';

export const DEEPWOOD_ART: Record<RuinKind, { x: number; y: number; width: number; height: number; depthY: number }> = {
  gatehouse: { x: -32, y: -110, width: 608, height: 310, depthY: 128 },
  hall: { x: -24, y: -90, width: 304, height: 330, depthY: 192 },
  watchtower: { x: -28, y: -80, width: 290, height: 310, depthY: 138 },
  wall: { x: -24, y: -70, width: 280, height: 190, depthY: 64 },
};

function banner(c: CanvasRenderingContext2D, x: number, y: number) {
  c.save(); c.translate(x,y);
  c.strokeStyle='#353731'; c.lineWidth=3; c.beginPath(); c.moveTo(-5,-3); c.lineTo(27,-3); c.stroke();
  const g=c.createLinearGradient(0,0,25,0); g.addColorStop(0,'#414d35'); g.addColorStop(.4,'#7f8556'); g.addColorStop(1,'#3e4932');
  c.beginPath(); c.moveTo(0,0); c.lineTo(24,0); c.lineTo(25,41); c.lineTo(20,37); c.lineTo(17,48); c.lineTo(12,42); c.lineTo(3,46); c.closePath();
  c.fillStyle=g; c.fill(); c.strokeStyle='#333b2c'; c.lineWidth=1.2; c.stroke();
  polygon(c,[[12,8],[19,20],[16,20],[22,29],[14,29],[14,36],[10,36],[10,29],[3,29],[8,20],[5,20]],'#c3b88c');
  c.strokeStyle='#a0a16b'; c.lineWidth=.8; c.beginPath(); c.moveTo(2,2); c.lineTo(3,38); c.stroke();
  c.fillStyle='#b8a26a'; c.beginPath(); c.arc(2,-2,2,0,Math.PI*2); c.arc(22,-2,2,0,Math.PI*2); c.fill(); c.restore();
}

function gatehouse(c: CanvasRenderingContext2D, random: () => number) {
  c.fillStyle='rgba(42,31,38,.16)'; c.beginPath(); c.ellipse(283,117,248,34,.02,0,Math.PI*2); c.fill();
  wall(c,136,95,43,91,random); wall(c,364,95,43,79,random);
  arch(c,272,35,118,88);
  polygon(c,[[260,-43],[283,-43],[282,-23],[271,-16],[261,-23]],'#6d745b','#3c4637',1.5);
  polygon(c,[[271,-38],[278,-26],[273,-26],[273,-21],[269,-21],[269,-26],[264,-26]],'#d4c29a');
  roundTower(c,112,83,103,63,random);
  roundTower(c,432,83,76,63,random,true);
  banner(c,99,9);
  ivy(c,360,12,65,random);
  timber(c,365,114,77,.43,13); timber(c,390,133,51,-.08,9);
  rubblePile(c,112,121,60,23,19,10592);
  rubblePile(c,429,137,59,26,23,85112);
}

function brokenBastion(c: CanvasRenderingContext2D, random: () => number) {
  const cx=112, cy=84, start=Math.PI-.22, end=Math.PI*2+.02;
  c.fillStyle='rgba(35,29,34,.2)'; c.beginPath(); c.ellipse(cx+10,cy+24,93,66,0,0,Math.PI*2); c.fill();
  const pieces=16;
  for(let i=0;i<pieces;i++) {
    const a=start+(end-start)*i/pieces, b=start+(end-start)*(i+1)/pieces;
    const height=23+Math.sin(i/pieces*Math.PI)*34+random()*6;
    const point=(t:number,rx:number,ry:number,z:number)=>[cx+Math.cos(t)*rx,cy+Math.sin(t)*ry-z];
    const p=point(a,79,57,height),q=point(b,79,57,height),r=point(b,58,38,height),s=point(a,58,38,height);
    polygon(c,[p,q,point(b,79,57,0),point(a,79,57,0)],'#86856f','#3d4237',1.5);
    polygon(c,[s,r,point(b,58,38,0),point(a,58,38,0)],'#555c4c','#363d32');
    for(let z=height-12;z>0;z-=12) {
      const l=point(a,79,57,z),rr=point(b,79,57,z);
      c.strokeStyle='#565d4b'; c.lineWidth=1; c.beginPath(); c.moveTo(l[0],l[1]); c.lineTo(rr[0],rr[1]); c.stroke();
    }
    polygon(c,[p,q,r,s],i%3?'#b5ab89':'#9c9c7d','#58604b');
    c.strokeStyle='#d4c6a1'; c.lineWidth=.8; c.beginPath(); c.moveTo(p[0]+1,p[1]+1); c.lineTo(q[0]-1,q[1]+1); c.stroke();
    if(i%4===1) ivy(c,(p[0]+q[0])/2,(p[1]+q[1])/2,height*.8,random);
  }
  c.strokeStyle='#8a8a6c'; c.lineWidth=5; c.beginPath(); c.ellipse(cx,cy,58,38,0,0,Math.PI); c.stroke();
  timber(c,69,93,120,.57,13); timber(c,149,83,89,1.25,11); timber(c,95,129,88,-.1,12);
  rubblePile(c,114,146,64,28,27,8171);
  rubblePile(c,169,169,31,21,13,2371);
}

function hall(c: CanvasRenderingContext2D, random: () => number) {
  c.fillStyle='rgba(47,39,35,.16)'; c.beginPath(); c.ellipse(124,105,103,77,0,0,Math.PI*2); c.fill();
  const site=DEEPWOOD_SITES.find(s=>s.kind==='hall')!;
  for(let y=0;y<site.plan.length;y++) {
    const row=site.plan[y];
    for(let x=0;x<row.length;) {
      if(row[x]!=='#') { x++; continue; }
      const begin=x; while(row[x]==='#') x++;
      wall(c,begin*32,(y+1)*32,(x-begin)*32,y===0?68:28+random()*15,random);
    }
  }
  timber(c,65,66,138,.56,13); timber(c,116,105,91,-.55,12); timber(c,85,132,103,.1,9);
  c.save(); c.translate(157,115); c.rotate(.3);
  polygon(c,[[-27,-21],[26,-14],[39,9],[14,24],[-23,13]],'#454d49','#303834',1.8);
  for(let row=0;row<3;row++) for(let col=0;col<4-row;col++) {
    const x=-23+col*14+row*3,y=-17+row*11;
    polygon(c,[[x,y],[x+12,y+1],[x+15,y+12],[x+3,y+10]],['#6e7a70','#7b8173','#59695f'][(row+col)%3],'#424c43');
  }
  c.restore();
  rubblePile(c,59,104,24,26,13,29851);
  rubblePile(c,166,150,49,24,21,59812);
  rubblePile(c,85,178,36,14,12,73851);
}

export function drawDeepwoodStructure(c: CanvasRenderingContext2D, kind: RuinKind) {
  const random=seeded({gatehouse:10319,hall:74921,watchtower:90351,wall:55013}[kind]);
  if(kind==='gatehouse') gatehouse(c,random);
  else if(kind==='watchtower') brokenBastion(c,random);
  else if(kind==='hall') hall(c,random);
  else {
    wall(c,64,32,160,39,random); wall(c,32,64,64,26,random);
    rubblePile(c,122,76,84,21,25,11591);
  }
}

export function createDeepwoodStructureCanvas(kind: RuinKind, density=2): HTMLCanvasElement {
  const bounds=DEEPWOOD_ART[kind], canvas=document.createElement('canvas');
  canvas.width=bounds.width*density; canvas.height=bounds.height*density;
  const c=canvas.getContext('2d')!; c.scale(density,density); c.translate(-bounds.x,-bounds.y);
  drawDeepwoodStructure(c,kind);
  return canvas;
}
