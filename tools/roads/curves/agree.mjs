// Do neighbouring tiles draw a street alike? For every edge two tiles both build, the largest distance between their centrelines
// in the overlap of their padded boxes. Run node tools/roads/curves/agree.mjs --root <tree> --places plymouth
import {readdirSync,readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import path from 'node:path';

const arg=(k,d)=>{const i=process.argv.indexOf(`--${k}`);return i>0?process.argv[i+1]:d;};
const root=path.resolve(arg('root','.')),places=arg('places','plymouth,reston,i394,mpls,vt108').split(',');
const {buildNetwork}=await import(pathToFileURL(path.join(root,'src/gen/roads/network.js')).href);
const {project}=await import(pathToFileURL(path.join(root,'src/core/line.js')).href);
const report={};
// A long straight may span the overlap without either vertex falling inside.
// Clip to each side of the common window before projecting onto the other line.
function* clipped(points,box) {
  for (let i=1;i<points.length;i++) {
    const a=points[i-1],b=points[i];
    let lo=0,hi=1;
    for (let k=0;k<2;k++) {
      const d=b[k]-a[k];
      if (!d) {if (a[k]<box[k] || a[k]>box[k+2]) hi=-1;continue;}
      const u=(box[k]-a[k])/d,v=(box[k+2]-a[k])/d;
      lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v));
    }
    if (lo>hi) continue;
    const at=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
    if (i===1 || lo>0 || a[0]===box[0] || a[1]===box[1] || a[0]===box[2] || a[1]===box[3]) yield at(lo);
    yield at(hi);
  }
}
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
    const byId=new Map(B.net.edges.map(q=>[q.id,q]));
    for (const ea of A.net.edges) {
      const eb=byId.get(ea.id);
      if (!eb) continue;
      let most=-1,at=null;
      for (const [a,b] of [[ea,eb],[eb,ea]]) for (const p of clipped(a.points,box)) {
        const q=project(b.points,p[0],p[1]);
        if (q && q.distance>most) {most=q.distance;at=p;}
      }
      if (most<0) continue;
      gaps.push(most);
      if (!worst || most>worst.d) worst={d:+most.toFixed(3),id:ea.id,at:at?.map(v=>+v.toFixed(1)),tiles:[A.t.tx+','+A.t.tz,B.t.tx+','+B.t.tz]};
    }
  }
  const s=gaps.toSorted((a,b)=>a-b),q=f=>+(s[Math.floor(s.length*f)] ?? 0).toFixed(3);
  report[place]={shared:gaps.length,over1cm:gaps.filter(g=>g>.01).length,over10cm:gaps.filter(g=>g>.1).length,p99:q(.99),max:worst?.d ?? null,worst};
  console.log(place,JSON.stringify(report[place]));
}
