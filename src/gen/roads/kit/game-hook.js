// Road kit in the game, off unless asked (?roadkit=1): the kit's compact records (tools/kit/export-game.mjs ->
// assets/roadkit/<place>.json) replace, inside the zone each record owns, the game's kerbed carriageway, its corner
// islands and medians, and its paint. Everything else (height field, gutters, curbs, sidewalks, draping) is the game's
// own and follows the kit's pavement. Records are in their window frame (x east, z south from the NW corner; centre
// lat/lon); the game places them with its own frame (data/geography.js toWorld), so they stay Earth-fixed.
import {toWorld} from '../../../data/geography.js';
import * as clip from '../../ground/clip.js';
import {readIsland,standsOut} from '../../streetscape/islands.js';
import {hatchIsland} from './hatch.js';
import {triangulate} from './geom.js';
import {rectFrame} from '../../recreation/geometry.js';
import {samples} from '../../../core/line.js';

let manifest=null;
const records=new Map();
const getJSON=url=>fetch(url).then(r=>r.ok?r.json():null).catch(()=>null);

/** Records overlapping a tile, in world coordinates: [{zone, pave, islands, white, yellow}] (polygons [{outer,holes}],
 *  paint as flat triangle arrays), or null. */
export async function roadKitFor(tile,assetBase) {
  manifest ??= getJSON(new URL('roadkit/manifest.json',assetBase));
  const m=await manifest;if (!m) return null;
  const [w,n,e,s]=tile.bounds,out=[];
  for (const [place,p] of Object.entries(m.places)) {
    const [cx,cz]=toWorld(p.lat,p.lon,tile.origin),h=p.size/2;
    if (cx+h<w-20 || cx-h>e+20 || cz+h<n-20 || cz-h>s+20) continue;
    if (!records.has(place)) records.set(place,getJSON(new URL(`roadkit/${place}.json`,assetBase)));
    const r=await records.get(place);if (!r) continue;
    const x0=cx-h,z0=cz-h;
    const ring=a=>{const o=[];for (let i=0;i<a.length;i+=2) o.push([a[i]+x0,a[i+1]+z0]);return o;};
    const polys=P=>P.map(p=>({outer:ring(p[0]),holes:p.slice(1).map(ring)}));
    const tris=a=>{const o=new Float64Array(a.length);for (let i=0;i<a.length;i+=2) {o[i]=a[i]+x0;o[i+1]=a[i+1]+z0;}return o;};
    out.push({place,zone:polys(r.zone),pave:polys(r.pave),islands:polys(r.islands),white:tris(r.white),yellow:tris(r.yellow)});
  }
  return out.length?out:null;
}

const inRing=(r,x,z)=>{let c=false;for (let i=0,j=r.length-1;i<r.length;j=i++) {const a=r[i],b=r[j];if ((a[1]>z)!==(b[1]>z) && x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]) c=!c;}return c;};
const inPolys=(P,x,z)=>P.some(p=>inRing(p.outer,x,z) && !p.holes.some(h=>inRing(h,x,z)));
/** Is (x, z) inside a kit zone? */
export const inKitZone=(kit,x,z)=>!!kit && kit.some(k=>inPolys(k.zone,x,z));

/** Street regions (ground/regions.js): the kit's pavement replaces the game's under it; the game's islands and median
 *  bodies there go; the kit's raised islands become game islands (curbed, filled from the photograph).
 *  Never worse than the game (round 5): the kit replaces only what it lays. Holes in its pavement that are no kit
 *  island (triangles between streets, roundabout margins, ground the kit has no piece for) keep the game's own surface,
 *  and live street outside the kit's pavement stays (a parking lane the kit's section lacks, a wider live curbside),
 *  joined to the kit's pavement in one surface with one curb; only slivers under 1.2 m wide along the kit's edge go.
 *  Islands: the swept-path gate (runtime.js islandGate) has already trimmed what the kit's lanes run over (paved, in
 *  paveAdd); an island with no evidence of a kerb is paved and hatched (MUTCD 3B.24), see below. */
