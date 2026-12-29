// Mapped 3D parts -> solids. A solid is a prism from `y0` to `y1` (metres over the building's one floor)
// with a roof shape in its upper `rh` metres. Plain data in world coordinates; nothing here draws.
import {area,centroid,cleanRing,edgeDistance,inside,orientedBox,segmentDistance} from './poly.js';
import {dominantAngle} from './regularize.js';
import {footOf,LEVEL} from '../../data/building-footprints.js';
import {areaOf,fromRing,intersect,offset,open,polygonRegion,subtract,toPolygons} from '../ground/clip.js';

const QUARTER=Math.PI/2;
export const SHAPES={dome:'dome',spherical:'dome',onion:'onion',cone:'cone',conical:'cone',round:'round',barrel:'round',gabled:'gabled',gable:'gabled',saltbox:'gabled',double_saltbox:'gabled',
  hipped:'hipped','half-hipped':'halfhip',half_hipped:'halfhip',side_hipped:'hipped','hipped-and-gabled':'hipped',pyramidal:'pyramidal',tented:'pyramidal',gambrel:'gambrel',mansard:'mansard',skillion:'skillion',lean_to:'skillion',
  sawtooth:'flat',flat:'flat'};

/** Circle through a ring that was drawn as one, or null. */
export function roundOf(ring) {
  if (ring.length<6) return null;
  const A=Math.abs(area(ring)),[x,z]=centroid(ring),d=ring.map(p=>Math.hypot(p[0]-x,p[1]-z)),mean=d.reduce((s,v)=>s+v,0)/d.length,r=Math.sqrt(A/Math.PI);
  if (mean<.4 || d.some(v=>Math.abs(v-mean)>Math.max(.42,mean*.06))) return null;
  const turn=ring.map(p=>Math.atan2(p[1]-z,p[0]-x)).sort((a,b)=>a-b);
  for (let i=0;i<turn.length;i++) if (((turn[(i+1)%turn.length]-turn[i])+Math.PI*2)%(Math.PI*2)>(ring.length<9?1.25:.95)) return null;
  // Eight or fewer corners on a large ring are an octagon.
  if (ring.length<=8 && mean>7) return null;
  return {x,z,r:Math.max(r,mean*.97)};
}
export const circleRing=({x,z,r})=>{
  const n=Math.max(14,Math.min(40,Math.round(r*1.3)+14));
  return Array.from({length:n},(_,i)=>[x+Math.cos(i/n*Math.PI*2)*r,z+Math.sin(i/n*Math.PI*2)*r]);
};

/**
 * Map points lie on a half-metre grid. Corners that share a wall line across all rings are moved onto one line of the
 * building's frame, so parts drawn together still meet. rings: [[[x,z]...]...] -> new rings.
 */
