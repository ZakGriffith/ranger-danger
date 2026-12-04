import { polygon, ivy, stone, rubblePile } from './paint';

export function wall(c: CanvasRenderingContext2D, x: number, base: number, width: number, height: number, random: () => number) {
  c.save(); c.translate(x,base);
  c.fillStyle='rgba(35,28,34,.23)'; c.beginPath(); c.ellipse(width*.55,7,width*.58,13,0,0,Math.PI*2); c.fill();
  const ridge: number[][]=[[0,-height+10]];
  for(let px=0;px<width;px+=18) ridge.push([px,-height+random()*11]);
  ridge.push([width,-height+14]);
  const outline=[...ridge,[width,0],[width-6,5],[5,3],[0,-3]];
  const shade=c.createLinearGradient(0,-height,0,5);
  shade.addColorStop(0,'#aaa48c'); shade.addColorStop(.45,'#858e80'); shade.addColorStop(1,'#565f57');
  c.beginPath(); outline.forEach(([xx,yy],i)=>i?c.lineTo(xx,yy):c.moveTo(xx,yy)); c.closePath();
  c.fillStyle=shade; c.fill(); c.strokeStyle='#393b33'; c.lineWidth=2; c.stroke();
  c.save(); c.clip();
  for(let row=0;row<Math.ceil(height/13);row++) {
    const yy=-height+12+row*13;
    for(let xx=(row%2?-18:0);xx<width;xx+=30) {
      const w=28, h=10;
      c.fillStyle=['rgba(211,199,160,.12)','rgba(60,57,54,.13)','rgba(171,166,134,.2)'][Math.floor(random()*3)];
      c.fillRect(xx+1,yy,w,h);
      c.strokeStyle='rgba(42,43,37,.5)'; c.lineWidth=1.2;
      c.beginPath(); c.moveTo(xx,yy); c.lineTo(xx,yy+h+2); c.lineTo(xx+w+2,yy+h+2); c.stroke();
      c.strokeStyle='rgba(216,204,167,.38)'; c.lineWidth=.65;
      c.beginPath(); c.moveTo(xx+2,yy+1); c.lineTo(xx+w-3,yy+1); c.stroke();
      if(random()<.24) {
        c.fillStyle='#656b58'; c.beginPath(); c.ellipse(xx+8,yy+6,4+random()*5,2,0,0,Math.PI*2); c.fill();
      }
    }
  }
  c.restore();
  polygon(c,[...ridge,...ridge.slice().reverse().map(([xx,yy])=>[xx,yy+8])],'#b3aa88','#646851');
  c.strokeStyle='#d5c6a0'; c.lineWidth=1;
  c.beginPath(); ridge.forEach(([xx,yy],i)=>i?c.lineTo(xx,yy+.8):c.moveTo(xx,yy+.8)); c.stroke();
  for(let k=0;k<Math.max(1,width/65);k++) ivy(c,12+random()*(width-24),-height+7,18+random()*height*.6,random);
  if(width>95 && height>44) {
    const sx=width*.62;
    polygon(c,[[sx-6,-height+17],[sx+3,-height+17],[sx+3,-11],[sx-6,-11]],'#464b41','#c0b08a');
    c.strokeStyle='#302f2b'; c.lineWidth=2; c.beginPath(); c.moveTo(sx-1,-height+20); c.lineTo(sx-1,-13); c.stroke();
  }
  rubblePile(c,width*.5,9,width*.48,10,Math.ceil(width/13),Math.floor(random()*4294967296));
  c.restore();
}

