// Masses of a large flat-roofed building, cut from the surveyed heights of its roof: towers, wings, halls and low links,
// each a straight-sided piece of the outline with one height. Plain data in the form readParts gives.
import {area,cleanRing,edgeDistance,orientedBox,segmentDistance} from './poly.js';
import {convexHull} from './roof.js';
import {areaOf,fromRing,intersect,offset,polygonRegion,subtract,toPolygons,union} from '../ground/clip.js';

const STEP=1.5,LEAST=70,MOST=14,BAY=3.6;
/** What a lower or higher part of a small building or a shop differs by at the least: a storey. */
export const STOREY=2.7;

/** Where a ring crosses the line z: a spot x lies inside when an odd number of these lie beyond it (as inside() counts). */
const crossings=(ring,z)=>{
  const out=[];
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) {const a=ring[i],b=ring[j];if ((a[1]>z)!==(b[1]>z)) out.push((b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]);}
  return out;
};
const beyond=(list,x)=>{let odd=false;for (const c of list) if (x<c) odd=!odd;return odd;};
/** Roof samples in the building's frame: [{u,v,y}], y over `ground`; unseen spots take the nearest seen one's height. */
export function roofLattice(cells,frame,ring,holes=[]) {
  const {x0,z0,step,cols,rows,y}=cells,known=[],out=[],near=new Float64Array(9);
  for (let j=0;j<rows;j++) {
   const z=z0+(j+.5)*step,line=crossings(ring,z);
   if (!line.length) continue;
   const gaps=holes.map(h=>crossings(h,z));
   for (let i=0;i<cols;i++) {
    const x=x0+(i+.5)*step;
    if (!beyond(line,x) || gaps.some(l=>beyond(l,x))) continue;
    // A rough 3x3 median takes off masts, trees and the returns of a wall.
    let n=0;
    for (let b=Math.max(0,j-1);b<=j+1 && b<rows;b++) for (let a=Math.max(0,i-1);a<=i+1 && a<cols;a++) {
      const v=y[b*cols+a];
      if (v!==v) continue;
      let k=n++;
      while (k && near[k-1]>v) {near[k]=near[k-1];k--;}
      near[k]=v;
    }
    const [u,v]=frame.local(x,z),h=n>2?near[n>>1]:NaN;
    const p={u,v,y:h,index:j*cols+i,seen:h===h && Number.isFinite(y[j*cols+i])};
    if (h===h) known.push(p);
    out.push(p);
   }
  }
  if (known.length<out.length*.35 || known.length<30) return null;
  const thin=known.filter((_,i)=>i%Math.ceil(known.length/900)===0);
  for (const p of out) if (p.y!==p.y) {
    let best=null,least=Infinity;
    for (const q of thin) {const d=(q.u-p.u)**2+(q.v-p.v)**2;if (d<least) {least=d;best=q;}}
    p.y=best.y;
  }
  return out;
}

const spread=(list,few=Infinity)=>{const s=list.map(p=>p.y).sort((a,b)=>a-b),k=Math.min(Math.floor(s.length*.08),few);return s[Math.min(s.length-1,Math.max(Math.floor(s.length*.92),s.length-1-k))]-s[k];};
const middle=list=>{const s=list.map(p=>p.y).sort((a,b)=>a-b);return s[Math.floor(s.length*.5)];};
/** What stands between two cuts: a middle that either of them alone would hardly set apart from the rest. */
function between(sweeps,whole,least,enough) {
  let best=null,most=enough;
  for (const {axis,sorted,low,sum,sq,n} of sweeps) for (let j=1;j<low.length;j++) {
    const b=low[j],rest=(sq-b.r)-(sum-b.s)**2/(n-b.k);
    for (let i=0;i<j && b.k-low[i].k>=least;i++) {
      const a=low[i],gain=whole-(a.r-a.s*a.s/a.k)-(b.r-a.r-(b.s-a.s)**2/(b.k-a.k))-rest+((a.wall?.02:0)+(b.wall?.02:0))*whole;
      if (gain>=most) {most=gain;best={gain,axis,q:a.q,k:a.k,to:b,sorted};}
    }
  }
  return best;
}
/** Recursive straight cuts until every piece is level: [{rect:[u0,v0,u1,v1], y, n}]. lines: {u:[...],v:[...]} where walls of the outline lie.
 *  hall: a part of the least size is one however long the hall is; without it a raised middle under a twelfth of the whole goes unseen. */
