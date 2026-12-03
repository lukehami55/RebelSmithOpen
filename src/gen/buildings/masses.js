// Masses of a large flat-roofed building, cut from the surveyed heights of its roof: towers, wings, halls and low links,
// each a straight-sided piece of the outline with one height. Plain data in the form readParts gives.
import {area,cleanRing,orientedBox} from './poly.js';
import {fromRing,intersect,offset,polygonRegion,toPolygons,union} from '../ground/clip.js';

const STEP=1.5,LEAST=70,MOST=14;

/** Roof samples in the building's frame: [{u,v,y}], y over `ground`; unseen spots take the nearest seen one's height. */
export function roofLattice(cells,frame,ring,isInside) {
  const {x0,z0,step,cols,rows,y}=cells,known=[],out=[];
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) {
    const x=x0+(i+.5)*step,z=z0+(j+.5)*step;
    if (!isInside(x,z,ring)) continue;
    // A rough 3x3 median takes off masts, trees and the returns of a wall.
    const near=[];
    for (let b=-1;b<=1;b++) for (let a=-1;a<=1;a++) {const v=i+a>=0 && i+a<cols && j+b>=0 && j+b<rows?y[(j+b)*cols+i+a]:NaN;if (v===v) near.push(v);}
    const [u,v]=frame.local(x,z),h=near.length>2?near.sort((p,q)=>p-q)[near.length>>1]:NaN;
    if (h===h) known.push({u,v,y:h});
    out.push({u,v,y:h});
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

const spread=list=>{const s=list.map(p=>p.y).sort((a,b)=>a-b);return s[Math.floor(s.length*.92)]-s[Math.floor(s.length*.08)];};
const middle=list=>{const s=list.map(p=>p.y).sort((a,b)=>a-b);return s[Math.floor(s.length*.5)];};
/** Recursive straight cuts until every piece is level: [{rect:[u0,v0,u1,v1], y, n}]. lines: {u:[...],v:[...]} where walls of the outline lie. */
export function cutMasses(points,box,cell,lines) {
  const done=[],todo=[{rect:box.slice(),list:points}],least=LEAST*.7/(cell*cell);
  while (todo.length) {
    const {rect,list}=todo.sort((a,b)=>a.list.length-b.list.length).pop();
    let best=null,whole=0;
    if (done.length+todo.length<MOST*2 && list.length*cell*cell>LEAST*1.6 && spread(list)>2.4) for (const axis of [0,1]) {
      const key=axis?'v':'u',lo=rect[axis],hi=rect[axis+2],walls=lines[key].filter(q=>q>lo+4 && q<hi-4),sorted=list.slice().sort((a,b)=>a[key]-b[key]),n=sorted.length;
      const at=walls.map(q=>[q,true]);
      for (let q=lo+5;q<hi-5;q+=Math.max(cell,(hi-lo)/60)) if (!walls.some(w=>Math.abs(w-q)<2.2)) at.push([q,false]);
      at.sort((a,b)=>a[0]-b[0]);
      let sum=0,sq=0;
      for (const p of sorted) {sum+=p.y;sq+=p.y*p.y;}
      whole=sq-sum*sum/n;
      // One sweep: what lies below each cut.
      let k=0,s=0,r=0;
      for (const [q,wall] of at) {
        while (k<n && sorted[k][key]<=q) {s+=sorted[k].y;r+=sorted[k].y**2;k++;}
        if (k<least || n-k<least) continue;
        const gain=whole-(r-s*s/k)-((sq-r)-(sum-s)**2/(n-k))+(wall?whole*.04:0);
        if (!best || gain>best.gain) best={gain,axis,q,k,sorted};
      }
    }
    if (!best || best.gain<Math.max(whole*.1,list.length*.3)) {done.push({rect,y:middle(list),n:list.length});continue;}
    const A=rect.slice(),B=rect.slice();
    A[best.axis+2]=best.q;B[best.axis]=best.q;
    todo.push({rect:A,list:best.sorted.slice(0,best.k)},{rect:B,list:best.sorted.slice(best.k)});
  }
  return done;
}

/** -> {solids, body, top, angle, form, masses:true, ground} or null where the roof is one level. */
export function massParts(b,reg,obs,isInside) {
  const cells=obs?.cells;
  if (!cells) return null;
  const frame=reg.frame,lattice=roofLattice(cells,frame,b.outer,(x,z,r)=>isInside(x,z,r) && !(b.holes ?? []).some(h=>isInside(x,z,h)));
  if (!lattice) return null;
  const lines={u:[],v:[]},R=reg.local;
  for (let i=0;i<R.length;i++) {
    const p=R[i],q=R[(i+1)%R.length];
    if (Math.abs(p[0]-q[0])<.4 && Math.abs(p[1]-q[1])>4) lines.u.push((p[0]+q[0])/2);
    if (Math.abs(p[1]-q[1])<.4 && Math.abs(p[0]-q[0])>4) lines.v.push((p[1]+q[1])/2);
  }
  // A sample stands for its share of the lattice.
  const keep=lattice.length>1800?lattice.filter((_,i)=>i%Math.ceil(lattice.length/1800)===0):lattice,cell=Math.sqrt(b.area/keep.length);
  let pieces=cutMasses(keep,reg.box,cell,lines).filter(p=>p.n);
  // Levels: pieces of nearly one height are one mass.
  pieces.sort((p,q)=>p.y-q.y);
  const levels=[];
  for (const p of pieces) {
    const l=levels.at(-1);
    if (l && p.y-l.y<STEP) {l.y=(l.y*l.n+p.y*p.n)/(l.n+p.n);l.n+=p.n;l.list.push(p);}
    else levels.push({y:p.y,n:p.n,list:[p]});
  }
  if (levels.length<2) return null;
  const whole=polygonRegion([{outer:reg.ring,holes:b.holes ?? []}]),solids=[];
  for (const l of levels) {
    const rects=l.list.map(p=>polygonRegion([{outer:[[p.rect[0],p.rect[1]],[p.rect[2],p.rect[1]],[p.rect[2],p.rect[3]],[p.rect[0],p.rect[3]]].map(([u,v])=>frame.world(u,v)),holes:[]}]));
    const region=offset(offset(intersect(whole,union(...rects.map(r=>offset(r,.02)))),.03),-.03);
    for (const p of toPolygons(region)) {
      const ring=cleanRing(fromRing(p.outer),.12),A=Math.abs(area(ring));
      if (ring.length<3 || A<12) continue;
      const o=orientedBox(ring);
      solids.push({id:`m${solids.length}`,ring,holes:p.holes.map(q=>cleanRing(fromRing(q),.12)).filter(q=>q.length>2 && Math.abs(area(q))>4),y0:0,y1:Math.max(3,l.y-obs.ground+.55),stated:true,shape:'flat',rh:0,dir:null,across:false,
        flatSaid:true,wall:'',roof:'',wallMat:'',roofMat:'',name:'',kind:'',round:null,area:A,span:o.d,length:o.w,
        box:ring.reduce((m,[x,z])=>[Math.min(m[0],x),Math.min(m[1],z),Math.max(m[2],x),Math.max(m[3],z)],[Infinity,Infinity,-Infinity,-Infinity])});
    }
  }
  if (solids.length<2 || solids.length>60) return null;
  solids.sort((p,q)=>q.area-p.area);
  const sum=solids.reduce((t,s)=>t+s.area,0),byHeight=solids.slice().sort((p,q)=>p.y1-q.y1);
  let left=sum*.5,body=byHeight[0].y1;
  for (const s of byHeight) {body=s.y1;if ((left-=s.area)<=0) break;}
  return {solids,body,top:Math.max(...solids.map(s=>s.y1)),angle:frame.angle,masses:true,ground:obs.ground,form:{relief:byHeight.at(-1).y1-byHeight[0].y1,raised:false,formed:0,crown:false,tower:0}};
}
