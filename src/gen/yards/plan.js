// Plan: one recipe per house yard. Observed objects choose pieces; silence means an ordinary,
// mostly empty yard for the region.
import {hashPoint,rng,weighted} from '../../core/rng.js';
import {arc,areaOf,boxesOverlap,boxInside,cut,depthInside,grow,makeFrame,yawX,yawZ} from '../recreation/geometry.js';
import {planPool} from '../recreation/plan-pool.js';

const COLD=new Set(['midwest','northeast','plains','mountain','northwest','alaska']);

/** Catalogue of pool outlines, unit half sizes; chosen by the blob and scaled to it. */
export const POOL_SHAPES={
  rect:[[-1,-1],[1,-1],[1,1],[-1,1]],
  roman:[[-.72,-1],[.72,-1],...arc(.72,0,1,-Math.PI/2,Math.PI/2,.3).map(([x,y])=>[.72+(x-.72)*.28,y]).slice(1,-1),[.72,1],[-.72,1],...arc(-.72,0,1,Math.PI/2,Math.PI*1.5,.3).map(([x,y])=>[-.72+(x+.72)*.28,y]).slice(1,-1)],
  oval:Array.from({length:24},(_,k)=>{const a=k/24*Math.PI*2;return [Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**.8,Math.sign(Math.sin(a))*Math.abs(Math.sin(a))**.8];}),
  kidney:Array.from({length:28},(_,k)=>{const a=k/28*Math.PI*2,x=Math.cos(a),y=Math.sin(a);return [x,y>0?y*(1-.42*Math.exp(-x*x*5)):y*(.94+.06*x)];}),
  free:Array.from({length:28},(_,k)=>{const a=k/28*Math.PI*2,x=Math.cos(a),y=Math.sin(a);return [x,y*(x>0?1:.74)+(y>0?-.16*Math.exp(-((x+.15)**2)*7):0)];}),
};
/** blob {x,z,ux,uz,long,short,fill,area} -> {type:'round'|'ground', ring|radius, shape} */
export function poolFrom(blob,region,random) {
  const warm=region.arid || ['florida','california','texas','hawaii'].includes(region.biome),ratio=blob.long/blob.short;
  if (!warm && ratio<1.28 && blob.area>7 && blob.area<52) return {type:'round',radius:Math.max(1.8,Math.min(4.2,(blob.long+blob.short)/4+.2))};
  // Water pixels blend with the deck at the rim: the true outline is a little larger.
  const hu=Math.max(2.2,blob.long/2+.15),hv=Math.max(1.3,blob.short/2+.15),shape=blob.fill>.84?(random()<.8?'rect':'roman'):blob.fill>.74?weighted(random,[['roman',1],['oval',1.4],['free',1]]):weighted(random,[['kidney',2],['free',2],['oval',.5]]);
  const f=makeFrame(blob.x,blob.z,blob.ux,blob.uz),flip=random()<.5?-1:1,turn=random()<.5?-1:1;
  return {type:'ground',shape,ring:POOL_SHAPES[shape].map(([u,v])=>f.at(u*hu*flip,v*hv*turn))};
}

/** The garden shed as modelled, over its eaves. */
const SHED={wide:2.72,deep:3.32,high:2.79};
const SHED_SCHEME=[[7,[1,1,1]],[3,[.75,.75,.78]],[5,[.62,.6,.56]],[1,[.8,.75,.65]]];

/**
 * house from readLots, obs from readYard, pools assigned to it. blocked(x,z,skip). `attached`: the building kit already
 * makes rear decks, condensers and (with the ground stage) front walks, so this kit leaves those to it. `joint`: another tile plans this
 * yard too and has not seen the shed this one may have; so everything else is laid out as if there were none.
 * -> recipe {regions, pieces, deck?, cage?, ...}
 */