export function cutMasses(points,box,cell,lines,hall=false) {
  const done=[],todo=[{rect:box.slice(),list:points}],least=LEAST*.7/(cell*cell),few=hall?Math.floor(least):Infinity;
  while (todo.length) {
    const {rect,list}=todo.sort((a,b)=>a.list.length-b.list.length).pop();
    let best=null,whole=0;
    const sweeps=[];
    if (done.length+todo.length<MOST*2 && list.length*cell*cell>LEAST*1.6 && spread(list,few)>2.4) for (const axis of [0,1]) {
      const key=axis?'v':'u',lo=rect[axis],hi=rect[axis+2],walls=lines[key].filter(q=>q>lo+4 && q<hi-4),sorted=list.slice().sort((a,b)=>a[key]-b[key]),n=sorted.length;
      const at=walls.map(q=>[q,true]);
      for (let q=lo+5;q<hi-5;q+=Math.max(cell,(hi-lo)/60)) if (!walls.some(w=>Math.abs(w-q)<2.2)) at.push([q,false]);
      at.sort((a,b)=>a[0]-b[0]);
      let sum=0,sq=0;
      for (const p of sorted) {sum+=p.y;sq+=p.y*p.y;}
      whole=sq-sum*sum/n;
      // One sweep: what lies below each cut.
      let k=0,s=0,r=0;
      const low=[];
      for (const [q,wall] of at) {
        while (k<n && sorted[k][key]<=q) {s+=sorted[k].y;r+=sorted[k].y**2;k++;}
        if (k<least || n-k<least) continue;
        const gain=whole-(r-s*s/k)-((sq-r)-(sum-s)**2/(n-k))+(wall?whole*.04:0);
        if (!best || gain>best.gain) best={gain,axis,q,k,sorted};
        low.push({q,wall,k,s,r});
      }
      sweeps.push({axis,sorted,low,sum,sq,n});
    }
    const enough=Math.max(whole*.1,list.length*.3);
    if (hall && best && best.gain<enough) best=between(sweeps,whole,least,Math.max(whole*.3,enough)) ?? best;
    if (!best || best.gain<enough) {done.push({rect,y:middle(list),n:list.length});continue;}
    const A=rect.slice(),B=rect.slice();
    A[best.axis+2]=best.q;B[best.axis]=best.q;
    if (best.to) {
      const C=B.slice();
      C[best.axis+2]=B[best.axis]=best.to.q;
      todo.push({rect:C,list:best.sorted.slice(best.k,best.to.k)});
    }
    todo.push({rect:A,list:best.sorted.slice(0,best.k)},{rect:B,list:best.sorted.slice((best.to ?? best).k)});
  }
  return done;
}

