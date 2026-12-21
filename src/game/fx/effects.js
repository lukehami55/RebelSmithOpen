// Recipes: everything the game throws into the air or leaves on the ground.
import * as THREE from 'three';
import {createParticles} from './particles.js';
import {createSkids,createDecals} from './marks.js';
import {createDebris} from './debris.js';
import {createFlames} from './flames.js';
import {createGlow} from './glow.js';
import {createTracers} from './tracers.js';
import {surfaceOf} from '../physics/surfaces.js';
import {clamp,smoothstep} from '../core/math.js';
import {rng} from '../../core/rng.js';

const DUST={grass:[.2,.22,.11],ground:[.24,.21,.14],gravel:[.46,.42,.36],dirt:[.36,.28,.2],sand:[.6,.52,.38],water:[.75,.82,.88],wood:[.42,.35,.26],brick:[.46,.3,.24],concrete:[.5,.49,.47],plaster:[.66,.64,.6]};
const CHIPS={wood:[.28,.2,.12],tree:[.22,.16,.1],metal:[.3,.31,.33],vehicle:[.2,.2,.22],building:[.5,.47,.42],brick:[.22,.11,.085],concrete:[.36,.35,.33],ground:[.16,.13,.09],person:[.2,.2,.2],glass:[.6,.7,.75],fence:[.3,.22,.14]};
export const dustColor=name=>DUST[name] ?? [.55,.54,.52];

