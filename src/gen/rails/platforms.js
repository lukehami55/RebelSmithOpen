import {sitesOf} from '../../data/sites.js';
import {overlaps} from '../../data/geography.js';
import {project} from '../../core/line.js';
import {rectFrame} from '../recreation/geometry.js';
import {at,piece} from '../industry/recipe.js';

function tracksNear(tile,x,z,reach) {
  return (tile.vectors.rails ?? []).filter(r=>overlaps(r.box,[x-reach,z-reach,x+reach,z+reach]) && !r.tunnel && !r.bridge && !/subway/.test(r.kind))
    .map(r=>({...project(r.points,x,z),kind:r.kind})).filter(q=>q.distance<reach).sort((a,b)=>a.distance-b.distance);
}
function section(f,ring,u) {
  const vs=[];
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const [a,b]=ring[i],[c,d]=ring[j];
    if ((a>u)!==(c>u)) vs.push(b+(d-b)*(u-a)/(c-a));
  }
  vs.sort((a,b)=>a-b);
  if (vs.length!==2 || vs[1]-vs[0]<1.5 || vs[1]-vs[0]>17) return null;
  return {pos:f.at(u,(vs[0]+vs[1])/2),w:vs[1]-vs[0]};
}
export function readPlatforms(tile) {
  const sites=sitesOf(tile,'platform').filter(q=>q.raw?.bus!=='yes' && q.cls!=='bus_stop' && q.raw?.highway!=='bus_stop' &&
    q.raw?.subway!=='yes' && q.raw?.location!=='underground'),out=[],seen=new Set();
  const stations=sites.filter(q=>q.point && /station|halt|tram_stop/.test(q.cls));
  for (const q of sites) {
    if (!q.outer && !q.points || !overlaps(q.box,tile.bounds,28)) continue;
    const key=q.box.map(Math.round).join(',');
    if (seen.has(key)) continue;seen.add(key);
    const f=rectFrame(q.outer ?? q.points);
    if (f.hu<8 || f.hv>24) continue;
    const ring=q.outer?.map(p=>f.local(...p)),n=Math.max(1,Math.ceil(2*f.hu/12)),l=2*f.hu/n;
    const station=stations.map(s=>({s,d:Math.hypot(s.point[0]-f.x,s.point[1]-f.z)})).sort((a,b)=>a.d-b.d)[0];
    for (let i=0;i<n;i++) {
      const u=-f.hu+(i+.5)*l,sec=ring?section(f,ring,u):{pos:f.at(u,0),w:3};
      if (!sec) continue;
      const [x,z]=sec.pos,near=tracksNear(tile,x,z,sec.w/2+7),t=near[0];
      if (!t || Math.abs(t.dx*f.ux+t.dz*f.uz)<.91 || t.distance<sec.w/2+1.05) continue;
      const side=(t.x-x)*f.uz-(t.z-z)*f.ux,sign=side>0?-1:1,yaw=Math.atan2(f.ux*sign,f.uz*sign);
      const island=near.slice(1).some(v=>((v.x-x)*f.uz-(v.z-z)*f.ux)*side<0 && v.distance<sec.w/2+4.3);
      const tag=q.raw?.['platform:height'] ?? q.raw?.height;
      const metres=parseFloat(tag)*(/cm/i.test(tag ?? '')?.01:/in/i.test(tag ?? '')?.0254:1);
      const height=metres>0 && metres<=1.3?metres:/high/.test(q.raw?.platform ?? '')?1.22:/tram|light/.test(t.kind)?.35:.24;
      out.push({x,z,yaw,w:sec.w,l,height:Math.min(1.24,height),island,i,n,end:i===0?-sign:i===n-1?sign:0,
        canopy:q.raw?.shelter!=='no' && Math.abs((i+.5)/n-.5)<(q.raw?.shelter==='yes'?.21:.1),
        finish:q.raw?.surface==='asphalt'?'dark':'concrete',roof:'steel',name:q.name || (station?.d<220?station.s.name:''),confidence:.98});
    }
  }
  // A station point alone needs a long, level, non-green strip beside a passenger track.
  for (const q of stations) {
    if (out.some(p=>Math.hypot(p.x-q.point[0],p.z-q.point[1])<185) || !tile.imagery || !overlaps(q.box,tile.bounds,35)) continue;
    const t=tracksNear(tile,...q.point,18)[0];if (!t) continue;
    for (const sign of [-1,1]) {
      const yaw=Math.atan2(t.dx*sign,t.dz*sign),[x,z]=at(t.x,t.z,yaw,4.45,0);
      const im=tile.imagery;
      const strip=[-20,-12,-5,0,6,14,21].every(v=>{
        const p=at(x,z,yaw,0,v),c=im.color(...p),e=im.color(...at(x,z,yaw,3.5,v));
        return c && e && Math.min(...c)>119 && Math.max(...c)-Math.min(...c)<42 &&
          (im.ndvi?.(...p) ?? 0)<.18 && Math.abs(c[0]-e[0])>24;
      });
      if (strip) for (let i=0;i<4;i++) {
        const [a,b]=at(x,z,yaw,0,(i-1.5)*11);
        out.push({x:a,z:b,yaw,w:3.5,l:11,height:.24,island:false,i,n:4,end:i===0?-1:i===3?1:0,canopy:i===2,finish:'concrete',roof:'steel',name:q.name,confidence:.83});
      }
    }
  }
  return out;
}
export function platformParts(o) {
  const {x,z,yaw,w,l,height:h,i,n}=o,common={station:true},key=o.end?'ramp':o.island?'island':'platform';
  const out=[piece(key,x,z,o.end===1?yaw+Math.PI:yaw,{w,l,h,colour:o.finish,...common})];
  if (o.end) return out;
  const add=(k,u,v,opts={})=>out.push(piece(k,...at(x,z,yaw,u,v),yaw,{...common,dy:h,...opts}));
  if (o.canopy) add('canopy',0,0,{l,w:Math.min(w-.25,5),colour:o.roof});
  if ((i===Math.floor(n/2) || i===Math.floor(n*.19)) && w>3.35 && !o.canopy) add('shelter',.33,0);
  else if (i%3===1 && w>2.5) add('bench',Math.min(.65,w/2-.83),l*.23);
  if (i%3===2 && !o.canopy) add('lamp',w/2-.48,-l*.3);
  if (i===Math.floor(n/2)) add('stationSign',w/2-.42,-l*.27,{name:o.name});
  return out;
}
