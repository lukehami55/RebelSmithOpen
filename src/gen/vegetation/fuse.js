// Settles what LiDAR measured with what the photo shows. LiDAR gives heights and
// stems; the photo says which of its "crowns" are alive, how wide they are now, and
// which trees the survey never saw.
import {Near} from './near.js';
import {homesNear,likelyCrown} from './yard-crowns.js';
import {SHRUB} from './shrub-size.js';
import {beamsAt} from './wood-edge.js';

const RECENT=2018;
// What a tree can have become since the survey: planted as a sapling of nearly a metre's radius it is wider by a hand and higher by an ell a year. The
// photographs are of 2022 to 2024: the last year counts, and a survey without a date for fifteen years old, so that in doubt the tree stays.
const PHOTO=2024,UNDATED=2009,TALLER=.45,PLANTED=.9,WIDER=.18;
// So many years let a cleared or planted ground stand as a young wood, and brush as trees.
const REGROWN=6;
// After so many the survey only speaks against what the photograph shows as grass too.
const STALE=9;

/** Share of a disc that reads as vegetation, ignoring cells in shade; null where nothing can be told. */
export function support({grid,seg,layers},x,z,r) {
  let green=0,known=0,all=0;
  for (let dz=-r;dz<=r;dz+=.5) for (let dx=-r;dx<=r;dx+=.5) {
    if (dx*dx+dz*dz>r*r) continue;
    const k=grid.index(x+dx,z+dz);
    if (k<0 || !layers.valid[k]) continue;
    all++;
    if (seg.mask[k] || seg.vegMean[k]>seg.floor*.6) {green++;known++;} else if (layers.luma[k]>46) known++;
  }
  return all && known>all*.3?green/known:null;
}

/** Share of a disc the crown reading gives any credit to. */
function leafy({grid,seg},x,z,r) {
  let hit=0,all=0;
  for (let dz=-r;dz<=r;dz+=.5) for (let dx=-r;dx<=r;dx+=.5) {
    if (dx*dx+dz*dz>r*r) continue;
    const k=grid.index(x+dx,z+dz);
    if (k<0) continue;
    all++;
    hit+=Number((seg.score?.[k] ?? seg.mask[k])>.36);
  }
  return all?hit/all:1;
}

/** How far the photo's crowns stand from the surveyed ones (relief displacement and registration), in metres. */
export function registration({grid,seg},crowns) {
  const list=crowns.filter(c=>c.radius>1.4 && c.height>4);
  if (list.length<25) return [0,0];
  // One-metre shifts are whole pixels on the imagery grid. Keep the
  // five sample addresses instead of reprojecting each for every offset.
  // Border samples can enter or leave the picture as the shift changes.
  const stride=1/grid.step,fast=Number.isInteger(stride),inner=[],border=[];
  const taps=[[0,0],[.5,0],[-.5,0],[0,.5],[0,-.5]];
  for (const c of list) for (const [a,b] of taps) {
    const x=c.x+a*c.radius,z=c.z+b*c.radius;
    if (fast && x>=grid.w+4 && x<grid.e-4 && z>=grid.n+4 && z<grid.s-4)
      inner.push(grid.index(x,z));
    else border.push([x,z]);
  }
  const score=(dx,dz)=>{
    let n=0;
    const delta=(dz*grid.width+dx)*stride;
    for (let i=0;i<inner.length;i++) n+=seg.mask[inner[i]+delta];
    for (const [x,z] of border) {
      const k=grid.index(x+dx,z+dz);
      if (k>=0) n+=seg.mask[k];
    }
    return n;
  };
  let best=[0,0],most=score(0,0)*1.04;
  for (let dz=-4;dz<=4;dz++) for (let dx=-4;dx<=4;dx++) {
    if (dx*dx+dz*dz>18) continue;
    const n=score(dx,dz)-Math.hypot(dx,dz)*list.length*.02;
    if (n>most) {most=n;best=[dx,dz];}
  }
  return best;
}

/** -> crowns [{x,z,radius,height,conifer,finish,solitary,source,confidence}]. sprung: takes the patches of leaves in the sun that are no trees by the
 *  survey: saplings and shoots that came up since (plan-planting.js). */
