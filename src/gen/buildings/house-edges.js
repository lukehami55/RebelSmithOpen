import earcut from 'earcut';
import {toPolygons,clean} from '../ground/clip.js';
import {polygon} from './mesh.js';
import {WALL,FINISH,scale} from './style.js';
import {heightAt} from './roof.js';
import {FADE} from './shell.js';

// A straight board with a flashed top. Its face ends butt the corner trim.
function board(buf,F,a,b,y,depth,height,colour,extra) {
  if (b-a<.18) return;
  const l=F(a,y,depth),r=F(b,y,depth);
  polygon(buf,[F(a,y-height,depth),F(b,y-height,depth),r,l],scale(colour,.81),null,extra);
  polygon(buf,[l,r,F(b,y+.009,0),F(a,y+.009,0)],colour,null,extra);
}

export function edgeBoards(sink,place,faces,d,style) {
  if (![WALL.lap,WALL.shake,WALL.batten].includes(style.code)) return;
  const b=sink.near('bldgTrim',FADE.fine),paint=[FINISH.paint,FADE.fine];
  const garages=d.garages ?? (d.garage?[d.garage]:[]);
  for (const f of faces) {
    const s=d.solids[f.solid],l=f.line,F=place.face(l),over=s.over[f.local];
    const index=b.indices,vertex=b.count;
    const spans=f.spans.filter(q=>q.ground && q.s1-q.s0>.45);
    if (!spans.length) continue;
    const cuts=garages.filter(g=>g.side===f.side && Math.abs((g.u-l.u)*l.nu+(g.v-l.v)*l.nv)<.08)
      .map(g=>{const t=(g.u-l.u)*l.ru+(g.v-l.v)*l.rv;return [t-g.w/2-.12,t+g.w/2+.12];}).sort((a,b)=>a[0]-b[0]);
    for (const q of spans) {
      const a=q.s0+.02,end=q.s1-.02;
      if (!style.wainscot || f.side!==d.front) {
        let next=a;
        for (const [lo,hi] of cuts) {
          board(b,F,next,Math.min(end,lo),-.045,.049,.14,style.trim,paint);
          next=Math.max(next,hi);
        }
        board(b,F,next,end,-.045,.049,.14,style.trim,paint);
      }
      // Belt only where the cladding actually changes at the second floor.
      if ((style.accent || style.belt) && s.eave>3.6 && d.storeys!==1.5 && (!d.porch || f.side!==d.front) &&
        Math.min(q.t0,q.t1)>2.9) board(b,F,a,end,2.72,.062,.16,style.trim,paint);
      if (over<.1) continue;
      if (Math.abs(q.t0-q.t1)>.02) {
        // Turn the level eave onto the street gable at its two true heels.
        if (f.side!==d.front || s.type!=='gable') continue;
        const left=q.t0<q.t1,heel=left?q.s0:q.s1;
        if (Math.min(heel,l.len-heel)>.03) continue;
        const side=left?(f.local+1)%4:(f.local+3)%4,reach=s.over[side];
        if (reach<.1) continue;
        const outside=heel+(left?-reach:reach),inside=heel+(left?.34:-.34);
        board(b,F,Math.min(outside,inside),Math.max(outside,inside),
          s.eave-s.slope*reach-.02,over+.01,.16,style.trim,paint);
        continue;
      }
      const at=(q.s0+q.s1)/2;
      const soffit=heightAt(s,l.u+l.ru*at+l.nu*over,l.v+l.rv*at+l.nv*over)-.18;
      board(b,F,a,end,soffit,.056,.18,style.trim,paint);
    }
    if (f.side!==d.front) recordDetail(sink,b,index,vertex,F,l.len/2,0);
  }
}

// Painted casing is already present on the all-distance opening. Record the
// complete projecting assembly so a large house can spend its budget on the
// street elevation first, leaving a finished opening wherever it saves detail.
export function recordDetail(sink,buf,index,vertex,F,s,y) {
  if (buf.indices===index) return;
  if (sink.detailOptions?.owner!==sink.owner) sink.detailOptions={owner:sink.owner,items:[]};
  sink.detailOptions.items.push({buf,index,vertex,indices:buf.indices-index,vertices:buf.count-vertex,F,s,y});
}

// All spans describe whole pieces appended by this owner. Compact only this
// tail; earlier owners' ranges, vertex attributes and indices stay intact.
function omitPieces(b,pieces) {
  if (!pieces.length) return;
  pieces.sort((a,c)=>a.index-c.index);
  let ix=pieces[0].index,vx=pieces[0].vertex,di=0,dv=0;
  const copyUntil=(end,vertex)=>{
    if (di) for (let k=ix;k<end;k++) b.i[k-di]=b.i[k]-dv;
    if (dv) for (const [array,stride] of [[b.p,3],[b.n,3],[b.c,3],[b.x,2]]) {
      array.copyWithin((vx-dv)*stride,vx*stride,vertex*stride);
    }
  };
  for (const piece of pieces) {
    copyUntil(piece.index,piece.vertex);
    di+=piece.indices;dv+=piece.vertices;
    ix=piece.index+piece.indices;vx=piece.vertex+piece.vertices;
  }
  copyUntil(b.indices,b.count);
  b.indices-=di;b.count-=dv;
  const part=b.parts.at(-1);
  part.count-=di;
  if (!part.count) {b.parts.pop();b.owner=b.parts.at(-1)?.id ?? '';}
}

