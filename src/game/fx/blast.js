// A blast as a camera sees one: two frames far too bright, a few uneven lobes of burning fuel that are soot within half a
// second, dirt thrown in spikes in the colour of what was hit, dust jumping off everything round about, pieces that rain
// for some seconds, and a haze that drifts off. No ring, no shell, and no two alike: every number is drawn anew.
import {BURST,DIRT,SPRAY} from './particles.js';
import {PAVED,EARTH,DUSTED} from './marks.js';
import {env} from '../../render/environment.js';
import {isPaved} from '../physics/surfaces.js';
import {clamp} from '../core/math.js';

// jet: what is thrown, wet or in clods and so dark. dust: the same ground dry and fine. piece: broken lumps of it. fire: how much of the
// flame is seen (stone and earth smother it). throwing: how far it flies. soot: how dark the smoke stays.
const EARTHY={jet:[.105,.075,.046],dust:[.31,.25,.17],piece:[.12,.088,.056],fire:.8,throwing:1.15,soot:.35};
const MATTERS={
  road:{jet:[.15,.137,.12],dust:[.35,.325,.29],piece:[.11,.107,.102],fire:1,throwing:1,soot:.6},
  concrete:{jet:[.36,.345,.32],dust:[.52,.5,.465],piece:[.4,.385,.36],fire:.8,throwing:.95,soot:.35},
  brick:{jet:[.27,.15,.105],dust:[.47,.35,.285],piece:[.25,.115,.08],fire:.75,throwing:.9,soot:.3},
  wood:{jet:[.25,.2,.145],dust:[.47,.42,.35],piece:[.36,.27,.17],fire:1,throwing:.95,soot:.45},
  metal:{jet:[.2,.195,.19],dust:[.42,.41,.39],piece:[.2,.2,.21],fire:1.1,throwing:.6,soot:.7},
  grass:EARTHY,ground:EARTHY,
  dirt:{...EARTHY,jet:[.17,.12,.075],dust:[.4,.32,.22],piece:[.2,.14,.09]},
  gravel:{...EARTHY,jet:[.3,.275,.24],dust:[.46,.43,.375],piece:[.34,.32,.29]},
  sand:{...EARTHY,jet:[.44,.365,.255],dust:[.58,.5,.375],piece:[.42,.35,.25],throwing:1.3},
  rubble:{...EARTHY,jet:[.28,.255,.225],dust:[.46,.43,.385],piece:[.34,.32,.29]},
  water:{jet:[.62,.68,.7],dust:[.66,.71,.73],piece:null,fire:.45,throwing:1.7,soot:.12},
  fuel:{jet:[.05,.046,.042],dust:[.36,.34,.31],piece:[.04,.039,.038],fire:1.9,throwing:.3,soot:1},
};
const SAME={road:'road',parking:'road',driveway:'concrete',curb:'concrete',sidewalk:'concrete',path:'gravel',deck:'wood',building:'concrete',rubble:'rubble',ice:'water',stucco:'concrete',stone:'concrete',plaster:'concrete',vinyl:'wood',steel:'metal',glass:'concrete'};
/** What was hit, as the blast shows it. snow 0..1 lies on open ground. */
export function matterOf({kind='ground',surface='road',matter=null},snow=0) {
  if (kind==='fuel') return MATTERS.fuel;
  const name=kind==='building'?matter ?? 'concrete':surface,m=MATTERS[SAME[name] ?? name] ?? MATTERS[isPaved(name)?'road':kind==='building'?'concrete':'ground'];
  if (kind==='building' || snow<.3 || m.piece===null || isPaved(name)) return m;
  const mix=(a,b)=>a.map(v=>v+(b-v)*.6*snow);
  return {...m,jet:mix(m.jet,.7),dust:mix(m.dust,.82)};
}

/**
 * The lobes and spikes of one blast: directions as {x,y,z,k}, k how far it goes. n is the way the hit face looks. Nothing goes
 * into that face; the directions crowd to one side of it, and one goes much further than the rest.
 */
export function throws(count,r,nx,ny,nz,{spread=1,rise=.25,reach=[.55,1],far=1.5}={}) {
  const list=[],sx=r(-1,1),sz=r(-1,1),one=Math.floor(r(0,count-.01));
  for (let i=0;i<count;i++) {
    let x=nx/spread+sx*.35+r(-1,1),y=ny/spread+rise+r(-.7,.8),z=nz/spread+sz*.35+r(-1,1);
    const into=x*nx+y*ny+z*nz;
    if (into<.12) {const w=.12-into+r(0,.5);x+=nx*w;y+=ny*w;z+=nz*w;}
    const l=Math.hypot(x,y,z) || 1;
    list.push({x:x/l,y:y/l,z:z/l,k:r(...reach)*(i===one?far:1)});
  }
  return list;
}

