// Which walls of a set of solids can be seen, what holds each solid up, and which flat tops are open to the sky.
import {area,edgeDistance,inside,segmentDistance} from './poly.js';
import {ringEdges} from './flat.js';
import {creasesAlong,roofOf} from './parts-roof.js';
import {rakeOf} from './parts-stadium.js';
import {fromRing,offset,polygonRegion,subtract,toPolygons} from '../ground/clip.js';

const OUT=.14,LEAST=.07;
export const within=(s,x,z)=>x>s.box[0]-.01 && x<s.box[2]+.01 && z>s.box[1]-.01 && z<s.box[3]+.01 && inside(x,z,s.ring) && !s.holes.some(h=>inside(x,z,h));
const touch=(a,b,e)=>a[0]<b[2]+e && a[2]>b[0]-e && a[1]<b[3]+e && a[3]>b[1]-e;
const rim=(s,x,z)=>Math.min(edgeDistance(x,z,s.ring),...s.holes.map(h=>edgeDistance(x,z,h)));
/** Solids ready for measuring: {...solid, top (roofOf)}. */
export const raise=solids=>solids.map(s=>({...s,top:s.seating?rakeOf(s):roofOf(s)}));

/** Parapet height above a settled flat deck, shared by the parapet and the equipment. */
export function deckRim(s,style) {
  if (!(s.area>30 && s.span>3.5)) return 0;
  // A finished grade can move a measured 20 m block across the threshold.
  // Choose its coping from survey height in every tile and detail pass.
  const height=s.surveyHeight ?? s.y1;
  return Math.min(s.screen?2.8:style==='tower' && height-s.y0>20?1.1:.7,(height-s.foot)*(s.screen?.24:.2));
}

function samples(s,want=26) {
  const [w,n,e,d]=s.box,k=Math.max(.35,Math.sqrt(s.area/want)),out=[];
  for (let z=n+k/2;z<d;z+=k) for (let x=w+k/2;x<e;x+=k) if (within(s,x,z)) out.push([x,z]);
  if (!out.length) out.push([s.ring.reduce((t,p)=>t+p[0],0)/s.ring.length,s.ring.reduce((t,p)=>t+p[1],0)/s.ring.length]);
  return out;
}

/**
 * What holds up the raised solids. Sets `foot` (where its walls start), and for those that stand on nothing `posts`.
 * Solids must be sorted by y0.
 */
export function settleParts(list) {
  for (const s of list) {
    s.foot=s.y0;
    if (s.y0<.35) {s.foot=0;continue;}
    const pts=samples(s),under=pts.map(([x,z])=>{
      let best=-Infinity;
      for (const q of list) if (q!==s && q.y0<s.y0-.05 && within(q,x,z)) best=Math.max(best,Math.min(s.y0+9,q.top.at(x,z)));
      return best;
    });
    const held=under.filter(y=>y>s.y0-1.3).length/under.length,best=Math.max(...under);
    if (held>0) {
      // Meets whatever is just beneath it.
      const low=Math.min(...under.filter(y=>y>s.y0-3.2));
      if (held>.6 && low<s.y0) s.foot=Math.max(s.y0-3.2,low-.1);
      else if (held<.12 && s.y0<13 && s.area>14) s.posts=true;
      continue;
    }
    const props=list.filter(q=>q!==s && q.area<9 && q.y0<1 && q.y1>s.y0-1 && q.y1<s.y1+2 && touch(q.box,s.box,.2) && s.ring && (within(s,(q.box[0]+q.box[2])/2,(q.box[1]+q.box[3])/2)));
    if (props.length>1) {for (const q of props) q.column=true;continue;}
    // Hangs from a wall beside it.
    const wall=list.filter(q=>q!==s && q.y0<s.y0+.5 && q.y1>s.y0+.3 && touch(q.box,s.box,.35) && s.ring.some(([x,z])=>rim(q,x,z)<.35 || within(q,x,z)));
    const reach=wall.length?Math.max(...pts.map(([x,z])=>Math.min(...wall.map(q=>within(q,x,z)?0:rim(q,x,z))))):Infinity;
    if (reach<4.5 || wall.length && s.y0>16) continue;
    if (s.y0<=13.5 && s.y0>2.2 && s.area>6) {s.posts=true;continue;}
    if (best>-Infinity && s.y0-best<9) {s.foot=Math.max(0,best-.2);continue;}
    if (s.y0<=2.2) {s.foot=0;continue;}
  }
  return list;
}

/**
 * -> [{solid (index), edge (face frame), hole, spans:[{s0,s1,b0,b1,t0,t1,ground}]}]
 * Heights over the floor; b at the bottom, t at the top, at both ends. `ground`: reaches the ground.
 */
