// Fit an exterior gallery only where the laser survey saw a sustained
// lower roof. The survey is in world coordinates, before regularization.
import {overlaps} from '../../data/geography.js';
import {project} from '../../core/line.js';
import {ringEdges} from './flat.js';
import {inside} from './poly.js';
import {box,polygon} from './mesh.js';
import {FINISH,mix,scale} from './style.js';
import {FADE} from './shell.js';
import {galleryStyle} from './mainstreet-style.js';

export function planGallery(p,tile,covers) {
  const roof=tile.lidar?.roofs?.[p.b.id];
  if (!roof?.ledges || p.parts || p.trade || p.auditorium || !p.owned || p.b.minHeight>0) return;
  const paths=(tile.vectors.paths ?? []).filter(q=>!q.bridge && !q.tunnel && q.points?.length>1 && (!q.box || overlaps(p.b.box,q.box,5)));
  const roads=(tile.vectors.roads ?? []).filter(q=>!q.bridge && !q.tunnel && q.points?.length>1 && (!q.box || overlaps(p.b.box,q.box,10)));
  const near=(tile.vectors.nearBuildings ?? []).filter(b=>b.id!==p.b.id && b.outer && overlaps(p.b.box,b.box,5));
  const edges=ringEdges(p.reg.ring,p),found=[];
  for (const e of edges) {
    if (e.len<8 || p.frontUses?.[e.i]==='closed' || p.contacts?.[e.i]?.length ||
        e.role!=='front' && !(e.role==='side' && p.corner?.includes(e.side))) continue;
    const [x,z]=e.at(e.len/2);
    const strip=roof.ledges.find(q=>e.nx*q.nx+e.nz*q.nz>.99 && Math.abs(q.len-e.len)<e.len*.2 && Math.hypot(x-q.x,z-q.z)<1.25);
    if (!strip || strip.height+2>p.massing.height || p.entryCovers?.some(r=>inside(...e.at(e.len/2,1.1),r))) continue;
    const y=roof.ground+strip.height,depth=strip.depth,posts=[],n=Math.max(2,Math.round((e.len-1)/4.3));
    let safe=true;
    for (let j=0;j<=n;j++) {
      const s=.5+(e.len-1)*j/n,[u,v]=e.at(s,depth-.18);
      if (y-tile.rawHeight(u,v)<3 || near.some(b=>inside(u,v,b.outer)) ||
          roads.some(r=>project(r.points,u,v)?.distance<Math.max(2.6,(r.width||0)/2+.32))) {safe=false;break;}
      if (paths.some(q=>project(q.points,u,v)?.distance<1.04)) continue;
      const d=p.door;
      if (d && Math.abs((u-d.x)*d.dirZ-(v-d.z)*d.dirX)<Math.max(1.2,(d.width??0)/2+.4)) continue;
      posts.push(s);
    }
    if (safe && posts.length>=n*.7) found.push({i:e.i,depth,y,posts,a:0,b:e.len});
  }
  // Close a surveyed return with one continuous slab at the common
  // height. Never bridge an alley or link two different roof levels.
  for (const g of found) {
    const e=edges[g.i],q=found.find(t=>t.i===(g.i+1)%edges.length);
    if (!q || Math.abs(g.y-q.y)>.24) continue;
    const h=edges[q.i];
    if (e.rx*h.nx+e.rz*h.nz>-.995) continue;
    g.a=-q.depth;
    g.joinA=true;
    q.joinB=g.depth;
    q.y=g.y;
  }
  for (const g of found) {
    const e=edges[g.i],d=g.depth,outer=[e.at(g.a),e.at(g.b),e.at(g.b,d),e.at(g.a,d)];
    covers.push({id:p.id+'/gallery/'+g.i,kind:'shelter',outer,y:g.y-.28,posts:g.posts.map(s=>e.at(s,d-.18)),islands:[]});
    (p.entryCovers??=[]).push(outer);
  }
  if (found.length) {p.gallery=found;galleryStyle(p);}
}

export function buildGallery(sink,e,g,tile,f) {
  const {a,b,depth:d,y}=g,metal=[FINISH.metal,0],close=[FINISH.metal,FADE.trim];
  const iron=mix(scale(f.shop,.42),[.051,.045,.04],.64),edge=mix(iron,f.trim,.22);
  const T=sink.buf('bldgTrim'),N=sink.near('bldgTrim',FADE.trim);
  box(T,e.F,a,b,y-.28,y,0,d,iron,metal,g.joinB?'r':'');
  sink.claims?.stand(e.F,a,b,d,y);
  box(T,e.F,a,b,y-.32,y-.19,d,d+.09,edge,metal,'b');
  for (const s of g.posts) {
    const [x,z]=e.at(s,d-.18),h=tile.height(x,z);
    if (!/^(sidewalk|path|hard|ground|court)$/.test(tile.surfaceAt(x,z)) || y-h<2.85) continue;
    box(T,e.F,s-.074,s+.074,h-.13,y-.27,d-.254,d-.106,iron,metal,'du');
    box(N,e.F,s-.13,s+.13,h-.08,h+.42,d-.31,d-.05,edge,close,'d');
    box(N,e.F,s-.23,s+.23,y-.5,y-.28,d-.29,d-.07,edge,close,'u');
    // Open corner braces, two triangles a side at close range only.
    if (g.joinA || g.joinB) for (const sign of [-1,1]) {
      const at=(u,v)=>e.F(s+sign*u,y+v,d-.18);
      if (s+sign*.74<a || s+sign*.74>b) continue;
      const pts=[at(.07,-.99),at(.74,-.28),at(.58,-.28),at(.07,-.82)];
      polygon(N,sign>0?pts:pts.reverse(),iron,null,close);
    }
    sink.colliders.push({type:'cylinder',x,z,r:.14,y0:h-.1,y1:y-.28,kind:'post'});
  }
  // A deep continuous return supports a gallery rail. A single low
  // roof strip can be a plain suspended awning.
  if ((!g.joinA && !g.joinB) || d<2.2) return;
  const end=b+(g.joinB??0);
  box(N,e.F,a,end,y+.88,y+.96,d-.11,d-.035,edge,close);
  polygon(N,[e.F(a,y,d-.07),e.F(end,y,d-.07),e.F(end,y+.89,d-.07),e.F(a,y+.89,d-.07)],iron,null,[FINISH.balusters,FADE.trim]);
  for (let k=0,n=Math.ceil((end-a)/3.7);k<=n;k++) {
    const s=a+.05+(end-a-.1)*k/n;
    box(N,e.F,s-.036,s+.036,y,y+.88,d-.11,d-.035,iron,close,'du');
  }
}