// Measured intersecting wings can split one continuous shingle plane into
// dozens of triangles. Keep its boundary and holes, and reuse the original
// vertices, normals and shingle coordinates when triangulating that outline.
function reduceRoof(b,owner) {
  const part=b?.parts.at(-1);
  if (part?.id!==owner) return 0;
  const planes=new Map(),result=[],pos=b.p;
  const area=(a,c,d)=>(pos[c*3]-pos[a*3])*(pos[d*3+2]-pos[a*3+2])-(pos[c*3+2]-pos[a*3+2])*(pos[d*3]-pos[a*3]);
  for (let i=part.start;i<part.start+part.count;i+=3) {
    const k=b.i[i],j=k*3,nx=b.n[j],ny=b.n[j+1],nz=b.n[j+2];
    const plane=Math.round((nx*pos[j]+ny*pos[j+1]+nz*pos[j+2])/327.67);
    const key=[nx,ny,nz,plane,b.x[k],b.c[j],b.c[j+1],b.c[j+2]].join();
    let g=planes.get(key);
    if (!g) planes.set(key,g={rings:[],original:[],vertices:new Map(),area:0});
    const ring=[];
    for (let t=i;t<i+3;t++) {
      const v=b.i[t],X=Math.round(pos[v*3]*1000),Y=Math.round(pos[v*3+2]*1000);
      ring.push({X,Y});g.vertices.set(X+','+Y,v);g.original.push(v);
    }
    g.rings.push(ring);g.area+=Math.abs(area(b.i[i],b.i[i+1],b.i[i+2]));
  }
  for (const g of planes.values()) {
    if (g.rings.length<3) {result.push(...g.original);continue;}
    const faces=[];
    let valid=true,sum=0;
    for (const poly of toPolygons(g.rings)) {
      const points=[],vertices=[],holes=[];
      for (const ring of [poly.outer,...poly.holes]) {
        const boundary=clean([ring],.0013)[0];
        if (!boundary) {valid=false;break;}
        if (vertices.length) holes.push(vertices.length);
        for (const {X,Y} of boundary) {
          const k=g.vertices.get(X+','+Y);
          if (k===undefined) {valid=false;break;}
          points.push(X,Y);vertices.push(k);
        }
      }
      if (!valid) break;
      const indices=earcut(points,holes);
      for (let j=0;j<indices.length;j+=3) {
        const a=vertices[indices[j]],c=vertices[indices[j+1]],d=vertices[indices[j+2]],cross=area(a,c,d);
        sum+=Math.abs(cross);
        if (cross<0) faces.push(a,c,d);else faces.push(a,d,c);
      }
    }
    const fits=valid && faces.length && faces.length<g.original.length && Math.abs(sum-g.area)<.006+g.area*.0002;
    result.push(...(fits?faces:g.original));
  }
  const saved=part.count-result.length;
  b.i.set(result,part.start);b.indices-=saved;part.count=result.length;
  return saved/3;
}

export function finishHouseTrim(sink) {
  let all=0,near=0;
  for (const b of sink.buffers.values()) {
    const part=b.parts.at(-1);
    if (part?.id!==sink.owner) continue;
    if (b.lod==='all') all+=part.count/3;
    else if (b.lod==='near' && b.fade!==FADE.tile) near+=part.count/3;
  }
  if (all>480) all-=reduceRoof(sink.buffers.get('bldgRoofalltrue'),sink.owner);
  const fascia=sink.buffers.get('bldgTrimallfalse'),part=fascia?.parts.at(-1);
  if (all>480 && part?.id===sink.owner) {
    // Fascia and corner facings are independent quads on an intact wall or
    // roof. The shorter facings can use the existing 330 m eave dissolve.
    const choices=[];
    for (let i=part.start;i<part.start+part.count;i+=6) {
      const v=fascia.i[i],j=v*3,k=(v+2)*3;
      const extent=Math.hypot(fascia.p[k]-fascia.p[j],fascia.p[k+1]-fascia.p[j+1],fascia.p[k+2]-fascia.p[j+2]);
      choices.push({index:i,vertex:v,indices:6,vertices:4,extent});
    }
    choices.sort((a,b)=>a.extent-b.extent);
    const move=choices.slice(0,Math.ceil((all-480)/2)),target=sink.near('bldgTrim',FADE.eave);
    for (const q of move) {
      const k=q.vertex*3,points=[];
      for (let j=k;j<k+12;j+=3) points.push([fascia.p[j],fascia.p[j+1],fascia.p[j+2]]);
      const colour=Array.from(fascia.c.subarray(k,k+3),v=>(v/255)**2);
      polygon(target,points,colour,null,[FINISH.paint,FADE.eave]);
    }
    omitPieces(fascia,move);
    near+=move.length*2;
  }
  if (near<=2000 || sink.detailOptions?.owner!==sink.owner) return;
  const door=sink.numberDoor,items=sink.detailOptions.items;
  const eye=door?.owner===sink.owner?door.F(door.s,door.y,0):[0,0,0];
  const front=door?.owner===sink.owner?door.F(door.s,door.y,1):eye;
  for (const q of items) {
    const at=q.F(q.s,q.y,0),out=q.F(q.s,q.y,1);
    q.priority=24*((out[0]-at[0])*(front[0]-eye[0])+(out[2]-at[2])*(front[2]-eye[2]))-Math.hypot(at[0]-eye[0],at[2]-eye[2]);
  }
  items.sort((a,b)=>a.priority-b.priority);
  const omit=new Map();
  for (const q of items) {
    if (near<=2000) break;
    if (!omit.has(q.buf)) omit.set(q.buf,[]);
    omit.get(q.buf).push(q);near-=q.indices/3;
  }
  for (const [buf,pieces] of omit) omitPieces(buf,pieces);
}