export function exposedWalls(list) {
  const out=[];
  list.forEach((s,i)=>{
    const near=list.filter((q,j)=>j!==i && touch(q.box,s.box,.4));
    for (const ring of [s.ring,...s.holes]) {
      const loop=ring===s.ring?ring:area(ring)>0?ring.slice().reverse():ring;
      for (const edge of ringEdges(loop)) {
        if (edge.len<.04) continue;
        const box=[Math.min(edge.a[0],edge.b[0]),Math.min(edge.a[1],edge.b[1]),Math.max(edge.a[0],edge.b[0]),Math.max(edge.a[1],edge.b[1])];
        const covers=near.filter(q=>touch(q.box,box,.3)),cuts=[0,edge.len];
        for (const q of covers) for (const r of [q.ring,...q.holes]) for (let k=0;k<r.length;k++) {
          const c=r[k],d=r[(k+1)%r.length],ex=d[0]-c[0],ez=d[1]-c[1],den=edge.rx*ez-edge.rz*ex;
          if (segmentDistance(c[0],c[1],edge.a,edge.b)<.2) cuts.push((c[0]-edge.b[0])*edge.rx+(c[1]-edge.b[1])*edge.rz);
          if (Math.abs(den)<1e-9) continue;
          const t=((c[0]-edge.b[0])*ez-(c[1]-edge.b[1])*ex)/den,u=((c[0]-edge.b[0])*edge.rz-(c[1]-edge.b[1])*edge.rx)/den;
          if (u>=0 && u<=1) cuts.push(t);
        }
        cuts.push(...creasesAlong(s.top,edge.b,edge.a,edge.len));
        const at=[...new Set(cuts.filter(t=>t>-1e-6 && t<edge.len+1e-6).map(t=>Math.max(0,Math.min(edge.len,Math.round(t*1000)/1000))))].sort((p,q)=>p-q);
        const kept=at.filter((t,k)=>k===0 || t-at[k-1]>.03);
        kept[kept.length-1]=edge.len;
        const spans=[];
        for (let k=1;k<kept.length;k++) {
          const s0=kept[k-1],s1=kept[k],m=(s0+s1)/2,[ox,oz]=edge.at(m,OUT),[ix,iz]=edge.at(m,-OUT),e=Math.min(.1,(s1-s0)*.25);
          const tops=[s0,s1].map(t=>{const [x,z]=edge.at(t,-.004);return s.top.at(x,z);});
          let live=[{b0:s.foot,b1:s.foot,t0:tops[0],t1:tops[1]}];
          for (const q of covers) {
            const beyond=within(q,ox,oz);
            if (!beyond) {
              // Flush with a neighbour drawn over the same spot: the larger one keeps the face.
              const [mx,mz]=edge.at(m,0);
              if (!within(q,ix,iz) || rim(q,mx,mz)>.09 || q.area<s.area || q.area===s.area && q.id>s.id) continue;
            }
            const o=beyond?OUT:-OUT,y0=(()=>{const [x,z]=edge.at(s0+e,o);return q.top.at(x,z);})(),y1=(()=>{const [x,z]=edge.at(s1-e,o);return q.top.at(x,z);})();
            live=live.flatMap(v=>{
              const rest=[];
              if (q.foot>Math.min(v.b0,v.b1)+LEAST) rest.push({b0:v.b0,b1:v.b1,t0:Math.min(v.t0,q.foot),t1:Math.min(v.t1,q.foot)});
              if (y0<v.t0-LEAST || y1<v.t1-LEAST) rest.push({b0:Math.min(v.t0,Math.max(v.b0,y0)),b1:Math.min(v.t1,Math.max(v.b1,y1)),t0:v.t0,t1:v.t1});
              return rest.filter(r=>r.t0-r.b0>LEAST || r.t1-r.b1>LEAST);
            });
            if (!live.length) break;
          }
          for (const v of live) {
            const last=spans.findLast(q=>Math.abs(q.s1-s0)<1e-6 && Math.abs(q.b1-v.b0)<.06 && Math.abs(q.t1-v.t0)<.06 && Math.abs(q.b0-q.b1)<.06 && Math.abs(v.b0-v.b1)<.06 && Math.abs((q.t1-q.t0)/(q.s1-q.s0)-(v.t1-v.t0)/(s1-s0))<.01);
            if (last) {last.s1=s1;last.t1=v.t1;last.b1=v.b1;}
            else spans.push({s0,s1,...v,ground:v.b0<.05 && s.foot<.05});
          }
        }
        if (spans.length) out.push({solid:i,edge,hole:ring!==s.ring,spans});
      }
    }
  });
  return out;
}

/** Parts of a level outline that nothing covers: [{outer,holes}] in metres. up: the top, else the underside. */
export function openDeck(list,i,up=true) {
  const s=list[i],y=up?s.y1:s.foot,hide=list.filter((q,j)=>j!==i && touch(q.box,s.box,0) &&
    (up?q.foot<=y+.12 && (q.top.eave>y+.08 || q.top.kind!=='flat' && q.y1>y+.1 && q.foot<y-.1 || q.top.kind==='flat' && Math.abs(q.y1-y)<=.08 && (q.area>s.area || q.area===s.area && j<i)):
      q.foot<y-.05 && q.top.eave>=y-.12));
  let region=polygonRegion([{outer:s.ring,holes:s.holes}]);
  if (hide.length) region=subtract(region,offset(polygonRegion(hide.map(q=>({outer:q.ring,holes:q.holes}))),-.02,{round:false}));
  return toPolygons(region).map(p=>({outer:fromRing(p.outer),holes:p.holes.map(fromRing)})).filter(p=>Math.abs(area(p.outer))>.15);
}
export {samples};