/** The ways (0: along u, 1: along v) in which outline and survey are both their own mirror image. */
function evenWays(lattice,cells,frame,box) {
  const {x0,z0,step,cols,rows}=cells,grid=new Map(lattice.map(p=>[p.index,p]));
  return [0,1].filter(axis=>{
    const mid=box[axis]+box[axis+2];
    let lone=0,off=0,n=0;
    for (const p of lattice) {
      const [x,z]=axis?frame.world(p.u,mid-p.v):frame.world(mid-p.u,p.v),i=Math.floor((x-x0)/step-.5),j=Math.floor((z-z0)/step-.5);
      // At the foot of a step a cell may fall on either side of it: the nearest in height of the four about the spot counts.
      let least=Infinity,seen=false;
      for (const a of [i,i+1]) for (const b of [j,j+1]) {
        const q=a>=0 && b>=0 && a<cols && b<rows?grid.get(b*cols+a):null;
        if (q) {least=Math.min(least,Math.abs(q.y-p.y));seen ||=q.seen;}
      }
      if (least===Infinity) lone++;
      else if (p.seen && seen) {n++;if (least>1.2) off++;}
    }
    return lone<lattice.length*.06 && n>lattice.length*.5 && off<n*.08;
  });
}
/** A cut that is its own mirror image: that half of it which is nearer to both halves of the survey, and its reflection; the cut itself where that is clearly nearer. */
function evenly(pieces,lattice,box,axis) {
  const key=axis?'v':'u',other=axis?'u':'v',o=1-axis,mid=(box[axis]+box[axis+2])/2,miss=(list,y)=>list.reduce((sum,p)=>sum+Math.abs(p.y-y),0);
  let was=0,best=null;
  for (const {rect:r,y} of pieces) was+=miss(lattice.filter(p=>p.u>=r[0] && p.u<r[2] && p.v>=r[1] && p.v<r[3]),y);
  for (const far of [false,true]) {
    const out=[];
    let sum=0;
    for (const {rect,y} of pieces) {
      const r=rect.slice();
      if (far) r[axis]=Math.max(mid,r[axis]);else r[axis+2]=Math.min(mid,r[axis+2]);
      if (r[axis+2]-r[axis]<.05) continue;
      const twin=r.slice();
      twin[axis]=2*mid-r[axis+2];twin[axis+2]=2*mid-r[axis];
      const list=lattice.filter(p=>p[other]>=r[o] && p[other]<r[o+2] && (p[key]>=r[axis] && p[key]<r[axis+2] || p[key]>=twin[axis] && p[key]<twin[axis+2]));
      if (!list.length) continue;
      const at=list.length<8?y:middle(list);
      sum+=miss(list,at);
      out.push({rect:r,y:at,n:list.length/2},{rect:twin,y:at,n:list.length/2});
    }
    if (!best || sum<best.sum) best={sum,out};
  }
  return best.sum<was+lattice.length*.02?best.out:pieces;
}

// A compact upper level surrounded on all sides by one lower roof can
// disappear in the 8th/92nd percentiles, or become a staircase of cuts.
// Lift it out first, retaining the hull of the actual connected returns.
function upperDecks(lattice,cells,whole,frame,ground,isInside) {
  const {cols,rows,step}=cells,grid=new Array(cols*rows),seen=new Uint8Array(grid.length),decks=[];
  for (const p of lattice) if (p.seen) grid[p.index]=p;
  for (const start of lattice) {
    if (!start.seen || seen[start.index] || decks.length>=4) continue;
    const group=[start],edge=new Set();
    seen[start.index]=1;
    let missing=0;
    for (let k=0;k<group.length;k++) {
      const i=group[k].index;
      for (const j of [i-cols,i+cols,i%cols?i-1:-1,(i+1)%cols?i+1:-1]) {
        const p=grid[j];
        if (!p) {missing++;continue;}
        if (Math.abs(p.y-start.y)>.75) edge.add(p);
        else if (!seen[j]) {seen[j]=1;group.push(p);}
      }
    }
    const coverage=group.length*step*step;
    if (group.length<12 || coverage<80 || group.length>lattice.length*.28 || edge.size<10 || missing>edge.size*.28) continue;
    const collar=[...edge],base=middle(collar),top=middle(group);
    if (top-base<2.1 || base-ground<2.5 || collar.filter(p=>Math.abs(p.y-base)<.9).length<edge.size*.85) continue;
    const hull=convexHull(group.map(p=>frame.world(p.u,p.v)));
    if (hull.length<3 || hull.length>24 || orientedBox(hull).d<step*1.8) continue;
    const region=offset(polygonRegion([{outer:hull}]),step*.45,{round:false}),size=areaOf(region);
    if (size>coverage*1.14 || size<coverage*.82 || areaOf(intersect(whole,region))<size-.1) continue;
    // A light well, another level or a deep notch inside the hull rules it out.
    const ring=fromRing(region[0]);
    if (collar.some(p=>{
      const pt=frame.world(p.u,p.v);
      return isInside(...pt,ring) && edgeDistance(...pt,ring)>step*.4;
    })) continue;
    decks.push({region,y:top});
    for (const p of group) p.y=base;
  }
  return decks;
}