export function createEffects(scene,world,{detail=1,lights=false,room=1}={}) {
  const R=rng(4242),r=(a,b)=>a+R()*(b-a);
  const particles=createParticles(scene,{detail,room}),skids=createSkids(scene),decals=createDecals(scene,{detail:Math.min(1.3,detail)}),glow=createGlow(scene,{light:lights}),tracers=createTracers(scene),flames=createFlames(scene,particles.map,{detail});
  const debris=createDebris(scene,(x,z,y)=>world.groundAt(x,z,y),{detail,
    onTrail(d) {
      puff({x:d.p.x,y:d.p.y,z:d.p.z,vx:d.v.x*.1,vy:.4,vz:d.v.z*.1,size:.3,sizeEnd:r(.9,1.4),r:.07,g:.066,b:.062,alpha:.34,life:r(.7,1.3),drag:1.5,heat:.5,weak:true});
      if (R()<.6) tongue(d.p.x,d.p.y,d.p.z,r(.3,.75),.8,d.v.x*.3,d.v.y*.2,d.v.z*.3,.3);
    },
    onHit(d,speed) {if (speed>4 && d.s.x>.3) puff({x:d.p.x,y:d.p.y,z:d.p.z,vy:.5,size:.3,sizeEnd:1.1,r:.5,g:.48,b:.45,alpha:.16,life:.8,drag:2,weak:true});}});
  const o={},eye=new THREE.Vector3(),emitters=new Map();
  const reset=()=>{for (const k in o) delete o[k];return o;};
  const puff=p=>particles.smoke(Object.assign(reset(),p)),spark=p=>particles.fire(Object.assign(reset(),p)),ball=p=>particles.ball(Object.assign(reset(),p));
  function tongue(x,y,z,size,heat,vx=0,vy=1.2,vz=0,life=.6) {
    particles.ball(Object.assign(reset(),{x,y:y+size*.15,z,vx,vy,vz,size:size*.55,sizeEnd:size*.8,r:.05,g:.046,b:.043,r2:.1,g2:.096,b2:.092,heat:.8*heat,alpha:.75,life:life*r(.7,1.1),drag:.8,lift:1.2,fadeIn:.06,spin:r(-2,2),weak:true}));
  }
  const far=(x,y,z)=>Math.hypot(x-eye.x,y-eye.y,z-eye.z);
  const thin=d=>clamp(1.35-d/170,.22,1);
  function emitter(key) {
    let e=emitters.get(key);
    if (!e) emitters.set(key,e={flame:0,smoke:0,ember:0,column:0,idle:0});
    e.idle=0;
    return e;
  }
  const drops=(x,y,z,k,nx=0,nz=0)=>{for (let i=0;i<14*k;i++) {const a=R()*6.283,s=r(.4,2.6)*Math.sqrt(k);particles.drop(Object.assign(reset(),{x:x+r(-.2,.2),y,z:z+r(-.2,.2),vx:Math.cos(a)*s+nx,vy:r(1.2,4.2)*Math.sqrt(k),vz:Math.sin(a)*s+nz,size:r(.04,.12),sizeEnd:.03,r:.75,g:.82,b:.86,alpha:.75,life:r(.5,.95),lift:-9.8,stretch:.12,floor:y-.05,weak:true}));}};

  const fx={
    particles,skids,decals,debris,glow,flames,smoke:puff,
    get eye() {return eye;},
    footstep(w) {
      if (!w.grounded || w.swimming || w.speed<.4) return;
      const side=(w.steps%2 ? .11 : -.11)/w.speed,x=w.x+w.vz*side,z=w.z-w.vx*side;
      if (w.wade>0) {
        drops(x,w.waterY+.02,z,.1+.09*clamp(w.speed/4,0,1),-w.vx*.07,-w.vz*.07);
        return;
      }
      const dust=surfaceOf(w.surface).dust,k=dust*smoothstep(1.2,5,w.speed);
      if (dust<=.1 || k<.05) return;
      const [a,b,c]=dustColor(w.surface);
      puff({x,y:w.y+.05,z,vx:-w.vx*.09,vy:.25,vz:-w.vz*.09,size:.1,sizeEnd:.22+.22*k,
        r:a,g:b,b:c,alpha:.2*k,life:.42,drag:2,spin:r(-.7,.7),wind:.2,weak:true});
    },
    tyreSmoke(x,y,z,vxx,vzz,k,surface) {
      // Water already gets a separate spray at the wheel contact.
      if (surface==='water' || surface==='ice') return;
      const s=surfaceOf(surface);
      if (s.dust>.1) {
        const [a,b,c]=dustColor(surface);
        puff({x:x+r(-.1,.1),y:y+.1,z:z+r(-.1,.1),vx:vxx*.25+r(-.5,.5),vy:r(.4,1.2),vz:vzz*.25+r(-.5,.5),size:.4,sizeEnd:r(1.6,2.6),r:a,g:b,b:c,alpha:.36*k,life:r(.8,1.5),drag:1.6,spin:r(-.8,.8),wind:.3,weak:true});
        if (R()<.35*k) debris.add(x,y+.1,z,vxx*.3+r(-1,1),r(1,3),vzz*.3+r(-1,1),.035,[a*.6,b*.6,c*.6],1.2,R);
      } else puff({x:x+r(-.08,.08),y:y+.12,z:z+r(-.08,.08),vx:vxx*.22+r(-.4,.4),vy:r(.3,.9),vz:vzz*.22+r(-.4,.4),size:.45,sizeEnd:r(1.9,3.2),r:.8,g:.8,b:.82,alpha:.4*k,life:r(.9,1.7),drag:1.4,spin:r(-.9,.9),lift:.25,wind:.4,weak:true});
    },
    rollingDust(x,y,z,vxx,vzz,k,surface) {
      const [a,b,c]=dustColor(surface);
      puff({x,y:y+.08,z,vx:vxx*.12+r(-.3,.3),vy:r(.2,.6),vz:vzz*.12+r(-.3,.3),size:.35,sizeEnd:r(1.4,2.4),r:a,g:b,b:c,alpha:.18*k,life:r(.9,1.6),drag:1.5,spin:r(-.6,.6),wind:.4,weak:true});
    },
    exhaust(x,y,z,dx,dz,k,diesel=false) {const g=diesel?.12:.6;puff({x,y,z,vx:dx*.8+r(-.1,.1),vy:.18,vz:dz*.8+r(-.1,.1),size:.09,sizeEnd:diesel?.8:.42,r:g,g:g*1.01,b:g*1.04,alpha:(diesel?.2:.07)+.08*k,life:.8,drag:1.2,lift:.2,spin:r(-1,1),weak:true});},
    nitro(x,y,z,dx,dz,vxx,vyy,vzz) {
      for (let k=0;k<2;k++) spark({x:x+r(-.02,.02),y:y+r(-.02,.02),z:z+r(-.02,.02),vx:vxx+dx*r(3,7)+r(-.3,.3),vy:vyy+r(-.2,.4),vz:vzz+dz*r(3,7)+r(-.3,.3),size:r(.2,.3),sizeEnd:.04,r:.14,g:.4,b:1.5,r2:.6,g2:.2,b2:.35,alpha:.9,life:r(.07,.17),fadeIn:.01});
    },
    sparks(x,y,z,nx,nz,k,n=8) {
      for (let i=0;i<n*k;i++) {const sp=r(2,9)*Math.min(1.4,k+.3);spark({x,y,z,vx:nx*sp*.5+r(-1,1)*sp*.6,vy:r(.3,1)*sp*.6,vz:nz*sp*.5+r(-1,1)*sp*.6,size:.035,sizeEnd:.012,r:3,g:1.9,b:.7,r2:2,g2:.5,b2:.1,life:r(.25,.6),lift:-9.8,drag:.4,fadeIn:.01,stretch:.45,floor:y-1.2,weak:true});}
    },
    crash(x,y,z,nx,nz,k,kind) {
      fx.sparks(x,y,z,nx,nz,Math.min(1.5,k),/tree|fence|wood/.test(kind)?2:10);
      const c=CHIPS[kind] ?? CHIPS.vehicle;
      for (let i=0;i<4+k*6;i++) {
        const glassy=kind==='vehicle' && R()<.4;
        debris.piece(glassy?'shard':/tree|fence|wood/.test(kind)?'plank':'chunk',{x,y:y+.1,z,vx:nx*r(1,4)+r(-2,2),vy:r(1,4),vz:nz*r(1,4)+r(-2,2),size:glassy?r(.04,.1):[r(.06,.2),r(.04,.1),r(.06,.14)],color:glassy?CHIPS.glass:c,life:r(6,12)},R);
      }
      puff({x,y,z,vx:nx,vy:.6,vz:nz,size:.5,sizeEnd:1.8,r:.5,g:.49,b:.47,alpha:.22*Math.min(1,k),life:.9,drag:2,weak:true});
    },
    muzzle(x,y,z,dx,dy,dz,scale=1) {
      spark({x:x+dx*.05,y:y+dy*.05,z:z+dz*.05,size:.34*scale,sizeEnd:.5*scale,r:3.6,g:2.2,b:.85,alpha:.9,life:.045,fadeIn:.001,core:1,rot:R()*6.3});
      // Three prongs from the flash hider and one jet forward.
      for (let k=0;k<4;k++) {
        const s=k?r(4,8):r(9,15),a=R()*6.283,w=k?.75:.06;
        spark({x:x+dx*.04,y:y+dy*.04,z:z+dz*.04,vx:dx*s+Math.cos(a)*s*w,vy:dy*s+Math.sin(a)*s*w,vz:dz*s+Math.sin(a+1)*s*w,size:.1*scale,sizeEnd:.03*scale,r:2.9,g:1.6,b:.5,life:r(.03,.055),fadeIn:.001,stretch:.55});
      }
      puff({x:x+dx*.15,y:y+dy*.15,z:z+dz*.15,vx:dx*1.6,vy:dy+.25,vz:dz*1.6,size:.09,sizeEnd:.55,r:.6,g:.6,b:.62,alpha:.13,life:.65,drag:2.6,spin:r(-2,2),weak:true});
      glow.flash(x,y,z,2.2*scale,.06,[1,.72,.38],1.4);
    },
    casing(x,y,z,rx,ry,rz,vx=0,vz=0) {
      debris.piece('casing',{x,y,z,vx:rx*r(1.8,2.8)+vx,vy:ry*r(1.2,2)+r(.6,1.2),vz:rz*r(1.8,2.8)+vz,size:[.008,.008,.034],color:[.62,.42,.14],life:7,spin:26,bounce:.42},R);
    },
    tracer:tracers.add,
    impact(kind,x,y,z,nx,ny,nz,surface) {
      const base=kind==='ground'?dustColor(surface).map(q=>q*.8):CHIPS[kind] ?? CHIPS.building;
      if (kind==='metal' || kind==='vehicle') fx.sparks(x,y,z,nx,nz,.8,9);
      if (surface==='water') {drops(x,y,z,.7);return;}
      if (kind==='glass') fx.glass(x,y,z,nx,ny,nz,.35,5);
      const dust=kind==='ground'?.4:kind==='glass'?.1:kind==='metal' || kind==='vehicle'?.12:.5;
      for (let k=0;k<3;k++) puff({x:x+nx*.05,y:y+ny*.05,z:z+nz*.05,vx:nx*r(.6,2.4)+r(-.5,.5),vy:ny*r(.6,2)+r(0,.7),vz:nz*r(.6,2.4)+r(-.5,.5),size:.1,sizeEnd:r(.45,.9),r:base[0]*1.25+.1,g:base[1]*1.25+.1,b:base[2]*1.25+.1,alpha:dust,life:r(.4,.8),drag:3,spin:r(-2,2),weak:true});
      for (let k=0;k<3;k++) debris.add(x+nx*.05,y+ny*.05,z+nz*.05,nx*r(1,3)+r(-1,1),ny*r(1,3)+r(.5,2),nz*r(1,3)+r(-1,1),r(.015,.04),base,1.6,R);
      if (kind!=='person' && kind!=='vehicle') decals.add(kind==='metal'?'metal':kind==='glass'?'glass':'hole',x,y,z,nx,ny,nz,kind==='glass'?r(.4,.7):kind==='ground'?.14:.11,R()*6.3);
    },
    rocketTrail(x,y,z,dx,dy,dz) {
      spark({x,y,z,vx:-dx*4,vy:-dy*4,vz:-dz*4,size:.5,sizeEnd:.12,r:2.6,g:1.4,b:.5,life:.09,fadeIn:.01,core:1});
      puff({x:x-dx*.4,y:y-dy*.4,z:z-dz*.4,vx:-dx*2+r(-.3,.3),vy:-dy*2+r(-.1,.4),vz:-dz*2+r(-.3,.3),size:.25,sizeEnd:r(1.2,1.9),r:.74,g:.74,b:.76,alpha:.4,life:r(1.1,1.9),drag:1.3,spin:r(-1,1),lift:.15,wind:.35,heat:.25});
    },
    /** A blast. kind: 'ground' | 'building' | 'fuel'. */
    explosion(x,y,z,size,{kind='ground',surface='road',nx=0,ny=1,nz=0,vx=0,vz=0}={}) {
      const s=size,ground=world.groundAt(x,z,y+2),gy=ground?ground.y:y,d=far(x,y,z),q=thin(d*.6),fuel=kind==='fuel',low=y-gy<s;
      spark({x,y:y+.4,z,size:s*1.3,sizeEnd:s*2.6,r:3.2,g:2.5,b:1.6,alpha:1,life:.09,fadeIn:.001,core:1});
      glow.flash(x,y+1,z,s*3,fuel?.9:.5,[1,.62,.28],3.2);
      glow.shock(x,low?gy+.5:y,z,s);
      // Fireball: a hot core that rolls up and goes to smoke.
      for (let k=0,n=Math.round((fuel?20:13)*q);k<n;k++) {
        const a=R()*6.283,e=r(-.1,1.35),sp=r(.15,1)*s*(fuel?1.5:1.9);
        ball({x:x+Math.cos(a)*r(0,.25)*s,y:y+r(.05,.35)*s,z:z+Math.sin(a)*r(0,.25)*s,vx:Math.cos(a)*Math.cos(e)*sp+vx*.5,vy:Math.sin(e)*sp*.8+s*.22,vz:Math.sin(a)*Math.cos(e)*sp+vz*.5,size:s*r(.22,.4),sizeEnd:s*r(.75,1.15),r:.055,g:.05,b:.047,r2:.13,g2:.125,b2:.12,heat:r(.75,1.12),alpha:.95,life:r(fuel?1.2:.8,fuel?2.3:1.5),drag:2.7,lift:fuel?1.6:.9,fadeIn:.02,spin:r(-1.3,1.3),ease:3});
      }
      // Smoke that stays after the fire is out of it.
      for (let k=0,n=Math.round((fuel?13:10)*q);k<n;k++) {
        const a=R()*6.283,sp=r(.1,.6)*s;
        puff({x:x+Math.cos(a)*r(0,.3)*s,y:y+r(.1,.6)*s,z:z+Math.sin(a)*r(0,.3)*s,vx:Math.cos(a)*sp*.6,vy:r(.5,1.5)*s*.4,vz:Math.sin(a)*sp*.6,size:s*r(.35,.55),sizeEnd:s*r(1.2,2),r:.06,g:.056,b:.053,r2:.22,g2:.215,b2:.21,alpha:.68,life:r(3,6),delay:r(.05,.4),drag:.9,lift:.45,spin:r(-.4,.4),fadeIn:.08,wind:.25,heat:.25});
      }
      if (low) { // the ring of dust and dirt the shock drives along the ground
        const c=kind==='building'?dustColor('plaster'):dustColor(surface);
        for (let k=0,n=Math.round(18*q);k<n;k++) {
          const a=k/n*6.283+r(-.15,.15),sp=r(.9,1.7)*s;
          puff({x:x+Math.cos(a)*s*.25,y:gy+.3,z:z+Math.sin(a)*s*.25,vx:Math.cos(a)*sp*1.5,vy:r(.1,.7),vz:Math.sin(a)*sp*1.5,size:s*.2,sizeEnd:s*r(.6,1),r:c[0]*.8,g:c[1]*.8,b:c[2]*.8,alpha:.42,life:r(1.2,2.4),drag:2.4,spin:r(-.5,.5),wind:.3,weak:true});
        }
        if (!fuel) for (let k=0,n=Math.round(9*q);k<n;k++) { // thrown earth
          const a=R()*6.283,up=r(.8,1.5)*s;
          puff({x:x+r(-.2,.2),y:gy+.2,z:z+r(-.2,.2),vx:Math.cos(a)*up*.35,vy:up*1.1,vz:Math.sin(a)*up*.35,size:s*.12,sizeEnd:s*.4,r:c[0]*.5,g:c[1]*.46,b:c[2]*.4,alpha:.75,life:r(.8,1.3),lift:-8,drag:.5,stretch:.02,weak:true});
        }
      }
      const c=kind==='building'?CHIPS.concrete:fuel?CHIPS.vehicle:CHIPS.ground;
      for (let k=0,n=Math.round((fuel?10:20)*q);k<n;k++) {
        const a=R()*6.283,e=r(.3,1.45),sp=r(3,11)*Math.sqrt(s/5);
        debris.piece(R()<.6?'chunk':'brick',{x,y:y+.4,z,vx:Math.cos(a)*Math.cos(e)*sp+nx*4,vy:Math.sin(e)*sp+ny*2,vz:Math.sin(a)*Math.cos(e)*sp+nz*4,size:[r(.06,.22),r(.05,.14),r(.06,.2)],color:k%2?c:[.05,.048,.046],life:r(6,14),trail:R()<.18?r(.5,1.4):0},R);
      }
      for (let k=0,n=Math.round(30*q);k<n;k++) {const a=R()*6.283,e=r(.05,1.45),sp=r(8,28)*Math.sqrt(s/6);spark({x,y:y+.4,z,vx:Math.cos(a)*Math.cos(e)*sp,vy:Math.sin(e)*sp,vz:Math.sin(a)*Math.cos(e)*sp,size:.07,sizeEnd:.02,r:3.2,g:1.7,b:.45,r2:2,g2:.4,b2:.05,life:r(.5,1.6),lift:-9.8,drag:.7,fadeIn:.01,stretch:.3,weak:true});}
      if (ground && y-gy<s*.8 && ground.surface!=='water') decals.add('scorch',x,gy,z,ground.nx,ground.ny,ground.nz,s*(fuel?1.7:1.15),R()*6.3,{lift:.03});
      if (ground?.surface==='water') drops(x,gy,z,6);
    },
    /** A standing fire over an area, each frame. k 0..1 its strength, tall: how it draws. The sheets stay where the fire is. */
    blaze(key,{x,y,z,fx:ax=0,fz:az=1,length=2,width=1,height=.4,k=1,tall=1,vx=0,vz=0,smoke=1,wall=null,foot=null,sheets=true},dt) {
      const e=emitter(key),d=far(x,y,z),t=thin(d),area=clamp(Math.sqrt(length*width),.5,5);
      if (sheets) flames.burn(key,{x,y,z,fx:ax,fz:az,length,width,height,k,tall,vx,vz,foot}); // else the caller draws them, and the glow of the flame with them
      e.smoke+=dt*(3+3.2*k)*t*Math.sqrt(area)*smoke;e.ember+=dt*(2.5+5*k)*t*Math.sqrt(area)*(d<110?1:0);
      const at=()=>{const a=(R()-.5)*length,b=(R()-.5)*width;return [x+ax*a+az*b,y+R()*height,z+az*a-ax*b];};
      const rise=(.45+area*.75)*(.35+.75*k)*tall;
      while (e.smoke>1) { // leaves the tips of the flames, dark and tight, and opens as it climbs
        e.smoke--;
        const [px,py,pz]=at();
        puff({x:px,y:py+rise*r(.55,.9),z:pz,vx:vx*.3+r(-.2,.2),vy:r(1.5,2.6),vz:vz*.3+r(-.2,.2),size:(.3+.3*area*k)*(1+(1-t)*.5),sizeEnd:(1.2+1.15*area*k)*(1+(1-t)*.5),r:.03,g:.028,b:.027,r2:.14,g2:.136,b2:.13,alpha:.3+.2*k,life:r(2.2,3.8),drag:.4,lift:.45,spin:r(-.5,.5),fadeIn:.16,wind:.4,heat:k,weak:true});
      }
      while (e.ember>1) {
        e.ember--;
        const [px,py,pz]=at();
        spark({x:px,y:py+rise*r(.2,.7),z:pz,vx:r(-.9,.9)+vx*.2,vy:r(1.4,4),vz:r(-.9,.9)+vz*.2,size:r(.018,.036),sizeEnd:.008,r:3.2,g:1.25,b:.22,r2:1.6,g2:.2,b2:.03,life:r(.8,2.6),lift:.25,drag:.5,wind:.9,stretch:.12,weak:true});
      }
      glow.fire(key,x,y+.5+rise*.2,z,(2.2+1.9*area)*(.5+.6*k),k,wall,sheets);
    },
    /** Black smoke standing over a place; thin and tall, kept for a long time. */
    column(key,{x,y,z,size=2,k=1,shade=.04},dt) {
      const e=emitter(key),d=far(x,y,z),t=clamp(1.2-d/420,.35,1);
      e.column+=dt*(2.1+1.6*k)*t;
      while (e.column>1) {
        e.column--;
        const big=size*(1+(1-t)*.8);
        puff({x:x+r(-.3,.3)*size,y:y+r(0,.4),z:z+r(-.3,.3)*size,vx:r(-.25,.25),vy:r(2.2,3.3)*(.6+.5*k),vz:r(-.25,.25),size:big*.55,sizeEnd:big*r(2.4,3.6),r:shade,g:shade*.97,b:shade*.94,r2:shade+.2,g2:shade+.197,b2:shade+.194,alpha:(.26+.36*k),life:r(5.5,9),drag:.1,lift:.06,spin:r(-.25,.25),fadeIn:.1,wind:.28,ease:1.3,weak:true});
      }
    },
    /** Panels, wheels and glass from a vehicle that blew up. */
    wreckage(x,y,z,{paint=[.2,.2,.2],length=4.5,width=1.9,radius=.34,vx=0,vz=0,parts=0,fx=0,fz=1}) {
      const q=thin(far(x,y,z)),burn=paint.map(c=>c*.35+.01),k0=length/4.6;
      // The panels that came off, at their own size, from where they were; then a few small ones.
      const sizes=[[1,[1.5,1,1.3],.36],[2,[1.1,1,1.25],-.42],[4,[1.05,1,.9],.12],[8,[1.05,1,.9],.12],[16,[.95,1,.85],-.15],[32,[.95,1,.85],-.15]],list=[];
      for (const [bit,size,along] of sizes) if (parts&bit) list.push([size.map((v,i)=>i===1?1:v*Math.min(1.3,k0)),along*length,bit>=4?(bit===4 || bit===16?1:-1):0]);
      for (let k=0,n=Math.round(4*q)+1;k<n;k++) list.push([[r(.3,.8),1,r(.2,.6)],r(-.4,.4)*length,0]);
      for (const [size,along,side] of list) {
        const a=side?Math.atan2(fz,fx)+side*Math.PI/2+r(-.5,.5):R()*6.283,sp=r(3,9),px=x+fx*along-fz*side*width*.5,pz=z+fz*along+fx*side*width*.5;
        debris.piece('panel',{x:px,y:y+r(.3,.7),z:pz,vx:Math.cos(a)*sp+vx*.5,vy:r(6,13),vz:Math.sin(a)*sp+vz*.5,size,color:R()<.35?burn:paint,life:r(80,120),spin:9,trail:R()<.45?r(.8,2.2):0,bounce:.18},R);
      }
      for (let k=0;k<(R()<.55?2:1);k++) {const a=R()*6.283,sp=r(4,10);debris.piece('wheel',{x:x+Math.cos(a)*width*.5,y:y+.2,z:z+Math.sin(a)*length*.35,vx:Math.cos(a)*sp+vx*.5,vy:r(4,9),vz:Math.sin(a)*sp+vz*.5,size:radius/.5,color:[.5,.48,.46],life:r(70,100),spin:12,trail:r(1.5,3),bounce:.5},R);}
      for (let k=0,n=Math.round(22*q);k<n;k++) {const a=R()*6.283,sp=r(2,9);debris.piece('shard',{x,y:y+.5,z,vx:Math.cos(a)*sp,vy:r(1,6),vz:Math.sin(a)*sp,size:r(.04,.12),color:CHIPS.glass,life:r(10,18),spin:14},R);}
      for (let k=0;k<5;k++) {const a=R()*6.283,sp=r(3,9);debris.piece('chunk',{x,y:y+.2,z,vx:Math.cos(a)*sp,vy:r(4,10),vz:Math.sin(a)*sp,size:[r(.1,.35),r(.08,.2),r(.1,.3)],color:[.03,.03,.032],life:r(40,60),trail:r(.4,1.6)},R);}
    },
    /** A pane or a windscreen going. */
    glass(x,y,z,nx,ny,nz,size=1,n=16) {
      const q=thin(far(x,y,z));
      for (let k=0;k<n*q;k++) {
        const tx=-nz*r(-.5,.5)*size,tz=nx*r(-.5,.5)*size;
        debris.piece('shard',{x:x+tx+nx*.1,y:y+r(-.5,.5)*size,z:z+tz+nz*.1,vx:nx*r(.5,3.5)+r(-1,1),vy:r(-.5,2),vz:nz*r(.5,3.5)+r(-1,1),size:r(.05,.16)*Math.min(1.6,.6+size*.4),color:CHIPS.glass,life:r(8,16),spin:13},R);
      }
      for (let k=0;k<3;k++) spark({x,y,z,vx:nx*2+r(-1,1),vy:r(0,2),vz:nz*2+r(-1,1),size:.05,sizeEnd:.02,r:1.2,g:1.3,b:1.4,alpha:.7,life:r(.2,.4),lift:-9.8,fadeIn:.01,weak:true});
    },
    /** Chunks knocked out of a wall: material 'brick' | 'wood' | 'concrete' | 'metal' | 'glass'. */
    masonry(x,y,z,nx,ny,nz,size,material='concrete',tone=null,n=14) {
      const q=thin(far(x,y,z)),c=tone ?? CHIPS[material] ?? CHIPS.concrete,list=material==='wood'?['plank','plank','slab','chunk']:material==='brick'?['brick','brick','chunk','slab']:material==='metal'?['panel','chunk']:['chunk','slab','brick'];
      for (let k=0;k<n*q;k++) {
        const kind=list[R()*list.length|0],a=R()*6.283,o2=Math.sqrt(R())*size*.8,tx=-nz,tz=nx,f=kind==='plank'?[r(.5,1.6),1,r(.8,1.6)]:kind==='brick'?r(.16,.3):kind==='slab'?[r(.3,.9),r(.6,1.2),r(.3,.8)]:kind==='panel'?[r(.3,.9),1,r(.3,.7)]:r(.1,.42)*Math.min(1.4,.5+size*.25);
        debris.piece(kind,{x:x+tx*Math.cos(a)*o2+nx*.15,y:y+Math.sin(a)*o2,z:z+tz*Math.cos(a)*o2+nz*.15,vx:nx*r(1,6)+r(-2,2),vy:ny*3+r(-.5,4.5),vz:nz*r(1,6)+r(-2,2),size:f,color:c,life:r(50,90),bounce:.22},R);
      }
      fx.dust(x+nx*.4,y,z+nz*.4,size*1.2,material,8*q,nx,nz);
    },
    dust(x,y,z,size,material='concrete',n=8,nx=0,nz=0,up=.6,life=1) {
      const c=dustColor(material);
      for (let k=0;k<n;k++) puff({x:x+r(-.5,.5)*size,y:y+r(-.4,.4)*size,z:z+r(-.5,.5)*size,vx:nx*r(.5,3)+r(-1,1)*size*.3,vy:r(0,up)*(1+size*.2),vz:nz*r(.5,3)+r(-1,1)*size*.3,size:size*r(.35,.6),sizeEnd:size*r(1.1,1.9),r:c[0]*.85,g:c[1]*.85,b:c[2]*.85,r2:c[0],g2:c[1],b2:c[2],alpha:r(.22,.4),life:r(1.8,3.8)*life,drag:1.5,spin:r(-.5,.5),fadeIn:.08,wind:.3,weak:k>n*.6});
    },
    leaves(x,y,z,k,color=[.14,.24,.06],spread=1) {
      for (let i=0;i<10*k;i++) debris.piece('shard',{x:x+r(-1,1)*spread,y:y+r(-1,1)*spread,z:z+r(-1,1)*spread,vx:r(-1.5,1.5),vy:r(-.5,1.5),vz:r(-1.5,1.5),size:r(.06,.12),color:color,life:r(3,6),spin:6},R);
    },
    splinters(x,y,z,k,dx=0,dz=0) {
      for (let i=0;i<12*k;i++) debris.piece('plank',{x:x+r(-.2,.2),y:y+r(-.2,.4),z:z+r(-.2,.2),vx:dx*r(1,4)+r(-2.5,2.5),vy:r(1,5),vz:dz*r(1,4)+r(-2.5,2.5),size:[r(.15,.6),1,r(.3,.7)],color:[.42,.31,.19],life:r(20,40)},R);
      fx.dust(x,y,z,.6*k,'wood',4*k,dx,dz);
    },
    /** Old name kept for small fires. */
    burn(x,y,z,size,k=1) {tongue(x+r(-.4,.4)*size,y,z+r(-.4,.4)*size,size*1.3,k,0,1.4,0,.6);if (R()<.4) puff({x,y:y+.6*size,z,vy:r(1.4,2.4),size:size*.45,sizeEnd:size*r(1.5,2.3),r:.05,g:.048,b:.046,r2:.2,g2:.2,b2:.2,alpha:.4*k,life:r(2,3.6),drag:.5,lift:.3,spin:r(-.6,.6),fadeIn:.12,weak:true});},
    splash(x,y,z,k) {drops(x,y+.05,z,k);},
    clear() {particles.clear();debris.clear();skids.clear();decals.clear(()=>true);emitters.clear();flames.clear();glow.clear();},
    update(dt,camera) {
      eye.setFromMatrixPosition(camera.matrixWorld);
      for (const [key,e] of emitters) {e.idle+=dt;if (e.idle>4) emitters.delete(key);}
      particles.update(dt,camera);skids.update();debris.update(dt);flames.update(dt,camera,particles.wind);glow.update(dt,camera,world);tracers.update(dt,camera);
    },
    dispose() {particles.dispose();skids.dispose();decals.dispose();debris.dispose();glow.dispose();tracers.dispose();flames.dispose();},
  };
  return fx;
}
