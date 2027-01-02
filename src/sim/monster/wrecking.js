// What the monster does to the town, through the game's own destruction: a house on its road is worked out before it gets there and
// falls as it arrives; of anything larger, or beside the road, its body breaks out what it goes into, there and nowhere else, and what
// that carried comes down after it (limbs); trees and poles go down under its feet, the road cracks and the windows about it break. Never more falls at once than the picture can carry (FALLING): it waits for them instead.
import {ringGap} from '../../world/destruction.js';
import {approachOf} from './approach.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
/** Half its breadth at the hips, metres: what stands nearer to its road than this it goes through. */
export const BREADTH=8.5;
/** What is low enough to be under its knees it does not step round: its feet and its tail take it along. */
const KNEE=13,WADE=13.5;
/** More than this it does not bring down by walking on it: it breaks its way through. Square metres, metres. */
const HOUSE=1100,TALL=34;
/** Seconds ahead of a limb that what it is going into is broken; how much larger than itself the way it breaks is; seconds between looks. */
const LEAD=.34,ROOMY=.7,LOOK=.066,LIMB=/^(arm|tail|wing)/;
const AHEAD=3.4,PREPARING=2,FALLING=3,SMOKING=6,BURNING=3;

/** What it costs that it falls on this: nothing costs as much as what is to be protected. */
export const worthOf=e=>e.value+(e.kept?1e8:0);

/** All that stands within the walls of what is to be protected, the greatest first; with no walls known, what is at the pin or nearest. */
export function protectedOf(town,{x,z,rings=null}) {
  const inside=e=>rings?.some(r=>ringGap(r,e.x,e.z)===0 || ringGap(e.ring,x,z)===0),great=e=>(e.mark===0?1e9:0)+e.area*e.height;
  const all=rings?town.filter(inside).sort((a,b)=>great(b)-great(a)):[];
  if (all.length) return all;
  const near=town.filter(e=>e.mark<26).sort((a,b)=>a.mark-b.mark || b.height-a.height)[0];
  return near?[near]:[];
}

/**
 * way: approach.js createWay. eye(): where the player stands, for how many pieces a fall needs. quality 0..1: share of the pieces.
 * hooks: felled(entry,{by}), torn(x,y,z,kind).
 */