export function roundTower(c: CanvasRenderingContext2D, x: number, base: number, height: number, radius: number, random: () => number, broken=false) {
  const ry=radius*.4, top=base-height;
  c.fillStyle='rgba(31,25,33,.28)'; c.beginPath(); c.ellipse(x+11,base+12,radius+14,ry+10,.12,0,Math.PI*2); c.fill();
  c.beginPath(); c.moveTo(x-radius,top); c.lineTo(x-radius,base);
  c.bezierCurveTo(x-radius,base+ry*1.3,x+radius,base+ry*1.3,x+radius,base);
  c.lineTo(x+radius,top); c.closePath();
  const shade=c.createLinearGradient(x-radius,0,x+radius,0);
  shade.addColorStop(0,'#89938a'); shade.addColorStop(.28,'#b5ad97'); shade.addColorStop(.62,'#858e83'); shade.addColorStop(1,'#505b59');
  c.fillStyle=shade; c.fill(); c.strokeStyle='#383c34'; c.lineWidth=2.5; c.stroke();
  for(let row=0;row<Math.floor(height/14);row++) {
    const yy=top+row*14;
    for(let col=0;col<7;col++) {
      const a=-Math.PI/2+(col+(row%2)*.5)*Math.PI/7;
      const b=Math.min(Math.PI/2,a+Math.PI/7);
      const point=(t:number,dy:number)=>[x+Math.sin(t)*radius,yy+Math.cos(t)*ry+dy];
      const p=point(a,0),q=point(b,0),r=point(b,13),s=point(a,13);
      polygon(c,[p,q,r,s],random()>.5?'rgba(227,212,167,.1)':'rgba(53,46,46,.08)');
      c.strokeStyle='rgba(47,48,41,.55)'; c.lineWidth=1;
      c.beginPath(); c.moveTo(p[0],p[1]); c.lineTo(s[0],s[1]); c.quadraticCurveTo((s[0]+r[0])/2,Math.max(s[1],r[1])+.5,r[0],r[1]); c.stroke();
      c.strokeStyle='rgba(227,214,179,.38)'; c.lineWidth=.7;
      c.beginPath(); c.moveTo(p[0]+2,p[1]+1); c.lineTo(q[0]-2,q[1]+1); c.stroke();
    }
  }
  c.fillStyle='#b8af8e'; c.strokeStyle='#4c5143'; c.lineWidth=2;
  c.beginPath(); c.ellipse(x,top,radius,ry,0,0,Math.PI*2); c.fill(); c.stroke();
  c.fillStyle='#484c40'; c.beginPath(); c.ellipse(x,top+1,radius-14,ry-7,0,0,Math.PI*2); c.fill();
  for(let i=0;i<11;i++) {
    const a=i/11*Math.PI*2;
    if(broken && i>1 && i<5) continue;
    const xx=x+Math.cos(a)*(radius-5), yy=top+Math.sin(a)*(ry-3), h=broken?7+random()*11:10+random()*9;
    polygon(c,[[xx-8,yy],[xx-8,yy-h],[xx+5,yy-h-2],[xx+9,yy-h+3],[xx+8,yy+3]],'#92977d','#454c3e');
    polygon(c,[[xx-8,yy-h],[xx+5,yy-h-2],[xx+9,yy-h+3],[xx-3,yy-h+5]],'#cdc19a');
  }
  for(let i=0;i<7;i++) stone(c,x+(random()-.5)*(radius-18),top+(random()-.5)*(ry-12),3+random()*4,random);
  for(const offset of [-radius*.38,radius*.35]) {
    if (broken && offset > 0) continue;
    const yy=top+height*.32+ry*.8, xx=x+offset;
    c.fillStyle='#343a33'; c.beginPath(); c.moveTo(xx-4,yy+21); c.lineTo(xx-4,yy+3); c.quadraticCurveTo(xx,yy-6,xx+4,yy+3); c.lineTo(xx+4,yy+21); c.closePath(); c.fill();
    c.strokeStyle='#c5b58e'; c.lineWidth=1; c.beginPath(); c.moveTo(xx-6,yy+21); c.lineTo(xx-6,yy+1); c.quadraticCurveTo(xx,yy-9,xx+6,yy+1); c.stroke();
  }
  if (broken) {
    const bx=x+radius*.35, by=top+ry*.72;
    polygon(c,[[bx-10,by-3],[bx+16,by-8],[bx+20,by+8],[bx+9,by+13],[bx+13,by+29],[bx-1,by+41],[bx-11,by+26],[bx-7,by+15]],'#4d5750','#424b43',1.5);
    polygon(c,[[bx-10,by-3],[bx-7,by+15],[bx-11,by+26],[bx-4,by+32],[bx-3,by+19],[bx-1,by+12],[bx-4,by]],'#b8af94');
    polygon(c,[[bx+16,by-8],[bx+20,by+8],[bx+9,by+13],[bx+13,by+29],[bx+7,by+23],[bx+6,by+7],[bx+12,by+4]],'#8a9585');
    for (let i=0;i<4;i++) stone(c,bx+(random()-.5)*34,base+ry+random()*9,4+random()*5,random);
  }
  ivy(c,x-radius*.68,top-3,height*.75,random); ivy(c,x+radius*.65,top+1,height*.52,random);
  c.strokeStyle='#4e5245'; c.lineWidth=1.4; c.beginPath(); c.moveTo(x+10,top+ry); c.lineTo(x+4,top+ry+17); c.lineTo(x+13,top+ry+29); c.lineTo(x+8,base-6); c.stroke();
}

export function arch(c: CanvasRenderingContext2D, cx: number, base: number, rx: number, ry: number) {
  const n=13;
  for(let i=0;i<n;i++) {
    const a=Math.PI+i*Math.PI/n,b=Math.PI+(i+1)*Math.PI/n;
    const point=(t:number,r:number,h:number)=>[cx+Math.cos(t)*r,base+Math.sin(t)*h];
    const p=point(a,rx,ry),q=point(b,rx,ry),r=point(b,rx-26,ry-26),s=point(a,rx-26,ry-26);
    polygon(c,[p,q,[q[0]+4,q[1]+12],[p[0]+4,p[1]+12]],'#595b50','#383b34');
    polygon(c,[[p[0]+4,p[1]+12],[q[0]+4,q[1]+12],[r[0]+4,r[1]+12],[s[0]+4,s[1]+12]],i%3===0?'#99957b':'#afa58a','#4b4e43',1.4);
    polygon(c,[p,q,[q[0]+4,q[1]+12],[p[0]+4,p[1]+12]],'#c1b594');
    c.strokeStyle='#ded0aa'; c.lineWidth=1; c.beginPath(); c.moveTo(p[0]+1,p[1]); c.lineTo(q[0]-1,q[1]); c.stroke();
  }
}
