// Heading jumps of the road network built in node from saved road inputs (load.mjs):
//   node tools/roads/curves/metric.mjs --root <src parent dir> --places plymouth,reston [--json out.json]
// Measures, for tiles' own edges: centrelines (edge.points), pavement edges (offsetLine at +-half), painted lines (sections paintLines),
// traffic lanes and their junction links; at vertices and at the joints where one street piece carries on another.
import {readdirSync,readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import path from 'node:path';

const arg=k=>{const i=process.argv.indexOf(`--${k}`);return i>0?process.argv[i+1]:null;};
const root=path.resolve(arg('root') ?? '.'),places=(arg('places') ?? 'plymouth,reston,i394,mpls,vt108').split(',');
const imp=f=>import(pathToFileURL(path.join(root,f)).href);
const {buildNetwork,heading,isMinor}=await imp('src/gen/roads/network.js');
const {buildLanes}=await imp('src/gen/roads/lanes.js');
const {offsetLine,project}=await imp('src/core/line.js');
const {paintLines}=await imp('src/gen/roads/sections.js');

const DEG=180/Math.PI;
// Turns (degrees) at the vertices of a line, ignoring steps shorter than 5 cm.
// Also counts kinks into out.kinks: places where more than 2 deg of turn falls within 2 m and that is over a third of the turn within 15 m
// either side (a smooth curve spreads its turn; a corner of a sensible radius too, over its length).
function turns(points,out,minLen=.05) {
  const p=[points[0]];
  for (const q of points.slice(1)) if (Math.hypot(q[0]-p.at(-1)[0],q[1]-p.at(-1)[1])>minLen) p.push(q);
  const s=[0],t=[];
  for (let i=1;i<p.length;i++) s.push(s[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));
  for (let i=1;i<p.length-1;i++) {
    const ux=p[i][0]-p[i-1][0],uz=p[i][1]-p[i-1][1],vx=p[i+1][0]-p[i][0],vz=p[i+1][1]-p[i][1];
    t[i]=Math.atan2(ux*vz-uz*vx,ux*vx+uz*vz)*DEG;
    out.push(Math.abs(t[i]));
  }
  let lastKink=-Infinity;
  for (let i=1;i<p.length-1;i++) {
    let near=0,wide=0;
    for (let j=i;j>=1 && s[i]-s[j]<=15;j--) {wide+=Math.abs(t[j]);if (s[i]-s[j]<=1) near+=t[j];}
    for (let j=i+1;j<p.length-1 && s[j]-s[i]<=15;j++) {wide+=Math.abs(t[j]);if (s[j]-s[i]<=1) near+=t[j];}
    if (Math.abs(near)>2 && Math.abs(near)>wide/3 && s[i]-lastKink>2) {out.kinks=(out.kinks ?? 0)+1;lastKink=s[i];}
  }
  return p;
}
const lengthOf=p=>{let s=0;for (let i=1;i<p.length;i++) s+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);return s;};
const dirEnd=(p,end)=>{
  const a=end?p.at(-2):p[0],b=end?p.at(-1):p[1],l=Math.hypot(b[0]-a[0],b[1]-a[1]) || 1;
  return [(b[0]-a[0])/l,(b[1]-a[1])/l];
};
const angle=(u,v)=>Math.abs(Math.atan2(u[0]*v[1]-u[1]*v[0],u[0]*v[0]+u[1]*v[1]))*DEG;
function stats(list,km) {
  const kinks=list.kinks ?? 0;
  const s=list.toSorted((a,b)=>a-b),q=f=>s.length?s[Math.min(s.length-1,Math.floor(s.length*f))]:0;
  return {n:s.length,over2:+(100*s.filter(v=>v>2).length/(s.length || 1)).toFixed(2),over5:+(100*s.filter(v=>v>5).length/(s.length || 1)).toFixed(2),
    kinks,...(km?{kinks_per_km:+(kinks/km).toFixed(2)}:{}),p99:+q(.99).toFixed(2),max:+(s.at(-1) ?? 0).toFixed(1)};
}