export function applyKitRegions(tile,streets,median,islands,site,padded) {
  const K=tile.roadKit;if (!K) return;
  const box=clip.rectRegion(padded);
  const Z=clip.intersect(clip.polygonRegion(K.flatMap(k=>k.zone)),box);
  if (!Z.length) return;
  const tiled=K.some(k=>k.block),raised=[],flush=[];
  for (const k of K) {
    const L=k.ledger ??= {};L.flush=0;L.evidence=0;L.raised=0;k.flushWhite=[];k.flushYellow=[];
    k.islands.forEach((p,i)=>{
      const xs=p.outer.map(q=>q[0]),zs=p.outer.map(q=>q[1]),bb=[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)];
      if (bb[2]<padded[0] || bb[0]>padded[2] || bb[3]<padded[1] || bb[1]>padded[3]) return;
      const info=k.islandInfo?.[i] ?? {},shape={outer:p.outer,holes:p.holes};
      let keep=true;
      // evidence of a kerb: a corner island needs the photograph (planting, or concrete paler than the asphalt beside
      // it); a median between two carriageways the map draws apart is map evidence (OSM draws dual carriageways where
      // something physical parts them) unless the photograph reads a painted median. A narrow median is two or three
      // NAIP pixels wide and the photo sits ~1 m off, so the pale test alone flattens real kerbed medians (Zachary).
      if (keep && tiled && info.rail) {keep=false;L.rail=(L.rail ?? 0)+1;}   // a track or painted separator (runtime.js islandRail)
      else if (keep && tiled) {
        const obs=readIsland(tile,shape,false);
        const ev=info.corner?obs?.fill==='semi' || !obs?.paint && standsOut(tile,shape,14):!obs?.paint || standsOut(tile,shape,10);   // pale kerbed concrete also reads as 'white paint'
        if (!ev) {keep=false;L.evidence++;}
      }
      if (keep) {L.raised++;raised.push({shape,bb});}
      else {L.flush++;flush.push({shape,k,yellow:!info.corner});}
    });
  }
  // the kit's pavement, with what the swept-path gate cut off its islands (runtime.js islandGate: plain travel way)
  const P0=clip.intersect(clip.polygonRegion(K.flatMap(k=>[...k.pave,...(k.paveAdd ?? [])])),box);
  const P=flush.length?clip.union(P0,clip.intersect(clip.polygonRegion(flush.map(f=>f.shape)),box)):P0;
  const KI=raised.length?clip.polygonRegion(raised.map(r=>r.shape)):[];
  // What the kit replaces: its pavement and raised islands with a 0.2 m rim (the zone); in record mode (?roadkit=1, a
  // fixed place) the whole zone as before
  const R=tiled?clip.intersect(clip.offset(clip.union(P,KI),.2),box):Z;
  // the kit's pavement on a live uncurbed road (rural section roads) stays uncurbed
  const Po=clip.subtract(clip.intersect(P,clip.offset(streets.open,4)),clip.offset(streets.curbed,1)),Pc=clip.subtract(P,Po);
  // a through port: where a live street the kit does not replace runs into the zone, its surface carries on across the
  // rim to the kit's edge (never a cap curb across its lanes)
  const port=kind=>clip.intersect(clip.offset(clip.subtract(streets[kind],R),.6),clip.intersect(R,streets[kind]));
  const portC=port('curbed'),portO=port('open');
  // live street left beside the kit's pavement: slivers under 1.2 m wide within 3 m of it go (a live edge a hair off
  // the kit's would be a second curb), the rest stays
  const rest=kind=>{
    const L=clip.subtract(streets[kind],R);if (!tiled || !L.length) return L;
    const near=clip.offset(R,3),N=clip.intersect(L,near);
    return clip.union(clip.subtract(L,near),clip.dropSmall(clip.open(N,.6),1));
  };
  const Lc=rest('curbed'),Lo=rest('open');
  streets.curbed=clip.union(Lc,Pc,portC);
  streets.open=clip.subtract(clip.union(Lo,Po,portO),streets.curbed);
  const inIsl=(x,z)=>raised.some(r=>x>=r.bb[0] && x<=r.bb[2] && z>=r.bb[1] && z<=r.bb[3] && inPolys([r.shape],x,z)) || flush.some(f=>inPolys([f.shape],x,z));
  const inZ=(x,z)=>inKitZone(K,x,z) || inIsl(x,z);
  for (let i=islands.length-1;i>=0;i--) if (inZ(islands[i].x,islands[i].z)) islands.splice(i,1);
  median.bodies=median.bodies.filter(b=>!inZ((b.box[0]+b.box[2])/2,(b.box[1]+b.box[3])/2));
  if (median.whole?.length) median.whole=clip.subtract(median.whole,Z,KI);
  // live paint within 1.5 m of the kit's pavement goes too (the kit draws that edge: no doubled line)
  const polys=R=>clip.toPolygons(R).map(p=>({outer:clip.fromRing(p.outer),holes:p.holes.map(clip.fromRing)}));
  if (tiled) tile.kitPaintNear=polys(clip.offset(P,1.5));
  // the curbside band (6 m in from the kit's kerbs): the game's curbside legends there stay (applyKitPaint)
  if (tiled) {tile.kitDeep=polys(clip.offset(P,-6));tile.kitRaised=raised.map(r=>r.shape);}
  // flush islands: outline and hatch, yellow on a median, white on a corner island
  for (const f of flush) {
    const T=[];
    for (const q of hatchIsland([f.shape.outer,...f.shape.holes])) for (const t of triangulate([q])) T.push(...t);
    (f.yellow?f.k.flushYellow:f.k.flushWhite).push(...T);
  }
  // The kit's raised islands join the game's own island path (ground/regions.js after this call): curb faces and a fill.
  // Street concrete is the walks' light-grey concrete (never tan); grass only where the photograph reads planting and
  // the island is wide enough to hold it (mean width 2A/P 2.4 m or more).
  for (const {shape,bb:box} of raised) {
    const p=shape,f=rectFrame(p.outer),long=f.hu>10 && f.hu>4*f.hv;
    const obs=readIsland(tile,shape,true) ?? {fill:'concrete',confidence:1};
    let A2=0,P2=0;for (let i=0;i<p.outer.length;i++) {const a=p.outer[i],b=p.outer[(i+1)%p.outer.length];A2+=a[0]*b[1]-b[0]*a[1];P2+=Math.hypot(b[0]-a[0],b[1]-a[1]);}
    const thin=P2>0 && Math.abs(A2)/P2<2.4;
    const form=long?'median':'channelising',fill=!thin && obs.fill==='semi' && (obs.planting || obs.confidence>.6)?'semi':'concrete';
    const {tan,...seen}=obs;
    islands.push({...shape,...seen,fill,paint:false,box,x:(box[0]+box[2])/2,z:(box[1]+box[3])/2,form,apron:.16,curb:.15,
      mound:fill==='semi' && form!=='median'?Math.min(.32,f.hv*.065):0,curbForm:'barrier',pitch:2,roadKit:true});
  }
}

