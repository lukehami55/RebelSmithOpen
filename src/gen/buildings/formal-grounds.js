// The portico axis sets the stair apron and the cross walks. Secondary
// entrances connect only to a walk or existing paving within sight.
import {box,polygon} from './mesh.js';
import {FINISH,scale,mix} from './style.js';
import {spaceOf} from '../../world/clearance.js';
import {groundAt} from './site.js';

const paved=new Set(['hard','court','sidewalk','path']);
const allowed=t=>t==='ground' || paved.has(t);
export function formalGrounds(sink,p,walls,tile,stone,doors,floor) {
  const a=p.parts.approach;
  if (!a || !tile.surfaceAt) return;
  const front=walls.find(w=>w.solid===a.solid && w.edge.i===a.edge && !w.hole)?.edge;
  if (!front) return;
  const buf=sink.buf('bldgTrim','all',false),extra=[FINISH.concrete,0],space=spaceOf(tile);
  const light=mix(stone,[.6,.53,.42],.28),dark=scale(light,.52);
  const surface=(e,s,t)=>tile.surfaceAt(...e.at(s,t));
  // Subdivide so inlays follow the grade. Terminate at curbs, roads,
  // parking and the sides of projecting wings.
  function strip(e,s0,s1,d0,d1,colour,lift=.038) {
    const nx=Math.ceil((s1-s0)/2),nz=Math.ceil((d1-d0)/2);
    for (let i=0;i<nx;i++) for (let j=0;j<nz;j++) {
      const u=s0+(s1-s0)*i/nx,v=d0+(d1-d0)*j/nz,w=(s1-s0)/nx,h=(d1-d0)/nz;
      const pts=[[u,v],[u+w,v],[u+w,v+h],[u,v+h]];
      if (!allowed(surface(e,u+w/2,v+h/2)) || pts.some(q=>!allowed(surface(e,...q)))) continue;
      const face=pts.map(q=>{const [x,z]=e.at(...q);return [x,groundAt(tile,x,z)+lift,z];});
      const ys=face.map(q=>q[1]);
      if (Math.max(...ys)-Math.min(...ys)<.32) polygon(buf,face.reverse(),colour,null,extra);
    }
  }
  function bed(e,s,d,w) {
    const [x,z]=e.at(s,d),shape={x,z,ux:e.rx,uz:e.rz,hu:w/2,hv:.88};
    if (space.blocker('hedge',shape,{on:['ground','hard'],gap:.45,y1:.85})) return;
    const ring=[e.at(s-w/2,d-.88),e.at(s+w/2,d-.88),e.at(s+w/2,d+.88),e.at(s-w/2,d+.88)];
    const ys=ring.map(q=>groundAt(tile,...q)),y=Math.max(...ys);
    if (y-Math.min(...ys)>.22) return;
    box(buf,e.F,s-w/2,s+w/2,y-.25,y+.29,d-.88,d+.88,light,extra,'d');
    box(buf,e.F,s-w/2+.13,s+w/2-.13,y+.29,y+.32,d-.75,d+.75,[.12,.085,.058],extra,'d');
    const n=Math.floor(w/1.15),pitch=(w-.6)/n;
    for (let i=0;i<n;i++) {
      const at=s-w/2+.3+i*pitch;
      box(buf,e.F,at,at+pitch-.08,y+.32,y+.74+(i%2)*.06,d-.56,d+.56,i%2?[.09,.17,.043]:[.115,.205,.055],extra,'d');
    }
    sink.colliders.push({type:'prism',ring,y0:y-.25,y1:y+.76,kind:'hedge'});
  }
  const {s,half,reach}=a;
  let end=reach;
  while (end<reach+22 && paved.has(surface(front,s,end+.5))) end+=1;
  if (end-reach>=4) {
    strip(front,s-half,s+half,reach,end,light);
    for (const k of [-1,1]) {
      const line=s+k*(half-.85);
      strip(front,line-.16,line+.16,reach,end,dark,.065);
      for (let t=reach+2;t<end-1;t+=4) bed(front,s+k*(half+2.6),t,3.6);
    }
    for (let t=reach+2;t<end;t+=4) strip(front,s-half,s+half,t-.1,t+.1,dark,.063);
    for (let i=-3;i<=3;i++) {
      const u=s+i*half*.23,t=end-1.1;
      strip(front,u-.37,u+.37,t-.37,t+.37,dark,.068);
    }
  }
  for (const w of walls) {
    const e=w.edge;
    if (w.hole || e===front || e.len<12 || !w.spans.some(q=>q.ground && q.s0<e.len*.5-1 && q.s1>e.len*.5+1)) continue;
    const dot=e.nx*front.nx+e.nz*front.nz;
    if (dot>.25) continue;
    const mid=e.len/2,side=Math.abs(dot)<.25,[x,z]=e.at(mid);
    // Only the outermost end of a wing or the back of the central hall
    // gets a portal. Set its sill at the finished approach grade.
    const outer=p.reg.ring.every(([u,v])=>(u-x)*e.nx+(v-z)*e.nz<1);
    const threshold=groundAt(tile,...e.at(mid,.65));
    const entry=outer && e.len>14 && Math.abs(threshold-floor)<1.4 &&
      [1,2,3].every(t=>paved.has(surface(e,mid,t)) || surface(e,mid,t)==='parking');
    if (entry) doors.set(w,[{s:mid,y:threshold-floor+.025,w:2.3,h:3.3}]);
    let join=0;
    for (let d=1;d<=24;d++) {
      const t=surface(e,mid,d);
      if (!allowed(t)) break;
      if (t==='path' || t==='sidewalk' || d>=5 && paved.has(t)) join=d;
      if (t==='path' || t==='sidewalk') break;
    }
    if (join>=4 && entry) {
      const halfWidth=side?1.6:1.15;
      strip(e,mid-halfWidth,mid+halfWidth,.5,join,light);
      for (const k of [-1,1]) {
        const line=mid+k*(halfWidth-.15);
        strip(e,line-.09,line+.09,.5,join,dark,.062);
      }
    }
    // A rear return beside open grass often carries a narrow walk along
    // the wing. Tie both ends to paving before continuing across the lawn.
    if (!side && !outer && e.len>13) {
      for (const d of [6,8,10]) {
        if (![0,e.len].every(u=>paved.has(surface(e,u,d)))) continue;
        if (!Array.from({length:11},(_,i)=>surface(e,e.len*i/10,d)).every(allowed)) continue;
        strip(e,0,e.len,d-.94,d+.94,light);
        break;
      }
    }
    // Paired beds flank each axis, keeping access to the centre clear.
    if (e.len>=15) for (const k of [-1,1]) {
      const at=mid+k*e.len*.29;
      if (w.spans.some(q=>q.ground && q.s0<at-2 && q.s1>at+2)) bed(e,at,3.3,Math.min(6,e.len*.28));
    }
  }
}
