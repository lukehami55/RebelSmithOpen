// Turns roof solids into walls, roof planes, eaves and gutters.
import {envelope,weld,facetTriangles,heightAt} from './roof.js';
import {wallFaces} from './faces.js';
import {clip} from './poly.js';
import {polygon} from './mesh.js';
import {WALL,FINISH,mix,scale} from './style.js';

export const FADE={tile:42,fine:110,trim:190,eave:330};
export const NEAR=(sink,fade)=>sink.near('bldgTrim',fade);

/** Building placement: local frame + floor height -> world. */
export function placement(frame,floorY) {
  return {frame,floorY,
    at:(u,v,y)=>{const [x,z]=frame.world(u,v);return [x,floorY+y,z];},
    /** Face coordinates: s along, o outward, y absolute relative height. */
    face(line) {
      const f=frame;
      return (s,y,o=0)=>{
        const [x,z]=f.world(line.u+line.ru*s+line.nu*o,line.v+line.rv*s+line.nv*o);
        return [x,floorY+y,z];
      };
    }};
}

// How worn a wall is (0..1) rides on its seed as a fraction: shaders/wall.js takes it off again.
export const WORN=.45;

/** One wall polygon in (s,y), split into bands [{to, code, colour}] ordered by height. */
export function wallPolygon(sink,F,pts,top,bands,seed,s0=0) {
  const buf=sink.buf('bldgWall');
  let low=-Infinity;
  for (const band of bands) {
    const hi=band.to ?? Infinity;
    if (hi<=low) continue;
    let p=pts;
    if (low>-Infinity) p=clip(p,0,1,-low);
    if (hi<Infinity) p=clip(p,0,-1,hi);
    low=hi;
    if (p.length<3) continue;
    // (s,y) counter-clockwise seen from outside: s to the right, y up.
    polygon(buf,p.map(([s,y])=>F(s,y)),band.colour,(_,i)=>[p[i][0]+s0,p[i][1]],(_,i)=>[Math.max(0,top(p[i][0])-p[i][1]),band.code*256+seed]);
  }
}

/**
 * Emits walls and roof. o: {place, solids, style, base (skirt, relative), bandsFor(face,solid)->bands, seed, roofInfo}
 * -> {faces, edges}
 */
export function emitShell(sink,o) {
  const {place,solids}=o,faces=wallFaces(solids),seed=o.seed+WORN*(o.wear ?? 0);
  for (const face of faces) {
    const F=place.face(face.line),s=solids[face.solid],bands=o.bandsFor(face,s);
    for (const p of face.spans) {
      const b0=p.ground?o.base:p.b0-.06,b1=p.ground?o.base:p.b1-.06;
      const top=t=>p.t0+(p.t1-p.t0)*(t-p.s0)/Math.max(1e-6,p.s1-p.s0);
      const pts=[[p.s0,b0],[p.s1,b1],[p.s1,p.t1-.015],[p.s0,p.t0-.015]].filter((q,i,a)=>{
        const r=a[(i+3)%4];
        return Math.hypot(q[0]-r[0],q[1]-r[1])>1e-4;
      });
      if (pts.length<3) continue;
      const at=face.line.u*face.line.ru+face.line.v*face.line.rv,cuts=p.ground?o.cuts?.(face,s) ?? []:[];
      if (!cuts.length) {wallPolygon(sink,F,pts,top,bands,seed,at);continue;}
      // Every unit of a row in its own skin; what lies past the last one keeps the house's.
      for (const c of [...cuts,{s0:-1e4,s1:cuts[0].s0,bands},{s0:cuts.at(-1).s1,s1:1e4,bands}]) {
        const part=clip(clip(pts,1,0,-c.s0),-1,0,c.s1);
        if (part.length>2) wallPolygon(sink,F,part,top,c.bands.map(q=>({...q})),seed,at);
      }
    }
  }
  const edges=emitRoof(sink,o);
  return {faces,edges};
}