/** Paint (ground/index.js): the game's markings inside the zones (and within 1.5 m of the tiled kit's pavement) go; the
 *  kit's are laid on the road surface, with the hatch of its flush islands. */
export function applyKitPaint(tile,paint,WHITE,YELLOW) {
  const K=tile.roadKit;if (!K) return;
  const near=tile.kitPaintNear;
  const P=paint.position,I=paint.index,keep=[];
  // the game's curbside legends (sharrows, bike and bus words, parking stall marks: paint.symbols) are not the kit's to
  // redraw: they stay on its pavement's curbside band and on the live curbside, never on a raised island or mid-road
  const sym=new Uint8Array(I.length/3);
  for (const [a,b] of paint.symbols ?? []) for (let t=a/3;t<b/3;t++) sym[t]=1;
  const deep=tile.kitDeep,raisedI=tile.kitRaised ?? [];
  for (let i=0;i<I.length;i+=3) {
    const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3,x=(P[a]+P[b]+P[c])/3,z=(P[a+2]+P[b+2]+P[c+2])/3;
    const ok=sym[i/3]?!(deep && inPolys(deep,x,z)) && !inPolys(raisedI,x,z):!inKitZone(K,x,z) && !(near && inPolys(near,x,z));
    if (ok) keep.push(I[i],I[i+1],I[i+2]);
  }
  paint.index=keep;
  for (const k of K) for (const [T,col] of [[k.white,WHITE],[k.yellow,YELLOW],[k.flushWhite ?? [],WHITE],[k.flushYellow ?? [],YELLOW]]) for (let i=0;i<T.length;i+=6) {
    const x=(T[i]+T[i+2]+T[i+4])/3,z=(T[i+1]+T[i+3]+T[i+5])/3;
    if (!paint.inside(x,z)) continue;
    const cross=(T[i+2]-T[i])*(T[i+5]-T[i+1])-(T[i+3]-T[i+1])*(T[i+4]-T[i]);
    const v=[paint.vertex(T[i],T[i+1],col),paint.vertex(T[i+2],T[i+3],col),paint.vertex(T[i+4],T[i+5],col)];
    if (cross<0) paint.index.push(v[0],v[1],v[2]);else paint.index.push(v[0],v[2],v[1]);
  }
}

