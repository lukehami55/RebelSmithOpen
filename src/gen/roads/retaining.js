// Retaining walls between roads side by side at different grades (a freeway and its frontage road, a street cut below another).
// Where the survey drops more between the two than an ordinary 2:1 bank can take in the room between their pavements, a wall
// stands off the lower road's edge (clear of its pavement and paint): below it the lower road's level, above it the upper ground,
// and between them a true step in the height field (withWalls), not a blurred slope. Along its own line the wall follows the step
// the survey shows, so it comes down to nothing where the two roads come level. Pure: plan, grade, field, packets.
import {samples,project} from '../../core/line.js';
import {MeshBuilder} from '../../core/packets.js';
import {overlaps} from '../../data/geography.js';
import {layoutOf} from './sections.js';
import {sidesAt} from './gores.js';

const HOLD=12,STEP=3,RISE=1.8,LOW=.5,GAP=16,PARAPET=.9,THICK=.4,FADE=6,END=3,FULL=.95,LEAST=4,CLEAR=.6,BEYOND=24;
const within=(p,x,z)=>{
  let c=false;
  for (const ring of [p.outer,...(p.holes ?? [])]) for (let i=0,j=ring.length-1;i<ring.length;j=i++) {const [ax,az]=ring[j],[bx,bz]=ring[i];if ((az>z)!==(bz>z) && x<(bx-ax)*(z-az)/(bz-az)+ax) c=!c;}
  return c;
};
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};

/** The lower road's outer edge on one side, at s: pavement or the outermost paint, whichever is further out. */
function edgeOf(a,s,side) {
  // sidesAt: [left, right] reach of the pavement from the middle.
  const [left,right]=(()=>{try {return sidesAt(a,s);} catch {return [a.half,a.half];}})();
  let out=Math.max(a.half,side>0?right:left);
  try {for (const l of layoutOf(a)) out=Math.max(out,l.off*side+.1);} catch {}
  return out;
}