/** Roof facets (always drawn) plus fascia, soffit and gutters (near). */
export function emitRoof(sink,{place,solids,style,seed,gutters=true,fascia=.17,pieces=null,back=null}) {
  const buf=sink.buf('bldgRoof');
  // What bends its own roof (a round portico) is left out, the numbers of the others stay.
  const flat=solids.some(s=>s.round)?solids.flatMap((s,i)=>s.round?[]:[i]):null;
  const {facets,edges,ridges}=weld(pieces ?? (flat?envelope(flat.map(i=>solids[i])).map(q=>({...q,solid:flat[q.solid]})):envelope(solids)),solids,!!pieces);
  const extra=[style.roofCode*256+seed];
  for (const f of facets) {
    // The level middle of a deck roof has a covering of its own (emitDeck).
    if (solids[f.solid].type==='deck' && !f.plane[0] && !f.plane[1]) continue;
    const [a,b]=f.plane,g=Math.hypot(a,b),k=Math.sqrt(1+g*g);
    // u runs along the eave, v up the slope, both in surface metres.
    const du=g>1e-6?[-b/g,a/g]:[1,0],dv=g>1e-6?[a/g,b/g]:[0,1];
    const {points,tris}=facetTriangles(f);
    const wn=place.frame.dir(-a/k,-b/k),ny=1/k;
    const base=buf.count;
    for (const [u,y,v] of points) {
      const p=place.at(u,v,y);
      buf.vertex(p[0],p[1],p[2],wn[0],ny,wn[1],u*du[0]+v*du[1],(u*dv[0]+v*dv[1])*k,style.roof,extra);
    }
    for (const [i,j,l] of tris) {
      const A=points[i],B=points[j],C=points[l];
      // Counter-clockwise from above is clockwise in (u,v) with v to the south.
      const cross=(B[0]-A[0])*(C[2]-A[2])-(B[2]-A[2])*(C[0]-A[0]);
      if (Math.abs(cross)<1e-9) continue;
      if (cross<0) buf.tri(base+i,base+j,base+l);else buf.tri(base+i,base+l,base+j);
    }
  }
  if (style.roofCode<2) ridgeCaps(sink,place,ridges,style,seed);
  emitEaves(sink,{place,solids,style,edges,gutters,fascia,back});
  return edges;
}

// Cap shingles or ridge tiles along every ridge and hip.
function ridgeCaps(sink,place,ridges,style) {
  const b=sink.near('bldgTrim',FADE.trim),tile=style.roofCode===1,w=tile?.17:.15,h=tile?.075:.016,x=[FINISH.dark,FADE.trim],c=scale(style.roof,tile?1.02:.88);
  for (const r of ridges) for (const k of [0,1]) {
    const s=k?-1:1,du=r.inward[0]*s*w,dv=r.inward[1]*s*w,p=r.planes[k],drop=p[0]*du+p[1]*dv;
    const A=place.at(r.a[0],r.a[2],r.a[1]+h),B=place.at(r.b[0],r.b[2],r.b[1]+h),C=place.at(r.b[0]+du,r.b[2]+dv,r.b[1]+drop+.01),E=place.at(r.a[0]+du,r.a[2]+dv,r.a[1]+drop+.01);
    polygon(b,k?[A,B,C,E]:[B,A,E,C],c,null,x);
  }
}