/** Driveway port (the contract for K2's driveway aprons, README "Driveway apron at a curb port"): where a driveway of
 *  width w (metres, the throat at the curb line) and flare radius `flare` meets the kit's curb near (x, z). Returns
 *  {ok, p, t, n, reach, turn, reason}: p the point on the kit's pavement edge (the curb face) nearest (x, z), within 8 m;
 *  t the unit edge tangent there; n the unit normal pointing away from the street (into the lot); reach = w/2 + flare +
 *  1.5 m, the half-length of edge the apron needs; turn the heading change (degrees) over p +- reach. ok when the edge is
 *  straight over the reach (turn under 4 deg: not on a corner return or a bulb) and the whole reach is kit curb. */
export function kitCurbPort(tile,x,z,w,flare=1.5) {
  const K=tile.roadKit;if (!K) return {ok:false,reason:'no kit here'};
  let best=null;
  for (const k of K) for (const P of k.pave) for (const r of [P.outer,...P.holes]) for (let i=0;i<r.length;i++) {
    const a=r[i],b=r[(i+1)%r.length],dx=b[0]-a[0],dz=b[1]-a[1],L2=dx*dx+dz*dz;if (L2<1e-8) continue;
    const u=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/L2)),q=[a[0]+dx*u,a[1]+dz*u],d=Math.hypot(q[0]-x,q[1]-z);
    if (!best || d<best.d) best={d,r,i,u,q};
  }
  const reach=w/2+flare+1.5;
  if (!best || best.d>8) return {ok:false,reach,reason:'no kit curb within 8 m'};
  const {r,i,q}=best,n=r.length,seg=j=>{const a=r[((j%n)+n)%n],b=r[(((j+1)%n)+n)%n],L=Math.hypot(b[0]-a[0],b[1]-a[1]);return {a,b,L,h:Math.atan2(b[1]-a[1],b[0]-a[0])};};
  const s0=seg(i),t=[(s0.b[0]-s0.a[0])/s0.L,(s0.b[1]-s0.a[1])/s0.L];
  // heading change along the ring over +-reach from p
  let lo=s0.h,hi=s0.h;const wrap=v=>Math.atan2(Math.sin(v),Math.cos(v));
  for (const dir of [1,-1]) {
    let left=reach-(dir>0?s0.L*(1-best.u):s0.L*best.u),j=i;
    while (left>0) {j+=dir;const sj=seg(j);const dh=wrap(sj.h-s0.h);lo=Math.min(lo,s0.h+dh);hi=Math.max(hi,s0.h+dh);left-=sj.L;if (Math.abs(j-i)>n) break;}
  }
  const turn=(hi-lo)*180/Math.PI;
  let nn=[-t[1],t[0]];
  const pave=K.flatMap(k=>k.pave);if (inPolys(pave,q[0]+nn[0]*0.3,q[1]+nn[1]*0.3)) nn=[-nn[0],-nn[1]];
  const ok=turn<4;
  return {ok,p:q,t,n:nn,reach,turn:+turn.toFixed(1),reason:ok?'':'curb not straight over the apron reach (corner return, bulb or taper)'};
}