/** [{line:[{x,z,s,nx,nz (toward the high side),low,high,yLow,yHigh,taper}], box, length}] */
export function planWalls(tile,network) {
  const height=tile.rawHeight,edges=network.edges.filter(e=>!e.bridge && !e.tunnel && e.points?.length>1 && e.half>=2 && !e.foot && e.service!=='driveway' && e.service!=='parking_aisle');
  const runs=[],lots=tile.vectors?.parking ?? [];
  // The survey is read only where this tile has it: beyond the window rawHeight holds its edge value, and would stand walls that are not there.
  const [pw,pn,pe,ps]=tile.dem?.bounds?[tile.dem.bounds[0],tile.dem.bounds[1],tile.dem.bounds[0]+(tile.dem.side-1)*tile.dem.step,tile.dem.bounds[1]+(tile.dem.side-1)*tile.dem.step]:tile.padded;
  const surveyed=(x,z)=>x>pw+1 && x<pe-1 && z>pn+1 && z<ps-1;
  for (const a of edges) {
    if (!overlaps(a.box,tile.padded,24)) continue;
    const others=edges.filter(b=>b!==a && overlaps(b.box,a.box,GAP+a.half+b.half));
    if (!others.length) continue;
    let run=null;
    const flush=()=>{if (run?.list.length>1) runs.push(run.list);run=null;};
    for (const p of samples(a.points,STEP)) {
      let hit=null;
      for (const b of others) {
        // Further from b's box than the widest gap a wall stands in: b is no neighbour here (the same answer, without the projection).
        const R=GAP+a.half+b.half;
        if (p.x<b.box[0]-R || p.x>b.box[2]+R || p.z<b.box[1]-R || p.z>b.box[3]+R) continue;
        const q=project(b.points,p.x,p.z);
        if (!q || Math.abs(q.dx*p.dx+q.dz*p.dz)<.9) continue;
        const gap=q.distance-a.half-b.half,f=Math.max(0,q.distance-b.half+.5)/(q.distance || 1),ux=p.x+(q.x-p.x)*f,uz=p.z+(q.z-p.z)*f;
        if (!surveyed(p.x,p.z) || !surveyed(ux,uz)) continue;
        const yLow=height(p.x,p.z),rise=height(ux,uz)-yLow,yHigh=yLow+rise;
        if (gap<1 || gap>GAP || rise<LOW) continue;
        // The rise is read at the upper pavement's near edge (a road climbing away beyond it is not the step). The most pressing neighbour: the most rise the room beside it cannot bank.
        const need=rise-(gap-1.2)/2;
        if (!hit || need>hit.need) hit={b,q,gap,rise,yLow,yHigh,need};
      }
      // A street that crosses the wall's line ends it: the wall stands either side of the way through.
      if (hit && edges.some(c=>c!==a && c!==hit.b && overlaps(c.box,[p.x-30,p.z-30,p.x+30,p.z+30],0) && (()=>{const r=project(c.points,(p.x+hit.q.x)/2,(p.z+hit.q.z)/2);return r && Math.abs(r.dx*p.dx+r.dz*p.dz)<.75 && r.distance<c.half+2;})())) hit=null;
      if (!hit) {flush();continue;}
      const side=Math.sign((hit.q.x-p.x)*-p.dz+(hit.q.z-p.z)*p.dx) || 1,nx=-p.dz*side,nz=p.dx*side;
      // Clear of the lower road's pavement and paint, and room left before the upper road's.
      // Where the two pavements as drawn pinch together the wall may come to .3 m off the lower edge, never onto it.
      const edge=edgeOf(a,p.s,side),room=hit.q.distance-hit.b.half-THICK/2-.3,o=Math.max(edge+.3+THICK/2,Math.min(edge+CLEAR+THICK/2,room));
      if (o>room+1e-6) {flush();continue;}
      // Never on other paving: a lot or another road's pavement (its mesh is not cut along the wall, so the step would tear it).
      const wx=p.x+nx*o,wz=p.z+nz*o,near=[wx-1,wz-1,wx+1,wz+1];
      if (lots.some(l=>overlaps(l.box,near,0) && within(l,wx,wz)) || edges.some(c=>c!==a && c!==hit.b && overlaps(c.box,near,c.half+.5) && project(c.points,wx,wz).distance<c.half+.5)) {flush();continue;}
      // One wall while its line runs on unbroken, whichever road stands above it.
      const x=p.x+nx*o,z=p.z+nz*o,last=run?.list.at(-1);
      if (run && (run.side!==side || Math.hypot(last.x-x,last.z-z)>STEP*1.8)) flush();
      run??={side,list:[]};
      // The upper ground is held at its level to a metre into the upper pavement, no further.
      // Strong: more rise than a 2:1 bank and a metre at its foot can take in the room there.
      run.list.push({x,z,nx,nz,low:o+a.half,high:Math.max(1,hit.q.distance-hit.b.half-o+1),yLow:hit.yLow,yHigh:hit.yHigh,strong:hit.rise>=RISE && hit.need>0});
    }
    flush();
  }
  // Runs that meet end to end (a road's pieces either side of a node) are one wall.
  for (let joined=true;joined;) {
    joined=false;
    for (let i=0;i<runs.length && !joined;i++) for (let j=0;j<runs.length && !joined;j++) {
      if (i===j) continue;
      const p=runs[i].at(-1),q=runs[j][0];
      if (Math.hypot(p.x-q.x,p.z-q.z)<STEP*2.2 && p.nx*q.nx+p.nz*q.nz>.8) {runs[i]=[...runs[i],...runs[j]];runs.splice(j,1);joined=true;}
    }
  }
  const walls=runs.map(trim).filter(Boolean);
  // Two carriageways below one bank see the same wall: the longest stands, any other inside its reach is dropped.
  walls.sort((p,q)=>q.length-p.length);
  const kept=[];
  for (const wall of walls) {
    const inside=wall.line.filter(q=>kept.some(k=>{const {d,q:o}=nearest(k.line,q.x,q.z);return d>-o.low-2 && d<o.high;})).length;
    if (inside<wall.line.length*.4) kept.push(wall);
  }
  return kept;
}
/** A run is a wall where enough of it is strong; it carries on along its line while the step lasts, a little way. */
function trim(list) {
  const strong=list.map((q,i)=>q.strong?i:-1).filter(i=>i>=0);
  if (strong.length<LEAST) return null;
  const reach=Math.ceil(BEYOND/STEP),from=Math.max(0,strong[0]-reach),to=Math.min(list.length-1,strong.at(-1)+reach);
  return finish(list.slice(from,to+1));
}
function finish(list) {
  const ease=k=>list.map((q,i)=>{let s=0,n=0;for (let j=Math.max(0,i-1);j<=Math.min(list.length-1,i+1);j++) {s+=list[j][k];n++;}return s/n;});
  const yl=ease('yLow'),yh=ease('yHigh');
  let s=0;
  const line=list.map((q,i)=>{if (i) s+=Math.hypot(q.x-list[i-1].x,q.z-list[i-1].z);return {...q,yLow:yl[i],yHigh:Math.max(yl[i],yh[i]),s};});
  const L=s;
  // The last metres: down to nothing along its own line.
  for (const q of line) {q.taper=smooth(0,END,q.s)*smooth(0,END,L-q.s);q.hold=1;}
  // Past both ends the lower road is held level a little further, so the bank beyond begins at the wall's line, never on the pavement.
  if (line.length>1) {
    const a=line[0],b=line.at(-1),da=[a.x-line[1].x,a.z-line[1].z],db=[b.x-line.at(-2).x,b.z-line.at(-2).z],la=Math.hypot(...da) || 1,lb=Math.hypot(...db) || 1;
    line.unshift({...a,x:a.x+da[0]/la*HOLD,z:a.z+da[1]/la*HOLD,s:-HOLD,taper:0,hold:0});
    line.push({...b,x:b.x+db[0]/lb*HOLD,z:b.z+db[1]/lb*HOLD,s:L+HOLD,taper:0,hold:0});
  }
  const reach=Math.max(...line.map(q=>Math.max(q.low,q.high)))+FADE+4;
  const box=line.reduce((m,q)=>[Math.min(m[0],q.x-reach),Math.min(m[1],q.z-reach),Math.max(m[2],q.x+reach),Math.max(m[3],q.z+reach)],[Infinity,Infinity,-Infinity,-Infinity]);
  const segs=line.slice(1).map((b,i)=>{const a=line[i],r=Math.max(a.low,a.high,b.low,b.high)+FADE+4;return [Math.min(a.x,b.x)-r,Math.min(a.z,b.z)-r,Math.max(a.x,b.x)+r,Math.max(a.z,b.z)+r];});
  return {line,box,segs,length:L};
}