export function createWrecking({world,view,destruct,effects,cars,prints,eye,quality=1,hooks={}}) {
  const {build}=destruct,plants=world.plants;
  destruct.wreck.broad=3.5; // a roof or a wall twice that long, left on its edge, stands about the fallen giant like a panel cut out
  let town=[],road=[],kept=[],safe=true;
  build.spare=b=>safe && kept.some(e=>e.id===b.id);
  const coming=new Set(),torn=new Set(),ruins=[],fallen=[];
  const far=(x,z)=>{const e=eye();return Math.hypot(e.x-x,e.z-z);};

  /** Everything built within reach of the road, once the town stands. landmark: {x,z,rings} a place inside the building that is to be
   *  protected, and its footprint where it is known; gate: how far before its road it comes from. */
  function survey(way,landmark,{gate=0,reach=115}={}) {
    town=[];coming.clear();torn.clear();fallen.length=0;
    const samples=[];
    for (let s=-gate;s<=way.length;s+=6) {const p=way.at(s),o=Math.min(0,s);samples.push({s,x:p.x+p.dx*o,z:p.z+p.dz*o});}
    for (const tile of world.tiles.values()) for (const s of tile.meta?.buildings?.structures ?? []) {
      const [x0,,z0,x1,,z1]=s.box,x=(x0+x1)/2,z=(z0+z1)/2,r=Math.hypot(x1-x0,z1-z0)/2,area=s.area ?? Math.max(12,(x1-x0)*(z1-z0)*.7);
      const at=approachOf(samples,s.ring,r,x,z),mark=ringGap(s.ring,landmark.x,landmark.z);
      if (at.gap>reach && mark>90) continue;
      const c=tile.colliders.find(q=>q.id===s.id && (q.kind ?? 'building')==='building') ?? tile.colliders.find(q=>q.id===s.id);
      if (!c || c.gone) continue;
      // A tower over its lower storeys may be named by those alone.
      const tall=Math.max(s.height,...tile.colliders.filter(q=>q.id===s.id && !q.steeple && (q.kind ?? 'building')==='building' && q.ring).map(q=>q.y1-s.base)),height=tall>s.height+6?tall:s.height;
      const floors=s.floors ?? Math.max(1,Math.round(height/3.3));
      town.push({id:s.id,s,tile,c,c0:c,x,z,r,ring:s.ring,base:s.base,height,area,value:area*floors,near:at.gap,station:at.s,mark});
    }
    kept=protectedOf(town,landmark);safe=true;
    for (const e of kept) e.kept=true;
    onRoad();
    return town;
  }
  /** Too much for it to come down at a step. */
  const great=e=>e.area>HOUSE || e.height>TALL;
  const onRoad=()=>{road=town.filter(e=>!great(e) && e.near<(e.height<KNEE?WADE:BREADTH) && e.mark>2 && !e.kept).sort((a,b)=>a.station-b.station);};
  /** A house of several parts stands while any of them does (one may have been torn off by a fall beside it): it is known by the
   *  first that still stands, so that it can still be brought down and a head does not come to lie in what is left of it. */
  const gone=e=>{
    if (!e.c.gone) return false;
    if (e.dead) return true;
    const c=e.tile.colliders.find(q=>q.id===e.id && !q.gone && (q.kind ?? 'building')==='building');
    if (c) {e.c=c;return false;}
    return e.dead=true;
  };

  /** Has a building worked out, and stands it until release(). push: how it is struck; urgent: once released it does not wait its turn, nor burns; dust: see fall.js. */
  function prepare(e,{dx,dz,x=e.x-dx*e.r,y=e.base+Math.min(e.height*.6,24),z=e.z-dz*e.r,speed=14,r=BREADTH+1,h=30,lean=.75,by='foot',urgent=false,dust=e.height>70?Math.max(.1,70/e.height):undefined}) { // the dust of a tall one stays low: spread over all its height it hangs in the sky in little balls
    if (e.fall || gone(e)) return e.fall ?? null;
    if (e.kept && safe) return null;
    const b=build.buildingOf(e.c);
    if (!b) return null;
    const near=far(e.x,e.z),fall=e.fall={e,ready:false,go:false,at:performance.now(),by,urgent,now:false,release() {this.go=true;},
      /** Something is up against it: it comes first, however much else is falling. */
      press() {this.go=true;if (!this.now) {this.now=true;if (!this.ready) destruct.hurry(b);}}};
    coming.add(fall);
    build.collapse(b,x,y,z,'car',{x,y,z,dx,dz,speed,r,h,lean,dust,far:near,detail:clamp(130/near,.45,.95)*quality,
      hold() {
        fall.ready=true;
        // However ready, only so many come down in the same breath.
        return !fall.go || !urgent && !fall.now && destruct.wreck.moving>=FALLING+2;
      }});
    return fall;
  }
  const preparing=()=>{let n=0;for (const f of coming) if (!f.ready) n++;return n;};

  /** The road ahead at station s, at this speed. Returns how freely it may walk, 0..1: a house that is not ready yet holds it up. */
  function advance(s,speed,at) {
    // What it is up against is not out of its way yet: it leans into it until it is.
    let free=held?.08:1;
    const lead=14+speed*AHEAD;
    while (road.length && (gone(road[0]) || road[0].station<s-30)) road.shift();
    for (const e of road) {
      const left=e.station-s;
      if (left>lead) break;
      if (gone(e)) continue;
      if (!e.fall && preparing()<PREPARING) prepare(e,{dx:at.dx,dz:at.dz,speed:Math.max(10,speed*1.7),x:at.x-at.dx*8,z:at.z-at.dz*8,y:e.base+3});
      if (left<(e.height>18?9:6.5)) {
        if (left<4) e.fall?.press();else e.fall?.release();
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
      } else if (!/^(building|tank|roof|wall|pier|abutment|rock|span|rubble|car|poolwall)$/.test(kind)) destruct.damage({weapon:'car',collider:c,x,y:c.y0+1,z,nx:-dx,nz:-dz,dx,dz,speed,mass:1e9,unhurried:true,push:{far:120,detail:.5}});
    }
    for (const n of destruct.pieces.instances(x,z,r)) if (loose.length<14 && n.kind!=='wire' && n.h>.2) loose.push(destruct.pieces.dress(n,null));
    const breaks=loose.filter(n=>n.rule.act!=='none');
    if (breaks.length) destruct.shatter(breaks,{dx,dz,speed:12,weapon:'car',quiet:breaks.length>6,unhurried:true});
    let bushes=0;
    for (const s of plants?.shrubs?.(x,z,r*.8) ?? []) if (bushes++<10 && plants.takeShrub(s.x,s.z,.08)) effects.leaves(s.x,s.y+s.height*.5,s.z,.4,s.tint,.5);
  }
  /** The bridge it walks or falls through: one stretch at a time, as long as any stands within reach. */
  function bridge(x,z,reach,dx,dz,r=13) {const d=destruct.breach(x,z,reach,r,{dx,dz});if (d) spans.push({x,z,r});return d;}
  /** Where a bridge has been broken since the town was last given back. */
  const spans=[];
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
      if (gone(e) || e.fall || e.height<least || e.mark<6 || e.kept) continue;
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
      if (gone(e) || e.fall || e.height<4 || e.mark<30 || e.kept) continue;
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
  /** Which bodies of houses a capsule goes into: every collider of a building it reaches, {id -> collider}. */
  const boxOf=c=>c.reachBox ??= c.ring?c.ring.reduce((o,[x,z])=>[Math.min(o[0],x),Math.min(o[1],z),Math.max(o[2],x),Math.max(o[3],z)],[Infinity,Infinity,-Infinity,-Infinity]):[c.x-c.r,c.z-c.r,c.x+c.r,c.z+c.r];
  const solid=c=>!c.gone && (c.ring?.length>2 || c.type==='cylinder' && c.r>1.5) && /^(building|tank)$/.test(c.kind ?? 'building');
  function meets(c,q) {
    const r=q.r*.92,[x0,z0,x1,z1]=boxOf(c);
    if (Math.min(q.ay,q.by)-r>c.y1 || Math.max(q.ay,q.by)+r<c.y0 || Math.min(q.ax,q.bx)-r>x1 || Math.max(q.ax,q.bx)+r<x0 || Math.min(q.az,q.bz)-r>z1 || Math.max(q.az,q.bz)+r<z0) return false;
    const n=Math.max(1,Math.ceil(Math.hypot(q.bx-q.ax,q.by-q.ay,q.bz-q.az)/4));
    for (let s=0;s<=n;s++) {
      const k=s/n,x=q.ax+(q.bx-q.ax)*k,y=q.ay+(q.by-q.ay)*k,z=q.az+(q.bz-q.az)*k,up=Math.max(0,c.y0-y,y-c.y1);
      if (up<r && (c.ring?ringGap(c.ring,x,z):Math.max(0,Math.hypot(x-c.x,z-c.z)-c.r))<Math.sqrt(r*r-up*up)) return true;
    }
    return false;
  }
  /**
   * Nothing of it goes through what stands: what an arm, a leg, its trunk, its head or its tail is about to go into is broken out a moment
   * before it is there, the shape of that limb and the way it moves, and what stood on it comes down. still: it lies there and does not move.
   */
  let brush=0,held=false,seen=[],last=null,beat=0,wait=.4; // wait: how long it takes of late until a wall that was struck gives way, seconds
  const asked=new Map(),moved=(q,x,z)=>({ax:q.ax+x,ay:q.ay,az:q.az+z,bx:q.bx+x,by:q.by,bz:q.bz+z,r:q.r*1.04+ROOMY});
  const swept=(q,p,k)=>{const f=(a,b)=>{const d=(a-b)*k;return clamp(d,-11,11);};return {ax:q.ax+f(q.ax,p.ax),ay:q.ay+f(q.ay,p.ay),az:q.az+f(q.az,p.az),bx:q.bx+f(q.bx,p.bx),by:q.by+f(q.by,p.by),bz:q.bz+f(q.bz,p.bz),r:q.r*1.04+ROOMY};};
  function limbs(volumes,at,dt,{still=false,dust=1}={}) {
    beat+=dt;
    if (!still && (brush-=dt)>0) return;
    const past=seen,over=LOOK-brush;
    brush=LOOK;held=false;
    // Where each part is, and where it will be. A part that jumped (it was set down elsewhere) has no way of its own yet.
    seen=volumes.map(q=>({ax:q.ax,ay:q.ay,az:q.az,bx:q.bx,by:q.by,bz:q.bz}));
    for (const [b,t] of asked) if (!(b.coming>0)) {asked.delete(b);wait+=(clamp(beat-t,.05,3)-wait)*.3;}
    const same=!still && past.length===volumes.length && Math.hypot(past[0].ax-volumes[0].ax,past[0].az-volumes[0].az)<9;
    // Its trunk and its legs go where it walks: that far ahead as the walls take to give way.
    const ahead=clamp(wait*1.25+.15,LEAD,1.5),go=same && last?[at.x-last[0],at.z-last[1]].map(v=>clamp(v/Math.max(.03,over)*ahead,-12,12)):null,on=go && Math.hypot(...go)>.4;
    last=[at.x,at.z];
    // All of it, from its horns to the tip of its tail, wherever its feet are.
    let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
    for (const q of volumes) {x0=Math.min(x0,q.ax,q.bx);x1=Math.max(x1,q.ax,q.bx);z0=Math.min(z0,q.az,q.bz);z1=Math.max(z1,q.az,q.bz);}
    const near=view.colliders((x0+x1)/2,(z0+z1)/2,Math.hypot(x1-x0,z1-z0)/2+14).filter(c=>solid(c) && c.id!==undefined),by=new Map();
    if (!near.length) return;
    volumes.forEach((q,i)=>{
      const now=swept(q,q,0),lead=same?LEAD/Math.max(.03,over):0,mid=lead?swept(q,past[i],lead*.5):null,soon=lead?swept(q,past[i],lead):null,way=on && !LIMB.test(q.part)?[.5,1].map(k=>moved(q,go[0]*k,go[1]*k)):[];
      for (const c of near) {
        const here=meets(c,now);
        if (!here && !(soon && (meets(c,mid) || meets(c,soon))) && !way.some(v=>meets(c,v))) continue;
        let m=by.get(c.id);
        if (!m) by.set(c.id,m={c,list:[],here:false,touch:false,vx:0,vz:0,h:null});
        if (m.list.includes(now)) continue;
        m.list.push(now);if (soon) m.list.push(mid,soon);
        m.list.push(...way);
        if (here && q.r>3) m.here=true;
        m.touch||=here;
        if (soon) {m.vx+=(soon.bx-q.bx+soon.ax-q.ax)*q.r;m.vz+=(soon.bz-q.bz+soon.az-q.az)*q.r;}
        m.h??=q;
      }
    });
    let blows=0;
    for (const [id,m] of by) {
      const e=known().get(id);
      if (e && e.kept && safe) continue;
      if (e?.fall) {if (m.touch) e.fall.press();else if (e.fall.ready) e.fall.release();if (m.here) held=true;continue;}
      const b=build.buildingOf(m.c);
      if (!b || b.gone) continue;
      // One piece of it at a time is worked out; what it is up against meanwhile holds it.
      if (b.coming>0) {if (m.here) held=true;continue;}
      if (blows>(still?5:2)) {held||=m.here;continue;}
      const q=m.h,x=(q.ax+q.bx)/2,z=(q.az+q.bz)/2;
      let l=Math.hypot(m.vx,m.vz),dx=m.vx/l,dz=m.vz/l;
      const pace=l/Math.max(1,m.list.length/3)/q.r/2/LEAD;
      if (!(l>1)) {l=Math.hypot(x-at.x,z-at.z) || 1;dx=(x-at.x)/l;dz=(z-at.z)/l;}
      const n=build.carve(b,m.list,{dx,dz,speed:clamp(pace*.5,3,10),detail:clamp(120/far(x,z),.4,.95)*quality*(destruct.wreck.moving>5?.6:1),dust,urgent:!still});
      if (!n) continue;
      asked.set(b,beat);
      blows++;if (e) torn.add(e);
      if (e && !e.shaken) {e.shaken=true;build.windows(b,x,clamp(q.ay,b.base+2,b.roof),z,16);}
      const y=clamp((q.ay+q.by)/2,b.base+1,b.roof-.5);
      effects.masonry(x+dx*q.r,y,z+dz*q.r,-dx,.3,-dz,3.2,b.material,null,Math.round(12*quality));
      if (m.here && n>0 && q.r>5) held=true;
    }
    // The next ones it will come to have their rooms made while there is time.
    if (!still) for (const c of near) {const b=torn.size<40 && build.state.get(c.id);if (b && !b.readied && !b.coming && great(known().get(c.id) ?? {area:0,height:0})) {const [x0,z0,x1,z1]=boxOf(c),dx=Math.max(x0-at.x,0,at.x-x1),dz=Math.max(z0-at.z,0,at.z-z1);if (Math.hypot(dx,dz)<42) {build.ready(b);break;}}}
  }
  let index=null;
  const known=()=>index?.of===town?index.map:(index={of:town,map:new Map(town.map(e=>[e.id,e]))}).map;
  /** Struck by a claw or a tail: what is ready falls; of all else the part that was struck is torn out, along the way of the blow. */
  function struck({x,y,z,r,dx,dz}) {
    trample(x,z,Math.min(6,r),dx,dz,20);
    for (const e of town) {
      if (gone(e) || e.kept && safe || Math.hypot(e.x-x,e.z-z)>e.r+r || y>e.base+e.height+r || ringGap(e.ring,x,z)>r) continue;
      if (e.fall) {e.fall.release();continue;}
      const b=build.buildingOf(e.c);
      if (!b || b.coming>1) continue;
      if (build.carve(b,[{ax:x-dx*2,ay:y,az:z-dz*2,bx:x+dx*7,by:y,bz:z+dz*7,r:r*1.35}],{dx,dz,speed:12,detail:clamp(120/far(x,z),.4,.95)*quality})) {
        torn.add(e);
        build.windows(b,x,clamp(y,b.base+2,b.roof),z,14);
        effects.masonry(x,y,z,-dx,.3,-dz,3.5,b.material,null,14);
      }
    }
  }
  /** It has come down: what still stands where it lies gives way there. Its dust is kept thin: the giant is what is to be seen. */
  function graze(volumes,at) {limbs(volumes,at,0,{still:true,dust:.4});}
  function update(dt=0) {
    smoulder(dt);
    // What it tore at until nothing of it stands is down as well.
    for (const e of torn) if (gone(e)) {torn.delete(e);if (!e.fall) {fallen.push(e);hooks.felled?.(e,{e,by:'limb'});}}
    for (const f of coming) {
      // What fell where a head lies does not burn there.
      if (gone(f.e)) {coming.delete(f);smoke({x:f.e.x,y:f.e.base+1,z:f.e.z,r:f.e.r*.55,size:clamp(Math.sqrt(f.e.area)*.16,1.2,4.5),left:46,burn:f.urgent?0:undefined});if (f.e.height>7 && !f.urgent && Math.random()<.5) destruct.ignite(f.e.x,f.e.base+1.5,f.e.z,{heat:2.2,reach:4,force:true});fallen.push(f.e);hooks.felled?.(f.e,f);}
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
    survey,prepare,great,advance,trample,limbs,grand,span,bridge,scorch,damp,footfall,shake,beside,struck,graze,update,gone,
    /** Buildings that stand about a place, nearest first. */
    about(x,z,r) {return town.filter(e=>!gone(e) && ringGap(e.ring,x,z)<r).sort((a,b)=>ringGap(a.ring,x,z)-ringGap(b.ring,x,z));},
    get town() {return town;},
    get spans() {return spans;},
    /** How many have come down since the town was last whole. */
    get felled() {return fallen.length;},get falling() {return destruct.wreck.moving;},get waiting() {return coming.size;},
    /** What it is after: the building at the pin (of all that stands within its walls, the greatest), or the nearest to the pin. */
    landmark:()=>kept[0] ?? null,
    get kept() {return kept;},
    /** Some of it is up against what has not given way yet; and how long that takes of late. */
    get held() {return held;},get wait() {return wait;},
    /** All it is made of, a tower over its lower storeys too: [{ring,base,height}]. */
    parts(e) {
      const list=e.tile.colliders.filter(c=>c.id===e.id && !c.gone && (c.kind ?? 'building')==='building' && c.ring?.length>2 && c.y1-c.y0>1.5);
      return list.length?list.map(c=>({ring:c.ring,base:c.y0,height:c.y1-c.y0})):[e];
    },
    /** Nothing brings it down but what the round says: until then a claw, a fire or a shell beside it does it no harm. */
    get safe() {return safe;},set safe(on) {safe=on;},
    /** How near a place is to it, metres. */
    toKept(x,z) {let d=Infinity;for (const e of kept) d=Math.min(d,ringGap(e.ring,x,z));return d;},
    /** After the town was given back, whole or as it was a moment ago. */
    restore() {safe=true;for (const e of town) {e.c=e.c0;e.dead=false;if (!gone(e)) {e.fall=null;e.shaken=false;}}coming.clear();torn.clear();asked.clear();seen=[];last=null;wait=.4;held=false;ruins.length=fallen.length=spans.length=0;onRoad();},
  };
}