// A tower in the wall of a hall: too small for a cut, and no deck, for it ends at the outline. What stands a storey and a half and more over the
// roof about it, on two dozen square metres and more that fill their rectangle.
const TOWER=4.5;
function wallTowers(lattice,cells,whole,frame) {
  const {cols,rows,step}=cells,grid=new Map(lattice.map(p=>[p.index,p])),base=middle(lattice),seen=new Set(),out=[],half=step/2;
  for (const start of lattice) {
    if (!start.seen || seen.has(start) || start.y<base+TOWER) continue;
    const group=[start],collar=new Set();
    let open=0;
    seen.add(start);
    for (let k=0;k<group.length;k++) {
      const i=group[k].index;
      for (const j of [i>=cols?i-cols:-1,i<cols*(rows-1)?i+cols:-1,i%cols?i-1:-1,(i+1)%cols?i+1:-1]) {
        const p=grid.get(j);
        if (!p) open++;
        else if (p.y<base+TOWER) collar.add(p);
        else if (!seen.has(p)) {seen.add(p);group.push(p);}
      }
    }
    const covers=group.length*step*step;
    if (covers<24 || covers>LEAST*1.6 || open<2 || collar.size<4) continue;
    const u=group.map(p=>p.u),v=group.map(p=>p.v),r=[Math.min(...u)-half,Math.min(...v)-half,Math.max(...u)+half,Math.max(...v)+half],foot=middle([...collar]);
    if (Math.min(r[2]-r[0],r[3]-r[1])<3.9 || covers<(r[2]-r[0])*(r[3]-r[1])*.7) continue;
    const region=intersect(whole,polygonRegion([{outer:[[r[0],r[1]],[r[2],r[1]],[r[2],r[3]],[r[0],r[3]]].map(q=>frame.world(...q)),holes:[]}]));
    if (areaOf(region)<24) continue;
    const ys=group.map(p=>p.y).sort((a,b)=>a-b);
    out.push({region,y:ys[Math.floor(ys.length*.7)]});
    for (const p of group) p.y=foot;
  }
  return out;
}

// cleanRing drops all points that lie nearly on the line past them at once: of two a hand apart at a corner both, and the corner with them. One at a time, the flattest first.
function single(ring) {
  const out=ring.slice();
  while (out.length>3) {
    let k=0,least=Infinity;
    out.forEach((p,i)=>{const d=segmentDistance(p[0],p[1],out[(i+out.length-1)%out.length],out[(i+1)%out.length]);if (d<least) {least=d;k=i;}});
    if (least>.12) break;
    out.splice(k,1);
  }
  return out;
}
/** A polygon of the outline as a flat part of that height, or null. */
function solidOf(p,y1,storey) {
  const ring=storey?cleanRing(single(fromRing(p.outer)),.001):cleanRing(fromRing(p.outer),.12),holes=p.holes.map(q=>cleanRing(fromRing(q),.12)).filter(q=>q.length>2 && Math.abs(area(q))>4);
  return ring.length<3?null:wholeMass(ring,holes,y1);
}
/** -> {solids, body, top, angle, form, masses:true, ground} or null where the roof is one level.
 *  storey: every part is at least that much higher or lower than the others and a bay wide; without it any clear step counts.
 *  hall: of a public hall a raised middle counts however long it is, and where outline and survey are their own mirror image the cut is too. */
