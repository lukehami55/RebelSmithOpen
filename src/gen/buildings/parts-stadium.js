// Seating: the raked stands of a stadium drawn as parts. A stand rises from the side that faces the field.
import {area,centroid,edgeDistance,inside} from './poly.js';
import {box,polygon,post} from './mesh.js';
import {lettering,ownName} from './signs.js';
import {grid,panel,trim} from './parts-emit.js';
import {triangles} from './parts-roof.js';
import {FINISH,ROOF,WALL,mix,scale,rgb,roofSample} from './style.js';
import {groundAt} from './site.js';
import {hashString} from '../../core/rng.js';
import {archAt,archBands,archOver,archRing,hallFittings,hallIn,hallWall,planHall,shut,solidOver} from './arena.js';
import {fromRing,intersect,offset,polygonRegion,subtract,toPolygons} from '../ground/clip.js';

const SEATS=['#27364f','#5a2b2b','#2f4a38','#5c5f63','#3c4a58','#7a7d80'].map(rgb),BENCH=['#aeb4b9','#7d8184'].map(rgb),VIVID=['#7a2426','#8a3a26','#1f5c46','#2d4f93','#4b2f6b','#a8842f','#27364f'].map(rgb);
const hue=c=>{const m=Math.max(...c),d=m-Math.min(...c) || 1e-6;return ((m===c[0]?(c[1]-c[2])/d:m===c[1]?2+(c[2]-c[0])/d:4+(c[0]-c[1])/d)*60+360)%360;};
/** Seats fade and wash out in the sun: their hue stays. */
const byHue=c=>VIVID.map(v=>{const d=Math.abs(hue(v)-hue(c));return [Math.min(d,360-d),v];}).sort((a,b)=>a[0]-b[0])[0][1];
const RAKE=.62;
/** Marks the solids people sit on: s.seating {field (ring), d0, d1, low}. Returns what a closed arena is given besides (arena.js). */
export function stadiumParts(solids,p,tile) {
  const list=solids.filter(s=>s.y0<4 && s.y1>6 && (s.area>260 && s.span>8 || s.holes.length && s.area>1500) && (s.shape==='flat' || s.shape==='skillion'));
  if (!list.length) return null;
  const box=solids.reduce((m,s)=>[Math.min(m[0],s.box[0]),Math.min(m[1],s.box[1]),Math.max(m[2],s.box[2]),Math.max(m[3],s.box[3])],[Infinity,Infinity,-Infinity,-Infinity]);
  const size=q=>Math.abs(area(q.outer)),pitches=(tile.vectors.pitches ?? []).filter(q=>size(q)>300);
  let pitch=pitches.filter(q=>{const [x,z]=centroid(q.outer);return x>box[0] && x<box[2] && z>box[1] && z<box[3];}).sort((a,b)=>size(b)-size(a))[0];
  // A stand mapped by itself looks at the big field beside it.
  if (!pitch && list.every(s=>!s.holes.length)) {
    const near=q=>Math.min(...list.map(s=>edgeDistance(...centroid(s.ring),q.outer)-s.span/2));
    pitch=pitches.filter(q=>size(q)>2500).map(q=>({q,d:near(q)})).filter(o=>o.d<32).sort((a,b)=>a.d-b.d)[0]?.q;
  }
  const hole=solids.flatMap(s=>s.holes).concat(p.b.holes ?? []).sort((a,b)=>Math.abs(area(b))-Math.abs(area(a)))[0];
  const mid=[(box[0]+box[2])/2,(box[1]+box[3])/2],roofed=roofedOver(list,p,pitch?centroid(pitch.outer):mid);
  /** A closed hall: its roof, its cladding, its entrance and its dock. */
  const close=halls=>{
    domed(halls,p,mid,tile);
    const hall=planHall(p,solids,tile);
    for (const s of solids) {s.hall=hall;s.wallF={...s.wallF,glass:false,...hall.look==='concrete'?{code:WALL.concrete,colour:rgb('#bdb9ae')}:hall.look==='brick'?{code:WALL.brick,colour:hall.brick}:{code:WALL.panel,colour:rgb('#cccdce')}};}
    return hall;
  };
  // How high halls so wide stand; what the map says of one nobody surveyed is often the height of its lowest roof.
  const least=s=>Math.min(27,9+s.span*.16);
  // The survey sees a high hall and lower rooms about it under one outline.
  const inner=!pitch && list.length===1 && solids.length===1 && hallIn(list[0],p.obs);
  if (inner) {
    const over=solidOver(list[0],inner.ring,inner.high);
    list[0].y1=inner.low;solids.push(over);
    return close([over]);
  }
  // A hall standing in the ring of its own lower base is closed: its roof lies over the middle, and the base holds rooms, not seats.
  const core=roofed!==false && !pitch && solids.filter(s=>!s.holes.length && s.area>2000 && inside(...mid,s.ring)).sort((a,b)=>b.area-a.area)[0];
  if (core && solids.length>1) {
    // Unseen by the survey the hall has the height of the building, and never stands lower than halls so wide do.
    if (!p.obs?.cells) {core.y1=Math.max(core.y1,p.b.height || 0,least(core));for (const s of solids) if (s!==core && s.area>1500) s.y1=Math.max(s.y1,core.y1*.5);}
    return close(list.filter(s=>!s.holes.length));
  }
  if (roofed || !pitch && list.length===1 && shut(list[0],p.obs) || roofed===null && !pitch && !hole && !/grandstand/.test(p.b.kind)) {
    if (!p.obs?.cells) for (const s of list) if (s.area>3400) s.y1=Math.max(s.y1,least(s)*(s.y1<12?1:.75));
    return close(list);
  }
  const field=pitch?.outer ?? (hole && Math.abs(area(hole))>1500?hole:null) ?? [[-2,-2],[2,-2],[2,2],[-2,2]].map(([a,c])=>[mid[0]+a,mid[1]+c]);
  // An outline drawn round the whole ground leaves the field open.
  if (pitch) for (const s of list) {
    if (s.holes.length || !inside(...centroid(pitch.outer),s.ring)) continue;
    const apron=toPolygons(offset(polygonRegion([pitch]),3.5))[0];
    if (apron) s.holes=[fromRing(apron.outer)];
    s.seating=null;
  }
  // The picture shows which colour the seats are. Most are bare aluminium or plain grey.
  const big=list.reduce((a,b)=>b.area>a.area?b:a),tone=roofSample(tile,big.ring,(x,z)=>inside(x,z,big.ring) && !big.holes.some(h=>inside(x,z,h)),big.box);
  // Among aisles, dust and shade the paint itself is never seen pure: half of it is what the picture averages to.
  const painted=seatVote(tile,list);
  const colour=painted?tone?mix(painted,tone,.55):painted:p.tint?.share>.12 && p.tint.colour?byHue(p.tint.colour):!tone?SEATS[hashString(String(p.b.id))%SEATS.length]:Math.max(...tone)-Math.min(...tone)>Math.max(...tone)*.42?byHue(tone):Math.max(...tone)>.3?BENCH[0]:BENCH[1];
  for (const s of list) {
    const ds=[...s.ring,...s.holes.flat()].map(([x,z])=>inside(x,z,field)?0:edgeDistance(x,z,field)),d0=Math.min(...ds),d1=Math.max(...ds);
    if (d1-d0<8) continue;
    // Half circles and corners reach far back: what most of it spans is its depth.
    s.shape='flat';s.rh=0;s.steps=false;
    s.seating={field:field.map(q=>[q[0],q[1]]),d0,d1,low:Math.max(1.4,s.y1-RAKE*(d1-d0)),colour};
  }
  const stands=list.filter(s=>s.seating);
  if (stands.length===1 && solids.length===1) stands[0].ring=unfolded(stands[0]);
  const seen=measured(list.filter(s=>s.seating),field,p);
  // High over the front row already: what the survey saw is a roof over the seats.
  const cover=seen && Math.min(...seen.sides.map(q=>q[0][1]))>7;
  if (seen) for (const s of list) if (s.seating) {
    if (!cover) {s.seating.seen=seen;continue;}
    s.seating.cover=seen;s.y1=Math.max(5,s.y1*.72);s.seating.low=1.4;
  }
  // The wall behind steps where one stand ends and the next begins, so its outline has a corner there.
  if (seen) for (const s of list) if (s.seating) s.ring=stepped(s.ring,seen);
  // The stand nearest the field starts at its edge; what lies behind another starts above it.
  const [fx,fz]=centroid(field);
  for (const s of list) {
    if (!s.seating || (s.y1-1.4)/(s.seating.d1-s.seating.d0)>1.15) continue;
    const edge=s.ring.concat(...s.holes).map(q=>({q,d:edgeDistance(...q,field)})).sort((a,b)=>a.d-b.d)[0].q;
    if (![.12,.25,.4].some(t=>{const x=edge[0]+(fx-edge[0])*t,z=edge[1]+(fz-edge[1])*t;return !inside(x,z,field) && list.some(o=>o!==s && o.seating && inside(x,z,o.ring) && !o.holes.some(h=>inside(x,z,h)));})) s.seating.low=1.4;
  }
}
/** Coloured seats between pale aisles and grey benches: the average is a dull brown, but one hue still leads the count. Tan dust and grass do not vote. */
function seatVote(tile,list) {
  const im=tile.imagery;
  if (!im?.color) return null;
  const votes=new Map(VIVID.map(v=>[v,0])),step=Math.max(1.5,Math.sqrt(list.reduce((t,s)=>t+s.area,0)/900));
  let n=0,reds=0;
  for (const s of list) for (let z=s.box[1]+step/2;z<s.box[3];z+=step) for (let x=s.box[0]+step/2;x<s.box[2];x+=step) {
    if (!inside(x,z,s.ring) || s.holes.some(h=>inside(x,z,h))) continue;
    const c=im.color(x,z);
    if (!c) continue;
    n++;
    const most=Math.max(...c),h=hue(c),red=h<24 || h>330;
    // Shade is dim and blue all by itself.
    if (most-Math.min(...c)<most*(red?.15:h>180 && h<260?.55:.45) || most<.05 || h>24 && h<140) continue;
    if (red) reds++;
    const v=byHue(c);votes.set(v,votes.get(v)+1);
  }
  const [v,k]=[...votes].sort((a,b)=>b[1]-a[1])[0];
  return n>80 && (k>n*.16 || reds>n*.16 && (v===VIVID[0] || v===VIVID[1]))?v:null;
}
/** The outside wall without the folds a hand-drawn outline leaves at ramps and stair towers: notches narrower than a bay are closed. */
function unfolded(s) {
  const closed=toPolygons(offset(offset(polygonRegion([{outer:s.ring}]),FOLD),-FOLD)),outer=closed.length===1 && !closed[0].holes.length?fromRing(closed[0].outer):null;
  if (!outer) return s.ring;
  const turn=area(outer)*area(s.ring)<0?outer.slice().reverse():outer,out=[];
  // Round joins leave a trail of short chords: a point that hardly bends the line is dropped.
  for (let i=0;i<turn.length;i++) {
    const a=out.at(-1) ?? turn.at(-1),b=turn[i],c=turn[(i+1)%turn.length],l=Math.hypot(c[0]-a[0],c[1]-a[1]);
    if (l>1e-6 && Math.abs((c[0]-a[0])*(b[1]-a[1])-(c[1]-a[1])*(b[0]-a[0]))/l<.35) continue;
    out.push(b);
  }
  return out.length>3 && Math.abs(area(out))<Math.abs(area(s.ring))*1.12?out:s.ring;
}
const FOLD=5;
/**
 * An outline with a pair of points wherever it crosses the line between two unlike stands, and one wherever it passes a break
 * of the profile: the end wall of a stand then follows its decks.
 */