export function createBlasts({particles,glow,debris,wounds,world,r,R,far,snow=()=>0}) {
  const o={},standing=[],hazes=[];
  const lump=(kind,p)=>{for (const k in o) delete o[k];particles.lump(kind,Object.assign(o,p));};
  const puff=p=>{for (const k in o) delete o[k];particles.smoke(Object.assign(o,p));};
  const spark=p=>{for (const k in o) delete o[k];particles.fire(Object.assign(o,p));};
  /** Is there a building between here and the sun? Smoke takes no shadow, so its dust would shine in a dark street. */
  const shaded=(x,y,z)=>{const s=env.uSun.value;return env.uNight.value<.5 && s.y>.03 && Boolean(world.raycast?.(x,y,z,s.x,s.y,s.z,90,{posts:false,ground:false}));};
  /** kind, surface, matter: what was hit. n: the way its face looks. v: how a car that blows up was going. */
  function at(x,y,z,s,{kind='ground',surface,matter=null,nx=0,ny=1,nz=0,vx=0,vz=0}={}) {
    const ground=world.groundAt(x,z,y+2),gy=ground?ground.y:y-s,high=y-gy,low=high<s,d=far(x,y,z),fuel=kind==='fuel',wall=!fuel && Math.abs(ny)<.6;
    const m=matterOf({kind,surface:surface ?? ground?.surface ?? 'road',matter},snow()),wet=m.piece===null,floor=matterOf({surface:ground?.surface ?? 'road'},snow());
    // Fewer and larger far off, and while much else is in the air.
    const q=clamp(1.25-d/260,.4,1)*clamp(1.5-particles.load*1.1,.45,1),wide=1+(1-q)*.35,shade=shaded(x+nx*.5,Math.max(y,gy)+1.2,z+nz*.5)?.6:1,foot=ground && high<s*3 || wall?gy:-1e6,cx=x+nx*s*.05,cy=y+ny*s*.05,cz=z+nz*s*.05;
    const blow=.16+R()*.1,cool=fuel?r(.42,.6):r(.2,.3)*(s/5)**.4;

    // One or two frames that no film can hold: torn, not round.
    for (let k=0;k<4;k++) {
      const a=r(-1,1),b=r(-1,1),c=r(-1,1);
      lump(BURST,{x:cx+(a+nx)*s*.1,y:cy+(Math.abs(b)+ny)*s*.1,z:cz+(c+nz)*s*.1,vx:(a+nx)*s*2.4,vy:(Math.abs(b)*.8+ny)*s*2.4,vz:(c+nz)*s*2.4,size:s*r(.16,.3),sizeEnd:s*r(.42,.66),r:.08,g:.072,b:.064,alpha:1,heat:2.6*Math.min(1.1,m.fire),cool:.075,life:.42,fadeIn:.001,drag:5,ease:5,foot,wide:r(.7,1.4)});
    }
    glow.blast(x+nx*s*.12,Math.max(y,gy)+ny*.3,z+nz*s*.12,s*(fuel?1.15:Math.min(1,.55+m.fire*.45)),fuel?cool*2.4:cool*1.5);

    // Lobes: each a chain of folds along one way, the head largest; the fire goes out of them from the outside in.
    const lobes=throws(fuel?5+Math.floor(R()*2):3+Math.floor(R()*2.6),r,nx,ny,nz,{spread:wall?.75:1,rise:fuel?.5:.35,reach:fuel?[.6,1.15]:[.55,1],far:fuel?1.4:1.65});
    for (const l of lobes) {
      const n=Math.max(3,Math.round((fuel?7:5)*q)),go=s*l.k*(fuel?.8:.82)*Math.min(1,.5+m.fire*.5),drag=fuel?3.4:5.2,own=r(.75,1.25),side=r(-1,1)*.1,dark=1-m.soot;
      for (let k=0;k<n;k++) {
        const u=(k+r(.2,.8))/n,w=go*u*drag,head=.6+.5*Math.sin(u*2.6),size=s*(fuel?.44:.27)*head*own*wide*r(.8,1.25),b=r(.85,1.15);
        const c=[.05,.045,.04].map((v,i)=>(v*(1-dark*.5)+m.dust[i]*dark*.3)*b),e=[.17,.165,.158].map((v,i)=>(v*m.soot+m.dust[i]*.75*dark)*b);
        lump(BURST,{x:cx+r(-.05,.05)*s,y:cy+r(-.02,.06)*s,z:cz+r(-.05,.05)*s,vx:l.x*w+l.z*side*w+r(-.25,.25)*s+vx*.5,vy:l.y*w+r(-.1,.3)*s,vz:l.z*w-l.x*side*w+r(-.25,.25)*s+vz*.5,
          size:size*.32,sizeEnd:size*r(1.7,2.5),r:c[0],g:c[1],b:c[2],r2:e[0],g2:e[1],b2:e[2],alpha:r(.86,1),heat:r(1.05,1.6)*Math.min(1.25,m.fire+.15),cool:cool*r(.7,1.35)*(1.2-.35*u),
          life:fuel?r(3.2,7):r(1.7,4),drag,lift:fuel?r(2.2,4.6):r(.5,2),fadeIn:.004,ease:fuel?6:8,spin:r(-.5,.5),sway:.15,wind:.1,foot,weak:k>2});
      }
    }
    if (fuel) for (let k=0,n=Math.round(17*q);k<n;k++) { // the oily cloud that climbs out of it
      const a=R()*6.283,e=(.15+R()*.5)*s,g=r(.02,.04);
      lump(BURST,{x:x+Math.cos(a)*e,y:y+r(.05,.75)*s,z:z+Math.sin(a)*e,vx:Math.cos(a)*r(.1,.9)+vx*.3,vy:r(.9,4.2)*Math.sqrt(s/6),vz:Math.sin(a)*r(.1,.9)+vz*.3,size:s*.12,sizeEnd:s*r(.45,1.05),r:g,g:g*.97,b:g*.94,r2:.2,g2:.188,b2:.174,alpha:.94,heat:r(.5,.95),cool:cool*r(.9,1.7),life:r(6,13),delay:r(.05,.4),drag:.45,lift:.8,fadeIn:.04,ease:3,spin:r(-.3,.3),wind:.16,sway:.3,foot});
    }

    // Spikes of what was hit: they leave faster than anything else, are stopped by the air at once, hang and come down as curtains.
    const spikes=throws(Math.round((wet?11:wall?7:9)*m.throwing*q)+(fuel?0:1),r,nx,ny,nz,{spread:wall?.8:.62,rise:wall?.1:.7,reach:[.4,1.05],far:1.55});
    if (low || wall) for (const l of spikes) {
      const n=8,go=s*l.k*(fuel?.7:1.45)*m.throwing*(wall?.72:1),drag=r(3.4,4.6),b=r(.75,1.2),thin=r(.7,1.25);
      for (let k=0;k<n;k++) {
        const u=(k+r(.3,1))/n,w=go*u*drag,fat=(1.25-.85*u)*thin*wide;
        lump(DIRT,{x:cx+l.x*.1*s*u,y:cy+l.y*.1*s*u,z:cz+l.z*.1*s*u,vx:l.x*w+r(-.05,.05)*w,vy:l.y*w,vz:l.z*w+r(-.05,.05)*w,size:s*.07*fat,sizeEnd:s*r(.26,.42)*fat,stretch:.07,wide:1.25+.9*u,r:m.jet[0]*b,g:m.jet[1]*b,b:m.jet[2]*b,r2:m.dust[0]*.8*shade,g2:m.dust[1]*.8*shade,b2:m.dust[2]*.8*shade,
          alpha:.98-.6*u*u,life:(r(1.6,3)-1.5*u)*(wet?.8:1),drag,lift:-r(4,7)-7*u,fadeIn:.006,ease:4,spin:r(-.4,.4),foot,wind:.12,weak:k%2>0});
      }
      if (k0(l) && d<130) lump(SPRAY,{x:cx,y:cy,z:cz,vx:l.x*go*2,vy:l.y*go*2+1,vz:l.z*go*2,size:s*.14,sizeEnd:s*r(.8,1.3),r:m.jet[0]*.7,g:m.jet[1]*.7,b:m.jet[2]*.7,alpha:1,life:r(1.1,1.9),drag:.8,lift:-9.8,fadeIn:.01,ease:1.6,foot,rot:r(0,6.3),weak:true});
    }

    // The body of dust: swells out of the middle, stands, leans with the wind and thins out.
    if (!fuel || low) for (let k=0,n=Math.round((fuel?4:wall?16:17)*q);k<n;k++) {
      const l=spikes[k%spikes.length],a=R()*6.283,skirt=!wall && k%3===0,e=s*(skirt?r(.5,1.15):r(.12,.75)),b=r(.72,1.08)*shade,big=r(.45,1.25),dx=skirt?Math.cos(a):l.x*.8+Math.cos(a)*.35,dz=skirt?Math.sin(a):l.z*.8+Math.sin(a)*.35,dy=skirt?r(.02,.12):wall?l.y*.5+r(-.4,.25):l.y*r(.5,1.1);
      lump(DIRT,{x:cx+nx*s*.1,y:Math.max(gy+.2,cy+(wall?r(-.12,.12)*s:0)),z:cz+nz*s*.1,vx:dx*e*3,vy:dy*e*3,vz:dz*e*3,size:s*r(.08,.16),sizeEnd:s*(skirt?.62:.85)*big*wide,
        r:m.jet[0]*.35+m.dust[0]*b*.42,g:m.jet[1]*.35+m.dust[1]*b*.42,b:m.jet[2]*.35+m.dust[2]*b*.42,r2:m.dust[0]*b,g2:m.dust[1]*b,b2:m.dust[2]*b,alpha:wet?.4:r(.6,.95),life:r(7,17)*(wet?.35:1),delay:r(0,.09),drag:3,lift:wall?-r(.1,1.1):skirt?-.3:r(-.5,.35),fadeIn:.012,ease:7,spin:r(-.16,.16),wind:.14,sway:.2,foot,wide:skirt?r(1.2,1.9):r(.8,1.25),rot:skirt?r(-.15,.15):undefined,weak:k>5});
    }

    if (low && !wet) {
      // The ground jumps: dust leaves the road wherever the blow passes, in no pattern, nearest first.
      for (let k=0,n=Math.round((fuel?14:24)*q);k<n;k++) {
        const a=R()*6.283,e=Math.sqrt(R())*s*2.5,px=x+Math.cos(a)*e,pz=z+Math.sin(a)*e,g=world.groundAt(px,pz,gy+1.5),b=r(.85,1.1)*shade;
        if (!g || g.surface==='water' || Math.abs(g.y-gy)>2.5) continue;
        const c=matterOf({surface:g.surface},snow()).dust,out=Math.max(0,1-e/(s*2.6));
        lump(DIRT,{x:px,y:g.y+.12,z:pz,vx:Math.cos(a)*r(.2,1)*s*1.3*out,vy:r(.25,1.1)+out*r(0,2.2),vz:Math.sin(a)*r(.2,1)*s*1.3*out,size:r(.3,.7),sizeEnd:r(1.3,2.9)*(1+out*.5)*wide,r:c[0]*b,g:c[1]*b,b:c[2]*b,alpha:(r(.13,.3)+.2*out)*(1-.5*env.uNight.value),life:r(2.6,7.5),delay:e/340+r(0,.05),drag:2.6,lift:-.12,fadeIn:.05,ease:4,wide:r(1.5,2.6),rot:r(-.12,.12),spin:0,wind:.2,foot:g.y,weak:k>8});
      }
      // The hole goes on smoking for a while.
      if (d<220) standing.push({x,y:gy+.1,z,t:0,left:r(8,14)*(fuel?.6:1),next:.6,s});
    }

    // What hangs in the air for most of a minute.
    if (!wet) {
      while (hazes.length && hazes[0]<=clock) hazes.shift();
      for (let k=0;k<(fuel?4:5) && hazes.length<14;k++) {
        const a=R()*6.283,e=r(.2,1.1)*s,life=r(36,60),c=fuel?[.3,.295,.29]:m.dust;
        hazes.push(clock+life);
        puff({x:x+Math.cos(a)*e+nx*s*.4,y:Math.max(gy+.5,y)+r(.05,.7)*s,z:z+Math.sin(a)*e+nz*s*.4,vx:Math.cos(a)*.25,vy:r(.02,.16),vz:Math.sin(a)*.25,size:s*r(.7,1.1),sizeEnd:s*r(2.4,3.8),r:c[0],g:c[1],b:c[2],alpha:r(.1,.17),life,drag:.05,fadeIn:.07,ease:1.4,spin:r(-.03,.03),wind:.02,sway:.12,foot,weak:true});
      }
      glow.cloud(x+nx*s*.3,gy+.3,z+nz*s*.3,s*1.5,Math.max(1.5,high+s*.5),fuel?9:7,fuel?.55:.4,.3,.15);
    }

    // A few burning crumbs, not a firework.
    for (let k=0,n=Math.round((fuel?16:9)*q);k<n;k++) {
      const l=throws(1,r,nx,ny,nz,{rise:.5})[0],sp=r(6,24)*Math.sqrt(s/6);
      spark({x:cx,y:cy+.2,z:cz,vx:l.x*sp,vy:l.y*sp,vz:l.z*sp,size:r(.03,.06),sizeEnd:.015,r:3,g:1.35,b:.3,r2:1.6,g2:.25,b2:.03,life:r(.4,fuel?2.2:1.3),lift:-9.8,drag:r(.4,1.6),fadeIn:.01,stretch:.16,floor:gy+.03,weak:true});
    }

    rain(x,y,z,s,m,{q,fuel,wall,nx,ny,nz});
    if (ground && low && ground.surface!=='water') {
      const up=[ground.nx ?? 0,ground.ny ?? 1,ground.nz ?? 0],paved=isPaved(ground.surface) || ground.surface==='building';
      if (high<s*.3 && !fuel) wounds.add(paved?PAVED:EARTH,x,gy,z,...up,s*r(paved?.52:.46,paved?.66:.56),paved?[1,1,1]:floor.jet.map(v=>v*1.25),1,R()+1);
      for (let k=0;k<3;k++) { // dust comes down round it, in patches that lie on their own ground
        const a=k*2.1+R(),e=s*r(.35,.8),px=x+Math.cos(a)*e+nx*s*.3,pz=z+Math.sin(a)*e+nz*s*.3,g=world.groundAt(px,pz,gy+1);
        if (g && g.surface!=='water' && Math.abs(g.y-gy)<1.2) wounds.add(DUSTED,px,g.y,pz,g.nx ?? 0,g.ny ?? 1,g.nz ?? 0,s*r(.55,.8),(fuel?[.05,.048,.046]:(wall?m:floor).dust),fuel?.8:isPaved(g.surface)?1:.45,R()+1);
      }
    }
    return {q,low,wet,gy};
  }
  const k0=l=>l.k>.6;
  /** Lumps thrown up high enough to come down for some seconds: many small, few large. */
  function rain(x,y,z,s,m,{q,fuel,wall,nx,ny,nz}) {
    if (!m.piece) return;
    for (let k=0,n=Math.round((fuel?14:wall?30:44)*q*Math.min(1.5,s/5));k<n;k++) {
      const flat=m===MATTERS.road?.55:1,big=clamp(.028*Math.pow(Math.max(.004,1-R()),-.72),.03,.34),l=throws(1,r,nx,ny,nz,{spread:wall?.9:.7,rise:wall?.35:.9})[0],sp=r(5,fuel?15:21)*Math.sqrt(s/5)*(wall?.72:1)*(big>.2?.62:1),b=r(.6,1.25),burnt=R()<(fuel?.7:.2);
      debris.piece(R()<.72?'chunk':'brick',{x:x+nx*.2,y:y+.25+ny*.1,z:z+nz*.2,vx:l.x*sp,vy:l.y*sp,vz:l.z*sp,size:[big*r(.8,1.4),big*r(.45,.9)*flat,big*r(.6,1.1)],color:burnt?[.04,.037,.035]:m.piece.map(v=>v*b),life:r(150,300),spin:r(4,14),bounce:r(.16,.36),trail:big>.16 && R()<(fuel?.8:.45)?r(.5,1.3):0,dusty:!burnt},R);
    }
  }
  let clock=0;
  return {
    at,
    update(dt) {
      clock+=dt;
      for (let i=standing.length-1;i>=0;i--) {
        const h=standing[i];
        if ((h.t+=dt)>h.left) {standing.splice(i,1);continue;}
        if ((h.next-=dt)>0) continue;
        const u=h.t/h.left,g=r(.2,.34);
        h.next=r(.18,.42)*(1+u*1.6);
        puff({x:h.x+r(-.14,.14)*h.s,y:h.y,z:h.z+r(-.14,.14)*h.s,vx:r(-.1,.1),vy:r(.5,1.1)*(1-u*.5),vz:r(-.1,.1),size:r(.2,.4),sizeEnd:r(1.3,2.6),r:g,g:g*.98,b:g*.95,alpha:r(.14,.26)*(1-u*.7),life:r(2.6,5),drag:.25,lift:.12,fadeIn:.16,wind:.3,sway:.25,spin:r(-.4,.4),foot:h.y,weak:true});
      }
    },
    clear() {standing.length=hazes.length=0;},
  };
}
