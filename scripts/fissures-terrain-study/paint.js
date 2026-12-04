export const THEMES = [
 {id:'badlands',letter:'A',name:'Sunbaked badlands',description:'Ochre earth, weathered fissures, sage cacti, and amber sinking pools.',tradeoff:'A warm introduction to the desert, with room for dunes and ruins later.',ground:['#d4b680','#b38c57'],dust:'#dfc48e',crack:'#72523e',rim:'#e9c992',rock:['#d7ad76','#ae7b52','#765347'],plant:['#a2bc7e','#63865d','#344e40'],flower:'#da8c86',pool:['#dec38b','#bd995a','#88673e'],bank:'#ac8953'},
 {id:'redrock',letter:'B',name:'Red-rock desert',description:'Rust sandstone, exposed shelves, dark green cacti, and caramel quicksand.',tradeoff:'Stronger landforms and bolder color contrast against the enemy silhouettes.',ground:['#ce9564','#a86b4b'],dust:'#e0b581',crack:'#663e36',rim:'#e8b77b',rock:['#e0a574','#b96f48','#764539'],plant:['#a7b77c','#5c8059','#304e42'],flower:'#dfaa70',pool:['#e2c88f','#c39b60','#8b6640'],bank:'#aa794e'},
 {id:'saltflat',letter:'C',name:'Bleached desert',description:'Pale cracked clay, windblown dust, blue-green cacti, and muted gold pools.',tradeoff:'A quieter, harsher landscape; dark cracks and plants carry the structure.',ground:['#e3dac0','#beb49a'],dust:'#eee5cd',crack:'#8f8170',rim:'#f0e6cb',rock:['#ded4b9','#b3a48a','#83756b'],plant:['#b2c5ae','#6f9388','#435e60'],flower:'#c7a1b5',pool:['#d8c79c','#b19b6e','#807150'],bank:'#b6a27a'},
];

export const POOLS = [
 {x:245,y:365,rx:133,ry:77,seed:1,angle:-.2},
 {x:717,y:228,rx:112,ry:70,seed:4,angle:.2},
 {x:835,y:478,rx:81,ry:53,seed:7,angle:-.32},
];
const TAU=Math.PI*2;
function random(seed){let n=seed>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
function hash(x,y){let n=Math.imul(x,374761393)+Math.imul(y,668265263);n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967295;}
function noise(x,y){const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);return(hash(ix,iy)*(1-u)+hash(ix+1,iy)*u)*(1-v)+(hash(ix,iy+1)*(1-u)+hash(ix+1,iy+1)*u)*v;}
function rgb(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));}
function wash(ctx,y,h,top,bottom){const g=ctx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,top);g.addColorStop(1,bottom);return g;}
function shape(ctx,fill,stroke,width,draw){ctx.beginPath();draw(ctx);ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.lineJoin='round';ctx.stroke();}}
function smoothPath(ctx,points,closed=true){ctx.beginPath();const n=points.length;if(!closed){ctx.moveTo(...points[0]);for(let i=1;i<n-1;i++)ctx.quadraticCurveTo(...points[i],(points[i][0]+points[i+1][0])/2,(points[i][1]+points[i+1][1])/2);ctx.lineTo(...points[n-1]);return;}
 ctx.moveTo((points[n-1][0]+points[0][0])/2,(points[n-1][1]+points[0][1])/2);for(let i=0;i<n;i++){const next=points[(i+1)%n];ctx.quadraticCurveTo(...points[i],(points[i][0]+next[0])/2,(points[i][1]+next[1])/2);}ctx.closePath();}
