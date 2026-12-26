// A blast as film crews set one off, petrol over a dust charge: two frames far too bright, a torn ball of burning fuel that
// boils up and is dark red soot within a second and a half, dirt thrown in spikes in the colour of what was hit, dust running
// out along the ground and up the walls it meets, burning bits on long arcs, and a column that climbs, leans with the wind and
// hangs for most of a minute. Sizes are those measured on real ones (a street set in Chicago, air show petrol walls); the same
// near and far. No ring, no shell, and no two alike: every number is drawn anew.
import {BURST,DIRT,SPRAY} from './particles.js';
import {PAVED,EARTH,DUSTED} from './marks.js';
import {env} from '../../render/environment.js';
import {isPaved} from '../physics/surfaces.js';
import {clamp} from '../core/math.js';

// jet: what is thrown, wet or in clods and so dark. dust: the same ground dry and fine. piece: broken lumps of it. fire: how much of the
// flame is seen (stone and earth smother it). throwing: how far it flies. soot: how dark the smoke stays. climb: how high the column goes.
const EARTHY={jet:[.105,.075,.046],dust:[.31,.25,.17],piece:[.12,.088,.056],fire:.7,throwing:1.3,soot:.35,climb:.8};
const MATTERS={
  road:{jet:[.15,.137,.12],dust:[.35,.325,.29],piece:[.11,.107,.102],fire:1,throwing:1,soot:.6,climb:1},
  concrete:{jet:[.36,.345,.32],dust:[.52,.5,.465],piece:[.4,.385,.36],fire:.8,throwing:.95,soot:.35,climb:.9},
  brick:{jet:[.27,.15,.105],dust:[.47,.35,.285],piece:[.25,.115,.08],fire:.7,throwing:.9,soot:.25,climb:.75},
  wood:{jet:[.25,.2,.145],dust:[.47,.42,.35],piece:[.36,.27,.17],fire:1,throwing:.95,soot:.45,climb:.95},
  metal:{jet:[.2,.195,.19],dust:[.42,.41,.39],piece:[.2,.2,.21],fire:1.1,throwing:.6,soot:.7,climb:1},
  grass:EARTHY,ground:EARTHY,
  dirt:{...EARTHY,jet:[.17,.12,.075],dust:[.4,.32,.22],piece:[.2,.14,.09]},
  gravel:{...EARTHY,jet:[.3,.275,.24],dust:[.46,.43,.375],piece:[.34,.32,.29]},
  // Bare rock: pale powder and sharp lumps of it.
  rock:{...EARTHY,jet:[.33,.31,.28],dust:[.5,.48,.44],piece:[.34,.32,.29],throwing:1.1},
  sand:{...EARTHY,jet:[.44,.365,.255],dust:[.58,.5,.375],piece:[.42,.35,.25],throwing:1.3},
  rubble:{...EARTHY,jet:[.28,.255,.225],dust:[.46,.43,.385],piece:[.34,.32,.29]},
  water:{jet:[.62,.68,.7],dust:[.66,.71,.73],piece:null,fire:.45,throwing:2,soot:.12,climb:.45},
  fuel:{jet:[.05,.046,.042],dust:[.36,.34,.31],piece:[.04,.039,.038],fire:1.9,throwing:.3,soot:1,climb:1.2},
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

/** How wide the fire of a blast of size s gets, metres, its thin rim counted in (what is seen of it is some two thirds): 23 for a rocket, 28 for a car, and no more than some 45 however large. */
export const fireSpan=(s,fuel=false)=>s*(fuel?5.2:4.7)/Math.cbrt(1+(s/10)**3);
/** How high its smoke climbs, metres; u 0..1 by chance. */
export const columnTop=(s,climb,u)=>Math.min(95,s*(9.5+4*u)*climb);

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

export function createBlasts({particles,glow,debris,wounds,world,r,R,far,snow=()=>0,cover=()=>null}) {
  const standing=[],hazes=[],bits=[],{lump,smoke:puff,fire:spark}=particles;
  /** kind, surface, matter: what was hit. n: the way its face looks. v: how a car that blows up was going. */
  function at(x,y,z,s,{kind='ground',surface,matter=null,nx=0,ny=1,nz=0,vx=0,vz=0}={}) {
    const ground=world.groundAt(x,z,y+2),gy=ground?ground.y:y-s,high=y-gy,low=high<s,d=far(x,y,z),fuel=kind==='fuel',wall=!fuel && Math.abs(ny)<.6;
    const m=matterOf({kind,surface:surface ?? ground?.surface ?? 'road',matter},snow()),wet=m.piece===null,floor=matterOf({surface:ground?.surface ?? 'road'},snow());
    // Fewer and larger far off, and while much else is in the air.
    const q=clamp(1.25-d/260,.4,1)*clamp(1.5-particles.load*1.1,.45,1),wide=1+(1-q)*.35,foot=ground && high<s*3 || wall?gy:-1e6,cx=x+nx*s*.05,cy=y+ny*s*.05,cz=z+nz*s*.05;
    // Under a ceiling the fire has the room it has, and no column.
    const lid=cover(x,Math.max(y,gy+.3),z),room=lid && lid.roof<1e5?Math.max(2.5,lid.roof-gy):1e3,shut=room<14;
    // How this one turned out: how much of it is fire, which way it leans, how high its smoke goes.
    const share=r(.8,1.22),W=Math.min(fireSpan(s,fuel)*share*(fuel?1:.55+.45*Math.min(1,m.fire)),room*2.2)/2,top=columnTop(s,m.climb,R())*(wall?.85:1),lean=R()*6.283,lx=Math.cos(lean)*r(.1,.45),lz=Math.sin(lean)*r(.1,.45),cool=(fuel?r(.72,.95):r(.58,.8)*(.6+.4*Math.min(1,m.fire)))*Math.sqrt(W/8.5);

    // One or two frames that no film can hold: torn, not round.
    for (let k=0;k<4;k++) {
      const a=r(-1,1),b=r(-1,1),c=r(-1,1);
      lump(BURST,{x:cx+(a+nx)*s*.1,y:cy+(Math.abs(b)+ny)*s*.1,z:cz+(c+nz)*s*.1,vx:(a+nx)*s*2.4,vy:(Math.abs(b)*.8+ny)*s*2.4,vz:(c+nz)*s*2.4,size:W*r(.14,.26),sizeEnd:W*r(.4,.62),r:.08,g:.072,b:.064,alpha:1,heat:2.6*Math.min(1.1,m.fire),cool:.075,life:.42,fadeIn:.001,drag:5,ease:5,foot,wide:r(.7,1.4)});
    }
    glow.blast(x+nx*s*.12,Math.max(y,gy)+ny*.3,z+nz*s*.12,s*(fuel?1.15:Math.min(1,.55+m.fire*.45)),cool*(fuel?1.5:1.1),W);

    // Lobes: each a chain of folds along one way, the head largest; the fire goes out of them from the outside in.
    const lobes=throws(fuel?5+Math.floor(R()*2):4+Math.floor(R()*2.4),r,nx,ny,nz,{spread:wall?.75:1,rise:fuel?.5:.35,reach:[.6,1],far:1.35}),dark=1-m.soot;
    const soot=b=>[.05,.045,.04].map((v,i)=>(v*(1-dark*.5)+m.dust[i]*dark*.3)*b),ash=b=>[.17,.165,.158].map((v,i)=>(v*m.soot+m.dust[i]*.75*dark)*b);
    for (const l of lobes) {
      const n=fuel?3:2,go=W*l.k*.8,drag=fuel?3.6:4.6,own=r(.75,1.25),side=r(-1,1)*.12;
      for (let k=0;k<n;k++) {
        const u=(k+r(.2,.8))/n,w=go*u*drag,size=W*(.38+.26*Math.sin(u*2.6))*own*r(.8,1.25),c=soot(r(.85,1.15)),e=ash(r(.85,1.15));
        lump(BURST,{x:cx+r(-.05,.05)*s,y:cy+r(-.02,.06)*s,z:cz+r(-.05,.05)*s,vx:l.x*w+l.z*side*w+r(-.25,.25)*s+vx*.5,vy:l.y*w+r(-.1,.3)*s,vz:l.z*w-l.x*side*w+r(-.25,.25)*s+vz*.5,
          size:size*.3,sizeEnd:size*r(1.15,1.6),r:c[0],g:c[1],b:c[2],r2:e[0],g2:e[1],b2:e[2],alpha:r(.86,1),heat:r(.95,1.75)*Math.min(1.25,m.fire+.15),cool:cool*r(.6,1.1)*(1.2-.35*u),
          life:r(2.6,fuel?6:4.6),drag,lift:r(4,13),fadeIn:.004,ease:7,spin:r(-.5,.5),sway:.15,wind:.1,foot,fold:.5+size/7,weak:k>2});
      }
    }
    // Its heart: large folds that swell for half a second, then roll upward and draw the smoke after them. The middle climbs fastest.
    if (m.fire>.3) for (let k=0,n=Math.round((fuel?7:6)*(shut?.7:1)*clamp(1.6-particles.load,.6,1));k<n;k++) {
      const a=lean+k*2.4+r(-.5,.5),e=Math.sqrt((k+.3)/n),out=W*e*.72,size=W*r(.62,1.05)*(1.1-.3*e),c=soot(r(.7,1.1)),f=ash(r(.8,1.1)),drag=r(2.6,3.4),late=k>2 && R()<.4?r(.05,.3):0;
      lump(BURST,{x:cx+nx*W*.3,y:cy+ny*W*.12,z:cz+nz*W*.3,vx:(Math.cos(a)*out+nx*W*.5)*drag+vx*.4,vy:W*r(.2,.75)*(1.15-e*.6)*drag*(wall?.6:1),vz:(Math.sin(a)*out+nz*W*.5)*drag+vz*.4,size:size*.28,sizeEnd:size*1.55,r:c[0],g:c[1],b:c[2],r2:f[0],g2:f[1],b2:f[2],
        alpha:r(.9,1),heat:(R()<.3?r(.7,1):r(1.35,1.95))*Math.min(1.1,.35+m.fire*.65),cool:cool*r(.85,1.3),life:r(5,9),delay:late,drag,lift:drag*r(3.6,7)*(1.2-e*.55)*(shut?.3:1),fadeIn:.004,ease:9,spin:r(-.35,.35),sway:.2,wind:.12,foot,fold:.5+size/7});
    }
    // Now and then something else goes up a moment later, off to one side.
    if (!wet) for (let j=0,n=fuel?1+Math.floor(R()*2.6):R()<.5?1+Math.floor(R()*1.6):0;j<n;j++) {
      const a=R()*6.283,e=r(.35,.95)*W,late=r(.16,.6),up=r(.5,1.2),g=r(.28,.5)*W,px=x+Math.cos(a)*e+nx*W*.4,pz=z+Math.sin(a)*e+nz*W*.4;
      for (let k=0;k<3;k++) {const c=soot(1),f=ash(1);lump(BURST,{x:px,y:y+r(.05,.3)*W,z:pz,vx:(Math.cos(a)*r(0,1)+r(-.5,.5))*g*3,vy:up*g*r(1.5,4),vz:(Math.sin(a)*r(0,1)+r(-.5,.5))*g*3,size:g*.35,sizeEnd:g*r(1.5,2.3),r:c[0],g:c[1],b:c[2],r2:f[0],g2:f[1],b2:f[2],alpha:1,heat:r(1.4,1.9)*Math.min(1,m.fire+.1),cool:cool*r(.45,.8),life:r(2.5,4.5),delay:late+k*.03,drag:3,lift:r(6,14),fadeIn:.005,ease:7,spin:r(-.5,.5),wind:.1,foot,fold:1.2,weak:true});}
    }
    // The column: each fold with its own height to climb to. The high ones go off with the wind first, so it leans; they part as they thin.
    if (!shut) for (let k=0,n=Math.round((fuel?14:12)*clamp(1.6-particles.load*1.5,.45,1));k<n;k++) {
      const u=(k+r(.1,.9))/n,h=top*(.03+.97*u**1.15),drag=r(.15,.2)*(1.25-.35*u),a=R()*6.283,e=W*r(.05,.4),b=r(.75,1.15),pale=.35+.65*u,c=[0,1,2].map(i=>(m.dust[i]*(.62+.2*pale)*dark+[.045,.043,.041][i]*(1-dark)*1.6)*b),f=[0,1,2].map(i=>(m.dust[i]*.98*dark+(fuel?[.2,.194,.187]:[.4,.395,.39])[i]*(1-dark))*b),size=W*r(1.45,2.1)*(.8+.45*u);
      lump(BURST,{x:cx+Math.cos(a)*e+nx*W*.35,y:Math.max(gy+W*.1,cy)+r(.1,.5)*W,z:cz+Math.sin(a)*e+nz*W*.35,vx:(Math.cos(a)*r(.02,.24)+lx*u*.8)*h*drag+vx*.15,vy:h*drag,vz:(Math.sin(a)*r(.02,.24)+lz*u*.8)*h*drag+vz*.15,size:W*r(.75,1.05),sizeEnd:size,r:c[0],g:c[1],b:c[2],r2:f[0],g2:f[1],b2:f[2],
        alpha:(fuel?r(.86,.98):r(.74,.95))*(wet?.6:1),heat:u>.45 && m.fire>.6?r(.4,.8):0,cool:cool*1.2,life:r(32,50)*(wet?.4:1),delay:.4+(1-u)*r(.2,1.8),drag,fadeIn:.012,ease:4.5,spin:r(-.07,.07),wind:.015+.12*u,sway:.35,foot,fold:1+size/16,weak:k%3>0});
    }

    // Spikes of what was hit: they leave faster than anything else, are stopped by the air at once, hang and come down as curtains.
    const spikes=throws(Math.round((wet?11:wall?7:9)*m.throwing*q*.82)+(fuel?0:1),r,nx,ny,nz,{spread:wall?.8:.62,rise:wall?.1:.7,reach:[.4,1.05],far:1.55});
    if (low || wall) for (const l of spikes) {
      const n=6,go=s*l.k*(fuel?.9:2)*m.throwing*(wall?.72:1),drag=r(3.4,4.6),b=r(.75,1.2),thin=r(.7,1.25);
      for (let k=0;k<n;k++) {
        const u=(k+r(.3,1))/n,w=go*u*drag,fat=(1.25-.85*u)*thin*wide;
        lump(DIRT,{x:cx+l.x*.1*s*u,y:cy+l.y*.1*s*u,z:cz+l.z*.1*s*u,vx:l.x*w+r(-.05,.05)*w,vy:l.y*w,vz:l.z*w+r(-.05,.05)*w,size:s*.07*fat,sizeEnd:s*r(.26,.42)*fat,stretch:.07,wide:1.25+.9*u,r:m.jet[0]*b,g:m.jet[1]*b,b:m.jet[2]*b,r2:m.dust[0]*.8,g2:m.dust[1]*.8,b2:m.dust[2]*.8,
          alpha:.98-.6*u*u,life:(r(1.6,3)-1.5*u)*(wet?.8:1),drag,lift:-r(4,7)-7*u,fadeIn:.006,ease:4,spin:r(-.4,.4),foot,wind:.12,weak:k%2>0});
      }
      if (k0(l) && d<130) lump(SPRAY,{x:cx,y:cy,z:cz,vx:l.x*go*2,vy:l.y*go*2+1,vz:l.z*go*2,size:s*.14,sizeEnd:s*r(.8,1.3),r:m.jet[0]*.7,g:m.jet[1]*.7,b:m.jet[2]*.7,alpha:1,life:r(1.1,1.9),drag:.8,lift:-9.8,fadeIn:.01,ease:1.6,foot,rot:r(0,6.3),weak:true});
    }

    // The body of dust: swells out of the middle, stands, leans with the wind and thins out.
    if (!fuel || low) for (let k=0,n=Math.round((fuel?4:wall?13:11)*q);k<n;k++) {
      const l=spikes[k%spikes.length],a=R()*6.283,skirt=!wall && k%3===0,e=s*(skirt?r(.5,1.15):r(.12,.75)),b=r(.72,1.08),big=r(.45,1.25),dx=skirt?Math.cos(a):l.x*.8+Math.cos(a)*.35,dz=skirt?Math.sin(a):l.z*.8+Math.sin(a)*.35,dy=skirt?r(.02,.12):wall?l.y*.5+r(-.4,.25):l.y*r(.5,1.1);
      lump(DIRT,{x:cx+nx*s*.1,y:Math.max(gy+.2,cy+(wall?r(-.12,.12)*s:0)),z:cz+nz*s*.1,vx:dx*e*3,vy:dy*e*3,vz:dz*e*3,size:s*r(.08,.16),sizeEnd:s*(skirt?.62:.85)*big*wide,
        r:m.jet[0]*.35+m.dust[0]*b*.42,g:m.jet[1]*.35+m.dust[1]*b*.42,b:m.jet[2]*.35+m.dust[2]*b*.42,r2:m.dust[0]*b,g2:m.dust[1]*b,b2:m.dust[2]*b,alpha:wet?.4:r(.6,.95),life:r(7,17)*(wet?.35:1),delay:r(0,.09),drag:3,lift:wall?-r(.1,1.1):skirt?-.3:r(-.5,.35),fadeIn:.012,ease:7,spin:r(-.16,.16),wind:.14,sway:.2,foot,wide:skirt?r(1.2,1.9):r(.8,1.25),rot:skirt?r(-.15,.15):undefined,weak:k>5});
    }

    if (low && !wet) {
      // The ground jumps: dust leaves the road wherever the blow passes, in no pattern, nearest first.
      for (let k=0,n=Math.round((fuel?6:9)*q);k<n;k++) {
        const a=R()*6.283,e=Math.sqrt(R())*s*2.9,px=x+Math.cos(a)*e,pz=z+Math.sin(a)*e,g=world.groundAt(px,pz,gy+1.5),b=r(.85,1.1);
        if (!g || g.surface==='water' || Math.abs(g.y-gy)>2.5) continue;
        const c=matterOf({surface:g.surface},snow()).dust,out=Math.max(0,1-e/(s*3));
        lump(DIRT,{x:px,y:g.y+.12,z:pz,vx:Math.cos(a)*r(.2,1)*s*1.3*out,vy:r(.25,1.1)+out*r(0,2.2),vz:Math.sin(a)*r(.2,1)*s*1.3*out,size:r(.3,.7),sizeEnd:r(1.6,3.4)*(1+out*.5)*wide,r:c[0]*b,g:c[1]*b,b:c[2]*b,alpha:(r(.13,.3)+.2*out)*(1-.5*env.uNight.value),life:r(2.6,7.5),delay:e/340+r(0,.05),drag:2.6,lift:-.12,fadeIn:.05,ease:4,wide:r(1.5,2.6),rot:r(-.12,.12),spin:0,wind:.2,foot:g.y,weak:k>8});
      }
      surge(x,gy,z,s,{nx,nz,wall,q,W});
      // The hole goes on smoking for a while.
      if (d<220) standing.push({x,y:gy+.1,z,t:0,left:r(8,14)*(fuel?.6:1),next:.6,s});
    }

    // What hangs in the air for most of a minute.
    if (!wet) {
      while (hazes.length && hazes[0]<=clock) hazes.shift();
      for (let k=0;k<2 && hazes.length<10;k++) {
        const a=R()*6.283,e=r(.2,1.1)*s,life=r(36,60),c=fuel?[.3,.295,.29]:m.dust;
        hazes.push(clock+life);
        puff({x:x+Math.cos(a)*e+nx*s*.4,y:Math.max(gy+.5,y)+r(.05,.7)*s,z:z+Math.sin(a)*e+nz*s*.4,vx:Math.cos(a)*.25,vy:r(.02,.16),vz:Math.sin(a)*.25,size:s*r(.7,1.1),sizeEnd:s*r(2.4,3.4),r:c[0],g:c[1],b:c[2],alpha:r(.1,.17),life,drag:.05,fadeIn:.07,ease:1.4,spin:r(-.03,.03),wind:.02,sway:.12,foot,weak:true});
      }
      glow.cloud(x+nx*s*.3,gy+.3,z+nz*s*.3,W*1.1,Math.max(1.5,high+W*.8),fuel?22:16,fuel?.55:.4,.5,.26);
    }

    // A few burning crumbs, not a firework.
    for (let k=0,n=Math.round((fuel?16:9)*q);k<n;k++) {
      const l=throws(1,r,nx,ny,nz,{rise:.5})[0],sp=r(6,24)*Math.sqrt(s/6);
      spark({x:cx,y:cy+.2,z:cz,vx:l.x*sp,vy:l.y*sp,vz:l.z*sp,size:r(.03,.06),sizeEnd:.015,r:3,g:1.35,b:.3,r2:1.6,g2:.25,b2:.03,life:r(.4,fuel?2.2:1.3),lift:-9.8,drag:r(.4,1.6),fadeIn:.01,stretch:.16,floor:gy+.03,weak:true});
    }

    // Burning bits on long arcs, each with its thread of smoke.
    if (!wet && !shut) for (let k=0,n=Math.round((fuel?5:4)*r(.6,1.4)*clamp(1.4-particles.load*2,.2,1));k<n && bits.length<16;k++) {
      const l=throws(1,r,nx,ny,nz,{spread:wall?.9:.6,rise:wall?.6:1.1})[0],sp=r(13,25)*Math.sqrt(Math.min(9,s)/5),drag=r(.12,.3),b={x:cx,y:cy+.3,z:cz,vx:l.x*sp+vx*.4,vy:l.y*sp+3,vz:l.z*sp+vz*.4,drag,t:0,burn:r(1.6,3.8),step:0,gap:r(.8,1.2),shade:fuel?r(.06,.14):r(.3,.62),floor:gy};
      bits.push(b);
      spark({x:b.x,y:b.y,z:b.z,vx:b.vx,vy:b.vy,vz:b.vz,size:r(.4,.66),sizeEnd:.15,r:3.6,g:2.4,b:1.1,r2:2.4,g2:.7,b2:.12,life:b.burn,lift:-9.8,drag,fadeIn:.02,stretch:.05,floor:gy+.05});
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
  /** Dust running out low along the ground, further one way than another, with gaps; where it meets a wall it goes up it. */
  function surge(x,gy,z,s,{nx,nz,wall,q,W}) {
    const n=Math.round(10*q),gap=R()*6.283,open=r(.5,1.5);
    for (let k=0;k<n;k++) {
      const a=gap+open/2+(k+r(-.35,.35))/n*(6.283-open),dx=Math.cos(a),dz=Math.sin(a);
      if (wall && dx*nx+dz*nz<.1) continue;
      let far=s*r(2.2,4.5);
      const hit=world.raycast?.(x+nx*.3,gy+1.1,z+nz*.3,dx,0,dz,far,{posts:false,ground:false}),drag=r(1.5,2.1),v=far*drag;
      if (hit) far=Math.max(.5,hit.t-.5);
      const g=world.groundAt(x+dx*far*.8,z+dz*far*.8,gy+2.5);
      if (!g || g.surface==='water' || Math.abs(g.y-gy)>3) continue;
      const c=matterOf({surface:g.surface},snow()).dust,b=r(.95,1.3),night=1-.45*env.uNight.value,big=s*r(.8,1.4);
      lump(DIRT,{x:x+dx*W*.12,y:gy+.35,z:z+dz*W*.12,vx:dx*far*drag,vy:(g.y-gy)*drag+r(.1,.8),vz:dz*far*drag,size:s*.12,sizeEnd:big,r:c[0]*b*.9,g:c[1]*b*.9,b:c[2]*b*.9,r2:c[0]*b,g2:c[1]*b,b2:c[2]*b,alpha:r(.6,.9)*night,life:r(6,13),drag,lift:.05,fadeIn:.02,ease:6,wide:r(1.05,1.6),rot:r(-.1,.1),spin:r(-.04,.04),wind:.1,sway:.15,foot:Math.min(gy,g.y),weak:k%3>0});
      if (hit && hit.t<s*2.6) for (let j=0;j<2;j++) lump(DIRT,{x:x+dx*far+r(-.8,.8)*dz,y:g.y+r(.3,1.2),z:z+dz*far-r(-.8,.8)*dx,vx:-dx*r(.2,.9),vy:r(3,8)*(1.25-hit.t/(s*2.8)),vz:-dz*r(.2,.9),size:.5,sizeEnd:s*r(.4,.75),r:c[0]*b,g:c[1]*b,b:c[2]*b,alpha:r(.35,.6)*night,life:r(4,8),delay:-Math.log(Math.max(.05,1-Math.min(.95,hit.t/(v/drag))))/drag*.8,drag:1.3,lift:-.2,fadeIn:.04,ease:4,wide:r(.8,1.2),wind:.1,foot:g.y,weak:true});
    }
  }
  function trail(dt) {
    for (let i=bits.length-1;i>=0;i--) {
      const b=bits[i],d=Math.exp(-b.drag*dt);
      if ((b.t+=dt)>b.burn || b.y<b.floor) {bits.splice(i,1);continue;}
      b.vx*=d;b.vy=b.vy*d-9.8*dt;b.vz*=d;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;
      const v=Math.hypot(b.vx,b.vy,b.vz);
      if ((b.step+=v*dt)<b.gap) continue;
      b.step=0;b.gap*=1.03;
      const g=b.shade*r(.85,1.1),u=b.t/b.burn;
      puff({x:b.x,y:b.y,z:b.z,vx:b.vx*.16,vy:b.vy*.16,vz:b.vz*.16,size:r(.25,.4),sizeEnd:r(.9,1.7),r:g,g:g*.985,b:g*.96,alpha:r(.4,.6)*(1-u*.7),life:r(1.4,3),drag:.35,lift:.05,fadeIn:.02,ease:3,stretch:1.1,wind:.03,sway:.1,foot:b.floor,heat:.6*(1-u),weak:true});
    }
  }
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
      clock+=dt;trail(dt);
      for (let i=standing.length-1;i>=0;i--) {
        const h=standing[i];
        if ((h.t+=dt)>h.left) {standing.splice(i,1);continue;}
        if ((h.next-=dt)>0) continue;
        const u=h.t/h.left,g=r(.2,.34);
        h.next=r(.18,.42)*(1+u*1.6);
        puff({x:h.x+r(-.14,.14)*h.s,y:h.y,z:h.z+r(-.14,.14)*h.s,vx:r(-.1,.1),vy:r(.5,1.1)*(1-u*.5),vz:r(-.1,.1),size:r(.2,.4),sizeEnd:r(1.3,2.6),r:g,g:g*.98,b:g*.95,alpha:r(.14,.26)*(1-u*.7),life:r(2.6,5),drag:.25,lift:.12,fadeIn:.16,wind:.3,sway:.25,spin:r(-.4,.4),foot:h.y,weak:true});
      }
    },
    clear() {standing.length=hazes.length=bits.length=0;},
  };
}