function stepped(ring,seen) {
  const f=seen.frame,out=[],breaks=[...new Set(seen.sides.flat().map(v=>v[0]))].filter(d=>d>.3),far=(a,b,t)=>Math.hypot(...depths(f,a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t));
  ring.forEach((a,i)=>{
    const b=ring[(i+1)%ring.length],A=beyond(f,...a),B=beyond(f,...b),l=Math.hypot(b[0]-a[0],b[1]-a[1]),cuts=[];
    out.push(a);
    for (const j of [0,1]) for (const k of [0,1]) {
      if (!seen.crisp[j][k]) continue;
      // Zero on the diagonal that leaves this corner of the field.
      const m=k?-1:1,n=j?-1:1,g=q=>(m*q.a-f.hu)-(n*q.c-f.hv),p=g(A),r=g(B);
      if (p*r>=0) continue;
      const t=p/(p-r),a1=A.a+(B.a-A.a)*t;
      if (m*a1>f.hu) cuts.push(t);
    }
    const at=cuts.flatMap(t=>[t-.04/l,t+.04/l]),n=Math.ceil(l/3);
    // Along the rim the depth hardly changes: only an edge that runs in towards the field is cut.
    if (l>1.5 && Math.abs(far(a,b,0)-far(a,b,1))>l*.3) for (let i=0,p=far(a,b,0);i<n;i++) {
      const q=far(a,b,(i+1)/n);
      for (const d of breaks) if ((p-d)*(q-d)<0) at.push((i+(d-p)/(q-p))/n);
      p=q;
    }
    let last=0;
    for (const k of at.sort((x,y)=>x-y)) if ((k-last)*l>.05 && (1-k)*l>.05) {out.push([a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k]);last=k;}
  });
  return out;
}
const COVER=rgb('#cfd1cf'),HALL=['#c9cac6','#b9bcbc','#d3d0c6','#9ba1a4'].map(rgb);
/** Is there a roof over the middle? true or false from the survey, null where it saw nothing. */
function roofedOver(list,p,[cx,cz]) {
  const c=p.obs?.cells;
  if (!c) return null;
  const all=[],mid=[],R=Math.sqrt(p.b.area)*.16;
  c.y.forEach((y,k)=>{
    if (y!==y) return;
    const x=c.x0+(k%c.cols+.5)*c.step,z=c.z0+(Math.floor(k/c.cols)+.5)*c.step;
    all.push(y);if (Math.hypot(x-cx,z-cz)<R) mid.push(y);
  });
  if (all.length<60 || mid.length<8) return null;
  const at=(l,q)=>l.sort((a,b)=>a-b)[Math.floor(l.length*q)]-p.obs.ground;
  return at(mid,.5)>Math.max(6,at(all,.8)*.62);
}
const BIN=2.5,PLANK=.6;
/** The field's own frame: middle, long axis (ux,uz), half length and half width. */
function frameOf(field) {
  const f=fieldAxis(field);
  return {cx:f.cx,cz:f.cz,ux:f.ux,uz:f.uz,hu:f.hu,hv:f.hv};
}
/** How far a place lies beyond the ends (du) and beyond the long sides (dv) of the field. */
const beyond=(f,x,z)=>{const a=(x-f.cx)*f.ux+(z-f.cz)*f.uz,c=(z-f.cz)*f.ux-(x-f.cx)*f.uz;return {a,c,du:Math.max(0,Math.abs(a)-f.hu),dv:Math.max(0,Math.abs(c)-f.hv)};};
const depths=(f,x,z)=>{const {du,dv}=beyond(f,x,z);return [du,dv];};
/** Rising steps through noisy heights: the closest run that never falls (pool adjacent violators). */
function rising(list) {
  const pools=[];
  for (const {d,y,n} of list) {
    pools.push({sum:y*n,n,d:[d]});
    while (pools.length>1 && pools.at(-2).sum/pools.at(-2).n>=pools.at(-1).sum/pools.at(-1).n) {const b=pools.pop(),a=pools.at(-1);a.sum+=b.sum;a.n+=b.n;a.d.push(...b.d);}
  }
  return pools.flatMap(q=>q.d.map(d=>[d,q.sum/q.n]));
}
/** The few straight pieces of a profile: decks, walks and walls. */
function pieces(run,tol) {
  const keep=new Set([0,run.length-1]);
  (function cut(i,j) {
    let far=tol,k=-1;
    for (let q=i+1;q<j;q++) {const e=Math.abs(run[i][1]+(run[j][1]-run[i][1])*(run[q][0]-run[i][0])/(run[j][0]-run[i][0])-run[q][1]);if (e>far) {far=e;k=q;}}
    if (k>0) {keep.add(k);cut(i,k);cut(k,j);}
  })(0,run.length-1);
  const out=[...keep].sort((a,b)=>a-b).map(i=>[run[i][0],run[i][1]]);
  // Too steep to sit on is the wall under a deck or the front of a box: it stands upright.
  for (let i=1;i<out.length;i++) {const l=out[i][0]-out[i-1][0],h=out[i][1]-out[i-1][1];if (h>1.6 && h/l>.95 && l>PLANK) {const m=(out[i][0]+out[i-1][0])/2;out[i-1][0]=Math.max(out[i-1][0],m-PLANK/2);out[i][0]=Math.min(out[i][0],m+PLANK/2);}}
  return out.map(([d,y])=>[Math.round(d*10)/10,Math.round(y*10)/10]);
}
/**
 * The stands as the survey saw them: one profile for each side of the field, from its edge outward, of a few straight pieces.
 * So one side can stand higher than the other, an end can stay low, an upper deck starts where it does and the press box
 * keeps its size. -> {frame,sides:[end+,side+,end-,side-],box:[...]} or null when too little of it was seen.
 */
