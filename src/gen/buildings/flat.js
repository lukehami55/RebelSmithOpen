// Flat-roofed massing helpers shared by commercial, civic and multi-family kits.
import earcut from 'earcut';
import {area,inside,edgeDistance,offset,segmentDistance} from './poly.js';
import {polygon,box} from './mesh.js';
import {FADE} from './shell.js';
import {FINISH,WALL,rgb,scale} from './style.js';
import {divisionCaps} from './service-courts.js';
import {overlapsRect} from '../rooftop/geometry.js';
import {laid} from './roof-wings.js';

/** Edges of a positive-area ring as face frames. y is absolute here. */
export function ringEdges(ring,p=null) {
  return ring.map((a,i)=>{
    const b=ring[(i+1)%ring.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]) || 1e-6;
    const nx=(b[1]-a[1])/len,nz=-(b[0]-a[0])/len,rx=(a[0]-b[0])/len,rz=(a[1]-b[1])/len;
    const F=(s,y,o=0)=>[b[0]+rx*s+nx*o,y,b[1]+rz*s+nz*o];
    const e={i,a,b,len,nx,nz,rx,rz,F,at:(s,o=0)=>[b[0]+rx*s+nx*o,b[1]+rz*s+nz*o]};
    if (p) {
      const [du,dv]=p.reg.frame.localDir(nx,nz);
      e.side=Math.abs(du)>Math.abs(dv)?(du>0?0:2):dv>0?1:3;
      e.facing=[du,dv,-du,-dv][e.side];
      e.role=e.facing<.75?'other':e.side===p.front?'front':e.side===(p.front+2)%4?'rear':'side';
    }
    return e;
  });
}

export function wallQuad(sink,e,s0,s1,y0,y1,code,colour,seed,{top=y1,floor=y0,o=0}={}) {
  if (s1-s0<.01 || y1-y0<.01) return;
  polygon(sink.buf('bldgWall'),[e.F(s0,y0,o),e.F(s1,y0,o),e.F(s1,y1,o),e.F(s0,y1,o)],colour,
    (_,i)=>[i===0 || i===3?s0:s1,(i<2?y0:y1)-floor],(_,i)=>[Math.max(0,top-(i<2?y0:y1)),code*256+seed]);
}
/** Window-grid wall. Bays are fitted so every wall ends on a whole bay. */
export function facadeQuad(sink,e,s0,s1,y0,y1,{floorH,bay,style,colour,seed,base=y0},lod='all',height=y1-base) {
  const len=s1-s0,n=Math.max(1,Math.round(len/bay));
  if (len<.05 || y1-y0<.05) return;
  if (len<bay*.55 && lod==='all') return wallQuad(sink,e,s0,s1,y0,y1,CLAD_WALL[Math.floor(style/16)] ?? WALL.stucco,colour,seed,{floor:base});
  const x=[floorH,height,len/n,style*256+seed];
  polygon(lod==='all'?sink.buf('bldgFacade'):sink.buf('bldgFacade','far',false),[e.F(s0,y0),e.F(s1,y0),e.F(s1,y1),e.F(s0,y1)],colour,
    (_,i)=>[i===0 || i===3?0:n,(i<2?y0:y1)-base],x);
}
export const CLAD_WALL=[WALL.eifs,WALL.brick,WALL.panel,WALL.concrete];

/** Horizontal polygon with holes. up=false makes a ceiling. */
export function cap(b,ring,holes,y,colour,extra,up=true,frame=null) {
  if (up && b.readDecks) b.readDecks.push({outer:ring,holes,y,slope:0,angle:frame?.angle ?? 0});
  const flat=[],starts=[];
  for (const p of ring) flat.push(p[0],p[1]);
  for (const h of holes) {starts.push(flat.length/2);for (const p of h) flat.push(p[0],p[1]);}
  const tri=earcut(flat,starts,2),base=b.count;
  for (let i=0;i<flat.length;i+=2) {
    const [u,v]=frame?frame.local(flat[i],flat[i+1]):[flat[i],flat[i+1]];
    b.vertex(flat[i],y,flat[i+1],0,up?1:-1,0,u,v,colour,extra);
  }
  for (let i=0;i<tri.length;i+=3) {
    const [p,q,r]=[tri[i],tri[i+1],tri[i+2]];
    const c=(flat[q*2]-flat[p*2])*(flat[r*2+1]-flat[p*2+1])-(flat[q*2+1]-flat[p*2+1])*(flat[r*2]-flat[p*2]);
    if (Math.abs(c)<1e-9) continue;
    if (c<0===up) b.tri(base+p,base+q,base+r);else b.tri(base+p,base+r,base+q);
  }
}

