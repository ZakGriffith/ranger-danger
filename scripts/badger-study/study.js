import { BADGER_MOVE_FRAMES, drawBadger } from '../../src/assets/art/meadowEnemies/badger';
import { drawRat } from '../../src/assets/art/meadowEnemies/rat';
import { drawSnake } from '../../src/assets/art/meadowEnemies/snake';
import { drawMeadowChunk } from '../../src/assets/art/groundMeadow';
import { meadowEnemyPose } from '../../src/assets/art/meadowEnemies/pose';
import { drawForestBear, forestBearPose, forestBearOffset } from '../../src/assets/art/forestEnemies/bear';

const animals = [
  ['A','European badger','Silver coat   /   Low bite','silver'],
  ['B','American badger','Rough coat   /   Claw swipe','earth'],
  ['C','Honey badger','Pale mantle   /   Lunging bite','honey'],
  ['R','Forest bear','Approved reference   /   Claw swipe','bear'],
];

function terrain(make) {
  const grass=make(1024,1024),brush=grass.getContext('2d');
  const ground=brush.createImageData(1024,1024);
  drawMeadowChunk(ground.data,1024,80,110);
  brush.putImageData(ground,0,0);
  return grass;
}

export function makeSheet(make) {
  const grass=terrain(make);
  const plate=make(1200,530);
  const p=plate.getContext('2d');
  function lettering(text,x,y,style,fill,center=true) {
    p.fillStyle=fill;
    p.font=style;
    p.textAlign=center ? 'center':'left';
    p.fillText(text,x,y);
  }
  function rule(x,y,w,h,color) {
    p.fillStyle=color;
    p.fillRect(x,y,w,h);
  }
  function diamond(x,y,size) {
    p.save();p.translate(x,y);p.rotate(Math.PI/4);
    rule(-size/2,-size/2,size,size,'#98713f');
    p.restore();
  }
  function prepare(indices) {
    rule(0,0,1200,530,'#eee5cc');
    for(let i=0;i<3;i++) {
      const x=200+400*i;
      const bg=p.createRadialGradient(x,205,5,x,205,251);
      bg.addColorStop(0,'#fffdf0');bg.addColorStop(1,'#f0e7cf');
      rule(x-200,0,400,402,bg);
      if(i>0) {
        rule(x-200,34,1,331,'#c6b893');
        diamond(x-199.5,34,5);
        diamond(x-199.5,365,5);
      }
      const [letter,name,sub]=animals[indices[i]];
      rule(x-16,0,32,42,'#77363a');
      p.beginPath(); p.moveTo(x-16,42);p.lineTo(x-16,53);p.lineTo(x,45);p.lineTo(x+16,53);p.lineTo(x+16,42);p.fill();
      rule(x-14,0,1,47,'#b57561');rule(x+13,0,1,47,'#b57561');
      lettering(letter,x,33,'bold 22px Georgia','#ffedbe');
      lettering(name,x,89,'bold 26px Georgia','#392c26');
      lettering(sub,x,362,'italic 19px Georgia','#694d37');
      rule(x-44,329,34,1,'#b49b69');rule(x+10,329,34,1,'#b49b69');diamond(x,329,5);
    }
    rule(0,392,1200,138,'#414631');
    rule(0,393,1200,1,'#c9aa6e');
    lettering('M E A D O W     /     G A M E   S C A L E',600,416,'bold 12px Helvetica','#f8eed0');
    for(let i=0;i<3;i++) {
      p.drawImage(grass, 161, 113, 640,168,i*400,426,400,105);
      if(i>0) rule(i*400,426,1,105,'#28341f');
    }
  }
  let prior='';
  const tile=make(88,72);
  function field(c,draw,x,y,s,scale,flip=false) {
    const t=tile.getContext('2d');
    t.clearRect(0,0,88,72);
    t.save(); t.translate(41,58);t.scale(s,s);draw(t);t.restore();
    c.save();c.translate(x,y);c.scale(flip?-1:1,1);
    c.fillStyle='#131a1766';c.beginPath();c.ellipse(0,-1,39*s*scale,4.5*s*scale,0,0,Math.PI*2);c.fill();
    c.imageSmoothingEnabled=false;
    c.drawImage(tile,-41*scale,-58*scale,88*scale,72*scale);c.restore();
  }
  return function draw(c,mode,phase,indices=[0,1,2],flip=false) {
    if(indices.join()!==prior) {prepare(indices);prior=indices.join();}
    c.imageSmoothingEnabled=true;
    c.drawImage(plate,0,0);
    const pose=meadowEnemyPose(mode,phase);
    const smallPose=meadowEnemyPose(mode,mode==='move' ? Math.floor(phase*8)/8 : [0,.35,.56,.71,.9][Math.min(4,Math.floor(phase*5))]);
    const bear=forestBearPose(mode,Math.floor(phase*(mode==='move'?16:12)));
    for(let i=0;i<3;i++){
      const x=200+400*i,kind=animals[indices[i]][3];
      const render=(ctx,frame) => {
        if(kind==='bear') {
          ctx.translate(forestBearOffset(bear),0);
          drawForestBear(ctx,bear);
        } else drawBadger(ctx,frame,kind);
      };
      c.save();
      c.translate(x+(flip ? 12 : -12)*pose.lunge,292);c.scale(flip ? -2.82 : 2.82,2.82);
      const shadow=c.createRadialGradient(0,0,0,0,0,47);
      shadow.addColorStop(0,'#4e3f31a8');shadow.addColorStop(.78,'#71584244');shadow.addColorStop(1,'#71584200');
      c.save();c.scale(1,.15);c.fillStyle=shadow;c.fillRect(-48,-48,96,96);c.restore();
      render(c,pose);
      c.restore();
      const fieldPose = kind === 'earth' && mode === 'move'
        ? meadowEnemyPose(mode, Math.floor(phase * BADGER_MOVE_FRAMES.length) / BADGER_MOVE_FRAMES.length)
        : smallPose;
      field(c,ctx=>render(ctx,fieldPose),x,493,kind === 'bear' ? .59 : .49,1.25*(kind === 'bear' ? .60 : .55*1.30),flip);
      const side=meadowEnemyPose('move',.16);
      field(c,ctx=>drawRat(ctx,side),x-100,493,.48,.45*1.25);
      field(c,ctx=>drawSnake(ctx,side),x+100,491,.45,.5*1.25*1.25,true);
    }
  };
}