function measured(list,field,p) {
  const c=p.obs?.cells;
  if (!c || !list.length) return null;
  const f=frameOf(field),bins=[[],[],[],[]],thin=Math.max(1,Math.round(Math.sqrt(c.y.length/20000)));
  let n=0;
  for (let j=0;j<c.rows;j+=thin) for (let i=0;i<c.cols;i+=thin) {
    const y=c.y[j*c.cols+i];
    if (y!==y) continue;
    const x=c.x0+(i+.5)*c.step,z=c.z0+(j+.5)*c.step,q=beyond(f,x,z);
    if (q.du && q.dv || !q.du && !q.dv || !list.some(s=>x>s.box[0] && x<s.box[2] && z>s.box[1] && z<s.box[3] && inside(x,z,s.ring) && !s.holes.some(h=>inside(x,z,h)))) continue;
    const k=q.du?q.a>0?0:2:q.c>0?1:3;
    (bins[k][Math.floor((q.du+q.dv)/BIN)] ??=[]).push(y-p.obs.ground);n++;
  }
  if (n<40) return null;
  const boxes=[null,null,null,null],sides=bins.map((b,k)=>{
    const seen=[],least=Math.max(2,Math.max(0,...Object.values(b).map(q=>q.length))*.12);
    b.forEach((q,d)=>{if (q.length>=least) seen.push({d:(d+.5)*BIN,y:q.sort((m,o)=>m-o)[q.length>>1],n:q.length});});
    if (seen.length<3) return null;
    const run=pieces(rising(seen),.9),last=run.length-1;
    // A tall step with a level top at the very back is the press box, not seats.
    for (let i=1;i<last+1;i++) {
      const [d0,y0]=run[i-1],[d1,y1]=run[i],end=run[last];
      if (y1-y0>2.6 && d1-d0<1 && y0>4 && end[0]-d1<15 && end[1]-y1<4 && i>=last-2 && run[0][1]<y0-2) {boxes[k]={d0:d1,d1:end[0]+BIN/2,y0,y1:end[1]};run.length=i;break;}
    }
    return run;
  });
  const lows=sides.filter(Boolean).flat().map(q=>q[1]);
  if (!lows.length || Math.max(...lows)-Math.min(...lows)<3) return null;
  // A side nothing was seen of is like the one across, else like its neighbour.
  // A survey that ends at the edge of its sheet saw only the front of a stand: the back is like the stand across, else it rakes on.
  const reach=[0,0,0,0];
  for (const s of list) for (let i=0;i<s.ring.length;i++) for (const t of [0,.25,.5,.75]) {
    const a=s.ring[i],b=s.ring[(i+1)%s.ring.length],q=beyond(f,a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t);
    if (!q.du!==!q.dv) {const k=q.du?q.a>0?0:2:q.c>0?1:3;reach[k]=Math.max(reach[k],q.du+q.dv);}
  }
  const short=sides.map((r,k)=>r && !boxes[k] && r.at(-1)[0]<Math.min(reach[k]-12,reach[k]*.72)),top=Math.max(...lows);
  for (const k of [0,1,2,3]) if (short[k]) {
    const far=sides[(k+2)%4],[d,y]=sides[k].at(-1);
    if (far && !short[(k+2)%4] && far.at(-1)[0]>reach[k]*.72) sides[k]=far;
    else if (y<top-3) sides[k]=[...sides[k],[Math.min(reach[k],d+(top-y)/RAKE),Math.min(top,y+(reach[k]-d)*RAKE)]];
  }
  for (const k of [0,1,2,3]) sides[k]??=[2,1,3].map(q=>sides[(k+q)%4]).find(Boolean);
  // Two stands of one bowl run round the corner between them; two different ones end there, each with its own side wall.
  const crisp=[1,3].map(b=>[0,2].map(a=>{let most=0;for (let d=1;d<Math.min(sides[a].at(-1)[0],sides[b].at(-1)[0]);d+=2) most=Math.max(most,Math.abs(along(sides[a],d)-along(sides[b],d)));return most>3;}));
  return {frame:f,sides,boxes,crisp};
}
const along=(run,d)=>{
  if (d<=run[0][0]) return run[0][1];
  for (let i=1;i<run.length;i++) if (d<=run[i][0]) return run[i-1][1]+(run[i][1]-run[i-1][1])*(d-run[i-1][0])/Math.max(.01,run[i][0]-run[i-1][0]);
  return run.at(-1)[1];
};
/** Height of the seats at a place. Round a corner one side passes evenly into the next, or gives way to it. own: the side it is asked for. */
function height({frame:f,sides,crisp},x,z,own=null) {
  const {a,c,du,dv}=beyond(f,x,z),d=Math.hypot(du,dv),end=sides[a>0?0:2],side=sides[c>0?1:3];
  if (!du) return along(side,d);
  if (!dv) return along(end,d);
  if (crisp?.[c>0?0:1][a>0?0:1]) return along((own===null?du>dv:own%2===0)?end:side,d);
  const t=Math.atan2(dv,du)/(Math.PI/2),w=t*t*(3-2*t);
  return along(end,d)*(1-w)+along(side,d)*w;
}
/** A hall under a roof of its own rises inward from its rim, by the survey, else as a shallow vault. */
function vault(s,p) {
  const c=p.obs?.cells,reach=s.span/2;
  const even=[[0,s.y1*.86],[reach*.45,s.y1*.965],[reach,s.y1]];
  if (!c) return even;
  const bins=[],thin=Math.max(1,Math.round(Math.sqrt(c.y.length/9000)));
  for (let j=0;j<c.rows;j+=thin) for (let i=0;i<c.cols;i+=thin) {
    const y=c.y[j*c.cols+i],x=c.x0+(i+.5)*c.step,z=c.z0+(j+.5)*c.step;
    if (y===y && x>s.box[0] && x<s.box[2] && z>s.box[1] && z<s.box[3] && inside(x,z,s.ring)) (bins[Math.floor(edgeDistance(x,z,s.ring)/BIN)] ??=[]).push(y-p.obs.ground);
  }
  const seen=[];
  bins.forEach((q,d)=>{if (q.length>3) seen.push({d:d*BIN+BIN/2,y:q.sort((m,o)=>m-o)[q.length>>1],n:q.length});});
  if (seen.length<3) return even;
  const run=pieces(rising(seen),.7);
  run[0][0]=0;
  return run;
}
/** The sky lies blue on a dark roof: the darker it is, the less its tint is its own. */
const plain=c=>{if (!c) return c;const y=(c[0]+c[1]+c[2])/3,k=Math.max(.2,Math.min(1,y*4));return c.map(v=>y+(v-y)*k);};
function domed(list,p,[cx,cz],tile) {
  for (const s of list) {
    if (s.area<900) continue;
    const arch=archOver(s,p.obs,p.f?.seed ?? 0);
    if (arch) {s.y1=arch.high;s.ring=archRing(s.ring,arch);}
    const run=arch?[[0,arch.low],[s.span/2,arch.high]]:vault(s,p);
    s.shape='flat';s.rh=0;s.steps=false;
    // The picture tells how dark the roof is; the middle of many is covered unlike the slopes about it.
    const part=(lo,hi)=>plain(roofSample(tile,s.ring,(x,z)=>{if (!inside(x,z,s.ring)) return false;const d=edgeDistance(x,z,s.ring);return d>lo && d<hi;},s.box)),reach=s.span/2,whole=part(1.5,1e3),a=part(1.5,reach*.4),c=part(reach*.62,1e3),far=a && c && Math.abs(Math.max(...a)-Math.max(...c))>.3*Math.max(...a,...c),rim=far?a:null,crown=far?c:null;
    s.seating={field:[[-2,-2],[2,-2],[2,2],[-2,2]].map(([a,c])=>[cx+a,cz+c]),d0:0,d1:s.span/2,low:run[0][1],wings:p.wings ?? null,colour:whole ?? HALL[hashString(String(p.b.id))%HALL.length],rim:arch?null:rim,crown,roofed:run,arch};
  }
}
/** Surface of a stand: {kind,eave,at}. */
export function rakeOf(s) {
  const {field,d0,d1,low,seen,roofed}=s.seating,rise=tiers(s);
  if (s.seating.arch) return {kind:'rake',eave:low,planes:null,at:(x,z)=>archAt(s.seating.arch,x,z)};
  if (roofed) return {kind:'rake',eave:low,planes:null,at:(x,z)=>along(roofed,inside(x,z,s.ring)?edgeDistance(x,z,s.ring):0)};
  if (seen) return {kind:'rake',eave:Math.min(low,s.y1),planes:null,at:(x,z)=>Math.max(.4,height(seen,x,z))};
  return {kind:'rake',eave:low,planes:null,at:(x,z)=>rise(Math.max(0,Math.min(d1-d0,(inside(x,z,field)?0:edgeDistance(x,z,field))-d0)))};
}
/** Two decks where there is depth for them: the upper one stands back over a wall and rakes steeper. */
const split2=s=>!s.seating.seen && !s.seating.roofed && s.seating.d1-s.seating.d0>34 && s.y1-s.seating.low>15;
const STEP=3.2;
function tiers(s) {
  const {d0,d1,low}=s.seating,D=Math.max(1,d1-d0),H=s.y1-low;
  if (!split2(s)) return d=>low+H*d/D;
  const m=D*.5,a=(H-STEP)*.4;
  return d=>d<m?low+a*d/m:low+a+STEP+(H-STEP-a)*(d-m)/(D-m);
}
const split=(t,size,emit)=>{
  let k=0,best=0;
  for (let i=0;i<3;i++) {const l=Math.hypot(t[i][0]-t[(i+1)%3][0],t[i][1]-t[(i+1)%3][1]);if (l>best) {best=l;k=i;}}
  if (best<=size) {emit(t);return;}
  const a=t[k],b=t[(k+1)%3],c=t[(k+2)%3],m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
  split([a,m,c],size,emit);split([m,b,c],size,emit);
};
function bowl(sink,s,floor,seed,lod='all',tile=null) {
  const far=lod==='far',b=far?sink.buf('bldgFar','far',false):sink.buf('bldgRoof'),{field,d0,colour,seen,roofed,cover}=s.seating;
  if (seen || roofed || cover) surface(sink,s,floor,seed,far,tile);
  if (seen || roofed) return;
  const cut=split2(s)?d0+(s.seating.d1-d0)*.5:0,F=polygonRegion([{outer:field}]),whole=polygonRegion([{outer:s.ring,holes:s.holes}]),rise=tiers(s);
  const boundary=cut?offset(F,cut):null,decks=cut?[intersect(whole,boundary),subtract(whole,boundary)]:[whole];
  // Facing wall of the upper deck.
  if (cut) for (const q of toPolygons(boundary)) {
    const r=fromRing(q.outer),loop=area(r)>0?r:r.slice().reverse();
    for (let i=0;i<loop.length;i++) {
      const a=loop[i],c=loop[(i+1)%loop.length],mx=(a[0]+c[0])/2,mz=(a[1]+c[1])/2;
      if (!inside(mx,mz,s.ring) || s.holes.some(h=>inside(mx,mz,h))) continue;
      const y0=floor+rise(cut-d0-.01),y1=floor+rise(cut-d0+.01)+.9;
      polygon(far?b:sink.buf('bldgTrim'),[[a[0],y0,a[1]],[c[0],y0,c[1]],[c[0],y1,c[1]],[a[0],y1,a[1]]],[.34,.33,.31],null,far?[0,0,0,0]:[FINISH.concrete,0]);
    }
  }
  const depth=(x,z)=>Math.max(0,(inside(x,z,field)?0:edgeDistance(x,z,field))-d0),mid=cut-d0,D=s.seating.d1-d0;
  const height=(x,z,k,d=depth(x,z))=>{
    const run=cut?k?Math.max(mid+.01,Math.min(D,d)):Math.min(mid-.01,d):Math.min(D,d);
    return Math.max(tile?groundAt(tile,x,z)+.25:-Infinity,floor+rise(run));
  };
  if (!far) aisles(sink,s,height,cut,F);
  // Each split shares its endpoints and midpoint. Sample grade and field
  // distance once per point, retaining separate lips at the two deck heights.
  const extra=far?[0,0,0,2]:[ROOF.seam*256+seed],uv=far?null:p=>[p[3]*.5,(p[0]+p[2])*.707];
  for (const [k,deck] of decks.entries()) {
    const tone=k?scale(colour,.92):colour,points=new Map();
    const vertex=q=>{
      let p=points.get(q);
      if (!p) {
        const [x,z]=q,d=depth(x,z);
        points.set(q,p=[x,height(x,z,k,d),z,d]);
      }
      return p;
    };
    const emit=t=>polygon(b,(area(t)>0?t.reverse():t).map(vertex),tone,uv,extra);
    for (const q of toPolygons(deck)) for (const t of triangles(fromRing(q.outer),q.holes.map(fromRing))) split(t,far?22:7,emit);
  }
}
/**
 * The surveyed seats, or the roof of a hall, laid in bands between the breaks of the profile, so every deck, walk and wall
 * is a clean plane and a corner turns evenly. Seats wear their colour, walks and walls the concrete's.
 */