export function weld(rings,frame) {
  const ids=new Map(),pts=[],index=rings.map(ring=>ring.map(([x,z])=>{
    const k=`${Math.round(x*20)},${Math.round(z*20)}`;
    if (!ids.has(k)) {ids.set(k,pts.length);pts.push(frame.local(x,z));}
    return ids.get(k);
  }));
  let along=0,total=0;
  const ties=[[],[]];
  for (const ring of index) ring.forEach((a,i)=>{
    const b=ring[(i+1)%ring.length],du=Math.abs(pts[a][0]-pts[b][0]),dv=Math.abs(pts[a][1]-pts[b][1]),l=Math.hypot(du,dv);
    if (l<.2) return;
    total+=l;
    if (dv<.6 && du>dv*2.6) {ties[1].push([a,b,l]);along+=l;}
    else if (du<.6 && dv>du*2.6) {ties[0].push([a,b,l]);along+=l;}
  });
  if (along<total*.55) return rings;
  const out=pts.map(p=>p.slice());
  for (const axis of [0,1]) {
    const up=pts.map((_,i)=>i),weight=pts.map(()=>.01),find=i=>{while (up[i]!==i) i=up[i]=up[up[i]];return i;};
    for (const [a,b,l] of ties[axis]) {up[find(a)]=find(b);weight[a]+=l;weight[b]+=l;}
    const classes=new Map();
    pts.forEach((p,i)=>{const k=find(i);if (!classes.has(k)) classes.set(k,[]);classes.get(k).push(i);});
    let lines=[...classes.values()].filter(c=>c.length>1).map(c=>{
      const w=c.reduce((s,i)=>s+weight[i],0),at=c.reduce((s,i)=>s+pts[i][axis]*weight[i],0)/w;
      return {c,w,at,spread:Math.max(...c.map(i=>Math.abs(pts[i][axis]-at)))};
    }).filter(l=>l.spread<.75).sort((p,q)=>p.at-q.at);
    for (let i=0;i<lines.length;) {
      let j=i+1;
      while (j<lines.length && lines[j].at-lines[j-1].at<.3 && lines[j].at-lines[i].at<.55) j++;
      const group=lines.slice(i,j),w=group.reduce((s,l)=>s+l.w,0),at=group.reduce((s,l)=>s+l.at*l.w,0)/w;
      for (const l of group) for (const k of l.c) out[k][axis]=at;
      i=j;
    }
  }
  return index.map((ring,r)=>{
    const moved=cleanRing(ring.map(i=>frame.world(...out[i])),.1),was=Math.abs(area(rings[r]));
    return moved.length>2 && Math.abs(area(moved)-was)<Math.max(1.2,was*.16)?moved:cleanRing(rings[r],.1);
  });
}
/** Shared direction of a building's parts. */
export function partAngle(b) {
  const solid=(b.parts ?? []).filter(p=>p.area>20 && !roundOf(cleanRing(p.outer,.05))).sort((p,q)=>q.area-p.area).slice(0,6);
  return dominantAngle([...solid,b].map(p=>cleanRing(p.outer,.16)).reduce((m,r)=>Math.abs(area(r))>Math.abs(area(m))?r:m));
}

/** Median height of the surveyed roof over a ring, less what `skip` claims. Building frame planes; null where too little was seen. */
export function surveyTop(obs,frame,ring,skip=[]) {
  if (!obs?.good || !obs.planes?.length) return null;
  const [w,n,e,s]=ring.reduce((b,[x,z])=>[Math.min(b[0],x),Math.min(b[1],z),Math.max(b[2],x),Math.max(b[3],z)],[Infinity,Infinity,-Infinity,-Infinity]),list=[];
  let seen=0;
  const k=Math.max(.8,Math.sqrt((e-w)*(s-n)/160));
  for (let z=n+k/2;z<s;z+=k) for (let x=w+k/2;x<e;x+=k) {
    if (!inside(x,z,ring) || skip.some(q=>inside(x,z,q))) continue;
    seen++;
    const [u,v]=frame.local(x,z);
    let top=-Infinity;
    for (const p of obs.planes) if (inside(u,v,p.poly)) top=Math.max(top,p.a*u+p.b*v+p.c);
    if (top>-Infinity) list.push(top);
  }
  if (seen<4 || list.length<seen*.4) return null;
  return list.sort((a,b)=>a-b)[list.length>>1];
}

const hex=v=>/^#[\da-f]{6}$/i.test(v ?? '')?v:/^#[\da-f]{3}$/i.test(v ?? '')?'#'+[...v.slice(1)].map(c=>c+c).join(''):'';
const finite=v=>Number.isFinite(v)?v:null;

/**
 * -> {solids, body (height of the main mass), top, angle} or null.
 * b: building with `parts`; frame: the building's; obs: what the survey shows of its roof.
 */