export function planYard(h,obs,pools,{region,blocked,avoid,surfaceAt=null,attached=false,shed:seen=null,surveyed=false,joint=false}) {
  const random=rng(h.seed),f=h.frame,yard=obs.frame,pieces=[],regions=[],recipe={kind:'yard',id:h.key,house:h,regions,paint:[],pieces,fences:[],pools:[],decks:[],cages:[]};
  const shape={outer:yard.rect(-yard.hu,-yard.hv,yard.hu,yard.hv),holes:[]},taken=[],cold=COLD.has(region.biome);
  // Trees, streams and streets inside the estimate are not yard.
  const free=(b,gap=.5)=>boxInside(b,shape,.35) && taken.every(q=>!boxesOverlap(b,q,gap)) && corners(b).every(([x,z])=>!blocked(x,z,h.building));
  const claim=(x,z,ux,uz,hu,hv)=>{const b={x,z,ux,uz,hu,hv};taken.push(b);return b;};
  const put=(kind,b,yaw,o={})=>{claim(b.x,b.z,b.ux,b.uz,b.hu,b.hv);pieces.push({kind,x:b.x,z:b.z,yaw,box:[b.hu*.92,b.hv*.92],h:1,...o});};

  // Pools first: they are the firmest evidence.
  for (const blob of pools) {
    const p=poolFrom(blob,region,random);
    if (p.type==='round') {
      const b=claim(blob.x,blob.z,f.ux,f.uz,p.radius,p.radius);
      pieces.push({kind:'yard.roundPool',x:b.x,z:b.z,yaw:0,sx:p.radius,sz:p.radius,variant:[11,0,6][Math.floor(random()*3)],r:p.radius,h:1.3});
      const a=Math.atan2(f.z-b.z,f.x-b.x);
      pieces.push({kind:'yard.poolSteps',x:b.x+Math.cos(a)*(p.radius+.02),z:b.z+Math.sin(a)*(p.radius+.02),yaw:yawZ(-Math.cos(a),-Math.sin(a)),r:.3,h:1.3});
      continue;
    }
    p.ring=offHouse(p.ring,h,avoid);
    if (!p.ring) continue;
    const pool=planPool({id:`${h.key} pool`,ring:p.ring,isPublic:false,apron:blob.apron,avoid,region,fence:false,origin:h.origin});
    claim(blob.x,blob.z,blob.ux,blob.uz,blob.long/2+1.6,blob.short/2+1.6);
    recipe.pools.push(...pool.pools);
    recipe.outline=pool.outline;
    recipe.poolShape=p.shape;
    regions.push(...pool.regions);
    pieces.push(...pool.pieces);
    paintInto(recipe,pool);
    if (blob.caged) recipe.cages.push(cageFor(h,pool,f));
  }

  // Then a shed the laser survey measured: a patio nobody saw gives way to it.
  let shed=seen && !joint?standShed(seen):false,tramp=false;

  // Deck or patio on the back wall.
  const patio=obs.patio;
  if (obs.depth>4 && (patio || !attached && random()<(cold?.72:.66))) {
    const width=patio?.width ?? 3+random()*2.2,depth=Math.min(obs.depth-1.4,patio?.depth ?? 2.8+random()*1.4),v=Math.max(-f.hv+width/2,Math.min(f.hv-width/2,patio?.v ?? (random()-.5)*f.hv)),u=-f.hu-depth/2;
    const [x,z]=f.at(u,v),box={x,z,ux:f.ux,uz:f.uz,hu:depth/2,hv:width/2};
    const wood=!attached && (patio?(patio.cls==='brown' || patio.cls==='tan' && patio.l<128) && cold:cold && random()<.6);
    if (taken.every(q=>!boxesOverlap(box,q,.2)) && corners(box).every(([a,b])=>!blocked(a,b,h.building)) && depth>1.6) {
      claim(x,z,f.ux,f.uz,depth/2,width/2);
      if (wood) recipe.decks.push({frame:f.shift(u,v),hu:depth/2,hv:width/2,height:.35+random()*.35,stain:random()<.5?'weathered':'brown',house:h});
      else regions.push(...cut({outer:f.rect(-f.hu-depth,v-width/2,-f.hu+.05,v+width/2),holes:[]},...avoid).filter(s=>areaOf(s)>1.5).map(s=>({kind:'patio',...s,finish:patio?.cls==='red' || patio?.cls==='brown'?'brick':weighted(random,region.arid?[['pavers',3],['concrete',3],['flagstone',1]]:[['concrete',5],['pavers',3],['flagstone',1]])})));
      const on=wood?recipe.decks[0].pieces=[]:pieces,clear=attached?2.9:0,[sx,sz]=f.at(-f.hu-(clear+depth)/2,v);
      if (width>2.8 && depth-clear>1.9 && random()<.7) on.push({kind:'yard.patioSet',x:sx,z:sz,yaw:yawX(f.ux,f.uz)+Math.PI/2,variant:[8,10,11,7][Math.floor(random()*4)],box:[.8,.5],h:.78,r:0});
      if (depth>clear+.8 && random()<.4) {const [gx,gz]=f.at(-f.hu-depth+.5,v+width/2-.75);on.push({kind:'yard.grill',x:gx,z:gz,yaw:yawZ(f.ux,f.uz),variant:8,r:.42,h:1.15});}
      if (!wood && depth>clear+1 && !recipe.cages.length && random()<.18) {const [ux2,uz2]=f.at(-f.hu-depth+.6,v-width*.2);pieces.push({kind:'site.umbrella',x:ux2,z:uz2,yaw:random()*6,variant:[0,2,6,7][Math.floor(random()*4)],r:0});}
    }
  }

  // Objects seen standing in the grass.
  for (const b of obs.blobs) {
    const body={x:b.x,z:b.z,ux:f.ux,uz:f.uz,hu:b.long/2,hv:b.short/2},ratio=b.long/b.short;
    if (b.alone<.6) continue;
    if (!tramp && ratio<1.3 && b.area>7 && b.area<19 && b.l<92 && b.fill>.66) {
      const t={...body,hu:2,hv:2};
      if (free(t)) {put('yard.trampoline',t,random()*6,{variant:[0,2,6][Math.floor(random()*3)],r:2,box:null,h:.9});pieces.push({kind:'yard.trampolineNet',x:t.x,z:t.z,yaw:0,variant:3,r:0});tramp=true;}
    } else if (!shed && b.area>4.5 && b.area<24 && b.fill>.62 && b.l>84 && ratio<2.2) shed=placeShed(body);
  }
  function placeShed(at) {
    const [variant,tint]=SHED_SCHEME[Math.floor(random()*SHED_SCHEME.length)],b={x:at.x,z:at.z,ux:f.ux,uz:f.uz,hu:1.55,hv:1.25};
    if (!free(b,.8)) return false;
    put('yard.shed',b,yawZ(f.ux,f.uz),{variant,tint,h:2.6,box:[1.15,1.43]});
    return true;
  }
  /** One the laser survey measured, at its own size, its doors on the side that looks most toward the house. */
  function standShed(s) {
    const [variant,tint]=SHED_SCHEME[Math.floor((joint?rng(h.seed+1):random)()*SHED_SCHEME.length)],end=Math.abs(s.ux*f.ux+s.uz*f.uz)>=.7,[ux,uz]=end?[s.ux,s.uz]:[-s.uz,s.ux],way=ux*f.ux+uz*f.uz<0?-1:1;
    const deep=(end?s.long:s.short)+.25,wide=(end?s.short:s.long)+.25,b={x:s.x,z:s.z,ux:ux*way,uz:uz*way,hu:deep/2,hv:wide/2};
    if (!taken.every(q=>!boxesOverlap(b,q,.1)) || !corners(b).every(([x,z])=>!blocked(x,z))) return false;
    put('yard.shed',b,yawZ(b.ux,b.uz),{variant,tint,sx:wide/SHED.wide,sz:deep/SHED.deep,sy:Math.max(.75,Math.min(1.35,(s.top+.12)/SHED.high)),h:s.top,box:[wide/2-.15,deep/2-.15],seen:true});
    return true;
  }
  const roomy=obs.depth>9 && yard.hv>7,corner=(du,dv)=>{const s=random()<.5?-1:1,[x,z]=yard.at(-yard.hu+du,s*(yard.hv-dv));return {x,z,ux:f.ux,uz:f.uz};};
  // Where the survey looked and saw none there is seldom one: it finds about half.
  if (!shed && roomy && random()<(cold?.13:.1)*(surveyed?.5:1)) placeShed(corner(2.2,2.2));
  if (!tramp && roomy && obs.depth>11 && random()<.045) {const b={...corner(4,4),hu:2,hv:2};if (free(b,1)) {put('yard.trampoline',b,0,{variant:0,r:2,box:null,h:.9});pieces.push({kind:'yard.trampolineNet',x:b.x,z:b.z,yaw:0,variant:3,r:0});}}
  if (roomy && !recipe.pools.length && random()<.075) {
    const [x,z]=yard.at(-yard.hu*.25,(random()-.5)*yard.hv),b={x,z,ux:-f.uz,uz:f.ux,hu:2.9,hv:2.6};
    if (free(b,1)) {const yaw=yawX(b.ux,b.uz),fort=makeFrame(b.x,b.z,Math.cos(yaw),-Math.sin(yaw)).rect(-2.05,-.78,-.55,.78);put('yard.playset',b,yaw,{variant:[0,4,6][Math.floor(random()*3)],box:[1.2,.8],h:2.5,colliderRing:fort,clearBelow:-.2});}
  }
  if (roomy && random()<.1) {
    const base=corner(2,3.2);
    for (let k=0;k<1+Math.floor(random()*3);k++) {const p=makeFrame(base.x,base.z,f.ux,f.uz).at(0,-k*1.9),b={x:p[0],z:p[1],ux:f.ux,uz:f.uz,hu:1.2,hv:.65};if (free(b,.3)) put('yard.gardenBed',b,yawX(f.ux,f.uz),{sx:2.4,sz:1.3,h:.35});}
  }
  if (roomy && cold && random()<.1) {
    const [x,z]=yard.at(-yard.hu*.3,(random()-.5)*yard.hv),b={x,z,ux:f.ux,uz:f.uz,hu:2,hv:2};
    if (free(b,.6)) {
      claim(x,z,f.ux,f.uz,2,2);
      pieces.push({kind:'yard.firePit',x,z,yaw:0,r:.6,h:.4});
      for (let k=0;k<3+Math.floor(random()*2);k++) {const a=k*1.45+random()*.3,px=x+Math.cos(a)*1.6,pz=z+Math.sin(a)*1.6;pieces.push({kind:'yard.lawnChair',x:px,z:pz,yaw:yawZ(-Math.cos(a),-Math.sin(a)),variant:[1,4,6,7][Math.floor(random()*4)],r:.32,h:.8});}
    }
  }
  // What stands by the garage goes with the house: the tile that builds the one knows where the other opens.
  const before=pieces.length;
  sideThings(recipe,h,random,{blocked,surfaceAt,attached,clear:b=>taken.every(q=>!boxesOverlap(b,q,.2))});
  for (const p of pieces.slice(before)) p.home=[f.x,f.z];
  if (!attached) walk(recipe,h,{avoid});
  if (seen && joint) standShed(seen);
  return recipe;
}
const corners=b=>makeFrame(b.x,b.z,b.ux,b.uz).rect(-b.hu,-b.hv,b.hu,b.hv);
function paintInto(recipe,pool) {recipe.paint.push(...pool.paint);}