/** Nearest point of a wall's line: {d (signed, + toward the high side), q (its attributes there)}, or null beyond reach of every piece. */
function nearest(line,x,z,segs=null) {
  let best=null;
  for (let i=1;i<line.length;i++) {
    if (segs) {const b=segs[i-1];if (x<b[0] || x>b[2] || z<b[1] || z>b[3]) continue;}
    const a=line[i-1],b=line[i],dx=b.x-a.x,dz=b.z-a.z,l2=dx*dx+dz*dz || 1,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/l2)),px=a.x+dx*t,pz=a.z+dz*t,d=Math.hypot(x-px,z-pz);
    if (!best || d<best.dist) best={dist:d,u:i-1+t,px,pz};
  }
  if (!best) return null;
  const q=at(line,best.u);
  return {d:best.dist*(Math.sign((x-best.px)*q.nx+(z-best.pz)*q.nz) || 1),u:best.u,q};
}
const at=(line,u)=>{
  const i=Math.min(line.length-2,Math.floor(u)),t=u-i,a=line[i],b=line[i+1],m=k=>a[k]+(b[k]-a[k])*t;
  return {yLow:m('yLow'),yHigh:m('yHigh'),low:m('low'),high:m('high'),taper:m('taper'),hold:m('hold'),nx:m('nx'),nz:m('nz'),s:m('s')};
};
const stepOf=(q,d)=>d<0?0:(q.yHigh-q.yLow)*q.taper*(1-smooth(q.high,q.high+4,d));

