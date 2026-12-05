// Retaining walls between roads side by side at different grades (a freeway and its frontage road, a street cut below another).
// Where the survey drops more between the two than an ordinary 2:1 bank can take in the room between their pavements, a wall
// stands just off the lower road's edge: below it the lower road's level, above it the upper ground, and between them a true
// step in the height field (withWalls), not a blurred slope. Pure: network, elevation and tile in; plan, grade, field, packets out.
import {samples,project} from '../../core/line.js';
import {MeshBuilder} from '../../core/packets.js';
import {overlaps} from '../../data/geography.js';
import {hashPoint} from '../../core/rng.js';
import {fixedOf} from '../../core/fixed.js';

const STEP=3,RISE=1.8,GAP=16,PARAPET=.9,THICK=.4,FADE=6,LEAST=4;
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};

/** [{line:[{x,z,s,nx,nz (toward the high side),low,high,yLow,yHigh,taper}], box}] */
export function planWalls(tile,network) {
  const height=tile.rawHeight,edges=network.edges.filter(e=>!e.bridge && !e.tunnel && e.points?.length>1 && e.half>=2 && !e.foot && e.service!=='driveway' && e.service!=='parking_aisle');
  const walls=[];
  for (const a of edges) {
    if (!overlaps(a.box,tile.padded,24)) continue;
    const others=edges.filter(b=>b!==a && overlaps(b.box,a.box,GAP+a.half+b.half));
    if (!others.length) continue;
    let run=null;
    const flush=()=>{if (run && run.list.length>=LEAST) walls.push(finish(run.list));run=null;};
    for (const p of samples(a.points,STEP)) {
      let hit=null;
      for (const b of others) {
        const q=project(b.points,p.x,p.z);
        if (!q || Math.abs(q.dx*p.dx+q.dz*p.dz)<.9) continue;
        const gap=q.distance-a.half-b.half,yLow=height(p.x,p.z),yHigh=height(q.x,q.z),rise=yHigh-yLow;
        // Room for a bank: twice the rise across, and a metre at its foot.
        if (gap<1 || gap>GAP || rise<RISE || gap>2*rise+1) continue;
        if (!hit || rise>hit.rise) hit={b,q,gap,rise,yLow,yHigh};
      }
      if (!hit) {flush();continue;}
      const side=Math.sign((hit.q.x-p.x)*-p.dz+(hit.q.z-p.z)*p.dx) || 1,nx=-p.dz*side,nz=p.dx*side,w=Math.min(.8,hit.gap*.3),o=a.half+w;
      if (run && (run.b!==hit.b || run.side!==side)) flush();
      run??={b:hit.b,side,list:[]};
      run.list.push({x:p.x+nx*o,z:p.z+nz*o,nx,nz,low:2*a.half+w,high:hit.gap-w+2*hit.b.half,yLow:hit.yLow,yHigh:hit.yHigh});
    }
    flush();
  }
  return walls;
}
function finish(list) {
  // Levels along the wall eased over neighbours; the wall comes down to nothing over its last metres.
  const ease=k=>{const out=list.map((q,i)=>{let s=0,n=0;for (let j=Math.max(0,i-1);j<=Math.min(list.length-1,i+1);j++) {s+=list[j][k];n++;}return s/n;});out.forEach((v,i)=>list[i][k+'E']=v);};
  ease('yLow');ease('yHigh');
  let s=0;
  const line=list.map((q,i)=>{if (i) s+=Math.hypot(q.x-list[i-1].x,q.z-list[i-1].z);return {...q,yLow:q.yLowE,yHigh:q.yHighE,s};});
  const L=s;
  for (const q of line) q.taper=smooth(0,FADE,q.s)*smooth(0,FADE,L-q.s);
  // Carried past both ends at nothing, so what lies beyond meets the ordinary ground.
  const a=line[0],b=line.at(-1),da=[a.x-line[1].x,a.z-line[1].z],db=[b.x-line.at(-2).x,b.z-line.at(-2).z],la=Math.hypot(...da) || 1,lb=Math.hypot(...db) || 1;
  line.unshift({...a,x:a.x+da[0]/la*FADE,z:a.z+da[1]/la*FADE,s:-FADE,taper:0});
  line.push({...b,x:b.x+db[0]/lb*FADE,z:b.z+db[1]/lb*FADE,s:L+FADE,taper:0});
  const reach=Math.max(...line.map(q=>Math.max(q.low,q.high)))+FADE+4;
  const box=line.reduce((m,q)=>[Math.min(m[0],q.x-reach),Math.min(m[1],q.z-reach),Math.max(m[2],q.x+reach),Math.max(m[3],q.z+reach)],[Infinity,Infinity,-Infinity,-Infinity]);
  return {line,box,length:L};
}