export function readParts(b,frame,{obs=null,surveyFrame=frame,level=LEVEL}={}) {
  if (!b.parts?.length && !b.passages?.length) return null;
  const list=[];
  for (const p of b.parts ?? []) {
    const ring=cleanRing(p.outer,.05);
    if (ring.length<3 || Math.abs(area(ring))<.3) continue;
    const shape=SHAPES[String(p.roofShape ?? '').toLowerCase()] ?? 'flat',rh=p.roofHeight || 0;
    const y0=footOf(p),stated=p.height>0,h=stated?p.height:p.levels>0?p.levels*level+(shape==='flat'?.8:rh || 1.5):0;
    list.push({id:String(p.id),ring,holes:p.holes.map(q=>cleanRing(q,.05)).filter(q=>q.length>2 && Math.abs(area(q))>.8),y0,y1:h,stated,shape,rh,dir:finite(p.roofDirection),across:p.roofOrientation==='across',
      flatSaid:p.roofShape==='flat',wall:hex(p.facadeColor),roof:hex(p.roofColor),wallMat:p.facadeMaterial ?? '',roofMat:p.roofMaterial ?? '',name:p.name ?? '',kind:p.kind ?? ''});
  }
  if (!list.length && !b.passages?.length) return null;
  // Heights nobody wrote down: the survey, else the building's own, else its neighbours in the drawing.
  const others=s=>list.filter(q=>q!==s && Math.abs(area(q.ring))<Math.abs(area(s.ring))*.8).map(q=>q.ring);
  const known=list.filter(s=>s.y1>0),tallest=Math.max(b.height || 0,(b.levels || 0)*level,...known.map(s=>s.y1));
  for (const s of list) {
    if (s.stated) continue;
    const seen=surveyTop(obs,surveyFrame,s.ring,[...s.holes,...others(s)]);
    if (seen!==null && seen>s.y0+1.5) s.y1=seen+(s.shape==='flat'?.5:s.rh*.4 || 0);
    else if (!(s.y1>s.y0)) s.y1=s.shape==='flat'?0:s.shape==='dome' || s.shape==='onion'?tallest:(b.height || (b.levels || 2)*level)+(s.rh || 0);
  }
  let solids=list.filter(s=>s.y1>s.y0+.08);
  if (!solids.length && !b.passages?.length) return null;
  // Rings, then circles; circles drawn about one centre share it.
  for (const s of solids) if (/dome|onion|cone|pyramidal/.test(s.shape)) s.holes=[];
  const flat=solids.map(s=>({s,c:s.holes.length?null:roundOf(s.ring)})),drawn=flat.filter(q=>q.c);
  // The same circle drawn a second time, a little worse.
  for (const q of flat) if (!q.c && !q.s.holes.length && q.s.ring.length>7) {
    const [x,z]=centroid(q.s.ring),A=Math.abs(area(q.s.ring)),like=drawn.find(o=>Math.hypot(o.c.x-x,o.c.z-z)<.9 && Math.abs(A-Math.PI*o.c.r**2)<A*.12);
    if (like) q.c={x,z,r:Math.sqrt(A/Math.PI)};
  }
  const rounds=flat.filter(q=>q.c).sort((p,q)=>q.c.r-p.c.r);
  for (const q of rounds) {
    const near=rounds.filter(o=>Math.hypot(o.c.x-q.c.x,o.c.z-q.c.z)<.95),w=near.reduce((t,o)=>t+o.c.r,0);
    q.x=near.reduce((t,o)=>t+o.c.x*o.c.r,0)/w;q.z=near.reduce((t,o)=>t+o.c.z*o.c.r,0)/w;
  }
  for (const q of rounds) {q.s.round={x:q.x,z:q.z,r:q.c.r};q.s.ring=circleRing(q.s.round);}
  const straight=flat.filter(q=>!q.c).map(q=>q.s),rings=straight.flatMap(s=>[s.ring,...s.holes]),welded=weld(rings,frame);
  let k=0;
  for (const s of straight) {s.ring=welded[k++];s.holes=s.holes.map(()=>welded[k++]);}
  solids=solids.filter(s=>s.ring.length>2 && Math.abs(area(s.ring))>.25);
  if (solids.length>1 && !b.passages?.length) solids=recesses(solids,obs,surveyFrame);
  addBody(b,solids,surveyFrame,obs,level);
  if (b.passages?.length) solids=opened(solids,b);
  if (!solids.length) return null;
  for (const s of solids) {
    s.area=Math.abs(area(s.ring));
    const o=orientedBox(s.ring);
    s.span=o.d;s.length=o.w;s.box=s.ring.reduce((m,[x,z])=>[Math.min(m[0],x),Math.min(m[1],z),Math.max(m[2],x),Math.max(m[3],z)],[Infinity,Infinity,-Infinity,-Infinity]);
  }
  for (const s of solids) pitch(s,solids);
  solids.sort((p,q)=>p.y0-q.y0 || q.area-p.area || (p.id<q.id?-1:1));
  const low=solids.filter(s=>s.y0<2.6 && !s.side || s.over).sort((p,q)=>p.y1-q.y1),sum=low.reduce((t,s)=>t+s.area,0);
  let left=sum*.5,body=low[0]?.y1 ?? solids[0].y1;
  for (const s of low) {body=s.y1;if ((left-=s.area)<=0) break;}
  return {solids,body,top:Math.max(...solids.map(s=>s.y1))};
}