function ellipse(ctx,x,y,rx,ry,fill){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);ctx.fillStyle=fill;ctx.fill();}
function crack(ctx,points,width,theme){
 const jagged=[points[0]];
 for(let i=1;i<points.length;i++){const[a,b]=[points[i-1],points[i]],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy),bend=(hash(i*23,Math.floor(a[0]))-.5)*8;jagged.push([(a[0]+b[0])/2-dy/len*bend,(a[1]+b[1])/2+dx/len*bend],b);}
 const trace=()=>{ctx.beginPath();ctx.moveTo(...jagged[0]);for(const point of jagged.slice(1))ctx.lineTo(...point);};
 ctx.save();ctx.lineCap='round';ctx.lineJoin='bevel';trace();ctx.strokeStyle=theme.crack;ctx.lineWidth=width+5;ctx.globalAlpha=.12;ctx.stroke();
 trace();ctx.strokeStyle=theme.crack;ctx.lineWidth=width;ctx.globalAlpha=.9;ctx.stroke();
 ctx.translate(0,-width*.45);trace();ctx.strokeStyle=theme.rim;ctx.lineWidth=1.5;ctx.globalAlpha=.65;ctx.stroke();ctx.translate(0,width*.45);
 trace();ctx.strokeStyle=theme.id==='saltflat'?'#746b5d':'#4c3832';ctx.lineWidth=Math.max(.8,width*.28);ctx.globalAlpha=.6;ctx.stroke();ctx.globalAlpha=1;
 for(let i=1;i<points.length-1;i++){const[x,y]=points[i];shape(ctx,theme.rock[0]+'a8',null,0,p=>{p.moveTo(x-width,y-width*.7);p.lineTo(x-width*2.6,y-width*1.1);p.lineTo(x-width*1.5,y-width*2);});}
 ctx.restore();
}
export function drawGround(ctx,theme,w=960,h=600){
 const light=rgb(theme.ground[0]),dark=rgb(theme.ground[1]),image=ctx.createImageData(w,h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const broad=noise(x/125+2,y/125+7),fine=noise(x/35+20,y/35+30),wind=Math.sin(x*.019+y*.011+noise(x/170,y/170)*5)*.03;const mix=.25+broad*.49+fine*.12+wind,grain=(hash(x,y)-.5)*2;const i=(y*w+x)*4;for(let c=0;c<3;c++)image.data[i+c]=light[c]*mix+dark[c]*(1-mix)+grain;image.data[i+3]=255;}
 ctx.putImageData(image,0,0);
 const rand=random(8621);
 for(let i=0;i<10;i++){const x=rand()*w,y=rand()*h,rx=100+rand()*150,ry=30+rand()*60;ctx.save();ctx.globalAlpha=.09;ctx.translate(x,y);ctx.rotate(-.3);ellipse(ctx,0,0,rx,ry,theme.dust);ctx.restore();}
 const fractures=[
  [[-30,170],[95,151],[178,180],[250,122],[345,113],[412,67],[438,-20]],
  [[178,180],[192,231],[137,268],[85,250],[-20,295]],
  [[345,113],[414,153],[469,133],[552,147],[589,75],[678,49],[734,-20]],
  [[915,-20],[882,96],[928,153],[978,177]],
  [[-20,505],[102,485],[164,528],[252,519],[316,576],[379,620]],
  [[252,519],[312,474],[371,487],[405,534]],
  [[537,620],[555,546],[621,513],[672,551],[745,549],[783,620]],
  [[672,551],[703,501],[737,516]],
  [[976,320],[904,316],[875,364],[931,398],[976,386]],
  [[344,276],[389,288],[400,333],[432,351]],
  [[389,288],[435,254],[486,258]],
  [[573,321],[610,289],[653,306],[676,343]],
 ];
 for(let i=0;i<fractures.length;i++)crack(ctx,fractures[i],theme.id==='redrock'?(i%3===0?11:4.8):theme.id==='saltflat'?(i%3===0?3:1.5):i%3===0?7:3.2,theme);
 if(theme.id==='redrock'){
  for(const[x,y,s]of [[30,40,1.8],[950,45,2.3],[50,560,2],[960,580,1.7]])drawRock(ctx,theme,x,y,s,true);
 }
 for(let i=0;i<95;i++){const x=rand()*w,y=rand()*h,rx=rand()*2.1+.6;ctx.save();ctx.globalAlpha=.32;ellipse(ctx,x,y,rx,rx*.45,rand()>.5?theme.crack:theme.rim);ctx.restore();}
 for(let i=0;i<17;i++){const x=rand()*w,y=rand()*h;if(x>390&&x<610&&y>240&&y<430)continue;ctx.strokeStyle=theme.rim;ctx.lineWidth=.7;ctx.globalAlpha=.28;ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x+8,y-3,x+17,y+2,x+25,y-1);ctx.stroke();ctx.globalAlpha=1;}
}