/** Nearest point of a wall's line: {d (signed, + toward the high side), u (fractional index)} */
function nearest(line,x,z) {
  let best=null;
  for (let i=1;i<line.length;i++) {
    const a=line[i-1],b=line[i],dx=b.x-a.x,dz=b.z-a.z,l2=dx*dx+dz*dz || 1,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/l2)),px=a.x+dx*t,pz=a.z+dz*t,d=Math.hypot(x-px,z-pz);
    if (!best || d<best.dist) best={dist:d,u:i-1+t,px,pz};
  }
  const q=at(line,best.u);
  return {d:best.dist*(Math.sign((x-best.px)*q.nx+(z-best.pz)*q.nz) || 1),u:best.u,q};
}
const at=(line,u)=>{
  const i=Math.min(line.length-2,Math.floor(u)),t=u-i,a=line[i],b=line[i+1],m=k=>a[k]+(b[k]-a[k])*t;
  return {yLow:m('yLow'),yHigh:m('yHigh'),low:m('low'),high:m('high'),taper:m('taper'),nx:m('nx'),nz:m('nz'),s:m('s')};
};
const stepOf=(q,d)=>d<0?0:(q.yHigh-q.yLow)*q.taper*(1-smooth(q.high,q.high+4,d));

/** The lattice: level at the lower road up to the wall, and what lies above carried on at that level (the field adds the step). */
export function gradeWalls(walls,out,{bounds:[w,n],side,step}) {
  for (const {line,box} of walls) {
    const i0=Math.max(0,Math.ceil((box[0]-w)/step)),i1=Math.min(side-1,Math.floor((box[2]-w)/step)),j0=Math.max(0,Math.ceil((box[1]-n)/step)),j1=Math.min(side-1,Math.floor((box[3]-n)/step));
    for (let j=j0;j<=j1;j++) for (let i=i0;i<=i1;i++) {
      const x=w+i*step,z=n+j*step,{d,q}=nearest(line,x,z),along=q.taper>0?1:0;
      const k=(d<0?1-smooth(q.low,q.low+FADE,-d):1-smooth(q.high+4,q.high+4+FADE,d))*Math.max(along,smooth(-FADE,0,Math.min(q.s,line.at(-1).s-q.s)));
      if (k<=0) continue;
      const target=d<0?q.yLow:q.yHigh-stepOf(q,d),o=j*side+i;
      out[o]+=(target-out[o])*k;
    }
  }
}

/** The field with each wall's step added: sharp at the wall line, the ground above it at the upper level. */
export function withWalls(field,walls) {
  if (!walls.length) return field;
  const step=(x,z)=>{
    let y=0;
    for (const {line,box} of walls) {
      if (x<box[0] || x>box[2] || z<box[1] || z>box[3]) continue;
      const {d,q}=nearest(line,x,z);
      y+=stepOf(q,d);
    }
    return y;
  };
  return {...field,base:(x,z)=>field.base(x,z)+step(x,z),height:(x,z,roadway=false)=>field.height(x,z,roadway)+step(x,z)};
}

