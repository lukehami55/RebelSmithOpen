import {overlaps,extent} from '../../data/geography.js';
import {area} from '../buildings/poly.js';
import {triangles} from '../buildings/parts-roof.js';
import {Build,COLOURS,PATTERN} from './builder.js';
import {surfaceAttributes} from './assemble.js';
import {planVenues} from './venue-plan.js';

const OPEN=/^(ground|hard|gravel|dirt|sidewalk)$/;
const WALK=/^(road|parking|driveway|building|water|pool|path)$/;
const owns=([x,z],[w,n,e,s])=>x>=w && x<e && z>=n && z<s;
const mid=p=>p.reduce(([x,z],q)=>[x+q[0]/p.length,z+q[1]/p.length],[0,0]);
const at=(p,y)=>[p[0],y,p[1]];

export function generateVenues(tile) {
  const surfaces=new Build(0),furniture=new Build(360),colliders=[],sites=[];
  for (const venue of planVenues(tile)) {
    const {stage,seating}=venue,claims=[];
    for (const row of seating.pieces) {
      const ring=row.corners,box=extent(ring);
      if (!overlaps(box,tile.bounds) || !ring.every(p=>OPEN.test(tile.surfaceAt?.(...p) ?? 'ground'))) continue;
      const [a,b,c,d]=ring,[u,v]=row.top;
      const top=[at(a,u),at(b,v),at(c,v),at(d,u)];
      face(surfaces,area(ring)>0?top.slice().reverse():top,tile.bounds);
      const skirt=[at(a,row.front[0]-.08),at(b,row.front[1]-.08),at(b,v),at(a,u)];
      face(surfaces,area(ring)>0?skirt:skirt.slice().reverse(),tile.bounds);
      claims.push({outer:ring,holes:[],box});
      if (row.aisle || !owns(mid(ring),tile.bounds)) continue;
      // The tread stays above. Wood seating follows the rear edge of each tread.
      const dx=c[0]-d[0],dz=c[1]-d[1],length=Math.hypot(dx,dz);
      if (length<.8) continue;
      const back=[(c[0]+d[0])*.5,(c[1]+d[1])*.5],front=[(a[0]+b[0])*.5,(a[1]+b[1])*.5];
      const x=back[0]*.7+front[0]*.3,z=back[1]*.7+front[1]*.3,y=(u+v)*.5;
      furniture.box(x,z,dx/length,dz/length,length*.47,.18,y+.33,y+.43,COLOURS.weathered,PATTERN.boards);
      furniture.box(x,z,dx/length,dz/length,length*.38,.075,y-.05,y+.33,COLOURS.concrete);
    }
    if (stage.deck && stage.outer.every(p=>!WALK.test(tile.surfaceAt?.(...p) ?? 'ground'))) {
      const y=stage.y+.45;
      for (const t of triangles(stage.outer,stage.holes)) face(surfaces,(area(t)>0?t.slice().reverse():t).map(p=>at(p,y)),tile.bounds);
      for (let k=0;k<stage.outer.length;k++) {
        const a=stage.outer[k],b=stage.outer[(k+1)%stage.outer.length];
        face(surfaces,[at(a,y),at(b,y),at(b,tile.rawHeight(...b)-.1),at(a,tile.rawHeight(...a)-.1)],tile.bounds);
      }
      if (owns(stage.anchor,tile.bounds)) colliders.push({type:'prism',ring:stage.outer,y0:y-.38,y1:y,kind:'deck',material:'concrete'});
    }
    if (claims.length) (tile.kitOutlines ??=[]).push(...claims);
    if (claims.length || owns(venue.anchor,tile.bounds)) sites.push({id:venue.id,name:venue.site.name,stage:stage.anchor,stageSource:stage.source,
      stageConfidence:stage.confidence,seating:claims.length,seatingSource:seating.source,seatingConfidence:seating.confidence});
  }
  const solid=surfaces.packet('recSurface',false);
  if (solid) Object.assign(solid,surfaceAttributes('concrete',solid.position.length/3),{lod:'all',fade:null,extra:undefined});
  return {meshes:[solid,furniture.packet()].filter(Boolean),instances:[],colliders,meta:{sites}};
}

// Clip at tile boundaries so the exact walkable triangles are indexed by the
// same tile as the ground below them. Interpolate the common planes at the cut.
function face(build,points,[w,n,e,s]) {
  for (const [axis,bound,sign] of [[0,w,1],[2,n,1],[0,e,-1],[2,s,-1]]) {
    if (points.length<3) return;
    const out=[];
    for (let i=0;i<points.length;i++) {
      const a=points[i],b=points[(i+1)%points.length],da=(a[axis]-bound)*sign,db=(b[axis]-bound)*sign;
      if (da>=0) out.push(a);
      if ((da<0 && db>0) || (da>0 && db<0)) out.push(a.map((v,k)=>v+(b[k]-v)*da/(da-db)));
    }
    points=out;
  }
  if (points.length<3) return;
  const a=points[0],b=points[1],c=points[2],u=b.map((v,k)=>v-a[k]),v=c.map((v,k)=>v-a[k]);
  const normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],length=Math.hypot(...normal);
  if (length<.00001) return;
  const offset=build.count,norm=normal.map(k=>k/length);
  for (const p of points) build.vertex(p,norm,COLOURS.concrete,0,0,0);
  for (let i=1;i+1<points.length;i++) build.i.push(offset,offset+i,offset+i+1);
}