/** cap() with every wing of a great roof in its own covering (see roof-wings). tone: how a covering reads in this level of detail. */
export function deckCap(b,wings,ring,holes,y,colour,extra,frame=null,tone=c=>c) {
  for (const q of laid(wings,ring,holes,colour)) cap(b,q.outer,q.holes,y,q.seen?tone(q.colour):q.colour,extra,true,frame);
}

/** Roof deck with a parapet: inner faces, coping and cap flashing. The outer face belongs to the wall. */
export function flatRoof(sink,{ring,holes=[],y,parapet=.6,thick=.28,code,colour,coping,seed,frame,inner=null,wings=null}) {
  const top=y+parapet;
  if (parapet<.05) {deckCap(sink.buf('bldgRoof'),wings,ring,holes,y,colour,[code*256+seed],frame);return;}
  const inRing=offset(ring,-thick),b=sink.buf('bldgTrim'),x=[FINISH.metal,0];
  deckCap(sink.buf('bldgRoof'),wings,inRing,holes,y,colour,[code*256+seed],frame);
  for (let i=0;i<ring.length;i++) {
    const j=(i+1)%ring.length,a=ring[i],c=ring[j],ia=inRing[i],ic=inRing[j];
    // Coping.
    polygon(b,[[c[0],top,c[1]],[a[0],top,a[1]],[ia[0],top,ia[1]],[ic[0],top,ic[1]]],coping,null,x);
    // Inner face, seen from the roof.
    polygon(sink.buf('bldgWall'),[[ia[0],y,ia[1]],[ic[0],y,ic[1]],[ic[0],top,ic[1]],[ia[0],top,ia[1]]],inner ?? scale(colour,.8),
      (_,k)=>[k%3?1:0,k<2?0:parapet],[3,WALL.concrete*256+seed]);
  }
  for (const h of holes) {
    const r=area(h)>0?h.slice().reverse():h;
    for (let i=0;i<r.length;i++) {
      const a=r[i],c=r[(i+1)%r.length];
      polygon(sink.buf('bldgWall'),[[c[0],y,c[1]],[a[0],y,a[1]],[a[0],top,a[1]],[c[0],top,c[1]]],inner ?? scale(colour,.8),null,[1,WALL.concrete*256+seed]);
    }
  }
}
/** Walls that face into a block's courtyards. facade: {floorH, bay, style} for windows, else plain. */
export function courtyards(sink,holes,{y0,floor=y0,top,code,colour,seed,facade=null}) {
  for (const h of holes ?? []) {
    const r=area(h)>0?h.slice().reverse():h;
    for (const e of ringEdges(r)) {
      if (facade && e.len>2.5) {
        wallQuad(sink,e,0,e.len,y0,floor,code,colour,seed,{top,floor});
        facadeQuad(sink,e,0,e.len,floor,top,{...facade,colour,seed});
      }
      else wallQuad(sink,e,0,e.len,y0,top,code,colour,seed,{top,floor:y0});
    }
  }
}
/** Metal edge that throws a thin shadow line under a coping. */
export function copingEdge(sink,e,top,colour,{h=.2,o=.035}={}) {
  const b=sink.buf('bldgTrim','all',false);
  box(b,e.F,-.03,e.len+.03,top-h,top+.012,0,o,colour,[FINISH.metal,0],'bd');
}

