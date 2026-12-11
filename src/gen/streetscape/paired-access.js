import {extent,overlaps} from '../../data/geography.js';

// Two service ways can share a single broad throat. Work in the frame of
// the short arterial segment between them. Stop at the first bend back
// toward the street, even when a mapped way loops through the entire lot.
function arm(node,main) {
  if (node.edges.length!==3) return;
  const branch=node.edges.find(({edge:e})=>e.cls==='service');
  if (!branch || !node.edges.some(({edge:e})=>e!==main && e.cls===main.cls && e.name===main.name)) return;
  const {edge:e,out}=branch;
  if (e.bridge || e.tunnel || e.indoor || e.half>3.6 || e.length<22) return;
  return {edge:e,points:out?e.points:e.points.toReversed()};
}

function profile(points,project) {
  const line=[];
  for (const p of points) {
    const [s,u]=project(p);
    if (line.length && s<=line.at(-1)[0]) break;
    line.push([s,u]);
    if (s>52) break;
  }
  return s=>{
    const i=line.findIndex(p=>p[0]>=s);
    if (i<1) return NaN;
    const [a,b]=line[i-1],[c,d]=line[i];
    return b+(d-b)*(s-a)/(c-a);
  };
}

// Require both bright rims and darker flanking lanes. A single stop bar,
// driveway apron or vehicle is not evidence of a long raised strip.
function separator(rows,light) {
  let best;
  for (const half of [.65,.9,1.15]) for (let delta=-.8;delta<=.81;delta+=.2) {
    let start=0,score=0,count=0,miss=0;
    for (const {s,mid,lo,hi} of rows) {
      const u=mid+delta;
      if (u-half<lo || u+half>hi) {score=count=miss=0;continue;}
      const contrast=Math.min(light(s,u-half),light(s,u+half))-
        Math.max(light(s,u-half-1.45),light(s,u+half+1.45));
      if (!(contrast>12)) {
        if (++miss>2) score=count=0;
        continue;
      }
      if (!count) start=s;
      miss=0;
      score+=Math.min(45,contrast);
      count++;
      if (count>=10 && count>=.68*(s-start+1) && (!best || score>best.score))
        best={start,end:s,half,delta,score};
    }
  }
  return best;
}

export function pairedAccess(main,photo,walks) {
  if (!photo?.color || !main.curbed || !main.oneway || main.bridge || main.tunnel ||
      main.rank<4 || main.length<4 || main.length>14) return;
  const a=arm(main.a,main),b=arm(main.b,main);
  if (!a || !b || !(a.edge.oneway || b.edge.oneway) || a.edge===b.edge) return;
  const [x,z]=main.points[0],[x1,z1]=main.points.at(-1),len=Math.hypot(x1-x,z1-z);
  if (len<4) return;
  const dx=(x1-x)/len,dz=(z1-z)/len;
  const side=Math.sign((a.points[1][1]-z)*dx-(a.points[1][0]-x)*dz);
  const at=(s,u)=>[x+dx*u-side*dz*s,z+dz*u+side*dx*s];
  const project=([X,Z])=>[side*((Z-z)*dx-(X-x)*dz),(X-x)*dx+(Z-z)*dz];
  const l=profile(a.points,project),r=profile(b.points,project);
  const rows=[];
  for (let s=Math.ceil(main.half+6);s<=50;s++) {
    const p=l(s),q=r(s);
    if (!(q-p>=6 && q-p<=13) || (rows.length &&
        Math.max(Math.abs(p-rows.at(-1).p),Math.abs(q-rows.at(-1).q))>.32)) break;
    rows.push({s,p,q,mid:(p+q)/2,lo:p+a.edge.half-.15,hi:q-b.edge.half+.15});
  }
  if (rows.length<13) return;
  const rgb=[];
  const light=(s,u)=>{
    const c=photo.color(...at(s,u),rgb);
    return c?(c[0]+c[1]+c[2])/3:NaN;
  };
  const fit=separator(rows,light);
  if (!fit) return;
  const {start,end,half,delta}=fit;
  const stations=rows.filter(row=>row.s>=start && row.s<=end);
  const mean=k=>stations.reduce((sum,row)=>sum+row[k],0)/stations.length;
  const p=mean('p'),q=mean('q'),mid=mean('mid')+delta,lo=p-a.edge.half,hi=q+b.edge.half;
  if (stations.some(row=>mid-half<row.lo || mid+half>row.hi ||
      Math.abs(row.p-p)>.85 || Math.abs(row.q-q)>.85)) return;
  // Fit one straight body with tangent semicircles. Keep the actual
  // entrance open for turning cars ahead of the first supported section.
  const ring=[];
  for (const [s,sign] of [[start,-1],[end,1]]) for (let i=0;i<=12;i++) {
    const t=i*Math.PI/12;
    ring.push(at(s+sign*half*Math.sin(t),mid+sign*half*Math.cos(t)));
  }
  const [cx,cz]=at((start+end)/2,mid);
  const island={outer:ring,box:extent(ring),holes:[],x:cx,z:cz,form:'splitter',
    fill:'concrete',pale:true,curb:.15,mound:0,apron:.17};
  const rims=[],paths=[];
  for (const [u,sign] of [[lo,-1],[hi,1]]) {
    const radius=Math.min(4,start-main.half-1);
    const rim=width=>Array.from({length:17},(_,i)=>{
      const t=i*Math.PI/32;
      return at(main.half+radius-(radius-width)*Math.cos(t),u+sign*(radius-(radius-width)*Math.sin(t)));
    }).concat([at(end+half,u+sign*width)]);
    const inner=rim(0);
    rims.push(inner);
    // Continue an existing side path around the return only if the
    // mapped walk runs beside this arm and the photo also shows paving.
    const box=extent(inner);
    const walk=walks.find(w=>overlaps(w.path.box,box,4) && w.path.points.some((point,i,line)=>{
      if (!i) return false;
      const [s0,u0]=project(line[i-1]),[s1,u1]=project(point);
      return Math.min(s0,s1)<=start+3 && Math.max(s0,s1)>=end-3 &&
        Math.abs(u0-u1)<2 && Math.abs((u0+u1)/2-u-sign)<1.5;
    }));
    if (!walk) continue;
    const bright=d=>stations.filter(({s})=>light(s,u+sign*d)>light(s,u-sign*1.5)+15).length>stations.length*.6;
    if (!bright(1.3)) continue;
    let width=Math.min(2.6,walk.half*2+.4);
    while (width+.4<radius-.25 && bright(width+.25)) width+=.4;
    paths.push({outer:[...inner,...rim(width).reverse()]});
  }
  const outer=[at(0,lo),...rims[0],...rims[1].reverse(),at(0,hi)];
  return {outer,walks:paths,islands:[island]};
}