/** Slide a pool outline away from the walls it touches; give up when it will not clear them. */
function offHouse(ring,h,avoid) {
  const walls=avoid.flatMap(a=>grow(a,.55)),c=ring.reduce((s,p)=>[s[0]+p[0]/ring.length,s[1]+p[1]/ring.length],[0,0]),[u,v]=h.frame.local(...c);
  // Straight out from whichever wall it is nearest to.
  const du=Math.abs(u)-h.frame.hu,dv=Math.abs(v)-h.frame.hv,o=h.frame.at(0,0),q=du>dv?h.frame.at(Math.sign(u),0):h.frame.at(0,Math.sign(v)),dir=[q[0]-o[0],q[1]-o[1]];
  for (let d=0;d<=3.2;d+=.4) for (const k of [1,.86,.72]) {
    const moved=ring.map(([x,z])=>[c[0]+(x-c[0])*k+dir[0]*d,c[1]+(z-c[1])*k+dir[1]*d]);
    if (moved.every(([x,z])=>!walls.some(w=>depthInside(x,z,w)>0))) return moved;
  }
  return null;
}

/** Condenser on a side wall; carts and a hoop by the garage. */
function sideThings(recipe,h,random,{blocked,surfaceAt,attached,clear:open}) {
  const f=h.frame,g=h.garage,clear=(x,z)=>!blocked(x,z,null);
  if (!attached && h.area>80 && random()<.88) {
    const order=random()<.5?[1,-1]:[-1,1];
    for (const s of order) {
      if (h.sides[s].reach<1.2) continue;
      // Walk in from outside until the wall is close; footprints are rarely plain boxes.
      const u=-f.hu*(.25+.5*random());
      for (let d=2.2;d>.3;d-=.15) {
        const [x,z]=f.at(u,s*(f.hv+d-1)),[ix,iz]=f.at(u,s*(f.hv+d-2.0));
        if (clear(x,z) && !clear(ix,iz)) {
          const gap=.15,p=f.at(u,s*(f.hv+d-1+gap));
          if (clear(...p) && open({x:p[0],z:p[1],ux:f.ux,uz:f.uz,hu:.5,hv:.5})) {recipe.pieces.push({kind:'yard.acUnit',x:p[0],z:p[1],yaw:yawZ(-f.uz*s,f.ux*s),box:[.4,.4],h:.85});return next();}
        }
      }
    }
  }
  next();
  function next() {
    if (!g) return;
    // Use the verge opposite the front walk. Check the full footprint
    // against the estimated lot, even before the drive is paved.
    const drive=makeFrame(g.x,g.z,g.dirX,g.dirZ),d=h.door;
    const side=d?-Math.sign(drive.local(d.x,d.z)[1]):0;
    const clearVerge=b=>open(b) && corners(b).every(([x,z])=>{
      const v=f.local(x,z)[1];
      if (Math.abs(v)>f.hv+(h.sides[Math.sign(v)]?.reach ?? 0)-.3 || !clear(x,z)) return false;
      if (!d) return true;
      const dx=x-d.x,dz=z-d.z;
      return Math.abs(dx*d.dirZ-dz*d.dirX)>1 || dx*d.dirX+dz*d.dirZ<-.4;
    });
    if (random()<.34) {
      const s=side || (random()<.5?-1:1),n=1+Math.floor(random()*2);
      for (let k=0;k<n;k++) {
        const b=drive.shift(.8,s*(g.width/2+.83+k*.78),.44,.35);
        if (!clearVerge(b)) break;
        const variant=(hashPoint(Math.round((h.fix ?? [f.x])[0]/300),Math.round((h.fix ?? [0,f.z])[1]/300),5)+k)%4;
        recipe.pieces.push({kind:'yard.cart',x:b.x,z:b.z,yaw:yawZ(g.dirX,g.dirZ)+(random()-.5)*.13,variant:[8,9,0,11][variant],box:[.32,.41],h:1.04});
      }
    }
    if (g.width>3.4 && random()<.09) {
      const s=side || (random()<.5?-1:1),o=s*(g.width/2+.83),b=drive.shift(4.5,o,.67,.55);
      if (clearVerge(b) && (!surfaceAt || surfaceAt(b.x,b.z)==='ground')) {
        const pole=drive.shift(4.5,o+s*.45,.075,.075);
        recipe.pieces.push({kind:'yard.driveHoop',x:b.x,z:b.z,yaw:yawZ(g.dirZ*s,-g.dirX*s),variant:0,
          colliderRing:corners(pole),clearBelow:-.25,r:.1,h:2.62});
      }
    }
  }
}