/** Regular spots on a roof, well inside the edge. */
export function roofSpots(ring,frame,random,{count,margin=3,avoid=[],holes=[],loose=1}) {
  const gaps=holes.map(h=>h.map(q=>frame.local(...q))),loc=ring.map(q=>frame.local(...q)),u0=Math.min(...loc.map(q=>q[0])),u1=Math.max(...loc.map(q=>q[0])),v0=Math.min(...loc.map(q=>q[1])),v1=Math.max(...loc.map(q=>q[1]));
  const out=[],W=u1-u0,D=v1-v0;
  const rows=Math.max(1,Math.round(Math.sqrt(count*D/Math.max(1,W)))),cols=Math.max(1,Math.ceil(count/rows));
  const ju=(random()-.5)*.3,jv=(random()-.5)*.35;
  for (let j=0;j<rows;j++) for (let i=0;i<cols && out.length<count;i++) {
    const u=u0+W*(i+.5+ju+(random()-.5)*.35*loose)/cols,v=v0+D*(j+.5+jv+(random()-.5)*.2*loose)/rows;
    if (random()<.16) continue;
    if (!inside(u,v,loc) || edgeDistance(u,v,loc)<margin) continue;
    if (avoid.some(a=>Math.hypot(a[0]-u,a[1]-v)<a[2]) || gaps.some(h=>inside(u,v,h) || edgeDistance(u,v,h)<margin)) continue;
    out.push({u,v});
  }
  return out;
}
const occupiedDecks=new WeakMap();
export function coveredByRoofPiece(pieces,ring,y,x,z) {
  if (!pieces?.length) return false;
  let rings=occupiedDecks.get(pieces);
  if (!rings) occupiedDecks.set(pieces,rings=new WeakMap());
  let deck=rings.get(ring);
  if (!deck || deck.y!==y) {
    const observed=pieces.filter(q=>Math.abs((q.y ?? Infinity)-y)<2 && inside(q.x,q.z,ring));
    deck={y,observed,replaced:observed.some(q=>/^roof\.(hvac|cooling)/.test(q.kind))};
    rings.set(ring,deck);
  }
  return deck.replaced || deck.observed.some(q=>{
    const c=Math.cos(q.angle),s=Math.sin(q.angle),dx=x-q.x,dz=z-q.z;
    return Math.abs(dx*c+dz*s)<q.w/2+1.25 && Math.abs(dz*c-dx*s)<q.d/2+1.25;
  });
}
/** Is this the glass over a mall's walk? No unit stands on it. */
export const underGlass=(p,x,z)=>Boolean(p.roofGlass?.some(g=>Math.hypot(g.x-x,g.z-z)<g.r));
export function rooftopUnits(sink,p,ring,y,random,{per=260,max=14,min=1,size=1,avoid=[],holes=p.b.holes ?? []}={}) {
  const A=Math.abs(area(ring));
  if (A<55) return;
  const frame=p.reg.frame,count=Math.min(max,Math.max(min,Math.round(A/per)));
  const seams=p.f?.roofBreaks;
  if (seams) divisionCaps(sink,p,y,avoid,p.steps && ring);
  const emit=(kind,x,y,z,...args)=>{
    if (seams?.some(q=>overlapsRect(q,{x,z,w:args[1],d:args[3],angle:-args[0]},.35))) return;
    if (p.roofPhoto && !p.roofPhoto.color(x,z) || underGlass(p,x,z)) return;
    if (p.deferredUnits) p.deferredUnits.push({kind,x,y,z,args,ring});
    else if (!coveredByRoofPiece(p.roofPieces,ring,y,x,z)) sink.instance(kind,x,y,z,...args);
  };
  const margin=Math.min(3.2,Math.sqrt(A)*.16),spots=roofSpots(ring,frame,random,{count,margin,avoid,holes,loose:.14});
  const yaw=-frame.angle+(random()<.5?0:Math.PI/2);
  const tint=.85+random()*.3,hall=A>2600?1.55:A>700?1.25:1,c=Math.cos(yaw),q=Math.sin(yaw),duct=[tint*.62,tint*.63,tint*.62];
  // The supply duct out of a unit's end and down through a curb of its own.
  const run=(x,z,k)=>{
    if (p.deferredUnits || seams || p.roofPieces?.length || underGlass(p,x,z)) return;
    const F=(s,h,o)=>[x+c*s+q*o,y+h,z-q*s+c*o],reach=k*(1.9+hall*.9),[ex,,ez]=F(reach+.5,0,0);
    if (!inside(ex,ez,ring) || edgeDistance(ex,ez,ring)<1 || holes.some(h=>inside(ex,ez,h))) return;
    const b=sink.near('bldgTrim',FADE.trim),m=[FINISH.metal,FADE.trim];
    box(b,F,k*1.08,reach,.34*k,.86*k,-.3*k,.3*k,duct,m,'l');
    box(b,F,reach-.5*k,reach+.12,0,.34*k,-.36*k,.36*k,duct,m,'ud');
  };
  for (const s of spots) {
    // Units stand in rows on the steel below, all turned one way, of two sizes: one for the hall, one for the rooms off it.
    const [x,z]=frame.world(s.u,s.v),k=size*(random()<.68?hall:.85);
    if (random()<.86) {
      emit('bldgRTU',x,y,z,yaw,2.2*k,1.25*k,1.5*k,0,[tint,tint,tint]);
      if (random()<.55) run(x,z,k);
    }
    else emit('bldgFan',x,y,z,0,k,k,k);
  }
  const loc=roofSpots(ring,frame,random,{count:Math.min(10,Math.round(A/140)),margin:1.4,avoid,holes:p.b.holes ?? []});
  for (const s of loc) {const [x,z]=frame.world(s.u,s.v);emit(random()<.75?'bldgPipe':'bldgFan',x,y,z,0,1.3,1.6,1.3);}
  // The way up: a curbed hatch with a sloping lid and its yellow rail, near an end of the roof.
  if (A<220 || p.deferredUnits || seams || p.roofPieces?.length) return;
  const us=ring.map(v=>frame.local(...v)),u0=Math.min(...us.map(v=>v[0])),u1=Math.max(...us.map(v=>v[0])),v0=Math.min(...us.map(v=>v[1])),v1=Math.max(...us.map(v=>v[1])),h=[p.seed&1?u0+3.2:u1-3.2,v0+(v1-v0)*(p.seed&2?.3:.7)],[hx,hz]=frame.world(...h);
  if (!inside(hx,hz,ring) || edgeDistance(hx,hz,ring)<1.8 || underGlass(p,hx,hz) || avoid.some(a=>Math.hypot(a[0]-h[0],a[1]-h[1])<a[2]+1) || spots.some(s=>Math.hypot(s.u-h[0],s.v-h[1])<3.4) || (p.b.holes ?? []).some(q=>inside(hx,hz,q) || edgeDistance(hx,hz,q)<1.5)) return;
  const b=sink.near('bldgTrim',FADE.trim),m=[FINISH.metal,FADE.trim],yellow=[FINISH.paint,FADE.trim],F=(s,t,o)=>[hx+c*s+q*o,y+t,hz-q*s+c*o];
  box(b,F,-.5,.5,0,.34,-.42,.42,[.42,.43,.43],m,'d');
  box(b,F,-.56,.56,.34,.42,-.48,.48,[.62,.63,.63],m,'');
  for (const s of [-.62,.62]) {for (const o of [-.6,.6]) box(b,F,s-.02,s+.02,0,1.07,o-.02,o+.02,rgb('#d9ae22'),yellow,'d');for (const t of [.55,1.05]) box(b,F,s-.02,s+.02,t,t+.04,-.6,.6,rgb('#d9ae22'),yellow,'');}
}
/** Simple box on a roof (penthouse, stair), in the building frame. */
export function roofBox(sink,p,u,v,w,d,y0,y1,code,colour,roofColour,roofCode,seed) {
  const f=p.reg.frame,ring=[[u-w/2,v-d/2],[u+w/2,v-d/2],[u+w/2,v+d/2],[u-w/2,v+d/2]].map(q=>f.world(...q));
  for (const e of ringEdges(ring)) wallQuad(sink,e,0,e.len,y0,y1,code,colour,seed,{floor:y0-1});
  cap(sink.buf('bldgRoof'),ring,[],y1,roofColour,[roofCode*256+seed],true,f);
  for (const e of ringEdges(ring)) copingEdge(sink,e,y1,scale(colour,.7));
}
export {segmentDistance};