const report={};
for (const place of places) {
  const dir=path.resolve(`${process.env.ROAD_PLACES ?? 'work/roads-a/places'}/${place}`);
  const acc={paintKm:0,centre:[],centreJoint:[],edgesL:[],edgesR:[],folds:0,paint:[],paintJoint:[],lane:[],laneJoint:[],backLinks:0,links:0,km:0,laneKm:0,ms:0,vertices:0,laneVertices:0};
  for (const file of readdirSync(dir).filter(f=>f.endsWith('.json')).sort()) {
    const t=JSON.parse(readFileSync(path.join(dir,file),'utf8'));
    const [w,n,e,s]=t.bounds,inside=p=>p[0]>=w && p[0]<e && p[1]>=n && p[1]<s;
    const t0=performance.now();
    const net=buildNetwork(t.roads,null,t.buildings,t.padded,t.origin,null);
    const {lanes,links}=buildLanes(net,new Map(),t.bounds);
    acc.ms+=performance.now()-t0;
    const own=net.edges.filter(q=>inside(q.points[q.points.length>>1]));
    for (const edge of own) {
      const p=turns(edge.points,acc.centre);
      acc.vertices+=p.length;acc.km+=lengthOf(p)/1000;
      if (isMinor(edge)) continue;
      for (const [side,list] of [[-1,acc.edgesL],[1,acc.edgesR]]) {
        const o=offsetLine(edge.points,side*edge.half);
        turns(o,list);
        // A fold: a step of the offset line that runs against the centreline beside it.
        for (let i=1;i<o.length;i++) {
          const ox=o[i][0]-o[i-1][0],oz=o[i][1]-o[i-1][1];
          if (Math.hypot(ox,oz)<.02) continue;
          const q=project(edge.points,(o[i][0]+o[i-1][0])/2,(o[i][1]+o[i-1][1])/2);
          if (q && q.dx*ox+q.dz*oz<0) acc.folds++;
        }
      }
      // Painted lines: the quads paintLines lays, followed one to the next.
      const verts=[],index=[];
      const paint={inside:()=>true,vertex:(x,z)=>{verts.push([x,z]);return verts.length-1;},index};
      try {paintLines(paint,edge,0,edge.length);} catch {continue;}
      let line=null;
      for (let k=0;k<index.length;k+=6) {
        const [a,b,c,,d]=[index[k],index[k+1],index[k+2],index[k+3],index[k+4]];
        const u=[(verts[a][0]+verts[b][0])/2,(verts[a][1]+verts[b][1])/2],v=[(verts[c][0]+verts[d][0])/2,(verts[c][1]+verts[d][1])/2];
        if (line && Math.hypot(line.at(-1)[0]-u[0],line.at(-1)[1]-u[1])<.03) line.push(v);
        else {if (line) turns(line,acc.paint);line=[u,v];}
      }
      if (line) turns(line,acc.paint);
      acc.paintKm+=index.length/6*1.6/1000;
    }
    // Joints: two pieces that carry one street on (straight within 30 deg at 9 m), the turn between their end segments.
    for (const node of net.nodes.values()) {
      if (!inside([node.x,node.z])) continue;
      const list=node.edges.filter(q=>q.edge.service!=='driveway');
      for (let i=0;i<list.length;i++) for (let j=i+1;j<list.length;j++) {
        const A=list[i],B=list[j],ha=heading(A.edge,A.out?'a':'b'),hb=heading(B.edge,B.out?'a':'b');
        if (-(ha[0]*hb[0]+ha[1]*hb[1])<Math.cos(30/DEG) || A.edge.cls!==B.edge.cls) continue;
        const da=A.out?dirEnd(A.edge.points,false).map(v=>-v):dirEnd(A.edge.points,true),db=B.out?dirEnd(B.edge.points,false):dirEnd(B.edge.points,true).map(v=>-v);
        acc.centreJoint.push(angle(da,db));
      }
    }
    // Lanes: vertices, and where a lane runs on into the next (through any link).
    const byId=new Map([...lanes,...links].map(l=>[l.id,l]));
    for (const lane of lanes) {
      const p=turns(lane.points.map(q=>[q[0],q[1]]),acc.lane);
      acc.laneVertices+=p.length;acc.laneKm+=lengthOf(p)/1000;
    }
    for (const link of links) {
      const a=byId.get(link.from),b=byId.get(link.to);
      if (!a || !b) continue;
      acc.links++;
      const pts=link.points.map(q=>[q[0],q[1]]),gap=Math.hypot(pts.at(-1)[0]-pts[0][0],pts.at(-1)[1]-pts[0][1]);
      const da=dirEnd(a.points.map(q=>[q[0],q[1]]),true),db=dirEnd(b.points.map(q=>[q[0],q[1]]),false);
      // Straight on: the turn from one lane into the next, over the link.
      if (link.turn==='s') {
        if (gap<.05) acc.laneJoint.push(angle(da,db));
        else acc.laneJoint.push(Math.max(angle(da,dirEnd(pts,false)),angle(dirEnd(pts,true),db)));
      }
      // A link that sets off backwards from where its lane ends.
      if (gap>.05 && ((pts.at(-1)[0]-pts[0][0])*da[0]+(pts.at(-1)[1]-pts[0][1])*da[1])<-.05) acc.backLinks++;
    }
  }
  const both=[...acc.edgesL,...acc.edgesR];both.kinks=(acc.edgesL.kinks ?? 0)+(acc.edgesR.kinks ?? 0);
  report[place]={centre:stats(acc.centre,acc.km),centreJoints:stats(acc.centreJoint),pavementEdges:stats(both,acc.km*2),folds:acc.folds,paint:stats(acc.paint,acc.paintKm),
    lanes:stats(acc.lane,acc.laneKm),laneJoints:stats(acc.laneJoint),links:acc.links,backLinks:acc.backLinks,km:+acc.km.toFixed(1),verticesPerKm:Math.round(acc.vertices/acc.km),laneVerticesPerKm:Math.round(acc.laneVertices/acc.laneKm),ms:Math.round(acc.ms)};
  console.log(place,JSON.stringify(report[place]));
}
if (arg('json')) writeFileSync(arg('json'),JSON.stringify(report,null,1));