export function fuseCrowns(tile,canopy,lidar,sprung=[]) {
  const read=lidar.filter(c=>c.height>=1.8);
  if (!canopy) return read.map(c=>shape({x:c.x,z:c.z,radius:c.radius,height:c.height,crownBase:c.crownBase,hang:c.hang,conifer:null,habit:c.habit,slim:c.height/Math.max(.5,c.radius),finish:'mid',solitary:1,source:'lidar',confidence:1,measured:c.radius})).filter(Boolean);
  const [sx,sz]=registration(canopy,read),crowns=[],beams=beamsAt(tile.lidar?.vehicles),lines=wiresIn(read,beams,c=>canopy.index.some(c.x+sx,c.z+sz,(p,d)=>d<p.radius));
  for (const c of read) {
    if (lines.wires.has(c)) continue;
    const alive=support(canopy,c.x+sx,c.z+sz,Math.max(1.5,c.radius+.5)),slim=c.height/Math.max(.5,c.radius);
    // Bare branches over concrete contribute little to the aerial green
    // fraction. Keep convincing 3D crowns over a walk for the placement
    // check, without relaxing the photo veto on roads, lots or lawns.
    const bare=alive!=null && alive<(c.height<4.5?.4:.24);
    if (bare && !(c.branching && c.crownBase>=2 && c.density>=.38 &&
        slim<5.8 && tile.surfaceAt?.(c.x,c.z)==='sidewalk')) continue;
    if (!bare && slim>5 && c.radius<1.6 && (alive ?? 0)<.6) continue;
    const near=canopy.index.nearest(c.x+sx,c.z+sz,Math.max(3,c.radius));
    // Light masts, goals and backstops stand on turf as green as any crown: ask for something crown-like there.
    if (!bare && !near && (slim>4 || c.height<4 || c.radius<1.7) && leafy(canopy,c.x+sx,c.z+sz,Math.max(1.8,c.radius))<.12) continue;
    crowns.push({x:c.x,z:c.z,radius:Math.max(.8,c.radius),height:c.height,conifer:bare?0:lean(near?.conifer ?? null,slim),finish:near?.finish ?? 'mid',
      crownBase:c.crownBase,hang:c.hang,aspect:near?.aspect,yaw:near?.yaw,solitary:near?.solitary ?? 1,source:'lidar',confidence:alive ?? .5,measured:c.radius,slim,habit:c.habit,look:near?.look,bare});
  }
  const split=join(canopy,crowns,sx,sz,tile.vectors?.trees);
  const seen=grow(canopy,crowns,sx,sz);
  // Shrubs below an open desert tree often share its green mask. A
  // measured canopy there should not grow to include the whole island.
  if (tile.region?.arid) for (const c of crowns) c.radius=Math.min(c.radius,c.measured*1.14+.2);
  // What the survey missed: planted since, or leafless and sparse when it flew.
  const ratio=heightRatio(crowns),trusted=seen>.55 && (tile.lidar?.year ?? 0)>=RECENT;
  const index=new Near(crowns),yard=(tile.lidar?.stats?.density ?? 0)>=1?homesNear(tile.vectors?.nearBuildings):()=>false;
  const since=Math.max(1,PHOTO-(tile.lidar?.year || UNDATED));
  const empty=since<REGROWN?[]:canopy.crowns.filter(c=>treeless(beams(c.x-sx,c.z-sz,reachOf(c))));
  for (const c of canopy.crowns) {
    if (split.has(c)) continue;
    const x=c.x-sx,z=c.z-sz;
    const held=covered(index,x,z,c.radius);
    if (held>(c.radius>=2.6?.4:c.radius>=1.45?.16:.05)) continue;
    // The ragged rim of a crown already standing is not another tree.
    if (c.radius<2.2 && index.some(x,z,(t,d)=>d<t.radius+c.radius*.75+(trusted?.4:0))) continue;
    if (yard(x,z) && !likelyCrown(canopy,c,c.x,c.z,index.some(x,z,(t,d)=>t.source==='lidar' && d<t.radius+1))) continue;
    const crown={x,z,radius:c.radius,aspect:c.aspect,yaw:c.yaw,height:null,conifer:c.conifer,look:c.look,finish:c.finish,solitary:c.solitary,source:'photo',
      confidence:Math.min(1,.4+c.radius*.15),young:trusted,ratio:trusted?ratio:Math.max(.85,ratio)};
    // Where the survey reached the ground and met nothing as high as a tree none stood then. A young wood may have come up since, no higher than its
    // years allow; else it is the brush the survey met, or a small tree planted since. What is left is weeds, lawn or the shadow of a tree beside it.
    // What it met is asked of the ground no surveyed crown stands over: the shadow of a tree lies right beside it, and in the low sun of autumn
    // it is as large, as green and as rough as the tree.
    const met=beams(x,z,reachOf(c)),open=beside(tile.lidar?.vehicles,index,x,z,c.radius),none=open?.n>=7 && open.high<(open.n<14?.12:.16);
    if (since<STALE && open?.high<.3 && open.brush<.1 && c.nir<=canopy.seg.bright*.8 && c.solitary>.3) continue;
    // (Under the wires of a pole line nothing is let grow into a tree, and how high things stand there the wires say: brush at most.)
    const wired=met && met.bare>.62 && lines.near.some(x,z,(t,d)=>d<t.radius+c.radius+1);
    if (wired && met.brush<.035) continue;
    if (wired) {crown.low=true;crown.radius=Math.min(crown.radius,SHRUB-.05);}
    else if (none || met && treeless(met,lit(canopy,c))) {
      const most=3.2+TALLER*since,brush=(none?open:met).brush>=.035;
      if (since>=STALE?!lawnLike(canopy,c):since>=REGROWN && sunlit(canopy,c) && (brush || youngWood(c,empty))) {crown.most=Math.max(most,brush?(met?.top ?? 0)+TALLER*since:0);crown.radius=Math.min(c.radius,crown.most*.6);}
      else if (brush) {crown.low=true;crown.radius=Math.min(crown.radius,SHRUB-.05);}
      else if (c.radius>PLANTED+WIDER*since || lawnLike(canopy,c)) {if (sunlit(canopy,c) && !lawnLike(canopy,c)) sprung.push({x,z,radius:c.radius,height:Math.min(3.4,1.4+.3*since)});continue;}
      else {crown.most=most;crown.unmet=true;}
    }
    crowns.push(crown);
    index.add(crown);
  }
  return crowns.map(shape).filter(Boolean);
}

