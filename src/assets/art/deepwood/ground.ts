import { deepwoodRoadCenter, deepwoodCrossroadCenter, deepwoodRoadDistance, deepwoodSites, DEEPWOOD_SECTOR_SIZE } from '../../../terrain/deepwoodRuins';
import { seeded, stone } from './paint';

function hash(x: number, y: number): number {
  let h = Math.imul(x,374761393) ^ Math.imul(y,668265263);
  h = Math.imul(h ^ h >>> 13,1274126177);
  return ((h ^ h >>> 16) >>> 0) / 4294967296;
}

function noise(x: number, y: number, scale: number): number {
  const ix=Math.floor(x/scale), iy=Math.floor(y/scale);
  let u=x/scale-ix, v=y/scale-iy; u=u*u*(3-2*u); v=v*v*(3-2*v);
  return (hash(ix,iy)*(1-u)+hash(ix+1,iy)*u)*(1-v)+(hash(ix,iy+1)*(1-u)+hash(ix+1,iy+1)*u)*v;
}

const clamp = (n: number) => Math.max(0,Math.min(1,n));

export function createDeepwoodGroundCanvas(wx: number, wy: number, extent: number): HTMLCanvasElement {
  // Upsampling needs neighboring pixels outside the chunk, otherwise filtering leaves translucent seams.
  const samples=extent+2;
  const base=document.createElement('canvas'); base.width=samples; base.height=samples;
  const b=base.getContext('2d')!, data=b.createImageData(samples,samples);
  const road=new Float32Array(samples), cross=new Float32Array(samples);
  for(let i=0;i<samples;i++) { road[i]=deepwoodRoadCenter(wy+i-1); cross[i]=deepwoodCrossroadCenter(wx+i-1); }
  for(let y=0;y<samples;y++) for(let x=0;x<samples;x++) {
    const gx=wx+x-1, gy=wy+y-1;
    const broad=noise(gx,gy,85), detail=noise(gx+830,gy-291,17), grit=hash(gx,gy);
    const vertical=Math.abs(gx-road[y]), horizontal=Math.abs(gy-cross[x]);
    const distance=Math.min(vertical-112,horizontal-63);
    const fringe=(detail-.5)*13+(broad-.5)*14;
    const earth=clamp((10-distance+fringe)/18);
    const shoulder=clamp(1-Math.abs(distance+7)/20)*earth;
    const rutA=clamp(1-Math.abs(vertical-43-(detail-.5)*2)/5);
    const rutB=clamp(1-Math.abs(horizontal-25-(detail-.5)*2)/4);
    const rut=Math.max(rutA*clamp((horizontal-50)/35),rutB*clamp((vertical-90)/35));
    const drift=(broad-.5)*19+(detail-.5)*5+(grit-.5)*3;
    const verge=[74+drift,82+drift,53+drift*.65];
    const mud=[147+drift,124+drift*.9,88+drift*.7];
    const i=(y*samples+x)*4;
    for(let k=0;k<3;k++) data.data[i+k]=verge[k]*(1-earth)+mud[k]*earth-shoulder*10-rut*18;
    data.data[i+3]=255;
  }
  b.putImageData(data,0,0);
  const canvas=document.createElement('canvas'); canvas.width=extent*2; canvas.height=extent*2;
  const c=canvas.getContext('2d')!; c.scale(2,2); c.drawImage(base,-1,-1); c.translate(-wx,-wy);
  const size=DEEPWOOD_SECTOR_SIZE*32;
  for(let sy=Math.floor((wy+768)/size);sy<=Math.floor((wy+extent+768)/size);sy++) {
    for(let sx=Math.floor((wx+768)/size);sx<=Math.floor((wx+extent+768)/size);sx++) {
      for(const site of deepwoodSites(sx,sy)) {
        const x=sx*size+(site.x+site.plan[0].length/2)*32, y=sy*size+(site.y+site.plan.length/2)*32;
        const radius=site.kind==='gatehouse'?290:155;
        c.save(); c.translate(x,y); c.scale(1,.65);
        const g=c.createRadialGradient(0,0,radius*.15,0,0,radius);
        g.addColorStop(0,'rgba(111,99,72,.48)'); g.addColorStop(.7,'rgba(117,104,73,.25)'); g.addColorStop(1,'rgba(117,104,73,0)');
        c.fillStyle=g; c.fillRect(-radius,-radius,radius*2,radius*2); c.restore();
      }
    }
  }
  // A world-anchored scatter grid keeps streamed chunks seamless and avoids a tiled paving carpet.
  const cell=22;
  for(let cy=Math.floor((wy-24)/cell);cy<=Math.floor((wy+extent+24)/cell);cy++) {
    for(let cx=Math.floor((wx-24)/cell);cx<=Math.floor((wx+extent+24)/cell);cx++) {
      const random=seeded(Math.imul(cx,72113)^Math.imul(cy,19349669)^19227);
      const x=cx*cell+random()*cell, y=cy*cell+random()*cell, distance=deepwoodRoadDistance(x,y);
      const gatePaving=(x/260)**2+((y+147)/120)**2<1 && noise(x+80,y,61)>.51;
      if(gatePaving && random()<.94) {
        const px=cx*cell+cell*.5+(random()-.5)*5, py=cy*cell+cell*.5+(random()-.5)*5;
        stone(c,px,py,7+random()*3,random,true);
      } else if(distance>8 && random()<.65) {
        c.strokeStyle=random()>.5?'#7a8855':'#52633e'; c.lineWidth=.8;
        for(let blade=0;blade<4;blade++) {
          const bx=x+random()*7, by=y+random()*4;
          c.beginPath(); c.moveTo(bx,by); c.quadraticCurveTo(bx-1,by-4,bx-3+random()*5,by-5-random()*4); c.stroke();
        }
      } else if(random()<.12) stone(c,x,y,1.5+random()*2,random);
      if(distance< -20 && random()<.17) {
        c.strokeStyle='rgba(78,64,46,.19)'; c.lineWidth=.8;
        c.beginPath(); c.moveTo(x,y); c.lineTo(x+1,y+7+random()*13); c.stroke();
      }
    }
  }
  return canvas;
}