// Some flat parts outline a *lower* roof inside a taller one, not a buried
// podium. Require a surveyed depression or a second, nested intermediate
// roof and a shared facade. A pair of overlapping blocks alone is ambiguous.
function recesses(solids,obs,frame) {
  const decks=solids.filter(s=>s.y0<.3 && s.stated && s.shape==='flat' && s.y1>5 && Math.abs(area(s.ring))>40);
  if (decks.length<2 || decks.length>48) return solids;
  const sizes=new Map(decks.map(s=>[s,Math.abs(area(s.ring))]));
  const region=s=>polygonRegion([{outer:s.ring,holes:s.holes}]);
  return solids.flatMap(high=>{
    if (high.round || !(sizes.get(high)>180)) return high;
    const cuts=[];
    for (const low of decks) {
      const a=sizes.get(low);
      if (low.y1>high.y1-2 || a>sizes.get(high)*.72 || a<Math.max(64,sizes.get(high)*.055) || low.holes.length) continue;
      const [x,z]=centroid(low.ring);
      if (!inside(x,z,high.ring) || high.holes.some(h=>inside(x,z,h))) continue;
      let shared=0;
      for (let i=0;i<low.ring.length;i++) {
        const a=low.ring[i],b=low.ring[(i+1)%low.ring.length];
        if ([a,b,[(a[0]+b[0])/2,(a[1]+b[1])/2]].every(p=>edgeDistance(...p,high.ring)<.18))
          shared+=Math.hypot(a[0]-b[0],a[1]-b[1]);
      }
      const inner=decks.filter(m=>m.y1>low.y1+1 && m.y1<high.y1-1 && sizes.get(m)<a*.7 &&
        m.ring.every(([x,z])=>inside(x,z,low.ring)));
      const measured=surveyTop(obs,frame,low.ring,inner.map(s=>s.ring));
      if (measured===null ? !(inner.length && shared>=5 && low.flatSaid) :
          Math.abs(measured-low.y1)>Math.min(3,(high.y1-low.y1)*.4)) continue;
      const cut=region(low);
      if (areaOf(intersect(region(high),cut))>=a*.97) cuts.push(cut);
    }
    if (!cuts.length) return high;
    const kept=toPolygons(subtract(region(high),...cuts));
    if (kept.length!==1) return high;
    const p=kept[0];
    return {...high,ring:cleanRing(fromRing(p.outer),.05),holes:p.holes.map(h=>cleanRing(fromRing(h),.05)).filter(h=>h.length>2)};
  });
}