function surface(sink,s,floor,seed,far,tile) {
  const b=far?sink.buf('bldgFar','far',false):sink.buf('bldgRoof'),{roofed,cover}=s.seating,seen=cover ?? s.seating.seen,colour=cover?COVER:s.seating.colour,at=cover?(x,z)=>height(cover,x,z):rakeOf(s).at,whole=polygonRegion([{outer:s.ring,holes:s.holes}]),concrete=[.4,.385,.36],f=seen?.frame;
  const F=f && polygonRegion([{outer:[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,c])=>[f.cx+f.ux*a*f.hu-f.uz*c*f.hv,f.cz+f.uz*a*f.hu+f.ux*c*f.hv])}]);
  const cuts=[];
  for (const d of (roofed?[roofed]:seen.sides).flatMap(q=>q.map(v=>v[0])).sort((a,c)=>a-c)) if (d>.2 && !(d-cuts.at(-1)<.45)) cuts.push(d);
  let rest=whole,own=null,tint=null;
  // A level strip is a walk between decks; one deeper than any walk is seating the survey could not read the rake of.
  // The cuts of all four sides part every side: how deep a piece is, its own side's profile says.
  const depth=(d0,d1)=>{
    const m=d1===Infinity?d0+1:(d0+d1)/2,of=run=>{const i=run.findIndex(v=>v[0]>m);return i<0?Infinity:run[i][0]-(run[i-1]?.[0] ?? 0);};
    return roofed || !seen?.sides?d1-d0:own===null?Math.max(...seen.sides.map(of)):of(seen.sides[own]);
  };
  const lay=(region,d0,d1)=>{
    if (roofed && s.seating.rim && !s.seating.wings) tint=(d0+Math.min(d1,s.seating.d1))/2<s.seating.d1*.52?s.seating.rim:s.seating.crown;
    const points=new Map(),vertex=q=>{let v=points.get(q);if (!v) {const [x,z]=q,y=floor+(own===null?at(x,z):cover?height(cover,x,z,own):Math.max(.4,height(seen,x,z,own)));points.set(q,v=[x,roofed || !tile?y:Math.max(groundAt(tile,x,z)+.25,y),z,roofed?0:Math.hypot(...depths(f,x,z))]);}return v;};
    const deep=depth(d0,d1),emit=t=>{
      const v=(area(t)>0?t.reverse():t).map(vertex),[a,c,e]=v,ux=c[0]-a[0],uy=c[1]-a[1],uz=c[2]-a[2],wx=e[0]-a[0],wy=e[1]-a[1],wz=e[2]-a[2];
      if (cover) polygon(b,[v[0],v[2],v[1]].map(q=>[q[0],q[1]-.5,q[2]]),[.3,.3,.3],null,far?[0,0,0,0]:[ROOF.membrane*256+seed]);
      const slope=Math.hypot(uy*wz-uz*wy,ux*wy-uy*wx)/Math.max(1e-6,Math.abs(uz*wx-ux*wz)),seat=!roofed && !cover && slope<1.15 && deep>2 && (slope>.13 || deep>9);
      polygon(b,v,roofed || cover || seat?tint ?? colour:slope<.2?concrete:scale(concrete,.72),far?null:roofed || cover?q=>[q[0],q[2]]:q=>[q[3]*.5,(q[0]+q[2])*.707],far?[0,0,0,2]:[(seat?ROOF.seam:ROOF.membrane)*256+seed]);
    };
    if (roofed && s.seating.wings && !tint) {
      // The flanks of a hall are often covered unlike its middle.
      for (const w of s.seating.wings) {tint=w.colour ?? colour;lay(intersect(region,polygonRegion([{outer:w.ring}])),d0,d1);}
      tint=null;return;
    }
    for (const q of toPolygons(region)) for (const t of triangles(fromRing(q.outer),q.holes.map(fromRing))) split(t,far?60:roofed?40:26,emit);
  };
  if (s.seating.arch) {for (const q of archBands(s.seating.arch)) lay(intersect(whole,q),0,1);return;}
  let from=0;
  const split4=!roofed && seen.crisp?.flat().some(Boolean),wedge=split4?wedges(f):null;
  for (const d of [...cuts,Infinity]) {
    if (!rest.length) break;
    const next=d===Infinity?null:roofed?offset(whole,-d):offset(F,d);
    if (roofed) {lay(next?subtract(rest,next):rest,from,d);rest=next ?? [];}
    else {
      const ring=next?intersect(rest,next):rest;
      if (split4) for (own=0;own<4;own++) lay(intersect(ring,wedge[own]),from,d);
      else lay(ring,from,d);
      rest=next?subtract(rest,next):[];
    }
    from=d;
  }
  own=null;
  if (split4) sideWalls(b,s,seen,floor,cuts,far?[0,0,0,2]:[ROOF.membrane*256+seed],cover?COVER:scale(concrete,.8),tile);
  if (cover) supports(sink,s,cover,floor,far);
  if (!far && !roofed && !cover) aisles(sink,s,(x,z)=>Math.max(tile?groundAt(tile,x,z)+.25:-Infinity,floor+at(x,z)),0,F);
}
/** The four sides of the ground round a field, parted where its corners point: end+, side+, end-, side-. */
function wedges(f) {
  const R=400,m=Math.min(f.hu,f.hv),e=f.hu-m,g=f.hv-m,U=f.hu+R,V=f.hv+R,w=(a,c)=>[f.cx+f.ux*a-f.uz*c,f.cz+f.uz*a+f.ux*c],r=q=>polygonRegion([{outer:q.map(v=>w(...v))}]);
  return [[[e,g],[e,-g],[U,-V],[U,V]],[[-e,g],[e,g],[U,V],[-U,V]],[[-e,-g],[-e,g],[-U,V],[-U,-V]],[[e,-g],[-e,-g],[-U,-V],[U,-V]]].map(r);
}
/** Where two unlike stands meet at a corner, the higher one shows its side. */
function sideWalls(b,s,seen,floor,cuts,extra,colour,tile) {
  const f=seen.frame,on=(x,z)=>inside(x,z,s.ring) && !s.holes.some(h=>inside(x,z,h)),far=Math.max(...s.ring.map(q=>Math.hypot(q[0]-f.cx,q[1]-f.cz)));
  for (const i of [0,1]) for (const j of [0,1]) {
    if (!seen.crisp[j][i]) continue;
    const a=i?-1:1,c=j?-1:1,end=seen.sides[i?2:0],side=seen.sides[j?3:1],k=Math.SQRT1_2,at=d=>{const u=a*(f.hu+d*k),v=c*(f.hv+d*k);return [f.cx+f.ux*u-f.uz*v,f.cz+f.uz*u+f.ux*v];};
    const stops=[...new Set([.2,...cuts,...Array.from({length:Math.ceil(far/4)},(_,n)=>n*4+2)])].sort((p,q)=>p-q);
    for (let n=1;n<stops.length;n++) {
      const d0=stops[n-1],d1=stops[n];
      if (!on(...at((d0+d1)/2))) continue;
      const q=[d0,d1].map(d=>{const [x,z]=at(d),low=tile?groundAt(tile,x,z)+.25:-Infinity;return {x,z,e:Math.max(low,floor+Math.max(.4,along(end,d))),s:Math.max(low,floor+Math.max(.4,along(side,d)))};});
      if (Math.max(...q.map(v=>Math.abs(v.e-v.s)))<.15) continue;
      const lo=q.map(v=>[v.x,Math.min(v.e,v.s),v.z]),hi=q.map(v=>[v.x,Math.max(v.e,v.s),v.z]),face=[lo[0],lo[1],hi[1],hi[0]],flip=(q[0].e+q[1].e>q[0].s+q[1].s)===(a*c>0);
      polygon(b,flip?face:face.reverse(),colour,null,extra);
    }
  }
}
/** What carries a roof over the seats: raking posts from the head of the wall, a rafter under the sheeting, and its edge beam. */
function supports(sink,s,cover,floor,far) {
  const b=far?sink.buf('bldgFar','far',false):sink.buf('bldgTrim'),x=far?[0,0,0,0]:[FINISH.metal,0],STEEL=[.62,.63,.63],ring=area(s.ring)>0?s.ring:s.ring.slice().reverse(),y=(px,pz)=>floor+height(cover,px,pz)-.5,wall=rakeOf(s).at;
  let run=0;
  for (let i=0;i<ring.length;i++) {
    const p=ring[i],q=ring[(i+1)%ring.length],l=Math.hypot(q[0]-p[0],q[1]-p[1]);
    if (l<.05) continue;
    const ux=(q[0]-p[0])/l,uz=(q[1]-p[1])/l,at=(t,o)=>[p[0]+ux*t+uz*o,p[1]+uz*t-ux*o];
    // The edge of the sheeting is a deep gutter beam, not a sheet of paper.
    const [A,B]=[at(0,.05),at(l,.05)],[C,D]=[at(0,-.3),at(l,-.3)],h=[y(...A),y(...B)];
    polygon(b,[[B[0],h[1]-.75,B[1]],[A[0],h[0]-.75,A[1]],[A[0],h[0]+.55,A[1]],[B[0],h[1]+.55,B[1]]],STEEL,null,x);
    if (!far) polygon(b,[[C[0],h[0]-.75,C[1]],[D[0],h[1]-.75,D[1]],[D[0],h[1]-.2,D[1]],[C[0],h[0]-.2,C[1]]],STEEL,null,x);
    const back=depths(cover.frame,...at(l/2,2)),front=depths(cover.frame,...at(l/2,-2)),out=Math.hypot(...back)>Math.hypot(...front);
    if (out) for (let t=Math.ceil(run/14)*14-run;t<l;t+=14) {
      const foot=at(t,-1.1),head=at(t,-.5),deep=at(t,-13);
      if (!inside(...foot,s.ring)) continue;
      const low=floor+wall(...foot);
      strut(b,[foot[0],low-.6,foot[1]],[head[0],y(...head),head[1]],.36,STEEL,x);
      if (!inside(...deep,s.ring)) continue;
      strut(b,[head[0],y(...head)-.45,head[1]],[deep[0],y(...deep)-.3,deep[1]],.24,STEEL,x);
      strut(b,[foot[0],Math.max(low+1.5,y(...head)-6),foot[1]],[deep[0],y(...deep)-.3,deep[1]],.2,STEEL,x);
    }
    run+=l;
  }
}
/** A square bar from a to c. */
function strut(b,a,c,r,colour,x) {
  const d=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],L=Math.hypot(...d);
  if (L<.5) return;
  const w=d.map(v=>v/L),side=Math.abs(w[1])>.95?[1,0,0]:[w[2],0,-w[0]],n=Math.hypot(...side),u=side.map(v=>v/n*r),v=[w[1]*u[2]-w[2]*u[1],w[2]*u[0]-w[0]*u[2],w[0]*u[1]-w[1]*u[0]];
  const K=[[1,1],[-1,1],[-1,-1],[1,-1]],P=(o,[m,k])=>[o[0]+u[0]*m+v[0]*k,o[1]+u[1]*m+v[1]*k,o[2]+u[2]*m+v[2]*k];
  K.forEach((k,i)=>{const e=K[(i+1)%4];polygon(b,[P(a,k),P(a,e),P(c,e),P(c,k)],colour,null,x);});
}
/** Stairs between blocks of seats: straight out from the field every dozen metres. */
function aisles(sink,s,height,cut,F) {
  const T=sink.buf('bldgTrim','all',false),{d0,d1}=s.seating,inner=toPolygons(offset(F,d0+.6))[0];
  if (!inner) return;
  const r=fromRing(inner.outer),loop=area(r)>0?r:r.slice().reverse();
  let run=0;
  for (let i=0;i<loop.length;i++) {
    const a=loop[i],b=loop[(i+1)%loop.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if (l<.01) continue;
    const ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l,nx=uz,nz=-ux;
    for (let q=Math.ceil(run/13)*13-run;q<l;q+=13) {
      const px=a[0]+ux*q,pz=a[1]+uz*q;
      let last=null;
      for (let d=0;d<=d1-d0-.6;d+=3) {
        const x=px+nx*d,z=pz+nz*d,k=cut && d+d0+.6>cut?1:0,ok=inside(x,z,s.ring) && !s.holes.some(h=>inside(x,z,h));
        if (!ok) {last=null;continue;}
        const y=height(x,z,k)+.14,p=[x,y,z,k];
        // Every other stair passes the mouth of a tunnel from the concourse, half way up.
        if (Math.round((run+q)/13)%2 && d>=(d1-d0)*.42 && d<(d1-d0)*.42+3 && last) {
          const G=(u,h,o)=>[x+ux*u-nx*o,y-.14+h,z+uz*u-nz*o],C=[FINISH.concrete,0];
          box(T,G,-1.7,1.7,-.4,2.15,-2.6,.5,[.44,.43,.4],C,'bd');
          polygon(T,[G(-1.25,.05,.52),G(1.25,.05,.52),G(1.25,1.95,.52),G(-1.25,1.95,.52)],[.02,.02,.022],null,C);
        }
        if (last && last[3]===k) polygon(T,[[last[0]-ux*.6,last[1],last[2]-uz*.6],[last[0]+ux*.6,last[1],last[2]+uz*.6],[x+ux*.6,y,z+uz*.6],[x-ux*.6,y,z-uz*.6]],[.42,.41,.39],null,[FINISH.concrete,0]);
        last=p;
      }
    }
    run+=l;
  }
}
/** The long axis of the field and its half length and width. */
function fieldAxis(field) {
  const [cx,cz]=centroid(field);
  let ux=1,uz=0,most=0;
  field.forEach((a,i)=>{const b=field[(i+1)%field.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if (l>most) {most=l;ux=(b[0]-a[0])/l;uz=(b[1]-a[1])/l;}});
  const u=field.map(q=>Math.abs((q[0]-cx)*ux+(q[1]-cz)*uz)),v=field.map(q=>Math.abs((q[1]-cz)*ux-(q[0]-cx)*uz));
  return {cx,cz,ux,uz,hu:Math.max(...u),hv:Math.max(...v),at:(a,c)=>[cx+ux*a-uz*c,cz+uz*a+ux*c]};
}
/**
 * What rises over the seats and is known from afar: lamp masts round the rim, the boards over the ends, the press box along the
 * better side. All of it is placed on the stands that are there and sized by them; where a side is open the mast stands on the ground.
 */
function fittings(sink,p,list,floor,far,tile) {
  if (p.parts?.hall) {hallFittings(sink,p,p.parts.hall,floor,far,tile);return;}
  const stands=list.filter(s=>s.seating && !s.seating.roofed),A=stands.reduce((t,s)=>t+s.area,0);
  if (A<1500) return;
  const f=fieldAxis(stands.reduce((a,b)=>b.area>a.area?b:a).seating.field),ground=(x,z)=>tile?groundAt(tile,x,z):floor,b=far?sink.buf('bldgFar','far',false):sink.buf('bldgTrim');
  const finish=k=>far?[0,0,0,0]:[k,0],METAL=finish(FINISH.metal),DARK=finish(FINISH.glass);
  const tops=stands.map(s=>({s,at:s.top?.at ?? rakeOf(s).at})),on=(x,z)=>{let y=-Infinity;for (const {s,at} of tops) if (x>s.box[0] && x<s.box[2] && z>s.box[1] && z<s.box[3] && inside(x,z,s.ring) && !s.holes.some(h=>inside(x,z,h))) y=Math.max(y,at(x,z));return y;};
  /** The outermost seats along a ray from (u0,v0) of the field: how far out, and how high. */
  const rim=(u,v,du,dv)=>{let hit=null;for (let t=0;t<260;t+=2) {const [x,z]=f.at(u+du*t,v+dv*t),y=on(x,z);if (y>-1e3) hit={t,y};}return hit && {...hit,y:Math.max(...[0,3,6].map(k=>on(...f.at(u+du*(hit.t-k),v+dv*(hit.t-k)))))};};
  // A frame that looks at the field from (x,z): s along its face, o toward the field.
  const frameAt=(x,z,dx,dz)=>(s,y,o)=>[x+dz*s+dx*o,y,z-dx*s+dz*o];
  const small=f.hu<10,own=stands.find(s=>s.seating.seen)?.seating.seen ?? null;
  // A stand mapped by itself carries only what stands on it: its neighbours bring the rest.
  const whole=stands.some(s=>s.holes.length || inside(f.cx,f.cz,s.ring)) || stands.length>2;
  // Lamp masts: over the corners of a small ground, round all of a large one. Under a roof the lamps hang from its edge.
  if (!small && !stands.some(s=>s.seating.cover)) {
    const n=A>16000?8:4,spread=n===8?[.3,.86]:[.62];
    for (const su of [-1,1]) for (const sv of [-1,1]) for (const k of spread) {
      const a=k*Math.PI/2.4,l=Math.hypot(Math.sin(a)*f.hu,Math.cos(a)*(f.hv+20)),du=su*Math.sin(a)*f.hu/l,dv=sv*Math.cos(a)*(f.hv+20)/l,r=rim(0,0,du,dv);
      if (!r && !whole) continue;
      const edge=1/Math.max(Math.abs(du)/f.hu,Math.abs(dv)/f.hv),t=r && r.t>edge+4?r.t-1.2:edge+12,[x,z]=f.at(du*t,dv*t),high=r && r.t>edge+4 && r.y>2.5;
      const y0=high?floor+r.y-1:ground(x,z)-.4,top=Math.max(floor+30,high?floor+r.y+12:0),big=A>16000?1.35:1;
      post(b,x,z,y0,top,.42*big,.26*big,far?5:9,[.5,.51,.52],METAL,false);
      const [cx,cz]=f.at(du*t*.1,dv*t*.1),m=Math.hypot(cx-x,cz-z),F=frameAt(x,z,(cx-x)/m,(cz-z)/m),w=3.1*big;
      if (far) box(b,F,-w,w,top-2.6*big,top+1,.1,.5,[.62,.62,.6],METAL,'');
      else for (let row=0;row<4;row++) {
        const y=top-2.3*big+row*.95*big;
        box(b,F,-w,w,y-.07,y+.07,.12,.3,[.32,.33,.34],METAL,'b');
        for (let i=0;i<7;i++) {const s=(i-3)*w/3.4;box(b,F,s-.3*big,s+.3*big,y+.06,y+.74*big,.3,.62,[.2,.2,.21],METAL,'b');polygon(b,[F(s-.25*big,y+.12,.63),F(s+.25*big,y+.12,.63),F(s+.25*big,y+.68*big,.63),F(s-.25*big,y+.68*big,.63)],[.86,.86,.82],null,DARK);}
      }
      if (!high && !far) sink.colliders.push({type:'cylinder',x,z,r:.5,y0,y1:top,kind:'post'});
    }
  }
  // Boards. The lower end carries the first; a large ground has one at each.
  if (!small && A>2600) {
    const ends=[1,-1].map(s=>({s,r:rim(s*f.hu,0,s,0)})).filter(q=>q.r || whole).sort((a,c)=>(a.r?.y ?? 0)-(c.r?.y ?? 0));
    for (const {s,r} of ends.slice(0,A>26000?2:1)) {
      const w=Math.max(9,Math.min(38,Math.sqrt(A)*.15)),h=w*.42,seats=r && r.t>7 && r.y>2.5,t=f.hu+(seats?r.t-1:16),[x,z]=f.at(s*t,0),y=seats?floor+r.y+1.6:ground(x,z)+Math.max(5,w*.24);
      const F=frameAt(x,z,-s*f.ux,-s*f.uz),low=seats?floor+r.y-1.5:ground(x,z)-.5;
      for (const q of [-.34,.34]) box(b,F,q*w-.35,q*w+.35,low,y+.2,-.9,-.2,[.3,.3,.3],METAL,'ud');
      box(b,F,-w/2,w/2,y,y+h,-.8,.25,[.045,.05,.06],METAL,'');
      box(b,F,-w/2,w/2,y+h,y+h*1.2,-.7,.2,stands[0].seating.colour,METAL,'d');
      const L=(q,a,c,e,col)=>polygon(b,[F(q-c/2,a,.28),F(q+c/2,a,.28),F(q+c/2,a+e,.28),F(q-c/2,a+e,.28)],col,null,DARK);
      L(0,y+h*.1,w*.5,h*.8,[.16,.26,.36]);
      if (far) continue;
      L(-w*.38,y+h*.1,w*.2,h*.8,[.015,.017,.02]);L(w*.38,y+h*.1,w*.2,h*.8,[.015,.017,.02]);
      const amber=[.95,.62,.12],white=[.86,.85,.81],put=(text,q,a,k,col,wide)=>lettering(sink,F,q,a,k,text,col,wide,.31,.1);
      put(ownName(p) || 'HOME OF THE TEAM',0,y+h*1.035,h*.13,white,w*.9);
      for (const [q,who,score] of [[-.38,'HOME','21'],[.38,'GUEST','14']]) {put(who,q*w,y+h*.7,h*.12,white,w*.17);put(score,q*w,y+h*.28,h*.3,amber,w*.17);}
      put('TOUCHDOWN',0,y+h*.42,h*.2,white,w*.42);
    }
  }
  // The press box and the suites stand on the back rows of the higher long side.
  if (A>3600 && !small) {
    const half=Math.min(f.hu*.62,40),side=[1,-1].map(s=>({s,r:[-1,-.5,0,.5,1].map(k=>rim(k*half,s*f.hv,0,s))})).filter(q=>q.r.every(r=>r && r.t>9)).sort((a,c)=>c.r[2].y-a.r[2].y)[0];
    // The survey's own box where it saw one, else the usual size on the top row.
    const k=own?[1,3].filter(k=>own.boxes[k]).sort((a,c)=>own.boxes[c].y1-own.boxes[a].y1)[0]:undefined,seen=own?.boxes[k],where=seen?{s:k===1?1:-1}:side;
    if (seen || side && side.r[2].y>4) {
      const t=seen?seen.d1-1:Math.min(...side.r.map(r=>r.t)),top=seen?seen.y0:Math.max(...side.r.map(r=>r.y)),tall=seen?seen.y1-seen.y0:A>20000?8.4:A>9000?5.6:3.2,deep=seen?Math.max(3.5,seen.d1-seen.d0-1.8):A>9000?7:4,[x,z]=f.at(0,where.s*(f.hv+t)),F=frameAt(x,z,where.s*f.uz,-where.s*f.ux),y0=floor+top-1.2,y1=y0+tall+1.2,shell=[.5,.49,.46];
      box(b,F,-half,half,Math.max(floor+top-5,floor),y1,-.4,deep,shell,finish(FINISH.concrete),'');
      box(b,F,-half-.5,half+.5,y1,y1+.35,-.8,deep+1.8,[.62,.62,.6],METAL,'');
      for (let y=y0+1.6,i=0;y<y1-1.6;y+=2.8,i++) {
        polygon(b,[F(-half+.4,y,deep+.03),F(half-.4,y,deep+.03),F(half-.4,y+1.75,deep+.03),F(-half+.4,y+1.75,deep+.03)],[.05,.065,.08],null,DARK);
        if (!far) for (let s=-half+.4;s<=half-.4;s+=3.4) box(b,F,s-.06,s+.06,y,y+1.75,deep,deep+.1,[.6,.6,.58],METAL,'bud');
      }
    }
  }
}
/** Outside of a stand: open concourses between piers, plain above. */
function wall(sink,v) {
  const {e,s0,s1,y0,y1,seed,floor}=v,len=s1-s0,H=y1-y0,c=v.wall.colour,body={colour:c,code:WALL.concrete};
  if (v.s?.hall) {hallWall(sink,v,v.s.hall);return;}
  if (H<3 || !v.ground || len<1.5) {panel(sink,e,s0,s1,y0,y0,y1,y1,body,{floor,seed});return;}
  // The break below the upper rake sets the circulation level. Adjacent
  // spans follow the same datum even around a curved bowl.
  const stand=v.s?.seating;
  const split=stand && split2(v.s);
  const tier=split?stand.low+(v.s.y1-stand.low-STEP)*.4+STEP:0;
  const open=split?Math.min(H-.9,tier,22):Math.min(H*.62,18),n=Math.max(1,Math.round(open/5.5));
  const k=Math.max(1,Math.round(len/9));
  grid(sink,e,s0,s1,y0,y0+open,{floorH:open/n,bay:len/k,style:(stand && open>=3.3?10:6)+48,colour:c,seed});
  panel(sink,e,s0,s1,y0+open,y0+open,y1,y1,body,{floor,seed});
  for (let i=0;i<=k;i++) {const s=s0+len*i/k;trim(sink,e,s-.4,s+.4,y0-.4,y1-.3,0,.6,mix(c,[.6,.59,.56],.3),{skip:'bd',shadow:true});}
  for (let y=y0+open+6;y<y1-3;y+=7) trim(sink,e,s0,s1,y,y+.5,0,.3,mix(c,[.5,.5,.5],.4));
  trim(sink,e,s0-.05,s1+.05,y1-1,y1+.05,0,.35,mix(c,[.7,.69,.66],.4),{finish:FINISH.concrete});
}
function colliders(sink,s,floor,g) {
  const {field,d0,d1,low,seen,roofed}=s.seating,n=4,at=seen || roofed?rakeOf(s).at:null,ring=polygonRegion([{outer:s.ring,holes:s.holes}]),F=polygonRegion([{outer:field}]);
  for (let k=0;k<n;k++) {
    const d=d0+(d1-d0)*k/n,rest=k?subtract(ring,offset(F,d)):ring;
    for (const q of toPolygons(rest)) {
      const r=fromRing(q.outer);
      if (q.holes.length || Math.abs(area(r))<6) {if (!q.holes.length) continue;}
      if (q.holes.length) continue; // a full ring would fill the field
      sink.colliders.push({type:'prism',ring:r,y0:g.lo-1,y1:floor+(at?at(...centroid(r)):low+(s.y1-low)*k/n)+.2,kind:'building'});
    }
  }
}
export const seats={wall,bowl,colliders,fittings};