export function massParts(b,reg,obs,isInside,storey=0,hall=false) {
  const cells=obs?.cells;
  if (!cells) return null;
  const frame=reg.frame,lattice=roofLattice(cells,frame,b.outer,b.holes ?? []);
  if (!lattice) return null;
  let lowest=Infinity,highest=-Infinity;
  for (const p of lattice) {lowest=Math.min(lowest,p.y);highest=Math.max(highest,p.y);}
  if (highest-lowest<2.1) return null;
  const all=polygonRegion([{outer:reg.ring,holes:b.holes ?? []}]);
  const upper=obs.tree>.25 || lattice.length<55?[]:upperDecks(lattice,cells,all,frame,obs.ground,isInside);
  if (hall && !(obs.tree>.25)) upper.push(...wallTowers(lattice,cells,all,frame));
  const lines={u:[],v:[]},R=reg.local;
  for (let i=0;i<R.length;i++) {
    const p=R[i],q=R[(i+1)%R.length];
    if (Math.abs(p[0]-q[0])<.4 && Math.abs(p[1]-q[1])>4) lines.u.push((p[0]+q[0])/2);
    if (Math.abs(p[1]-q[1])<.4 && Math.abs(p[0]-q[0])>4) lines.v.push((p[1]+q[1])/2);
  }
  // A sample stands for its share of the lattice.
  const keep=lattice.length>1800?lattice.filter((_,i)=>i%Math.ceil(lattice.length/1800)===0):lattice,cell=Math.sqrt(b.area/keep.length);
  let pieces=cutMasses(keep,reg.box,cell,lines,hall).filter(p=>p.n);
  if (hall && pieces.length>1) for (const way of evenWays(lattice,cells,frame,reg.box)) pieces=evenly(pieces,keep,reg.box,way);
  // Levels: pieces of nearly one height are one mass.
  pieces.sort((p,q)=>p.y-q.y);
  const levels=[];
  for (const p of pieces) {
    const l=levels.at(-1);
    if (l && p.y-l.y<STEP) {l.y=(l.y*l.n+p.y*p.n)/(l.n+p.n);l.n+=p.n;l.list.push(p);}
    else levels.push({y:p.y,n:p.n,list:[p]});
  }
  // Less than a storey is a step in the roof, not another part: the two nearest levels become one until all are a storey apart.
  while (storey && levels.length>1) {
    let k=1;
    for (let i=2;i<levels.length;i++) if (levels[i].y-levels[i-1].y<levels[k].y-levels[k-1].y) k=i;
    const l=levels[k-1],h=levels[k];
    if (h.y-l.y>=storey) break;
    levels.splice(k-1,2,{y:l.n<h.n*.5?h.y:h.n<l.n*.5?l.y:(l.y*l.n+h.y*h.n)/(l.n+h.n),n:l.n+h.n,list:[...l.list,...h.list]});
  }
  if (levels.length<2 && !upper.length) return null;
  if (storey) {
    // What stands a floor or so over the roof of a taller house, on little of it, is a hut, a lift house or plant: the roof's furniture, no part of the house.
    const every=[...levels,...upper.map(q=>({y:q.y,n:areaOf(q.region)/(cell*cell)}))].sort((p,q)=>p.y-q.y),sum=every.reduce((t,l)=>t+l.n,0);
    if (every.filter((l,i)=>!i || every[i-1].y-obs.ground<8.5 || l.y-every[i-1].y>6 || l.n>sum*.3).length<2) return null;
  }
  // Whether a part is one: the survey met at least half of it, and no more than a third of that at the height of another part. Along an outline drawn
  // too wide the survey met the wall, at any height, and the middle of wall and roof would make a step of its own.
  const at=(p,y)=>Math.abs(cells.y[p.index]-y)<.6,own=(q,y)=>{
    const all=lattice.filter(p=>isInside(...frame.world(p.u,p.v),q.ring)),seen=all.filter(p=>p.seen);
    return seen.length>=all.length*.5 && seen.filter(p=>!at(p,y) && [...levels,...upper].some(l=>l.y!==y && at(p,l.y))).length<=seen.length/3;
  };
  let solids=[];const bits=[],loose=[],lower=subtract(all,...upper.map(q=>q.region));
  for (const l of [...levels,...upper]) {
    let region=l.region;
    if (!region) {
      const rects=l.list.map(p=>polygonRegion([{outer:[[p.rect[0],p.rect[1]],[p.rect[2],p.rect[1]],[p.rect[2],p.rect[3]],[p.rect[0],p.rect[3]]].map(([u,v])=>frame.world(u,v)),holes:[]}]));
      region=levels.length===1?lower:offset(offset(intersect(lower,union(...rects.map(r=>offset(r,.02)))),.03),-.03);
    }
    // A cut a hand beside a wall of the outline, or a wall a little askew, leaves a part a strip along its neighbour: a loose wall with a wedge of roof.
    if (storey) {
      const wide=offset(offset(region,-BAY/2,{round:false}),BAY/2+.01,{round:false}),strips=toPolygons(subtract(region,wide)).map(p=>polygonRegion([{outer:fromRing(p.outer),holes:p.holes.map(fromRing)}]));
      if (strips.some(q=>orientedBox(fromRing(q[0])).w>1)) {region=intersect(region,wide);loose.push(...strips.filter(q=>orientedBox(fromRing(q[0])).d>.1));}
    }
    for (const p of toPolygons(region)) {
      const q=solidOf(p,Math.max(3,l.y-obs.ground+.55),storey);
      if (q && storey && (q.area<20 || q.span<BAY || !own(q,l.y))) bits.push(q);
      else if (q?.area>=12) solids.push(q);
    }
  }
  // Trees hang over a roof at every height; what is built has a top. A small part that only the finer cut found is none without four cells within a metre of each other.
  if (hall && obs.tree>.1) {
    const foot=Math.min(...solids.map(s=>s.y1))+2.7,uneven=solids.filter(s=>{
      if (s.area>LEAST*1.6 || s.y1<foot) return false;
      const ys=lattice.filter(p=>p.seen && isInside(...frame.world(p.u,p.v),s.ring)).map(p=>cells.y[p.index]-obs.ground).filter(y=>y>foot).sort((p,q)=>p-q);
      return !ys.some((y,i)=>ys[i+3]-y<1);
    }),coarse=uneven.length?massParts(b,reg,obs,isInside,storey)?.solids ?? []:[];
    for (const s of uneven) if (!coarse.some(q=>Math.abs(q.y1-s.y1)<.7)) {bits.push(s);solids.splice(solids.indexOf(s),1);}
    if (!solids.length) return null;
  }
  // What is no bay wide, or no part to the survey, goes to the part it lies along.
  const regionOf=s=>polygonRegion([{outer:s.ring,holes:s.holes}]);
  for (const bit of [...bits.map(regionOf),...loose]) {
    const near=offset(bit,.15),at=solids.map(s=>areaOf(intersect(near,regionOf(s)))),k=at.indexOf(Math.max(...at));
    if (!(at[k]>.1)) {if (areaOf(bit)<1) continue;return null;}
    // Parts of one height on either side of it become one, else a kerb would run across their roof.
    const one=solids.filter((s,i)=>at[i]>.1 && s.y1===solids[k].y1),joined=toPolygons(offset(offset(union(...one.map(regionOf),bit),.06,{round:false}),-.06,{round:false})).map(q=>solidOf(q,one[0].y1,storey)).filter(Boolean).sort((q,r)=>r.area-q.area);
    if (!joined.length) return null;
    solids=[...solids.filter(s=>!one.includes(s)),joined[0]];
  }
  solids.forEach((s,i)=>{s.id=`m${i}`;});
  if (solids.length<2 || solids.length>60) return null;
  solids.sort((p,q)=>q.area-p.area);
  return massesOf(solids,frame.angle,obs.ground);
}
/** Solids as the one building they make: {solids, body: the height half of its plan reaches, top, angle, masses, ground, form}. */
export function massesOf(solids,angle,ground) {
  const sum=solids.reduce((t,s)=>t+s.area,0),byHeight=solids.slice().sort((p,q)=>p.y1-q.y1);
  let left=sum*.5,body=byHeight[0].y1;
  for (const s of byHeight) {body=s.y1;if ((left-=s.area)<=0) break;}
  return {solids,body,top:Math.max(...solids.map(s=>s.y1)),angle,masses:true,ground,form:{relief:byHeight.at(-1).y1-byHeight[0].y1,raised:false,formed:0,crown:false,tower:0}};
}