/** The lattice: level at the lower road up to the wall, and what lies above carried on at that level (the field adds the step).
 *  Toward a wall's ends its hold lets go with its height, so the ground beyond is the survey's. */
export function gradeWalls(walls,out,{bounds:[w,n],side,step}) {
  for (const {line,box,segs} of walls) {
    const i0=Math.max(0,Math.ceil((box[0]-w)/step)),i1=Math.min(side-1,Math.floor((box[2]-w)/step)),j0=Math.max(0,Math.ceil((box[1]-n)/step)),j1=Math.min(side-1,Math.floor((box[3]-n)/step));
    for (let j=j0;j<=j1;j++) for (let i=i0;i<=i1;i++) {
      const x=w+i*step,z=n+j*step,hit=nearest(line,x,z,segs);
      if (!hit) continue;
      const {d,q}=hit,k=d<0?(1-smooth(q.low,q.low+FADE,-d))*q.hold:(1-smooth(q.high+4,q.high+4+FADE,d))*q.taper;
      const target=d<0?q.yLow:q.yHigh-stepOf(q,d),o=j*side+i;
      if (k>0) out[o]+=(target-out[o])*k;
      // Where the wall runs out the bank it held comes down, and its foot stays off the pavement: it climbs from a metre behind the line.
      if (d>=0 && q.taper<1 && q.hold>0) {
        const bank=q.yLow+(q.yHigh-q.yLow)*Math.min(1,Math.max(0,d-1.2)/Math.max(.8,q.high-2.2));
        if (out[o]>bank) out[o]+=(bank-out[o])*(1-q.taper)*q.hold;
      }
    }
  }
}

/** The field with each wall's step added: sharp at the wall line, the ground above it at the upper level. */
export function withWalls(field,walls) {
  if (!walls.length) return field;
  const step=(x,z)=>{
    let y=0;
    for (const {line,box,segs} of walls) {
      if (x<box[0] || x>box[2] || z<box[1] || z>box[3]) continue;
      const hit=nearest(line,x,z,segs);
      if (hit) y=Math.max(y,stepOf(hit.q,hit.d));
    }
    return y;
  };
  return {...field,base:(x,z)=>field.base(x,z)+step(x,z),height:(x,z,roadway=false)=>field.height(x,z,roadway)+step(x,z)};
}

/** Strips along both faces that the ground is cut along, a slit between them: no triangle of theirs spans the step, and what does is inside the wall. */
const SLIT=.02;
const alongLine=(walls,from,to)=>{
  const out=[];
  for (const {line} of walls) for (let i=1;i<line.length;i++) {
    const a=line[i-1],b=line[i];
    if (a.taper<=0 && b.taper<=0) continue;
    const c=[[a.x+a.nx*from,a.z+a.nz*from],[b.x+b.nx*from,b.z+b.nz*from],[b.x+b.nx*to,b.z+b.nz*to],[a.x+a.nx*to,a.z+a.nz*to]];
    out.push({outer:c,holes:[],kind:'flat',finish:'concrete',box:c.reduce((m,[x,z])=>[Math.min(m[0],x),Math.min(m[1],z),Math.max(m[2],x),Math.max(m[3],z)],[Infinity,Infinity,-Infinity,-Infinity])});
  }
  return out;
};
export const wallStrips=walls=>[...alongLine(walls,-THICK/2-.06,-SLIT),...alongLine(walls,SLIT,THICK/2+.06)];
/** The slit itself: paving that a wall stands on (two pavements pinched together are drawn as one) is parted by it. */
export const wallSlits=walls=>alongLine(walls,-SLIT,SLIT);