/** Strips the ground is cut along, so no triangle of it spans the step: the wall stands on them. */
export function wallStrips(walls) {
  const out=[];
  for (const {line} of walls) for (let i=1;i<line.length;i++) {
    const a=line[i-1],b=line[i];
    if (a.taper<=0 && b.taper<=0) continue;
    const h=THICK/2+.06,c=[[a.x-a.nx*h,a.z-a.nz*h],[b.x-b.nx*h,b.z-b.nz*h],[b.x+b.nx*h,b.z+b.nz*h],[a.x+a.nx*h,a.z+a.nz*h]];
    out.push({outer:c,holes:[],kind:'flat',finish:'concrete',box:c.reduce((m,[x,z])=>[Math.min(m[0],x),Math.min(m[1],z),Math.max(m[2],x),Math.max(m[3],z)],[Infinity,Infinity,-Infinity,-Infinity])});
  }
  return out;
}

/** Cast concrete with a parapet; in humid country much of it under ivy. {meshes, colliders} */
export function buildWalls(walls,tile) {
  const [w,n,e,s]=tile.bounds,mesh=new MeshBuilder('bridgeSteel',{color:true,castShadow:true}),colliders=[],r=tile.region ?? {};
  const ivy=r.arid?0:/^(southeast|florida|south|northwest|california)$/.test(r.biome) || r.biome==='texas' && r.lon>-97.6?.62:.28;
  const CONCRETE=[.6,.585,.55],LEAF=[[.13,.2,.08],[.17,.25,.1],[.1,.16,.07]];
  for (const {line} of walls) for (let i=1;i<line.length;i++) {
    const a=line[i-1],b=line[i],mx=(a.x+b.x)/2,mz=(a.z+b.z)/2;
    if (mx<w || mx>=e || mz<n || mz>=s || a.taper<=0 && b.taper<=0) continue;
    const top=q=>q.yLow+(q.yHigh-q.yLow+PARAPET)*q.taper,h=THICK/2;
    const P=(q,o,y)=>[q.x+q.nx*o,y,q.z+q.nz*o];
    const ta=top(a),tb=top(b),seed=hashPoint(...fixedOf(mx,mz,tile.origin),131)/4294967296,leafy=seed<ivy,tone=leafy?LEAF[Math.floor(seed*97)%3]:CONCRETE;
    // Ivy climbs from the foot and thins toward the top.
    const split=leafy?.45+.4*((seed*7.3)%1):0;
    // Each face turned the way it looks (MeshBuilder takes its normal from the corners' order).
    const quad=(pts,dir,c)=>{const [p0,p1,,p3]=pts,u=[p1[0]-p0[0],p1[1]-p0[1],p1[2]-p0[2]],v=[p3[0]-p0[0],p3[1]-p0[1],p3[2]-p0[2]],nx=u[1]*v[2]-u[2]*v[1],ny=u[2]*v[0]-u[0]*v[2],nz=u[0]*v[1]-u[1]*v[0];
      if (nx*dir[0]+ny*dir[1]+nz*dir[2]<0) pts.reverse();mesh.quad(...pts,null,c);};
    const out=[-(a.nx+b.nx)/2,0,-(a.nz+b.nz)/2],back=[-out[0],0,-out[2]];
    const face=(y0a,y0b,y1a,y1b,c)=>quad([P(a,-h,y0a),P(b,-h,y0b),P(b,-h,y1b),P(a,-h,y1a)],out,c);
    if (leafy) {face(a.yLow-.4,b.yLow-.4,a.yLow+(ta-a.yLow)*split,b.yLow+(tb-b.yLow)*split,tone);face(a.yLow+(ta-a.yLow)*split,b.yLow+(tb-b.yLow)*split,ta,tb,CONCRETE);}
    else face(a.yLow-.4,b.yLow-.4,ta,tb,CONCRETE);
    quad([P(a,-h,ta),P(b,-h,tb),P(b,h,tb),P(a,h,ta)],[0,1,0],CONCRETE);
    quad([P(a,h,a.yHigh-.3),P(b,h,b.yHigh-.3),P(b,h,tb),P(a,h,ta)],back,CONCRETE);
    colliders.push({type:'prism',kind:'wall',material:'concrete',y0:Math.min(a.yLow,b.yLow)-.4,y1:Math.max(ta,tb),ring:[P(a,-h,0),P(b,-h,0),P(b,h,0),P(a,h,0)].map(p=>[p[0],p[2]])});
  }
  return {meshes:[mesh.packet()].filter(Boolean),colliders};
}