/** One solid from the ground to y1 on an outline. */
export const wholeMass=(ring,holes,y1,o={})=>{
  const b=orientedBox(ring),A=Math.abs(area(ring))-holes.reduce((sum,h)=>sum+Math.abs(area(h)),0);
  return {id:'m0',ring,holes,y0:0,y1,stated:true,shape:'flat',rh:0,dir:null,across:false,flatSaid:!o.rh,wall:'',roof:'',wallMat:'',roofMat:'',name:'',kind:'',round:null,area:A,span:b.d,length:b.w,
    box:ring.reduce((m,[x,z])=>[Math.min(m[0],x),Math.min(m[1],z),Math.max(m[2],x),Math.max(m[3],z)],[Infinity,Infinity,-Infinity,-Infinity]),...o};
};
/** A building of one height as the one mass it is, so that all of a kind are drawn by the kit of masses. vault: an arched hall with what stands low about it. */
export function oneMass(b,reg,obs,y1,vault=null) {
  const holes=(b.holes ?? []).map(h=>cleanRing(h,.12)).filter(h=>h.length>2),ground=obs?.good || vault?obs.ground:null,form={relief:0,raised:false,formed:0,crown:false,tower:0},out={angle:reg.frame.angle,masses:true,ground,form};
  if (!vault) return {solids:[wholeMass(reg.ring,holes,y1)],body:y1,top:y1,...out};
  const [u0,v0,u1,v1]=vault.rect,ring=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(p=>reg.frame.world(...p)),all=polygonRegion([{outer:reg.ring,holes}]),hall=polygonRegion([{outer:ring,holes:[]}]);
  const L=vault.along?v1-v0:u1-u0,W=vault.along?u1-u0:v1-v0,arch={shape:'round',rh:vault.top-vault.eave,across:L<W},solids=[];
  const add=(region,y,o,least)=>{for (const p of toPolygons(region)) {
    const r=cleanRing(fromRing(p.outer),.12),s=r.length>2 && wholeMass(r,p.holes.map(q=>cleanRing(fromRing(q),.12)).filter(q=>q.length>2),y,o);
    if (s && s.area>least) solids.push({...s,id:`m${solids.length}`});
  }};
  add(vault.rest===null?all:intersect(all,hall),vault.top,arch,60);
  if (vault.rest!==null) add(subtract(all,offset(hall,.02)),Math.max(3,vault.rest+.5),{},14);
  return {solids,body:vault.eave,top:vault.top,...out};
}