export function drawRock(ctx,theme,x,y,scale=1,shelf=false){
 ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
 ellipse(ctx,2,4,35,9,'#3b302728');
 const face=shelf?[[-46,-12],[-37,-29],[-4,-38],[36,-27],[49,-8],[35,17],[-14,19],[-43,7]]:[[-28,-2],[-21,-24],[-2,-33],[23,-21],[31,-3],[17,9],[-12,11]];
 smoothPath(ctx,face);ctx.fillStyle=wash(ctx,-38,58,theme.rock[0],theme.rock[2]);ctx.fill();ctx.strokeStyle=theme.rock[2];ctx.lineWidth=1.4;ctx.stroke();
 shape(ctx,theme.rock[0],null,0,p=>{p.moveTo(-26,-9);p.lineTo(-18,-24);p.lineTo(-1,-31);p.lineTo(15,-24);p.lineTo(4,-13);p.lineTo(-6,-4);});
 shape(ctx,theme.rock[1],null,0,p=>{p.moveTo(4,-13);p.lineTo(23,-20);p.lineTo(30,-3);p.lineTo(16,7);p.lineTo(9,1);});
 ctx.strokeStyle=theme.rock[2];ctx.lineWidth=1;ctx.globalAlpha=.65;ctx.beginPath();ctx.moveTo(-6,-4);ctx.lineTo(-1,4);ctx.lineTo(-11,9);ctx.moveTo(4,-13);ctx.lineTo(9,1);ctx.stroke();ctx.globalAlpha=1;
 if(shelf){for(let i=0;i<3;i++){ctx.strokeStyle=i%2?theme.rock[0]:theme.rock[2];ctx.globalAlpha=.35;ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(-36,-7+i*7);ctx.quadraticCurveTo(0,3+i*6,36,-5+i*7);ctx.stroke();}ctx.globalAlpha=1;}
 ctx.restore();
}

