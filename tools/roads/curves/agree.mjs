// Do neighbouring tiles draw a street alike? For every edge two tiles both build, the largest distance between their centrelines
// near the seam those tiles share (within 100 m of either tile's box): node tools/roads/curves/agree.mjs --root <tree> --place plymouth
import {readdirSync,readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import path from 'node:path';

const arg=(k,d)=>{const i=process.argv.indexOf(`--${k}`);return i>0?process.argv[i+1]:d;};
const root=path.resolve(arg('root','.')),places=arg('places','plymouth,reston,i394,mpls,vt108').split(',');
const {buildNetwork}=await import(pathToFileURL(path.join(root,'src/gen/roads/network.js')).href);
const {project}=await import(pathToFileURL(path.join(root,'src/core/line.js')).href);
const report={};
for (const place of places) {
  const dir=path.resolve(`${process.env.ROAD_PLACES ?? 'work/roads-a/places'}/${place}`),tiles=[];
  for (const file of readdirSync(dir).filter(f=>f.endsWith('.json')).sort()) {
    const t=JSON.parse(readFileSync(path.join(dir,file),'utf8'));
    tiles.push({t,net:buildNetwork(t.roads,null,t.buildings,t.padded,t.origin,null)});
  }
  const gaps=[];let worst=null;
  for (let i=0;i<tiles.length;i++) for (let j=i+1;j<tiles.length;j++) {
    const A=tiles[i],B=tiles[j],[w,n,e,s]=A.t.padded,[W,N,E,S]=B.t.padded;
    // Only neighbours, and only where both draw: the overlap of their padded boxes.
    const box=[Math.max(w,W),Math.max(n,N),Math.min(e,E),Math.min(s,S)];
    if (box[0]>=box[2] || box[1]>=box[3]) continue;
    const inBox=p=>p[0]>=box[0] && p[0]<=box[2] && p[1]>=box[1] && p[1]<=box[3];
    const byId=new Map(B.net.edges.map(q=>[q.id,q]));
    for (const ea of A.net.edges) {
      const eb=byId.get(ea.id);
      if (!eb) continue;
      let most=0,at=null;
      for (const p of ea.points) if (inBox(p)) {const q=project(eb.points,p[0],p[1]);if (q && q.distance>most) {most=q.distance;at=p;}}
      for (const p of eb.points) if (inBox(p)) {const q=project(ea.points,p[0],p[1]);if (q && q.distance>most) {most=q.distance;at=p;}}
      gaps.push(most);
      if (!worst || most>worst.d) worst={d:+most.toFixed(3),id:ea.id,at:at?.map(v=>+v.toFixed(1)),tiles:[A.t.tx+','+A.t.tz,B.t.tx+','+B.t.tz]};
    }
  }
  const s=gaps.toSorted((a,b)=>a-b),q=f=>+(s[Math.floor(s.length*f)] ?? 0).toFixed(3);
  report[place]={shared:gaps.length,over1cm:gaps.filter(g=>g>.01).length,over10cm:gaps.filter(g=>g>.1).length,p99:q(.99),max:q(.9999),worst};
  console.log(place,JSON.stringify(report[place]));
}