/** A passage splits what stands in its way: walls either side, the rest of the height above. */
const CLEAR=4.6;
function opened(solids,b) {
  const out=[],cut=polygonRegion(b.passages);
  for (const s of solids) {
    if (s.y0>3 || s.shape!=='flat' && s.y1-s.rh<3.4) {out.push(s);continue;}
    const whole=polygonRegion([{outer:s.ring,holes:s.holes}]),over=intersect(whole,cut);
    if (areaOf(over)<2) {out.push(s);continue;}
    const piece=(region,least,o)=>{
      toPolygons(region).forEach((p,k)=>{
        const ring=cleanRing(fromRing(p.outer),.1),holes=p.holes.map(q=>cleanRing(fromRing(q),.1)).filter(q=>q.length>2 && Math.abs(area(q))>1);
        if (ring.length>2 && Math.abs(area(ring))>least) out.push({...s,...o,id:`${s.id}${o.tag}${k}`,ring,holes,round:null});
      });
    };
    const storeys=b.levels>1 || s.y1>7,head=Math.max(3.4,Math.min(storeys && s.y1<12?3.4:CLEAR,s.y1-.7)),eave=s.y1-s.rh;
    // From two storeys up the walls beside it stand their full height, so that windows and cornice run on, and only what lies over the drive
    // begins above it. One roof covers both; a corner of the upper floors with no wall below rests on a post, clear of the wheels.
    if (storeys && eave>head+2) {
      piece(open(subtract(whole,cut),.3),3,{tag:'g',y1:eave,shape:'flat',rh:0,stated:true,roofed:s.rh>0});
      const n=out.length,walls=out.filter(q=>!q.y0);
      piece(over,2,{tag:'u',over:true,y0:head,y1:eave,shape:'flat',rh:0,roofed:s.rh>0});
      for (const q of out.slice(n)) {
        const c=centroid(q.ring);
        for (const [x,z] of q.ring) {
          const l=Math.hypot(c[0]-x,c[1]-z),px=x+(c[0]-x)/l*.4,pz=z+(c[1]-z)/l*.4;
          if (walls.some(w=>inside(px,pz,w.ring) || edgeDistance(px,pz,w.ring)<1.6) || b.ways?.some(P=>P.some((p,i)=>i && segmentDistance(px,pz,P[i-1],p)<1.5))) continue;
          const ring=[[-.2,-.2],[.2,-.2],[.2,.2],[-.2,.2]].map(([u,v])=>[px+u,pz+v]),post={...s,id:`${s.id}p${out.length}`,ring,holes:[],round:null,y0:0,y1:head,shape:'flat',rh:0,stated:true};
          walls.push(post);out.push(post);
        }
      }
      if (s.rh) out.push({...s,id:s.id+'r',y0:eave-.02,round:null});
      continue;
    }
    // The block over the passage carries on whole; below it only the sides stand.
    piece(open(subtract(whole,cut),.3),3,{tag:'g',side:true,y1:head,shape:'flat',rh:0,stated:true});
    piece(whole,3,{tag:'u',over:true,y0:head,y1:Math.max(s.y1,head+.7)});
  }
  return out;
}

/** What the parts leave of the outline keeps its plain body. */
function addBody(b,solids,frame,obs,level) {
  const low=solids.filter(s=>s.y0<2.6);
  const high=solids.filter(s=>s.y0>=2.6),covered=low.reduce((t,s)=>t+Math.abs(area(s.ring)),0)+high.reduce((t,s)=>t+Math.abs(area(s.ring))*.5,0);
  // Roofs over open ground (a pavilion, a station hall) are drawn whole: posts below, nothing between them.
  if (/^(roof|canopy|carport)$/.test(b.kind) || b.minHeight>2.2) return;
  const raised=covered>b.area*.55?high:[];
  let rest=polygonRegion([{outer:b.outer,holes:b.holes}]);
  rest=subtract(rest,offset(polygonRegion([...low,...raised].map(s=>({outer:s.ring,holes:s.holes}))),.35,{round:false}));
  rest=open(rest,.8);
  if (areaOf(rest)<Math.max(14,b.area*.03)) return;
  const tall=Math.max(b.height || 0,...solids.map(s=>s.y1));
  // A building's one height is often its spire's: the mass around it is as high as its plain parts.
  const plain=low.filter(s=>s.shape!=='dome' && s.shape!=='onion' && Math.abs(area(s.ring))>b.area*.03).map(s=>[s.y1,Math.abs(area(s.ring))]).sort((p,q)=>p[0]-q[0]);
  const middle=()=>{let left=plain.reduce((t,q)=>t+q[1],0)/2;for (const [h,a] of plain) if ((left-=a)<=0) return h;return 0;};
  const own=b.height>2.5 && (b.height<tall*.8 || !plain.length && b.height<30)?b.height:b.levels>0 && b.levels*level<tall*.9?b.levels*level+.8:0;
  const feet=high.filter(s=>s.y0<40).map(s=>s.y0),roost=feet.length?Math.min(...feet):0;
  for (const p of toPolygons(rest)) {
    const ring=cleanRing(fromRing(p.outer),.1);
    if (ring.length<3 || Math.abs(area(ring))<10) continue;
    const seen=surveyTop(obs,frame,ring,[...p.holes.map(fromRing),...solids.filter(s=>s.y0<2.6).map(s=>s.ring)]);
    let h=seen!==null && seen>2.4?seen+.5:own || middle() || Math.min(12,tall || 7);
    // What stands on the body says how high it is.
    if (seen===null && roost>4 && Math.abs(roost-h)>1.5 && high.some(s=>s.y0===roost && inside(...centroid(s.ring),ring))) h=roost;
    solids.push({id:'body',ring,holes:p.holes.map(q=>cleanRing(fromRing(q),.1)).filter(q=>q.length>2 && Math.abs(area(q))>2),y0:0,y1:h,stated:false,shape:'flat',rh:0,dir:null,across:false,
      ...pitched(b,ring,h),wall:hex(b.facadeColor),roof:'',wallMat:b.facadeMaterial ?? '',roofMat:b.roofMaterial ?? '',name:'',kind:'',rest:true});
  }
}