/** The height over the ground that most of a level roof has, and the share of what the survey met that lies within a metre of it; null where it met little. */
export function levelOf({cells,ground},frame,{outer,holes=[]}) {
  const ys=cells?(roofLattice(cells,frame,outer,holes) ?? []).filter(p=>p.seen).map(p=>p.y-ground).sort((p,q)=>p-q):[],y=ys[ys.length>>1];
  return ys.length<30?null:{y,share:ys.filter(v=>Math.abs(v-y)<1).length/ys.length};
}

/** How far the parts are from what the survey met, and the one roof `now` (u, v) -> height over the ground (both a mean), and the share of it the parts hold within a metre. */
export function metBy({solids},{ground},{x0,z0,step,cols,rows,y},frame,now,isInside) {
  let was=0,is=0,n=0,held=0;
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) {
    const v=y[j*cols+i]-ground,x=x0+(i+.5)*step,z=z0+(j+.5)*step,s=v===v && solids.filter(s=>isInside(x,z,s.ring) && !s.holes.some(h=>isInside(x,z,h)))[0];
    if (s) {const d=Math.abs(s.y1-.55-v);n++;was+=Math.abs(now(...frame.local(x,z))-v);is+=d;held+=Number(d<1);}
  }
  return {was:was/n,is:is/n,held:held/n};
}
/** Whether the parts are clearly nearer to what the survey met than the one roof `now`. */
export function nearer(parts,obs,cells,frame,now,isInside) {
  const {was,is}=metBy(parts,obs,cells,frame,now,isInside);
  return was-is>.5 && is<was*.6;
}
/** Whether level blocks are what stands there: they hold three quarters of what was met and lie nearer to it than the roof `now`, or six tenths and far nearer. */
export function blocksSeen(parts,obs,frame,now,isInside) {
  const {was,is,held}=metBy(parts,obs,obs.cells,frame,now,isInside);
  return held>.75?is<was*.9:held>.6 && was-is>.5 && is<was*.6;
}
/** Whether the slopes `now` are clearly nearer to what was met than level blocks. */
export function slopesNearer(parts,obs,frame,now,isInside) {
  const {was,is}=metBy(parts,obs,obs.cells,frame,now,isInside);
  return was<is*.85;
}
/**
 * The same where the slopes fit the outline but lie far from what was met. Far nearer is not enough there: blocks of many heights come near to any roof, and on aerial
 * photographs five of six such halls had tiled slopes. They have to hold three quarters of it.
 */
export function blocksNearer(parts,obs,frame,now,isInside) {
  const {was,is,held}=metBy(parts,obs,obs.cells,frame,now,isInside);
  return held>.75 && is<was*.6;
}