/** A concrete walk from the front door to the drive, or straight out when there is none. */
function walk(recipe,h,{avoid}) {
  const d=h.door,g=h.garage;
  if (!d) return;
  const W=.6,out=1.5,nx=-d.dirZ,nz=d.dirX,at=(a,b)=>[d.x+d.dirX*a+nx*b,d.z+d.dirZ*a+nz*b];
  let ring=null;
  if (g && d.dirX*g.dirX+d.dirZ*g.dirZ>.9) {
    const b=(g.x-d.x)*nx+(g.z-d.z)*nz,a=(g.x-d.x)*d.dirX+(g.z-d.z)*d.dirZ,s=Math.sign(b),edge=b-s*(g.width/2);
    if (Math.abs(edge)<1.2 || Math.abs(edge)>16) return;
    const reach=Math.max(out,a+1.6);
    ring=[at(.1,-s*W),at(reach+W,-s*W),at(reach+W,edge+s*.4),at(reach-W,edge+s*.4),at(reach-W,s*W),at(.1,s*W)];
  } else if (h.road) {
    const far=Math.min(16,((h.road.x-d.x)*d.dirX+(h.road.z-d.z)*d.dirZ)-5.5);
    if (far<2) return;
    ring=[at(.1,-W),at(far,-W),at(far,W),at(.1,W)];
  }
  if (!ring) return;
  for (const s of cut({outer:ring,holes:[]},...avoid)) if (areaOf(s)>1) recipe.regions.push({kind:'patio',...s,finish:'concrete',walk:true});
}

/** Florida screen room over a pool: the deck box, stretched to the back wall. */
function cageFor(h,pool,f) {
  let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity;
  for (const [x,z] of pool.outline.outer) {const [u,v]=f.local(x,z);u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);}
  const attached=u1>-f.hu-3.5;
  return {frame:f,u0:u0-.2,u1:attached?Math.min(u1+.5,-f.hu):u1+.2,v0:v0-.2,v1:v1+.2,attached};
}

/** The steps of a round pool that found no room go with it. */
export function stepsWithPools(pieces) {
  const pools=pieces.filter(p=>p.kind==='yard.roundPool');
  return pieces.filter(p=>p.kind!=='yard.poolSteps' || pools.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<q.r+.1));
}
