import Phaser from 'phaser';
import { Enemy, type EnemyKind } from '../../src/entities/Enemy';
import { Boss, type BossKind } from '../../src/entities/Boss';
import { CFG } from '../../src/config';
import { DEBUG } from '../../src/debug.config';
import { generateAllArt, registerAnimations } from '../../src/assets/generateArt';
import { loadSpriteOverrides, applySpriteOverrides, reregisterSpriteOverrideAnimations } from '../../src/assets/spriteOverrides';
import { GroundNavigationSystem } from '../../src/systems/GroundNavigationSystem';
import { PathingSystem } from '../../src/systems/PathingSystem';
import { EnemyBossSystem } from '../../src/systems/EnemyBossSystem';
import { CastleNavigationSystem } from '../../src/systems/CastleNavigationSystem';
import { DesertTerrainSystem } from '../../src/systems/DesertTerrainSystem';
import type { GameScene } from '../../src/scenes/GameScene';

const status = document.querySelector('#status')!, results = document.querySelector('#results')!;
const kinds: EnemyKind[] = ['basic','heavy','runner','snake','rat','badger','wolf','bear','spider','infected_basic','infected_heavy','infected_runner','toad','crow','bat','dragonfly','mosquito','skeleton','warlock','golem','shadow_imp','castle_bat','castle_rat','scorpion','boss_scorpion','scarab','sand_mite','cactus_hopper','dune_strider','sand_wraith','temple_guardian','sun_mote','dune_behemoth'];
const failures: string[] = [], profiles: unknown[] = [];
let passed = 0;
class NavigationCheck extends Phaser.Scene {
  preload() { loadSpriteOverrides(this); }
  async create() {
    try {
      generateAllArt(this); registerAnimations(this); applySpriteOverrides(this); reregisterSpriteOverrideAnimations(this);
      DEBUG.disableStuckRecovery = true;
      const s = this as unknown as GameScene;
      Object.assign(s, { biome:'grasslands', grid:new Map(), gridVersion:0, towers:[], treeSeed:0, spawnDist:40, timeMult:1,
        buildState:{paused:false}, endState:{}, end:{lose(){}}, hud:{pushHud(){}},
        infectedBlobs:{isAttacking:()=>false,tryAttack:()=>false},
        desertCombat:{isActing:()=>false,updateEnemy:()=>false,handlesContact:()=>false},
      });
      s.enemies = this.physics.add.group(); s.wallGroup = this.physics.add.staticGroup();
      const player = this.physics.add.sprite(16, 880, '__WHITE').setScale(1).setSize(12,12);
      Object.assign(player, {hp:100000,hurt(){}}); s.player = player as any;
      s.pathing = new PathingSystem(s); s.groundNavigation = new GroundNavigationSystem(s); s.castleNavigation = new CastleNavigationSystem(s); s.desertTerrain = new DesertTerrainSystem(s);
      s.enemyBoss = new EnemyBossSystem(s);
      const collision = this.physics.add.collider(s.enemies,s.wallGroup,undefined,(e)=>!(e as Enemy).flying);
      this.physics.world.fixedStep = false;
      const scenarios = [
        {name:'straight',cells:Array.from({length:29},(_,y)=>({x:0,y}))},
        {name:'entry',cells:Array.from({length:29},(_,y)=>({x:0,y}))},
        {name:'bend',cells:[{x:0,y:0},{x:0,y:1},{x:0,y:2},{x:1,y:2},{x:2,y:2},...Array.from({length:27},(_,y)=>({x:2,y:y+3}))]},
      ];
      const roster = [
        ...kinds.map(kind=>({name:kind,kind,biome:'grasslands',bossKind:'' as BossKind,boss:false})),
        ...(['grasslands','forest','infected','river'] as const).map(biome=>({name:`boss:${biome}`,kind:'basic' as EnemyKind,biome,bossKind:'' as BossKind,boss:true})),
        ...(['queen','dragon','fissure_burrower','desert_scorpion','sandstorm_beast','dune_wraith','temple_construct','sun_priest'] as BossKind[]).map(bossKind=>({name:`boss:${bossKind}`,kind:'basic' as EnemyKind,biome:'grasslands',bossKind,boss:true})),
      ];
      roster.push(...(['scarab','cactus_hopper','dune_behemoth'] as EnemyKind[]).map(kind=>({name:`mini:${kind}`,kind,biome:'grasslands',bossKind:'' as BossKind,boss:false})));
      for (const item of roster) {
        const kind=item.kind;
        const modes=['general'];
        if(['skeleton','warlock','golem','shadow_imp','castle_bat','castle_rat'].includes(kind)||['queen','dragon'].includes(item.bossKind))modes.push('castle');
        if(['scorpion','boss_scorpion','scarab','sand_mite','cactus_hopper','dune_strider','sand_wraith','temple_guardian','sun_mote','dune_behemoth'].includes(kind)||['fissure_burrower','desert_scorpion','sandstorm_beast','dune_wraith','temple_construct','sun_priest'].includes(item.bossKind))modes.push('desert');
        for(const mode of modes) for(const horizontal of [false,true]) for (const direction of [1,-1]) for (const material of [1,3,4,7,9,10]) for (const scenario of scenarios) {
          s.grid.clear(); s.wallGroup.clear(true,true); s.gridVersion++;
          const transform=(p:{x:number,y:number})=>horizontal?{x:p.y*direction,y:p.x}:{x:p.x,y:p.y*direction};
          const cells = new Set(scenario.cells.map(p=>{const q=transform(p);return `${q.x},${q.y}`;}));
          for (let y=horizontal?-2:-32;y<=(horizontal?4:32);y++) for(let x=horizontal?-32:-2;x<=(horizontal?32:4);x++) if(!cells.has(`${x},${y}`)) {
            s.grid.set(`${x},${y}`,material);
            const obstacle=this.add.zone((x+.5)*32,(y+.5)*32,32,32); this.physics.add.existing(obstacle,true); s.wallGroup.add(obstacle);
          }
          const end=transform(scenario.cells[scenario.cells.length-1]);
          player.setPosition((end.x+.5)*32,(end.y+.5)*32); (player.body as Phaser.Physics.Arcade.Body).updateFromGameObject();
          const e=item.boss?new Boss(s,16,16,item.biome as any,item.bossKind):new Enemy(s,16,16,kind); s.enemies.add(e as any);
          const body=e.body as Phaser.Physics.Arcade.Body;
          if(item.name.startsWith('mini:')){e.setScale(.8);body.setSize(28/.8,24/.8).setOffset(48-14/.8,60-12/.8);}
          body.updateFromGameObject();
          e.setPosition(e.x+16-body.center.x,e.y+16-body.center.y); body.updateFromGameObject();
          if(scenario.name==='entry') {const offset=Math.max(0,(32-(horizontal?body.height:body.width))/2-1); e.setPosition(e.x+(horizontal?0:offset),e.y+(horizontal?offset:0));body.updateFromGameObject();}
          if(mode==='general'&&!horizontal&&direction===1&&material===1&&scenario.name==='straight') profiles.push({kind:item.name,width:body.width,height:body.height,offsetX:body.center.x-e.x,offsetY:body.center.y-e.y,flying:e.flying});
          let reached=false,clipped=false;
          for(let step=0;step<1800;step++) {
            const time=100+step*1000/60; s.vTime=time;
            if(mode==='castle'&&!e.flying){(s.castleNavigation as any).tileAt=(x:number,y:number)=>s.grid.get(`${x},${y}`)??0;const v=s.castleNavigation.velocity(e,time,1000/60);e.setVelocity(v.x,v.y);}
            else if(mode==='desert'&&!e.flying){const v=s.desertTerrain.velocity(e,time,1000/60);e.setVelocity(v.x,v.y);}
            else if(item.boss){const v=s.groundNavigation.velocity(e,time,1000/60);e.setVelocity(v.x,v.y);}
            else s.enemyBoss.updateEnemies(time,1000/60);
            e.anims.update(time,1000/60);
            this.physics.world.update(time,1000/60); this.physics.world.postUpdate();

            if(!e.flying) for(let by=Math.floor(body.top/32);by<=Math.floor((body.bottom-.001)/32);by++) for(let bx=Math.floor(body.left/32);bx<=Math.floor((body.right-.001)/32);bx++) {
              if(s.grid.has(`${bx},${by}`)&&Math.min(body.right,(bx+1)*32)-Math.max(body.left,bx*32)>.1&&Math.min(body.bottom,(by+1)*32)-Math.max(body.top,by*32)>.1) clipped=true;
            }
            if(clipped)break;
            if(((horizontal?body.center.x:body.center.y)-16)*direction>=220){reached=true;break;}
          }
          if(!reached||clipped) failures.push(`${item.name} ${mode} ${horizontal?(direction===1?'east':'west'):(direction===1?'south':'north')} tile=${material} ${scenario.name}: ${clipped?'clipped blocker':'did not traverse'} at ${body.center.x.toFixed(1)},${body.center.y.toFixed(1)} size ${body.width.toFixed(1)}×${body.height.toFixed(1)}`);
          else passed++;
          e.destroy(); this.physics.world.postUpdate();
        }
        status.textContent=`Checked ${item.name}: ${passed} passed, ${failures.length} failed`; results.textContent=failures.join('\n');
        await new Promise(resolve=>setTimeout(resolve,0));
      }
      collision.destroy();
      results.textContent=JSON.stringify({passed,failed:failures.length,failures,profiles},null,2);
      status.textContent=`COMPLETE: ${passed} passed / ${failures.length} failed`;
    } catch(error) { status.textContent='ERROR';results.textContent=String(error instanceof Error?error.stack:error); }
  }
}
new Phaser.Game({type:Phaser.CANVAS,width:640,height:360,banner:false,audio:{noAudio:true},physics:{default:'arcade',arcade:{gravity:{x:0,y:0}}},scene:[NavigationCheck]});
