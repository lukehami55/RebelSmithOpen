// What the monster does to the town, through the game's own destruction: what stands on its road is worked out before it gets there
// and falls as it arrives, a tower is struck and goes over the way it was struck, trees and poles go down under its feet, the road
// cracks and the windows about it break. Never more falls at once than the picture can carry (FALLING): it waits for them instead.
import {ringGap} from '../../world/destruction.js';
import {approachOf} from './approach.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
/** Half its breadth at the hips, metres: what stands nearer to its road than this it goes through. */
export const BREADTH=8.5;
/** What is low enough to be under its knees it does not step round: its feet and its tail take it along. */
const KNEE=13,WADE=13.5;
const AHEAD=3.4,PREPARING=2,FALLING=3,SMOKING=6,BURNING=3;

/**
 * way: approach.js createWay. eye(): where the player stands, for how many pieces a fall needs. quality 0..1: share of the pieces.
 * hooks: felled(entry,{by}), torn(x,y,z,kind).
 */
export function createWrecking({world,view,destruct,effects,cars,prints,eye,quality=1,hooks={}}) {
  const {build}=destruct,plants=world.plants;
  destruct.wreck.broad=3.5; // a roof or a wall twice that long, left on its edge, stands about the fallen giant like a panel cut out
  let town=[],road=[];
  const coming=new Set(),ruins=[],fallen=[];
  const far=(x,z)=>{const e=eye();return Math.hypot(e.x-x,e.z-z);};

  /** Everything built within reach of the road, once the town stands. landmark: {x,z}; gate: how far before its road it comes from. */
  function survey(way,landmark,{gate=0,reach=115}={}) {
    town=[];coming.clear();fallen.length=0;
    const samples=[];
    for (let s=-gate;s<=way.length;s+=6) {const p=way.at(s),o=Math.min(0,s);samples.push({s,x:p.x+p.dx*o,z:p.z+p.dz*o});}
    for (const tile of world.tiles.values()) for (const s of tile.meta?.buildings?.structures ?? []) {
      const [x0,,z0,x1,,z1]=s.box,x=(x0+x1)/2,z=(z0+z1)/2,r=Math.hypot(x1-x0,z1-z0)/2,area=s.area ?? Math.max(12,(x1-x0)*(z1-z0)*.7);
      const at=approachOf(samples,s.ring,r,x,z),mark=ringGap(s.ring,landmark.x,landmark.z);
      if (at.gap>reach && mark>90) continue;
      const c=tile.colliders.find(q=>q.id===s.id && (q.kind ?? 'building')==='building') ?? tile.colliders.find(q=>q.id===s.id);
      if (!c || c.gone) continue;
      const floors=s.floors ?? Math.max(1,Math.round(s.height/3.3));
      town.push({id:s.id,s,tile,c,x,z,r,ring:s.ring,base:s.base,height:s.height,area,value:area*floors,near:at.gap,station:at.s,mark,part:0});
    }
    onRoad();
    return town;
  }
  const onRoad=()=>{road=town.filter(e=>e.near<(e.height<KNEE?WADE:BREADTH) && e.mark>2).sort((a,b)=>a.station-b.station);};
  const gone=e=>Boolean(e.c.gone);

  /** Has a building worked out, and stands it until release(). push: how it is struck. */
  function prepare(e,{dx,dz,x=e.x-dx*e.r,y=e.base+Math.min(e.height*.6,24),z=e.z-dz*e.r,speed=14,r=BREADTH+1,h=30,lean=.75,by='foot'}) {
    if (e.fall || gone(e)) return e.fall ?? null;
    const b=build.buildingOf(e.c);
    if (!b) return null;
    const near=far(e.x,e.z),fall=e.fall={e,ready:false,go:false,at:performance.now(),by,release() {this.go=true;}};
    coming.add(fall);
    build.collapse(b,x,y,z,'car',{x,y,z,dx,dz,speed,r,h,lean,far:near,detail:clamp(130/near,.45,.95)*quality,
      hold() {
        fall.ready=true;
        // However ready, only so many come down in the same breath.
        return !fall.go || destruct.wreck.moving>=FALLING+2;
      }});
    return fall;
  }
  const preparing=()=>{let n=0;for (const f of coming) if (!f.ready) n++;return n;};

  /** The road ahead at station s, at this speed. Returns how freely it may walk, 0..1: a house that is not ready yet holds it up. */
  function advance(s,speed,at) {
    let free=1;
    const lead=14+speed*AHEAD;
    while (road.length && (gone(road[0]) || road[0].station<s-30)) road.shift();
    for (const e of road) {
      const left=e.station-s;
      if (left>lead) break;
      if (gone(e)) continue;
      if (!e.fall && preparing()<PREPARING) prepare(e,{dx:at.dx,dz:at.dz,speed:Math.max(10,speed*1.7),x:at.x-at.dx*8,z:at.z-at.dz*8,y:e.base+3});
      if (left<(e.height>18?9:6.5)) {
        e.fall?.release();
        if (!gone(e) && left<4) free=Math.min(free,e.fall?.ready || !e.fall?.ready && performance.now()-(e.fall?.at ?? performance.now())<4500?.12:.6);
      }
    }
    return free;
  }
  /** Trees, poles, fences and bushes about a point give way along (dx,dz). */
  function trample(x,z,r,dx,dz,speed=16) {
    let trees=0;
    const loose=[];
    for (const c of view.colliders(x,z,r)) {
      if (c.gone) continue;
      const kind=c.kind ?? 'building';
      if (kind==='tree' || kind==='saguaro') {
        if (trees++>5) continue;
        const ox=c.x-x,oz=c.z-z,side=ox*-dz+oz*dx<0?-1:1,ux=dx*.8-dz*side*.6,uz=dz*.8+dx*side*.6;
        destruct.damage({weapon:'car',collider:c,x:c.x,y:c.y0+2,z:c.z,nx:-ux,nz:-uz,dx:ux,dz:uz,speed:60,mass:1e9});
        const t=destruct.trees.at(c.x,c.z);
        if (t) t.rate=Math.max(t.rate,.9+.5*Math.random());
      } else if (!/^(building|tank|roof|wall|pier|abutment|rock|span|rubble|car|poolwall)$/.test(kind)) destruct.damage({weapon:'car',collider:c,x,y:c.y0+1,z,nx:-dx,nz:-dz,dx,dz,speed,mass:1e9,push:{far:120,detail:.5}});
    }
    for (const n of destruct.pieces.instances(x,z,r)) if (loose.length<14 && n.kind!=='wire' && n.h>.2) loose.push(destruct.pieces.dress(n,null));
    const breaks=loose.filter(n=>n.rule.act!=='none');
    if (breaks.length) destruct.shatter(breaks,{dx,dz,speed:12,weapon:'car',quiet:breaks.length>6});
    let bushes=0;
    for (const s of plants?.shrubs?.(x,z,r*.8) ?? []) if (bushes++<10 && plants.takeShrub(s.x,s.z,.08)) effects.leaves(s.x,s.y+s.height*.5,s.z,.4,s.tint,.5);
  }
  /** The bridge it walks or falls through: one stretch at a time, as long as any stands within reach. */
  function bridge(x,z,reach,dx,dz,r=13) {return destruct.breach(x,z,reach,r,{dx,dz});}
  /** A foot comes down. */
  function footfall({x,y,z,force=1},{dx,dz}) {
    const g=view.groundAt(x,z,y+3),gy=g?.y ?? y,wet=view.waterAt(x,z),deep=wet && wet.y>gy+.3,hard=/road|asphalt|concrete|pav|walk|lot|bridge/.test(`${g?.surface ?? ''}${g?.finish ?? ''}`);
    cars.step(x,z,force);
    trample(x,z,7.5,dx,dz);
    if (deep) {for (let k=0;k<5;k++) effects.splash(x+Math.cos(k*1.26)*5,wet.y,z+Math.sin(k*1.26)*5,9*force);
      for (let k=0;k<22*quality;k++) {const a=Math.random()*6.283,v=5+8*Math.random();effects.smoke({x:x+Math.cos(a)*4,y:wet.y+.5,z:z+Math.sin(a)*4,vx:Math.cos(a)*v,vy:5+9*Math.random(),vz:Math.sin(a)*v,size:1.2,sizeEnd:4.5+3*Math.random(),r:.8,g:.84,b:.87,alpha:.42,life:1.3+Math.random(),drag:.9,lift:-6,spin:Math.random()-.5,wind:.3,fadeIn:.04});}
      return;
    }
    // The sole's own print, cracks running out from it, and the ring of dust it drives out.
    prints.add(x,z,Math.atan2(dx,dz),force,hard);
    const c=hard?[.46,.45,.43]:[.36,.31,.22],ring=Math.round(20*quality);
    for (let k=0;k<ring;k++) {
      const a=k/ring*6.283+Math.random()*.2,v=9+7*Math.random();
      effects.particles.smoke({x:x+Math.cos(a)*4.5,y:gy+.7,z:z+Math.sin(a)*4.5,vx:Math.cos(a)*v*force,vy:.6+1.4*Math.random(),vz:Math.sin(a)*v*force,size:1.6,sizeEnd:6+3*Math.random(),r:c[0],g:c[1],b:c[2],alpha:.34,life:2+1.4*Math.random(),drag:1.9,spin:Math.random()-.5,wind:.3,fadeIn:.05});
    }
    for (let k=0;k<10*quality;k++) {const a=Math.random()*6.283,d=4+Math.random()*2.5;effects.debris.piece(Math.random()<.5?'slab':'chunk',{x:x+Math.cos(a)*d,y:gy+.3,z:z+Math.sin(a)*d,vx:Math.cos(a)*(2+5*Math.random()),vy:3+6*Math.random(),vz:Math.sin(a)*(2+5*Math.random()),size:hard?[.5+.7*Math.random(),.16,.4+.6*Math.random()]:[.3,.2,.3],color:hard?[.12,.12,.125]:[.16,.12,.08],life:26},Math.random);}
    shake(x,z,34*force,2);
  }
  /** Windows of the nearest few buildings go. */
  function shake(x,z,reach,most=3) {
    let n=0;
    for (const e of town) {
      if (n>=most || gone(e) || e.fall?.ready || Math.hypot(e.x-x,e.z-z)-e.r>reach) continue;
      const b=build.buildingOf(e.c);
      if (b) {build.windows(b,x+clamp(e.x-x,-e.r,e.r),e.base+2+Math.random()*Math.min(e.height,22),z+clamp(e.z-z,-e.r,e.r),9+reach*.12);n++;}
    }
  }
  /** What it may tear at from here: the tallest within reach beside it that can still fall. */
  function beside(at,reach,least=3.2) {
    let best=null,most=0;
    for (const e of town) {
      if (gone(e) || e.fall || e.height<least || e.mark<6) continue;
      const gap=ringGap(e.ring,at.x,at.z),dx=e.x-at.x,dz=e.z-at.z,ahead=(dx*at.dx+dz*at.dz)/(Math.hypot(dx,dz) || 1);
      if (gap>reach || gap<1 || ahead<-.35) continue;
      const k=Math.min(e.height,70)+Math.min(30,Math.sqrt(e.area))-gap*.4-(e.area>2600?40:0);
      if (k>most) {most=k;best=e;}
    }
    return best;
  }
  /** The most there is to bring down about it, as the player sees it, when nothing is within its arms: for its breath. */
  function grand(at,eye,{near=30,most=185,wide=1}={}) {
    const b=Math.atan2(eye.x-at.x,eye.z-at.z);
    let best=null,worth=0;
    for (const e of town) {
      if (gone(e) || e.fall || e.height<4 || e.mark<30) continue;
      const d=Math.hypot(e.x-at.x,e.z-at.z)-e.r,off=Math.atan2(e.x-at.x,e.z-at.z)-b,turn=Math.abs(Math.atan2(Math.sin(off),Math.cos(off)));
      if (d<near || d>most || turn>wide || Math.hypot(e.x-eye.x,e.z-eye.z)-e.r<18) continue;
      const k=Math.min(60,e.height)+Math.min(40,Math.sqrt(e.area))-d*.08-(e.area>3200?45:0);
      if (k>worth) {worth=k;best=e;}
    }
    return best;
  }
  /** A bridge on its road between it and the player, near enough for its breath, as something to bring down. road(d): d metres on. */
  function span(road) {
    for (let d=76;d>=34;d-=6) {
      const p=road(d),g=view.groundAt(p.x,p.z),under=view.groundAt(p.x,p.z,(g?.y ?? 0)-2)?.y ?? -Infinity;
      if (g && g.y-Math.max(under,view.waterAt(p.x,p.z)?.y ?? -Infinity)>3.5 && view.colliders(p.x,p.z,7).some(c=>c.kind==='deck' && !c.id && !c.gone)) return {deck:true,x:p.x,z:p.z,dx:p.dx,dz:p.dz,base:g.y-1,height:2,r:8};
    }
    return null;
  }
  /** What its arms, legs, tail and head pass through gives way there: a piece out of a tower, and at last all of a lesser house. */
  let brush=0;
  function limbs(volumes,at,dt) {
    if ((brush-=dt)>0) return;
    brush=.09;
    const close=town.filter(e=>!gone(e) && Math.hypot(e.x-at.x,e.z-at.z)<e.r+62);
    if (!close.length) return;
    const now=performance.now();
    let blows=0;
    for (const c of volumes) for (const k of [0,.5,1]) {
      const x=c.ax+(c.bx-c.ax)*k,y=c.ay+(c.by-c.ay)*k,z=c.az+(c.bz-c.az)*k;
      for (const e of close) {
        if (y-c.r>e.base+e.height || now<(e.next ?? 0) || Math.hypot(e.x-x,e.z-z)>e.r+c.r || ringGap(e.ring,x,z)>c.r*.45) continue;
        if (e.fall) {if (e.fall.ready) e.fall.release();continue;}
        e.next=now+420;e.brushed=(e.brushed ?? 0)+1;
        const l=Math.hypot(x-at.x,z-at.z) || 1,dx=(x-at.x)/l,dz=(z-at.z)/l;
        if (e.brushed>(e.height<14?1:5) && e.area<2600 && e.height<75 && preparing()<PREPARING) {prepare(e,{dx,dz,x,z,y:Math.max(e.base+3,Math.min(y,e.base+e.height*.7)),speed:10,r:8,h:14,by:'limb'})?.release();continue;}
        const b=build.buildingOf(e.c);
        if (!b || e.brushed>9) continue;
        const h=clamp(y,e.base+1.5,e.base+e.height-.6);
        build.hurt(b,b.full*.05,{x,y:h,z,nx:-dx,nz:-dz,weapon:'car',size:Math.min(3.6,c.r*.8),reach:7,direct:true,power:300,radius:6,push:{dx,dz,speed:9,far:far(x,z),detail:.45}});
        effects.masonry(x-dx*c.r*.5,h,z-dz*c.r*.5,-dx,.3,-dz,2.6,b.material,null,9);
        if (++blows>1) return;
      }
    }
  }
  /** Struck by a claw or a tail: what is ready falls; what is too large to fall loses the part that was struck. */
  function struck({x,y,z,r,dx,dz}) {
    trample(x,z,Math.min(6,r),dx,dz,20);
    for (const e of town) {
      if (gone(e) || Math.hypot(e.x-x,e.z-z)>e.r+r || y>e.base+e.height+r || ringGap(e.ring,x,z)>r) continue;
      if (e.fall) {e.fall.release();continue;}
      const b=build.buildingOf(e.c);
      if (!b || e.part>3) continue;
      e.part++;
      build.hurt(b,b.full*.16,{x,y:clamp(y,e.base+2,e.base+e.height-1),z,nx:-dx,nz:-dz,weapon:'car',size:3.4,reach:9,direct:true,power:420,radius:8,push:{dx,dz,speed:12,far:far(x,z),detail:.5}});
      effects.masonry(x,y,z,-dx,.3,-dz,3.5,b.material,null,14);
    }
  }
  /** It comes down beside a house that stands: the wall gives way where an arm, its head or its tail goes into it. */
  function graze(volumes,at,most=7) {
    const close=town.filter(e=>!gone(e) && !e.fall && Math.hypot(e.x-at.x,e.z-at.z)<e.r+75);
    for (const e of close) {
      const b=build.buildingOf(e.c),hits=[];
      if (!b) continue;
      for (const c of volumes) for (const k of [0,.5,1]) {
        const x=c.ax+(c.bx-c.ax)*k,y=c.ay+(c.by-c.ay)*k,z=c.az+(c.bz-c.az)*k;
        if (most<1 || hits.length>3 || y-c.r*.6>e.base+e.height || ringGap(e.ring,x,z)>c.r*.7 || hits.some(h=>Math.hypot(h.x-x,h.y-y,h.z-z)<8)) continue;
        const l=Math.hypot(x-at.x,z-at.z) || 1,dx=(x-at.x)/l,dz=(z-at.z)/l,h=clamp(y,e.base+2,e.base+e.height-1);
        hits.push({x,y,z});most--;
        build.hurt(b,b.full*.1,{x,y:h,z,nx:-dx,nz:-dz,weapon:'car',size:clamp(c.r,3,5),reach:10,direct:true,power:460,radius:9,push:{dx,dz,speed:12,far:far(x,z),detail:.5}});
        effects.masonry(x,h,z,-dx,.4,-dz,3.6,b.material,null,14);
      }
    }
  }
  // A great panel knocked over on its foot and held up by a wall reads as a wall cut out and left standing (by the fallen giant
  // most of all): once it has come to rest so, it breaks up in its own dust.
  let propped=0;
  function crumble(dt) {
    if ((propped-=dt)>0) return;
    propped=.4;
    for (const o of [...destruct.bodies.list]) {
      if (o.mode!=='hinge' || !o.rest || o.angle>1.25 || Math.max(o.half.x,o.half.y,o.half.z)<3.5) continue;
      const {x,y,z}=o.p;
      effects.masonry(x,y,z,o.dx,.5,o.dz,Math.min(5,o.height*.5),'concrete',null,Math.round(18*quality));
      for (let k=0;k<6*quality;k++) {const a=Math.random()*6.283,v=2+3*Math.random();effects.debris.piece('slab',{x:x+Math.cos(a)*2,y,z:z+Math.sin(a)*2,vx:Math.cos(a)*v,vy:2+4*Math.random(),vz:Math.sin(a)*v,size:[.6+.8*Math.random(),.18,.5+.6*Math.random()],color:[.34,.33,.32],life:20},Math.random);}
      destruct.bodies.remove(o);
    }
  }
  function update(dt=0) {
    smoulder(dt);crumble(dt);
    for (const f of coming) {
      if (gone(f.e)) {coming.delete(f);smoke({x:f.e.x,y:f.e.base+1,z:f.e.z,r:f.e.r*.55,size:clamp(Math.sqrt(f.e.area)*.16,1.2,4.5),left:46});if (f.e.height>7 && Math.random()<.5) destruct.ignite(f.e.x,f.e.base+1.5,f.e.z,{heat:2.2,reach:4,force:true});fallen.push(f.e);hooks.felled?.(f.e,f);}
      else if (!f.go && f.ready && performance.now()-f.at>20000) f.release(); // never stands half taken apart
    }
  }
  let count=0;
  function smoke(q) {ruins.push({...q,key:count++,clock:0,burn:q.burn ?? (Math.random()<.4?24:0)});if (ruins.length>SMOKING) ruins.shift();}
  /** Where its breath has been: it burns a good while. */
  function scorch(x,y,z) {if (!ruins.some(q=>q.burn>0 && Math.hypot(q.x-x,q.z-z)<9)) smoke({x,y,z,r:4,size:3.4,left:34,burn:28});}
  /** The fires about a place die down: nothing hides what is to be read there. */
  function damp(x,z,r) {for (const q of ruins) if (Math.hypot(q.x-x,q.z-z)<r) q.burn=Math.min(q.burn,2.5);}
  /** What it has brought down goes on smoking behind it: its road can be read off the sky. */
  function smoulder(dt) {
    let burning=0;
    for (let i=ruins.length-1;i>=0;i--) {
      const q=ruins[i];
      q.left-=dt;q.clock-=dt;q.burn-=dt;
      if (q.burn>0 && dt && burning++<BURNING) effects.blaze('ruin '+q.key,{x:q.x,y:q.y,z:q.z,length:q.size*3.4,width:q.size*2.4,height:q.size*.5,k:Math.min(1,q.burn/8),tall:1.3},dt);
      if (q.left<0 || q.clock>0 || effects.particles.load>.5) continue; // what falls now comes before what fell
      q.clock=.22/Math.max(.35,quality);
      const R=Math.random,a=R()*6.283,d=Math.sqrt(R())*q.r,k=Math.min(1,q.left/14),v=.2+.1*R();
      effects.smoke({x:q.x+Math.cos(a)*d,y:q.y+R()*2,z:q.z+Math.sin(a)*d,vx:R()-.5,vy:3.5+3*R(),vz:R()-.5,size:q.size,sizeEnd:q.size*(4+2*R()),r:v,g:v*.97,b:v*.93,r2:.45,g2:.44,b2:.43,alpha:.3*k,life:6+3*R(),drag:.25,lift:.5,spin:(R()-.5)*.4,wind:.8,fadeIn:.12});
    }
    while (ruins[0]?.left<0) ruins.shift();
  }
  return {
    survey,prepare,advance,trample,limbs,grand,span,bridge,scorch,damp,footfall,shake,beside,struck,graze,update,gone,
    /** Buildings that stand about a place, nearest first. */
    about(x,z,r) {return town.filter(e=>!gone(e) && ringGap(e.ring,x,z)<r).sort((a,b)=>ringGap(a.ring,x,z)-ringGap(b.ring,x,z));},
    get town() {return town;},
    /** How many have come down since the town was last whole. */
    get felled() {return fallen.length;},get falling() {return destruct.wreck.moving;},get waiting() {return coming.size;},
    /** What is after: the building at the pin, or the nearest to it. */
    landmark:()=>town.filter(e=>e.mark<26).sort((a,b)=>a.mark-b.mark || b.height-a.height)[0] ?? null,
    /** After the town was given back, whole or as it was a moment ago. */
    restore() {for (const e of town) if (!gone(e)) {e.fall=null;e.part=e.brushed=0;}coming.clear();ruins.length=fallen.length=0;onRoad();},
  };
}