/** Traffic on the kit's lanes (gen/roads/lanes.js): an index of the kit's lane centres and stop lines for one tile, or
 *  null. snap(points, want) moves a game lane onto the kit lane beside it that runs the same way (within 2.6 m; through
 *  lanes, or the turn bay when the lane only turns that way), faded out over 12 m where the kit's lanes end, so a lane
 *  never jumps; stopOn(points) is how far along the lane its stop line crosses (or null). */
export function kitLaneIndex(K) {
  if (!K?.some(k=>k.lanes?.length)) return null;
  const C=16,cells=new Map(),key=(i,j)=>i*73856093^j*19349663,stops=K.flatMap(k=>k.stops ?? []);
  for (const k of K) for (const l of k.lanes ?? []) {
    const P=l.pts;
    for (let i=2;i<P.length;i+=2) {
      const s={ax:P[i-2],az:P[i-1],bx:P[i],bz:P[i+1],k:l.k};
      const i0=Math.floor((Math.min(s.ax,s.bx)-3)/C),i1=Math.floor((Math.max(s.ax,s.bx)+3)/C),j0=Math.floor((Math.min(s.az,s.bz)-3)/C),j1=Math.floor((Math.max(s.az,s.bz)+3)/C);
      for (let a=i0;a<=i1;a++) for (let b=j0;b<=j1;b++) {const c=key(a,b);if (!cells.has(c)) cells.set(c,[]);cells.get(c).push(s);}
    }
  }
  const kbox=[Infinity,Infinity,-Infinity,-Infinity];
  for (const k of K) for (const l of k.lanes ?? []) for (let i=0;i<l.pts.length;i+=2) {const x=l.pts[i],z=l.pts[i+1];if (x<kbox[0]) kbox[0]=x;if (x>kbox[2]) kbox[2]=x;if (z<kbox[1]) kbox[1]=z;if (z>kbox[3]) kbox[3]=z;}
  const nearest=(x,z,tx,tz,want)=>{
    let best=null,bd=2.6;
    for (const s of cells.get(key(Math.floor(x/C),Math.floor(z/C))) ?? []) {
      const dx=s.bx-s.ax,dz=s.bz-s.az,l=Math.hypot(dx,dz);if (l<1e-6 || (dx*tx+dz*tz)/l<0.8) continue;
      if (want==='T'?s.k[0]!=='T':s.k!==want) continue;
      const t=Math.max(0,Math.min(1,((x-s.ax)*dx+(z-s.az)*dz)/(l*l))),px=s.ax+dx*t,pz=s.az+dz*t,d=Math.hypot(x-px,z-pz);
      if (d<bd) {bd=d;best=[px-x,pz-z];}
    }
    return best;
  };
  const snap=(points,want='T')=>{
    const st=(globalThis.__kitLanes ??= {lanes:0,snapped:0,stops:0});
    const S=samples(points,2),n=S.length;if (n<2) return points;
    const D=S.map((p,i)=>{const a=S[Math.max(0,i-1)],b=S[Math.min(n-1,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z)||1;
      return nearest(p.x,p.z,(b.x-a.x)/l,(b.z-a.z)/l,want) ?? (want!=='T'?nearest(p.x,p.z,(b.x-a.x)/l,(b.z-a.z)/l,'T'):null);});
    st.lanes++;
    if (!D.some(Boolean)) {
      // why it missed (tools/kit/tour.mjs): the nearest kit lane at the lane's middle, any kind/direction; a lane beyond
      // the kit lanes' reach is another tile's (the game builds every edge's lanes and keeps those whose middle is inside)
      if (!(S[n>>1].x>=kbox[0] && S[n>>1].x<=kbox[2] && S[n>>1].z>=kbox[1] && S[n>>1].z<=kbox[3])) return points;
      const m=S[n>>1],a=S[Math.max(0,(n>>1)-1)],b=S[Math.min(n-1,(n>>1)+1)],l=Math.hypot(b.x-a.x,b.z-a.z)||1,tx=(b.x-a.x)/l,tz=(b.z-a.z)/l;
      let bd=1e9,bk=null,bdot=0;
      for (let di=-1;di<=1;di++) for (let dj=-1;dj<=1;dj++) for (const s of cells.get(key(Math.floor(m.x/C)+di,Math.floor(m.z/C)+dj)) ?? []) {
        const dx=s.bx-s.ax,dz=s.bz-s.az,L=Math.hypot(dx,dz);if (L<1e-6) continue;
        const t=Math.max(0,Math.min(1,((m.x-s.ax)*dx+(m.z-s.az)*dz)/(L*L))),d=Math.hypot(m.x-s.ax-dx*t,m.z-s.az-dz*t);
        if (d<bd) {bd=d;bk=s.k;bdot=(dx*tx+dz*tz)/L;}
      }
      const why=bd>40?'none within 16-48 m':bd>=2.6?`nearest ${bd<5?'2.6-5':bd<10?'5-10':'10+'} m`:bdot<-0.8?'reversed':bdot<0.8?'crossing':'kind '+bk+' vs '+want;
      const W=(globalThis.__kitMiss ??= {});W[why]=(W[why]??0)+1;
      return points;
    }
    st.snapped++;
    // gaps between snapped points are bridged; beyond the last one the shift fades out over 12 m
    const out=D.map(d=>d?[...d]:null);
    for (let i=0;i<n;i++) if (!out[i]) {
      let a=i-1;while (a>=0 && !D[a]) a--;let b=i+1;while (b<n && !D[b]) b++;
      const da=a>=0?S[i].s-S[a].s:Infinity,db=b<n?S[b].s-S[i].s:Infinity;
      if (a>=0 && b<n && da+db<=24) {const f=da/(da+db);out[i]=[D[a][0]*(1-f)+D[b][0]*f,D[a][1]*(1-f)+D[b][1]*f];}
      else {const [d,g]=da<db?[D[a],da]:[D[b],db];const f=Math.max(0,1-g/12);out[i]=f>0?[d[0]*f,d[1]*f]:[0,0];}
    }
    return S.map((p,i)=>[p.x+out[i][0],p.z+out[i][1]]);
  };
  const stopOn=points=>{
    let at=0,best=null;
    for (let i=1;i<points.length;i++) {
      const p=points[i-1],q=points[i],rx=q[0]-p[0],rz=q[1]-p[1],l=Math.hypot(rx,rz);
      for (const [x0,z0,x1,z1] of stops) {
        const sx=x1-x0,sz=z1-z0,d=rx*sz-rz*sx;if (Math.abs(d)<1e-9) continue;
        const qx=x0-p[0],qz=z0-p[1],t=(qx*sz-qz*sx)/d,u=(qx*rz-qz*rx)/d;
        if (t>=0 && t<=1 && u>=-0.05 && u<=1.05) best=at+t*l;
      }
      at+=l;
    }
    if (best!=null) (globalThis.__kitLanes ??= {lanes:0,snapped:0,stops:0}).stops++;
    return best;
  };
  return {snap,stopOn};
}