function cactusFill(ctx,theme,y,h){return wash(ctx,y,h,theme.plant[0],theme.plant[2]);}
function flower(ctx,x,y,color,scale=1){ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);for(let i=0;i<5;i++){const a=i*TAU/5;ellipse(ctx,Math.cos(a)*3.4,Math.sin(a)*2.4,2.8,2,color);}ellipse(ctx,0,0,2,1.6,'#f1d497');ctx.restore();}
function spine(ctx,x,y,side=1){ctx.strokeStyle='#eadbb1';ctx.lineWidth=.8;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+side*3.2,y-2.2);ctx.moveTo(x,y);ctx.lineTo(x+side*3.7,y+.8);ctx.stroke();}
export function drawCactus(ctx,theme,x,y,variant=0,scale=1){
 ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
 ellipse(ctx,3,2,variant===0?25:variant===1?24:28,6,'#3b352a35');
 const ink=theme.plant[2];
 if(variant===0){
  shape(ctx,cactusFill(ctx,theme,-85,80),ink,2,p=>{p.moveTo(-7,-45);p.lineTo(-30,-45);p.quadraticCurveTo(-39,-46,-39,-56);p.lineTo(-39,-75);p.bezierCurveTo(-39,-86,-25,-87,-25,-76);p.lineTo(-25,-60);p.lineTo(-7,-60);});
  shape(ctx,cactusFill(ctx,theme,-76,76),ink,2,p=>{p.moveTo(8,-30);p.lineTo(30,-31);p.quadraticCurveTo(40,-34,39,-45);p.lineTo(39,-65);p.bezierCurveTo(38,-77,25,-75,25,-65);p.lineTo(25,-47);p.lineTo(8,-46);});
  shape(ctx,cactusFill(ctx,theme,-103,104),ink,2.3,p=>{p.moveTo(-12,-3);p.quadraticCurveTo(-15,-43,-11,-89);p.bezierCurveTo(-10,-109,13,-108,13,-89);p.quadraticCurveTo(16,-45,12,-3);p.quadraticCurveTo(0,4,-12,-3);});
  shape(ctx,theme.plant[0],null,0,p=>{p.moveTo(-7,-7);p.quadraticCurveTo(-9,-59,-6,-88);p.quadraticCurveTo(-5,-101,0,-99);p.lineTo(-1,-56);p.lineTo(1,-7);});
  for(const xx of [-4,5]){ctx.strokeStyle=xx<0?theme.plant[2]:theme.plant[0];ctx.lineWidth=1.2;ctx.globalAlpha=.55;ctx.beginPath();ctx.moveTo(xx,-6);ctx.quadraticCurveTo(xx+2,-44,xx+1,-93);ctx.stroke();}ctx.globalAlpha=1;
  ctx.strokeStyle=theme.plant[0];ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(-34,-76);ctx.lineTo(-34,-56);ctx.lineTo(-20,-53);ctx.moveTo(31,-65);ctx.lineTo(32,-40);ctx.stroke();
  for(const[xx,yy,side]of [[-11,-78,-1],[12,-66,1],[-12,-43,-1],[13,-26,1],[-36,-66,-1],[37,-50,1]])spine(ctx,xx,yy,side);
  flower(ctx,3,-104,theme.flower,1.1);
 }else if(variant===1){
  shape(ctx,cactusFill(ctx,theme,-56,58),ink,2.2,p=>{p.moveTo(-20,-4);p.bezierCurveTo(-31,-26,-22,-53,-3,-56);p.bezierCurveTo(19,-58,32,-30,22,-6);p.quadraticCurveTo(3,4,-20,-4);});
  for(let i=-2;i<=2;i++){const xx=i*8;ctx.strokeStyle=i<0?theme.plant[0]:ink;ctx.globalAlpha=.65;ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(xx*.7,-3);ctx.bezierCurveTo(xx*1.5,-20,xx*1.35,-41,xx*.35,-52);ctx.stroke();}ctx.globalAlpha=1;
  ellipse(ctx,-2,-52,8,3,theme.plant[0]);for(const[xx,yy,side]of [[-20,-28,-1],[20,-32,1],[-12,-42,-1],[13,-14,1],[-5,-15,-1],[6,-37,1]])spine(ctx,xx,yy,side);
  flower(ctx,-1,-56,theme.flower,1.3);flower(ctx,8,-52,theme.flower,.75);
 }else{
  const pads=[[-15,-38,-.5,14,19],[20,-54,.32,14,21],[0,-22,-.1,15,24],[1,-72,.1,13,19]];
  for(const[px,py,rotation,rx,ry]of pads){ctx.save();ctx.translate(px,py);ctx.rotate(rotation);
   shape(ctx,cactusFill(ctx,theme,-ry,ry*2),ink,1.9,p=>{p.moveTo(-rx*.5,ry);p.bezierCurveTo(-rx*1.3,ry*.2,-rx,-ry*.9,0,-ry);p.bezierCurveTo(rx,-ry,rx*1.2,ry*.3,rx*.4,ry);});
   shape(ctx,theme.plant[0],null,0,p=>{p.moveTo(-rx*.6,ry*.4);p.quadraticCurveTo(-rx*.9,-ry*.4,-rx*.1,-ry*.8);p.quadraticCurveTo(-rx*.5,-ry*.2,-rx*.2,ry*.4);});
   for(const[xx,yy]of [[-3,-8],[5,1],[-4,10]]){ellipse(ctx,xx,yy,1,1.2,ink);spine(ctx,xx,yy,xx<0?-1:1);}ctx.restore();
  }
  flower(ctx,0,-92,theme.flower,.9);flower(ctx,28,-68,theme.flower,.8);
 }
 ctx.fillStyle=theme.dust;ctx.globalAlpha=.7;ctx.beginPath();ctx.ellipse(0,0,15,3,0,0,TAU);ctx.fill();ctx.globalAlpha=1;ctx.restore();
}