/** Metres above a buried foot (40 cm down) and under the cap, a pair for each corner; in centimetres. */
/** Added to the way under the top where a wall has no cap: barriers, parapets. */
export const BARE_TOP=200;
export const wallEdge=list=>({itemSize:2,array:Uint16Array.from(list,v=>Math.max(0,Math.min(65535,Math.round(v*100))))});
/** Cast concrete (the structures' material: pour joints, stains running down) with a parapet that grows with the wall. {meshes, colliders} */
export function buildWalls(walls,tile) {
  const [w,n,e,s]=tile.bounds,mesh=new MeshBuilder('bridge',{castShadow:true}),colliders=[],edges=[];
  // A wall ends square: over its last bays the top comes down in level steps, each as high as the ground behind it needs, never in a slope.
  const h=THICK/2,top=(q,t=q.taper)=>{const rise=q.yHigh-q.yLow;return q.yLow+(rise+PARAPET*smooth(LOW,2,rise))*t;};
  const piece=(a,b,ta,tb)=>{
    // Distances from the buried foot and from the cap, in centimetres.
    const P=(q,o,y)=>[q.x+q.nx*o,y,q.z+q.nz*o,y-q.yLow+.4,(q===a?ta:tb)-y];
    // Each face turned the way it looks (MeshBuilder takes its normal from the corners' order).
    const quad=(pts,dir)=>{const [p0,p1,,p3]=pts,u=[p1[0]-p0[0],p1[1]-p0[1],p1[2]-p0[2]],v=[p3[0]-p0[0],p3[1]-p0[1],p3[2]-p0[2]],nx=u[1]*v[2]-u[2]*v[1],ny=u[2]*v[0]-u[0]*v[2],nz=u[0]*v[1]-u[1]*v[0];
      if (nx*dir[0]+ny*dir[1]+nz*dir[2]<0) pts.reverse();
      mesh.quad(...pts);
      for (const p of pts) edges.push(p[3],p[4]);
    };
    const out=[-(a.nx+b.nx)/2,0,-(a.nz+b.nz)/2],back=[-out[0],0,-out[2]],stepped=a.taper<FULL || b.taper<FULL,behind=q=>stepped?q.yLow-.4:Math.min(q===a?ta:tb,q.yHigh)-.3;
    quad([P(a,-h,a.yLow-.4),P(b,-h,b.yLow-.4),P(b,-h,tb),P(a,-h,ta)],out);
    quad([P(a,-h,ta),P(b,-h,tb),P(b,h,tb),P(a,h,ta)],[0,1,0]);
    quad([P(a,h,behind(a)),P(b,h,behind(b)),P(b,h,tb),P(a,h,ta)],back);
    if (Math.max(ta-a.yLow,tb-b.yLow)>.25) colliders.push({type:'prism',kind:'wall',material:'concrete',y0:Math.min(a.yLow,b.yLow)-.4,y1:Math.max(ta,tb),ring:[P(a,-h,0),P(b,-h,0),P(b,h,0),P(a,h,0)].map(p=>[p[0],p[2]])});
    // The cheek of a wall's end or of a step in its top.
    return (q,y0,dir)=>quad([P(q,-h,y0),P(q,h,y0),P(q,h,q===a?ta:tb),P(q,-h,q===a?ta:tb)],dir);
  };
  for (const {line} of walls) for (let i=1;i<line.length;i++) {
    const a=line[i-1],b=line[i],mx=(a.x+b.x)/2,mz=(a.z+b.z)/2;
    if (mx<w || mx>=e || mz<n || mz>=s || a.taper<=0 && b.taper<=0) continue;
    if (a.taper>=FULL && b.taper>=FULL) {piece(a,b,top(a),top(b));continue;}
    const up=b.taper>a.taper,along=up?[a.x-b.x,0,a.z-b.z]:[b.x-a.x,0,b.z-a.z],c={...at(line,i-.5)},m={...c,x:(a.x+b.x)/2,z:(a.z+b.z)/2};
    // The inner bay as high as its upper end, the outer one as its own upper end.
    const inner=up?b:a,outer=up?a:b,t1=top(inner,inner.taper>=FULL?1:inner.taper),t2=Math.max(top(m),m.yLow+Math.min(.6,t1-m.yLow));
    piece(inner,m,t1,t1)(m,t2,along);
    if (t2-m.yLow>.12) piece(m,outer,t2,t2)(outer,outer.yLow-.4,along);
  }
  const packet=mesh.packet();
  if (packet) packet.extra={aWallEdge:wallEdge(edges)};
  return {meshes:packet?[packet]:[],colliders};
}