function emitEaves(sink,{place,solids,style,edges,gutters,fascia,back}) {
  const edge=sink.buf('bldgTrim','all',false),near=sink.near('bldgTrim',FADE.eave),fine=sink.near('bldgTrim',FADE.fine);
  const paint=[FINISH.paint,FADE.eave],metal=[FINISH.metal,FADE.fine],soffit=scale(style.trim,.82),tile=style.roofCode===1;
  for (const e of edges) {
    if (e.side<0) continue;
    const s=solids[e.solid],over=e.side>3?s.over[0]:s.over[e.side];
    if (over<.04) continue;
    // Facets wind with positive plan area, so the outside is to the right of a->b.
    const l=Math.hypot(e.b[0]-e.a[0],e.b[2]-e.a[2]);
    if (l<1e-3) continue;
    const nu=(e.b[2]-e.a[2])/l,nv=-(e.b[0]-e.a[0])/l,a=e.b,b=e.a;
    const P=(p,o,dy)=>place.at(p[0]+nu*o,p[2]+nv*o,p[1]+dy);
    // Fascia or rake board, just outside the roof edge so the shingles read as a thin line above it.
    // Tiles are turned down over a gable's edge: no board shows there.
    const level=Math.abs(a[1]-b[1])<.02*Math.hypot(a[0]-b[0],a[2]-b[2])+.004,down=tile && !level;
    polygon(edge,[P(a,.012,-fascia),P(b,.012,-fascia),P(b,.012,-.012),P(a,.012,-.012)],down?scale(style.roof,.86):style.trim,null,[down?FINISH.dark:FINISH.paint,0]);
    if (tile && e.side!==back) tileEdge(sink.near('bldgTrim',FADE.tile),P,a,b,l,level,style.roof);
    if (level) {
      polygon(near,[P(a,.012,-fascia),P(a,-over-.01,-fascia),P(b,-over-.01,-fascia),P(b,.012,-fascia)],soffit,null,paint);
      if (gutters && !tile) gutter(fine,P,a,b,style.metalGutter ?? style.trim,metal,fascia);
    } else {
      // Soffit parallel to the rake.
      polygon(near,[P(a,.012,-fascia),P(a,-over-.01,-fascia),P(b,-over-.01,-fascia),P(b,.012,-fascia)],soffit,null,paint);
    }
    for (const [p,sgn] of [[a,-1],[b,1]]) {
      // Close the little triangle where fascia and rake end.
      polygon(near,sgn<0?[P(p,-over,-fascia),P(p,.012,-fascia),P(p,.012,-.012),P(p,-over,-.012)]:
        [P(p,.012,-fascia),P(p,-over,-fascia),P(p,-over,-.012),P(p,.012,-.012)],style.trim,null,paint);
    }
  }
}

// Barrel tiles at the edge of a roof: their round ends in a row along an eave, lapped one over the next up a gable. Close by
// only, and not at the back of a house (o.back): there are many of them. From further off the band under the edge says tile.
function tileEdge(b,P,a,c,len,level,colour) {
  const x=[FINISH.dark,FADE.tile],at=t=>a.map((v,i)=>v+(c[i]-v)*t),up=a[1]<c[1],n=Math.max(1,Math.round(len/(level?.29:.5)));
  if (len<.9) return;
  for (let i=0;i<n;i++) {
    const tone=scale(colour,.9+.32*((i*7+(a[0]*13|0)&7)/7));
    if (level) {
      const l=at((i+.12)/n),r=at((i+.88)/n),m=at((i+.32)/n),o=at((i+.68)/n);
      polygon(b,[P(l,.05,-.035),P(r,.05,-.035),P(o,.05,.055),P(m,.05,.055)],tone,null,x);
    } else {
      // The lower end of each lies over the one below it.
      const l=at(i/n),r=at((i+1)/n),hl=up?.085:.05,hr=up?.05:.085;
      polygon(b,[P(l,.035,-.13),P(r,.035,-.13),P(r,.035,hr-.03),P(l,.035,hl-.03)],tone,null,x);
      polygon(b,[P(l,.035,hl-.03),P(r,.035,hr-.03),P(r,-.14,hr-.01),P(l,-.14,hl-.01)],tone,null,x);
    }
  }
}