export function poolPath(ctx,pool,scale=1){
 const outlines=[
  [[-1,-.12],[-.94,-.6],[-.55,-.91],[-.08,-.72],[.3,-.96],[.8,-.75],[1.03,-.23],[.86,.22],[.41,.4],[.17,.78],[-.36,.87],[-.86,.49]],
  [[-1.06,-.34],[-.8,-.76],[-.33,-.69],[.12,-.9],[.68,-.8],[1.03,-.27],[.97,.18],[.62,.61],[.05,.76],[-.3,.42],[-.8,.55],[-1.04,.17]],
  [[-1,-.19],[-.79,-.71],[-.28,-.81],[.1,-.53],[.54,-.76],[.99,-.38],[.9,.14],[.59,.52],[.12,.71],[-.43,.81],[-.93,.49]],
 ];
 const outline=outlines[Math.floor(pool.seed/3)%outlines.length];
 const cos=Math.cos(pool.angle),sin=Math.sin(pool.angle);
 smoothPath(ctx,outline.map(([x,y])=>{const xx=x*pool.rx*scale,yy=y*pool.ry*scale;return[pool.x+xx*cos-yy*sin,pool.y+xx*sin+yy*cos];}));
}
export function drawQuicksand(ctx,theme,pool,time=0,highlight=false){
 const{x,y,rx,ry}=pool;ctx.save();
 poolPath(ctx,pool,1.045);ctx.lineWidth=21;ctx.strokeStyle=theme.dust+'35';ctx.stroke();
 poolPath(ctx,pool,1.025);ctx.fillStyle=theme.bank;ctx.lineWidth=6;ctx.strokeStyle=theme.bank;ctx.stroke();ctx.fill();
 poolPath(ctx,pool);ctx.fillStyle=wash(ctx,y-ry,ry*2,theme.pool[0],theme.pool[1]);ctx.fill();
 ctx.save();ctx.clip();
 const basin=ctx.createRadialGradient(x+rx*.15,y+ry*.12,2,x,y,rx*.86);basin.addColorStop(0,theme.pool[2]+'b3');basin.addColorStop(.45,theme.pool[2]+'4d');basin.addColorStop(1,theme.pool[2]+'00');ctx.fillStyle=basin;ctx.fillRect(x-rx*1.4,y-ry*1.6,rx*2.8,ry*3.2);
 ctx.strokeStyle='#513d293d';ctx.lineWidth=8;poolPath(ctx,pool);ctx.stroke();
 for(let i=0;i<6;i++){
  const travel=.12+((time*.035+i/6)%1)*.9,offset=Math.sin(i*2+time*.12)*ry*.08;
  ctx.save();ctx.translate(x+rx*.08,y+offset);ctx.rotate(pool.angle-.08);
  ctx.beginPath();ctx.ellipse(0,0,rx*travel,ry*travel*.85,0,i*.87+time*.04,i*.87+time*.04+Math.PI*1.22);
  ctx.strokeStyle=i%2?theme.pool[0]:theme.pool[2];ctx.globalAlpha=(.18+Math.sin(travel*Math.PI)*.12)*(1-travel*.5);ctx.lineWidth=i%2?1.7:2.8;ctx.stroke();ctx.restore();
 }
 ctx.globalAlpha=.22;ctx.lineWidth=1.4;ctx.strokeStyle=theme.pool[0];ctx.beginPath();
 for(let i=0;i<=60;i++){const a=i/60*TAU*1.15+time*.06,r=7+i*.56,xx=x+rx*.1+Math.cos(a)*r,yy=y+ry*.06+Math.sin(a)*r*.42;if(i===0)ctx.moveTo(xx,yy);else ctx.lineTo(xx,yy);}ctx.stroke();
 ctx.globalAlpha=1;
 for(let i=0;i<3;i++){const phase=(time*.18+i*.37+pool.seed*.13)%1,xx=x+(i-1)*rx*.3,yy=y+ry*.25-i*ry*.2;ctx.globalAlpha=Math.sin(phase*Math.PI)*.34;ctx.strokeStyle=theme.pool[0];ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(xx,yy,1.5+phase*4,1+phase*1.8,0,0,TAU);ctx.stroke();}ctx.globalAlpha=1;
 ctx.restore();
 poolPath(ctx,pool);ctx.strokeStyle=theme.pool[2]+'4d';ctx.lineWidth=1;ctx.stroke();
 ctx.strokeStyle=theme.pool[0]+'80';ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(x-rx*.7,y-ry*.43);ctx.bezierCurveTo(x-rx*.5,y-ry*.87,x-rx*.22,y-ry*.7,x+rx*.02,y-ry*.61);ctx.stroke();
 if(highlight){poolPath(ctx,pool);ctx.strokeStyle='#fff2bd';ctx.lineWidth=2;ctx.setLineDash([5,5]);ctx.stroke();ctx.setLineDash([]);}
 // Half-submerged stones make the surface read as sinking sand rather than water.
 ellipse(ctx,x-rx*.57,y-ry*.1,6,3,theme.pool[2]);ellipse(ctx,x-rx*.58,y-ry*.12,4.8,1.7,theme.rock[0]);
 ctx.strokeStyle=theme.pool[0];ctx.lineWidth=.9;ctx.beginPath();ctx.ellipse(x-rx*.57,y-ry*.09,10,3.5,0,.1,Math.PI-.2);ctx.stroke();
 ctx.restore();
}