/** What the laser met over the part of a disc that no crown of the survey covers: {n beams, brush, high: shares}, or null where it says too little. */
export function beside(cells,crowns,x,z,radius) {
  if (!cells?.high) return null;
  const {bounds:[w,n],cols,rows,bare,brush,high}=cells,r=Math.max(1.5,radius*.95);
  let a=0,b=0,c=0;
  for (let j=Math.max(0,Math.floor(z-r-n));j<=Math.min(rows-1,z+r-n);j++) for (let i=Math.max(0,Math.floor(x-r-w));i<=Math.min(cols-1,x+r-w);i++) {
    const u=i+.5+w,v=j+.5+n;
    if ((u-x)**2+(v-z)**2>r*r || crowns.some(u,v,(t,d)=>t.source==='lidar' && d<t.radius+.5)) continue;
    const k=j*cols+i;
    a+=bare[k];b+=brush[k];c+=high[k];
  }
  const all=a+b+c;
  return all<4?null:{n:all,brush:b/all,high:c/all};
}
const reachOf=c=>Math.max(2,Math.min(4,c.radius));
/** Whether the survey met nothing tree-high in a square: at most one beam, or a few over many below (a wire, a branch from beside it). Fewer are
 *  enough for a tree where the photograph shows leaves in the sun: a thin crown lets most beams through, and one that leans in the picture stands beside. */
const treeless=(met,leaves=false)=>!!met && (met.high*met.n<=1 || met.n>=50 && met.high<(leaves?.04:.1));

