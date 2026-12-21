// The homes as they burn: flames standing in windows, along eaves and on roofs as strongly as the round says, the glow they throw on
// the street, smoke, black walls, holes burnt through, and the fall of one that was lost. The round decides; this only shows it.
import {env} from '../../render/environment.js';
import {clamp} from '../../game/core/math.js';
import {createFlames} from './flames.js';
import {createFacade,TALL} from './facade.js';
import {roofReach} from './edges.js';
import {createSmoke} from './smoke.js';

const SHAPE={ // how a full fire stands on each kind of seat: along the wall, out from it, how tall
  window:{length:1.5,width:.5,height:.5,tall:1.75,size:1.9,down:.75,out:.16},
  eave:{length:3.6,width:.7,height:.25,tall:1.35,size:2.6,down:.1,out:.12},
  roof:{length:3.2,width:2.6,height:0,tall:1.4,size:3.2,down:.15,out:0},
};
/** Marks a light as a fire's for the light field: it goes on up past where it stands. */
const FIRE=99;
/** Most homes that may come down whole; larger ones burn out and stand. */
const FALLS={area:700,height:13};

export function createHouses({scene,camera,effects,destruct,view,random:R,detail=1}) {
  const {fire,build}=destruct,glows=[],flames=createFlames(scene,effects.particles.map,{detail}),facade=createFacade(scene,effects.particles.map),smoke=createSmoke(scene,effects.particles.map,{detail});
  let held=new Map(),units=[],clock=0,tick=0;
  const r=(a,b)=>a+R()*(b-a);
  const under=(x,y,z)=>{const h=view.raycast(x,y,z,0,-1,0,6,{posts:false,ground:false,sheer:false});return h?h.y:null;};

  function begin(list) {
    for (const f of held.values()) fire.release(f);
    held=new Map();units=list;
    flames.clear();facade.clear();smoke.clear();
    for (const u of units) {Object.assign(u,{fell:0,opened:0});for (const s of u.seats) if (s.kind==='roof') s.reach??=roofReach(s,under);facade.add(u);for (const s of u.seats) for (const k of s.kin ?? []) {k.shown=k.char=0;k.drawn=null;facade.beside([k],u);}}
  }
  function stand(u,s) {
    const q=SHAPE[s.kind],wide=s.kind==='window'?s.wide*1.05:s.kind==='eave'?s.wide:q.length,fx=s.kind==='roof'?1:-s.nz,fz=s.kind==='roof'?0:s.nx;
    const f=fire.hold({sheets:false,smoke:0,drawn:flames.add(s,{kind:s.kind,x:s.x+s.nx*.1,y:s.y-(s.foot || (s.kind==='window'?(s.pane?.h ?? 1.2)*.42:.05)),z:s.z+s.nz*.1,nx:s.nx,ny:s.ny,nz:s.nz,wide:s.pane?.w ?? s.wide,reach:s.reach,slope:s.slope,lip:s.lip,open:s.foot?.3:s.pane?.h ?? 1}),x:s.x+s.nx*q.out,y:s.y-(s.foot || q.down),z:s.z+s.nz*q.out,fx,fz,nx:s.nx,nz:s.nz,length:wide,width:q.width,height:q.height,tall:q.tall,size:q.size,
      face:s.kind==='roof'?null:{nx:s.nx,ny:0,nz:s.nz},foot:s.kind==='roof'?(x,z)=>s.y-((x-s.x)*s.nx+(z-s.z)*s.nz)/Math.max(.35,s.ny)-.15:null});
    held.set(s,f);
    return f;
  }
  /** Fire out of one window is soon in those beside it and over it: they follow it up, and down again, so that a wall burns as one. */
  function join(u,s,dt) {
    let beside=0;
    s.kin.forEach((k,j)=>{
      const want=u.fell?0:clamp((s.fire*1.15+(u.lost?1:u.damage*.75)-.36-.13*j)*2.3,0,1)*Math.min(1,s.fire*2.2);
      if (want>.02 && !k.drawn) k.drawn=flames.add(k,{kind:'window',x:k.x+k.nx*.1,y:k.y-k.h*.4,z:k.z+k.nz*.1,nx:k.nx,ny:0,nz:k.nz,wide:k.w,open:k.h,breathes:true});
      if (!k.drawn) return;
      Object.assign(k.drawn,{want:want*(.72+.28*k.drawn.own),size:u.grown,broad:1.1});
      k.shown=k.drawn.k;k.char=Math.min(1,Math.max(k.char,k.shown*.3)+dt*.02*k.shown);beside+=k.shown;
      if (want===0 && k.shown<.01) {flames.remove(k);k.drawn=null;k.shown=0;}
    });
    return s.kin.length?beside/s.kin.length:0;
  }
  /** Water has come down on it: the flames are beaten flat, and get up again only if it still burns. */
  function knock(s,k) {
    const f=held.get(s),hit=Math.min(1,k*1.5);
    if (f) f.drawn.knock=Math.max(f.drawn.knock,hit);
    for (const o of s.kin ?? []) if (o.drawn) o.drawn.knock=Math.max(o.drawn.knock,hit*.8);
  }
  /** What fire does to the wall it stands on, a few times a second and never all at once. */
  function mark(u,s) {
    if (u.lost || u.b.gone) return;
    s.mark??=0;
    if (s.char-s.mark>.07) {
      s.mark=s.char;
      build.char(u.b,s.x,s.y+(s.kind==='window'?1.1:.2),s.z,1.5+3.6*s.char,.24);
    }
    if (s.kind==='window' && s.fire>.28 && !s.blown) {
      s.blown=true;
      if (!s.blank && !s.foot) build.windows(u.b,s.x,s.y,s.z,1.1);
    }
    if (s.kind==='roof' && s.fire>.72 && !s.through && u.opened<2 && u.b.area<FALLS.area) {
      s.through=true;u.opened++;
      build.char(u.b,s.x,s.y,s.z,3.4,.7);
      build.open(u.b,s.x,s.y,s.z,s.nx,s.ny,s.nz,1.05,{quiet:true});
    }
  }
  /** A home is lost: what can fall falls in; the rest is left black and glowing. */
  function lose(u) {
    const {b}=u;
    if (b.gone) return false;
    // Black right through before anything of it moves, so that what comes down is burnt wood.
    for (const s of u.seats) build.char(b,s.x,s.y,s.z,6.5,.5);
    build.char(b,b.x,b.base+b.height*.5,b.z,Math.hypot(b.area**.5,b.height),.6);
    if (b.area<FALLS.area && b.height<FALLS.height) {
      b.scorched=.84;
      build.collapse(b,b.x,b.base+b.height*.5,b.z,'fire');
      u.fell=clock;
      facade.drop(u);
      for (const s of u.seats) for (const k of s.kin ?? []) if (k.drawn) {flames.remove(k);k.drawn=null;}
      for (const s of u.seats) { // what burned in its walls burns on in the heap
        const f=held.get(s);
        if (f) {flames.remove(s);f.drawn=flames.add(s,{kind:'heap',x:f.x,y:f.y,z:f.z,nx:0,ny:1,nz:0,wide:2});f.drawn.k=.5;}
      }
      return true;
    }
    // What is too big to fall is burnt out: fire leaps from every opening at once.
    for (const s of u.seats) if (s.kind!=='roof') shower(s.x+s.nx*.5,s.y,s.z+s.nz*.5,.5,.9);
    return false;
  }
  /** Embers and sparks go up as something falls or bursts. */
  function shower(x,y,z,k,wide=3) {
    for (let i=0;i<70*k*detail;i++) effects.particles.fire({x:x+r(-wide,wide),y:y+r(0,1.5),z:z+r(-wide,wide),vx:r(-2,2),vy:r(3,11)*Math.sqrt(k),vz:r(-2,2),size:r(.03,.07),sizeEnd:.012,r:3.6,g:1.5,b:.26,r2:1.8,g2:.25,b2:.03,life:r(1.2,3.4),lift:-.6,drag:.75,wind:.9,stretch:.1,fadeIn:.02,weak:true});
  }
  function update(dt) {
    clock+=dt;tick++;
    glows.length=0;
    const night=env.uNight.value;
    for (const u of units) {
      let sum=0,cx=0,cy=0,cz=0,nx=0,nz=0,sw=0,sx=0,sy=0,sz=0;
      // The further a home has gone, the bigger everything that burns on it.
      u.grown=.92+.4*(u.lost?1:u.damage)+.075*Math.min(5,u.fire ?? 0);
      u.seats.forEach((s,i)=>{
        let f=held.get(s);
        if (s.fire<=0) {
          if (f) {
            f.want=f.drawn.want=0;s.shown=f.drawn.k;
            if (!f.idle) f.idle=clock;
            if (clock-f.idle>3) {fire.release(f);held.delete(s);flames.remove(s);s.shown=0;}
          }
          if (s.kin) join(u,s,dt);
          return;
        }
        f??=stand(u,s);
        f.idle=0;
        f.want=f.drawn.want=clamp(.18+s.fire*.95,0,1.1)*(u.lost?Math.min(1,s.fire*1.1):1);
        s.shown=f.drawn.k;f.drawn.size=u.grown;
        if (s.kin) f.drawn.broad=1+.35*join(u,s,dt);
        if (u.fell && clock-u.fell>.9) { // it burns on where it came down
          const g=view.groundAt(s.x-s.nx*1.6,s.z-s.nz*1.6,u.b.roof+2);
          f.x+=(s.x-s.nx*1.6-f.x)*Math.min(1,dt*2);f.z+=(s.z-s.nz*1.6-f.z)*Math.min(1,dt*2);
          f.y+=((g?.y ?? u.b.base)+.1-f.y)*Math.min(1,dt*3);
          f.foot=null;f.face=null;f.tall=1;
          Object.assign(f.drawn.o,{x:f.x,y:f.y,z:f.z});
        }
        if ((tick+i*7)%22===0) mark(u,s);
        const heavy=s.fire*s.fire*(s.kind==='roof'?1.6:1);sw+=heavy;sx+=f.x*heavy;sy+=(f.y+(s.kind==='window'?1.6:.6))*heavy;sz+=f.z*heavy;
        sum+=s.fire;cx+=f.x*s.fire;cy+=f.y*s.fire;cz+=f.z*s.fire;nx+=s.nx*s.fire;nz+=s.nz*s.fire;
      });
      if (sum<.05) continue;
      const k=Math.min(1,sum/4);
      // One column for a home, not one for every window: it leaves from where it burns hardest and leans with the wind.
      smoke.over(u,{x:sx/sw,y:sy/sw,z:sz/sw,k:Math.min(1,.42+.16*sum+.3*u.damage),hot:Math.min(1.25,.35+.3*sum),wide:1.1+.42*Math.min(5,sum),stood:clock<.5});
      // Light on whatever is near, in the same field the street lamps use.
      // One stands out from the wall and lights it, one lies over the ground before it.
      if (night>.02) {
        const l=Math.hypot(nx,nz)/sum,ox=l>.2?nx/(l*sum):0,oz=l>.2?nz/(l*sum):0,beat=(.88+.07*Math.sin(clock*11+u.x)+.06*Math.sin(clock*23.7+u.z)),hot=.7+1.5*Math.min(1.8,sum/2.6);
        const tall=u.b.height>TALL; // its wall has a light of its own too (facade.js)
        glows.push({x:cx/sum+ox*3.6,y:cy/sum+3.5,z:cz/sum+oz*3.6,r:14+7*k,high:FIRE,rgb:[1,.37,.075],k:hot*beat*1.25});
        glows.push({x:cx/sum+ox*(tall?11:5),y:u.b.base+6.5,z:cz/sum+oz*(tall?11:5),r:18+15*k,high:FIRE,rgb:[1,.4,.09],k:hot*beat*.9});
      }
    }
    env.glows.length=0;
    for (const g of glows) env.glows.push(g);
    flames.update(dt,camera,effects.particles.wind);smoke.update(dt,camera,effects.particles.wind);facade.update();
  }
  return {begin,update,lose,shower,knock,held,flames,facade,clear() {begin([]);env.glows.length=0;},
    warm(on) {flames.warm(on);facade.warm(on);smoke.warm(on);}};
}