export function drawBone(ctx,x,y,scale=1){ctx.save();ctx.translate(x,y);ctx.rotate(-.35);ctx.scale(scale,scale);ctx.lineCap='round';ctx.strokeStyle='#8c7d663d';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(-12,2);ctx.lineTo(14,2);ctx.stroke();ctx.strokeStyle='#e6ddc1';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-13,0);ctx.lineTo(14,0);ctx.stroke();for(const xx of [-14,15]){ellipse(ctx,xx,-1.4,3.5,2.2,'#e7dfc6');ellipse(ctx,xx,1.5,3,2.2,'#d3c6a8');}ctx.restore();}

export function drawDecorations(ctx,theme){
 for(const[x,y,s]of [[68,112,1.0],[353,88,.8],[917,355,.7],[428,555,1.1],[630,90,.8],[81,463,.65]])drawRock(ctx,theme,x,y,s);
 const cacti=[[113,223,0,.83],[79,279,1,.7],[162,95,2,.67],[866,146,0,.88],[898,179,1,.65],[95,523,2,.94],[159,558,1,.88],[610,520,0,.78],[653,550,1,.65],[937,565,2,.9],[476,134,1,.64],[401,475,2,.6]];
 for(const[x,y,v,s]of cacti)drawCactus(ctx,theme,x,y,v,s*(theme.id==='saltflat'?.88:1));
 if(theme.id==='saltflat'){drawBone(ctx,377,181,.9);drawBone(ctx,558,472,.75);drawBone(ctx,828,111,.8);}
}