/** Mean roughness of the photograph within a crown. */
function roughness({grid,seg},c) {
  let sum=0,n=0;
  for (let a=0;a<25;a++) {
    const r=c.radius*.8*Math.sqrt((a+.5)/25),k=grid.index(c.x+Math.cos(a*2.4)*r,c.z+Math.sin(a*2.4)*r);
    if (k>=0) {sum+=seg.rough[k];n++;}
  }
  return n?sum/n:0;
}
/** Smooth, or as light as the mown grass here and nearly so. (Within a closed stand a soft photograph shows crowns as smooth: there it has to be light.) */
function lawnLike(canopy,c) {
  const rough=roughness(canopy,c),light=c.luma/canopy.seg.lawn;
  return light>.8 && rough<.13 && !(light<.86 && c.solitary<.45) || rough<.075 && c.solitary>=.45;
}
/** In the sun and no lighter than leaves: shade is dark in infrared. */
const lit=(canopy,c)=>c.nir>canopy.seg.bright*.8 && c.luma<canopy.seg.lawn*.93;
/** The same and grained like leaves, which a lawn is not; within a closed stand a soft photograph shows less of the grain. */
const sunlit=(canopy,c)=>lit(canopy,c) && roughness(canopy,c)>=(c.solitary<.45?.045:.075);
/** One of a closed stand of crowns the survey did not meet either: a patch of weeds or shade lies alone. */
function youngWood(c,empty) {
  if (!(c.solitary<.72)) return false;
  let area=0;
  for (const o of empty) if (Math.hypot(o.x-c.x,o.z-c.z)<15) area+=o.area;
  return area>177;
}

/** The "crowns" that are the wires of a pole line: thin, hung high over open ground, four or more of them in one straight line. A tree with a clean stem
 *  looks the same to the laser, but does not stand so; and what has boughs lower down is a tree beside the line, or a pole where the photograph (leafy) shows
 *  no crown. */
function wiresIn(crowns,beams,leafy) {
  const open=crowns.filter(c=>c.height<16 && [reachOf(c),3].some(r=>{const b=beams(c.x,c.z,r);return b && b.bare>.62 && b.brush<.045;})),hung=open.filter(c=>c.hang>c.height*.66),wires=new Set();
  for (const c of open) if ((c.hang>c.height*.66 || !leafy(c)) && hung.some(a=>{
    const dx=a.x-c.x,dz=a.z-c.z,d=Math.hypot(dx,dz);
    return d>5 && d<45 && hung.filter(b=>b!==c && Math.abs((b.x-c.x)*dz-(b.z-c.z)*dx)<d*1.1 && Math.hypot(b.x-c.x,b.z-c.z)<45).length>=3;
  })) wires.add(c);
  return {wires,near:new Near([...wires])};
}

// Slim measured crowns lean conifer, wide low ones broadleaf.
// Measured against the slim crowns LiDAR shows (MN, GA, WA dumps), the photo alone undercounts conifers by a third to a half.
const lean=(conifer,slim)=>conifer==null?(slim>5?.72:slim>4.2?.64:null):Math.max(0,Math.min(1,conifer+(slim>5?.2:slim>4.2?.12:slim<2.2?-.22:0)));

function covered(index,x,z,r) {
  let n=0,hit=0;
  for (let a=0;a<13;a++) {
    const q=a?r*(a<7?.45:.85):0,t=a*Math.PI/3+(a<7?0:.5),px=x+Math.cos(t)*q,pz=z+Math.sin(t)*q;
    n++;
    hit+=Number(index.some(px,pz,(c,d)=>d<c.radius));
  }
  return hit/n;
}

// A windbreak can connect around an opening. Test the line between the
// measured tops before replacing them with a trunk in the middle of it.
function opening({grid,seg,layers},a,b,sx,sz) {
  const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
  if (d<a.radius+b.radius+.7) return false;
  let gap=0;
  for (let q=a.radius;q<=d-b.radius;q+=.5) {
    const k=grid.index(a.x+sx+dx*q/d,a.z+sz+dz*q/d);
    if (k<0 || !layers.valid[k] || layers.luma[k]<46 || seg.mask[k]) gap=0;
    else if (++gap>=3) return true;
  }
  return false;
}