// K-style gutter: back is the fascia, so only front, ogee and bottom are drawn.
function gutter(b,P,a,c,colour,extra,fascia) {
  const y=-.02,prof=[[.015,y-.115],[.075,y-.115],[.095,y-.06],[.12,y-.03],[.12,y]];
  for (let i=1;i<prof.length;i++) {
    const [o0,y0]=prof[i-1],[o1,y1]=prof[i];
    polygon(b,[P(a,o0,y0),P(c,o0,y0),P(c,o1,y1),P(a,o1,y1)],colour,null,extra);
  }
  polygon(b,[P(a,.12,y),P(c,.12,y),P(c,.1,y-.012),P(a,.1,y-.012)],scale(colour,.6),null,extra);
  for (const [p,flip] of [[a,false],[c,true]]) {
    const ring=prof.map(([o,h])=>P(p,o,h));
    ring.push(P(p,.015,y));
    polygon(b,flip?ring:ring.reverse(),colour,null,extra);
  }
}

/** Vertical trim where two walls meet at an outside corner. */
export function cornerBoards(sink,place,faces,solids,style,{base,width=.11,proud=.022}) {
  const b=sink.near('bldgTrim',FADE.trim),extra=[FINISH.paint,FADE.trim];
  const ends=[];
  for (const face of faces) for (const p of face.spans) {
    if (!p.ground) continue;
    const l=face.line;
    ends.push({u:l.u+l.ru*p.s0,v:l.v+l.rv*p.s0,face,s:p.s0,dir:1,t:p.t0},{u:l.u+l.ru*p.s1,v:l.v+l.rv*p.s1,face,s:p.s1,dir:-1,t:p.t1});
  }
  for (const e of ends) {
    const mate=ends.find(q=>q.face!==e.face && q.face.side!==e.face.side && q.dir!==e.dir && Math.abs(q.u-e.u)<.02 && Math.abs(q.v-e.v)<.02);
    if (!mate) continue;
    // Outside corners only: the other wall must run away from this one's front.
    const l=e.face.line,m=mate.face.line,du=m.ru*mate.dir,dv=m.rv*mate.dir;
    if (du*l.nu+dv*l.nv>.1) continue;
    const F=place.face(l),top=Math.min(e.t,mate.t)-.02,s0=e.s-(e.dir>0?proud:width),s1=e.s+(e.dir>0?width:proud);
    if (top-base<.8) continue;
    polygon(sink.buf('bldgTrim','all',false),[F(s0,base,proud),F(s1,base,proud),F(s1,top,proud),F(s0,top,proud)],style.trim,null,[FINISH.paint,0]);
    const edge=e.dir>0?s1:s0;
    polygon(b,e.dir>0?[F(edge,base,proud),F(edge,base,0),F(edge,top,0),F(edge,top,proud)]:[F(edge,base,0),F(edge,base,proud),F(edge,top,proud),F(edge,top,0)],style.trim,null,extra);
  }
}

/** Standard cladding bands of a house wall. All heights relative to the floor. */
export function houseBands(style,{front,face,solid,floorLow=-.12,split=false}) {
  const out=[{to:floorLow,code:style.skirt ?? WALL.concrete,colour:style.foundation}];
  const isFront=face.side===front;
  if (style.wainscot?.mass?solid.pop:style.wainscot && (isFront || style.wainscot.round) && !solid.low0) out.push({to:Math.min(style.wainscot.height,solid.eave-.02),code:style.wainscot.code,colour:style.wainscot.colour});
  // A split level changes over its sunken floor.
  const storeyTop=solid.storeys===1.5?1.22:2.64;
  if (style.accent && solid.eave>3.6) out.push({to:storeyTop,code:style.code,colour:style.wall},{to:style.gable?solid.eave:undefined,code:style.accent.code,colour:style.accent.colour});
  else out.push({to:style.gable?solid.eave+.02:undefined,code:style.code,colour:style.wall});
  if (style.gable) {
    const g=style.accent && solid.eave>3.6?style.accent:style.gable;
    out.push({code:g.code,colour:g.colour});
  }
  return out;
}
export {heightAt,mix};