/** The roof the map gives an outline without parts. A height too low for its storeys is the middle of the roof, not its ridge. */
function pitched(b,ring,h) {
  const shape=b.parts?.length?'':SHAPES[String(b.roofShape ?? '').toLowerCase()];
  if (!/^(gabled|hipped|gambrel|halfhip)$/.test(shape)) return {};
  const {d,w}=orientedBox(ring),rh=b.roofHeight || Math.min(d*.3,h*.45,4.5);
  return {shape:Math.abs(area(ring))<d*w*.86?shape==='hipped'?shape:'gabled':shape,rh,y1:b.levels*2.9>h && !b.roofHeight?h+rh/2:h};
}

/** Height of a roof that was given a shape but no height. */
function pitch(s,solids) {
  const H=s.y1-s.y0;
  if (s.shape==='flat') {s.rh=0;return;}
  const [x,z]=centroid(s.ring);
  // Seen above whatever it rises out of.
  let sunk=s.y0;
  for (const q of solids) if (q!==s && q.area>s.area*.9 && q.y1<s.y1-.4 && q.y0<=s.y0+.3 && inside(x,z,q.ring)) sunk=Math.max(sunk,q.y1-q.rh);
  const free=s.y1-sunk,half=s.span/2;
  if (!s.rh) s.rh={dome:Math.min(half,free),onion:Math.min(half*1.6,free),cone:Math.min(half*2.2,free*.8),pyramidal:Math.min(half*1.1,free*.6),round:Math.min(half,free*.6),skillion:Math.min(s.span*.25,free*.6),
    gabled:Math.min(half*.75,free*.45,s.span>24?5:9),hipped:Math.min(half*.6,free*.4,s.span>24?4:8),halfhip:Math.min(half*.75,free*.45,8),gambrel:Math.min(half*.8,free*.5),mansard:Math.min(half*.6,free*.4,5)}[s.shape] ?? 0;
  s.rh=Math.min(s.rh,H);
  // A wide onion that barely shows is a low dome.
  if (s.shape==='onion' && (!s.round && s.span>9 || s.rh<s.span*.35)) s.shape='dome';
  if (s.rh<.25) {s.shape='flat';s.rh=0;}
}

/** Does the drawing change the form, or only repeat what the plain outline already gives? */
export function shapely(read,b) {
  const big=read.solids.filter(s=>s.area>Math.max(6,b.area*.04) && s.y0<2.6),ys=big.map(s=>s.y1);
  const relief=ys.length?Math.max(...ys)-Math.min(...ys):0;
  return {relief,raised:read.solids.some(s=>s.y0>=2.6 && s.area>12),formed:read.solids.filter(s=>s.shape!=='flat' && s.rh>1).reduce((t,s)=>t+s.area,0)/Math.max(1,b.area),
    crown:read.solids.some(s=>/dome|onion|cone/.test(s.shape) || s.shape==='pyramidal' && s.rh>s.span*.8),tower:read.top-read.body};
}
export {edgeDistance,QUARTER};