/** Several measured tops inside one lone crown of the photo are one broad tree. */
function join(canopy,crowns,sx,sz,trees) {
  const index=new Near(crowns),gone=new Set(),split=new Set();
  let stems;
  for (const p of canopy.crowns) {
    if (p.solitary<.5 || p.radius<2.2) continue;
    const x=p.x-sx,z=p.z-sz,list=[];
    index.some(x,z,(c,d)=>{if (!gone.has(c) && d<p.radius*.95 && c.radius<p.radius*1.15) list.push(c);return false;});
    if (list.length<2) continue;
    list.sort((a,b)=>b.height-a.height);
    const [top,...rest]=list;
    if (list.length>4 || rest.some(c=>c.height<top.height*.45)) continue;
    // Aerial leaves of adjacent street trees often touch. Two separate
    // mapped stems corroborated by two tops must not collapse to one.
    let separate=false;
    if (trees?.length>1) {
      stems??=new Near(trees.map(([x,z])=>({x,z})));
      let first=null;
      for (const c of list) {
        const t=stems.nearest(c.x,c.z,Math.min(2.2,c.radius+.75));
        if (!t) continue;
        if (first && Math.hypot(t.x-first.x,t.z-first.z)>2.2) {separate=true;break;}
        first??=t;
      }
    }
    if (separate || rest.some(c=>opening(canopy,top,c,sx,sz))) {
      split.add(p);
      for (const c of list) c.openEdge=true;
      continue;
    }
    let w=0,mx=0,mz=0;
    for (const c of list) {const k=c.radius*c.radius;w+=k;mx+=c.x*k;mz+=c.z*k;}
    Object.assign(top,{x:mx/w,z:mz/w,radius:Math.min(p.radius,1.6+.5*top.height),solitary:p.solitary,conifer:p.conifer,look:p.look,finish:p.finish});
    for (const c of rest) gone.add(c);
  }
  if (gone.size) crowns.splice(0,crowns.length,...crowns.filter(c=>!gone.has(c)));
  return split;
}

/** Widens measured crowns to the canopy the photo shows around them. Returns the share of photo canopy they cover. */
function grow({grid,seg},crowns,sx,sz) {
  const index=new Near(crowns),area=new Map(),cells=new Map();
  let all=0,held=0;
  for (let j=0,k=0;j<grid.height;j++) for (let i=0;i<grid.width;i++,k++) {
    if (!seg.mask[k] || (i+j)&1) continue;
    const x=grid.x(i)-sx,z=grid.z(j)-sz;
    let best=null,gap=Infinity;
    const key=index.key(x,z);
    let list=cells.get(key);
    if (!list) cells.set(key,list=index.neighbours(x,z));
    for (const c of list) {
      const dx=c.x-x,dz=c.z-z,reach=gap+c.radius;
      if (reach<=0 || dx*dx+dz*dz>reach*reach) continue;
      const g=Math.hypot(dx,dz)-c.radius;
      if (g<gap) {gap=g;best=c;}
    }
    all++;
    if (gap<=0) held++;
    if (best && gap<Math.min(2.6,.4+best.radius*.6)) area.set(best,(area.get(best) ?? 0)+.5);
  }
  for (const [c,a] of area) {
    const wide=Math.sqrt(a/Math.PI),most=c.openEdge?c.measured+.2:Math.min(9,1.4+.46*c.height);
    if (wide>c.radius) c.radius=Math.max(c.radius,Math.min(most,wide,c.radius*1.7+.5));
    else if (wide>c.radius*.6 && c.solitary>.5) c.radius=c.radius*.6+wide*.4;
  }
  return all?held/all:1;
}

/** Measured height over the height its crown would suggest, the middle of the tile. */
function heightRatio(crowns) {
  const list=crowns.filter(c=>c.radius>1.6).map(c=>c.height/(3.6+1.95*c.radius)).sort((a,b)=>a-b);
  return list.length>14?Math.max(.6,Math.min(1.25,list[list.length>>1])):1;
}

// A crown far thinner than any tree of its height is part of one: give it a tree's breadth.
function shape(c) {
  if (c.height && c.height>6 && c.height/c.radius>5) {
    if (c.radius<.9 && c.solitary>.6) return null;
    c.radius=c.openEdge?Math.min(c.height/5,c.measured+.2):c.height/5;
  }
  return c;
}
