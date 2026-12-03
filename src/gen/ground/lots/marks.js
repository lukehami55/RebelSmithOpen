// Marks and signs that tell a driver how a lot works: stop bars and arrows where it meets a street,
// fire lanes along shop fronts. Lists only; paint.js draws them.
import {overlaps} from '../../../data/geography.js';
import {pointAt} from '../../../core/line.js';
import {isMinor} from '../../roads/network.js';

/** -> {bars:[{x,z,dx,dz,r0,r1}], arrows, words, signs:[{kind,x,z,yaw}]} where lots leave onto streets. */
export function planExits(tile,network,lotAt) {
  const out={bars:[],arrows:[],words:[],signs:[]};
  for (const node of network.nodes.values()) {
    if (node.x<tile.padded[0] || node.x>tile.padded[2] || node.z<tile.padded[1] || node.z>tile.padded[3]) continue;
    const streets=node.edges.filter(({edge})=>!isMinor(edge) && !edge.bridge && !edge.freeway && !edge.link),ways=node.edges.filter(({edge})=>edge.cls==='service' && !/driveway|alley|parking_aisle/.test(edge.service) && !edge.bridge);
    if (!streets.length || ways.length!==1 || node.edges.length<3) continue;
    const {edge,out:away}=ways[0],points=away?edge.points:edge.points.toReversed(),street=streets.reduce((b,s)=>s.edge.half>b.edge.half?s:b,streets[0]).edge;
    if (edge.length<16 || edge.half<2.4) continue;
    const first=pointAt(points,1),along=streetDir(street,node),sin=Math.abs(first.dx*along[1]-first.dz*along[0]);
    if (sin<.55) continue;
    const s=street.half/sin+1.3,p=pointAt(points,s);
    if (s>edge.length-6 || !lotAt(p.x,p.z)) continue;
    // Walking away from the street, traffic that leaves comes toward us on our left.
    const leaving=edge.oneway?(away?false:true):true;
    if (!leaving) continue;
    const r0=edge.oneway?-edge.half+.3:-edge.half+.35,r1=edge.oneway?edge.half-.3:-.15;
    out.bars.push({x:p.x,z:p.z,dx:p.dx,dz:p.dz,r0,r1});
    const mid=(r0+r1)/2,q=pointAt(points,s+5);
    if (edge.half>2.9 && lotAt(q.x,q.z)) out.arrows.push({x:q.x-q.dz*mid,z:q.z+q.dx*mid,dx:-q.dx,dz:-q.dz,turns:'lr'});
    // Centre line of a two-way entrance.
    if (!edge.oneway && edge.half>2.6) out.bars.push({x:p.x,z:p.z,dx:p.dx,dz:p.dz,r0:-.06,r1:.06,long:Math.min(9,edge.length-s-3),yellow:true});
    out.signs.push({x:p.x-p.dz*(-edge.half-.9),z:p.z+p.dx*(-edge.half-.9),ox:p.dz,oz:-p.dx,yaw:Math.atan2(p.dx,p.dz)});
  }
  return out;
}
function streetDir(edge,node) {
  const pts=edge.a===node?edge.points:edge.points.toReversed(),p=pointAt(pts,3);
  return [p.dx,p.dz];
}

/** FIRE LANE along the front of big stores, where the lane really is pavement. */
export function planFireLanes(tile,open) {
  const words=[];
  for (const b of tile.buildingPlan?.buildings ?? []) {
    if (b.kind!=='bigbox' && b.kind!=='strip' || !overlaps(b.b.box,tile.padded)) continue;
    const ring=b.reg.ring,f=b.reg;
    for (let i=0;i<ring.length;i++) {
      const a=ring[i],c=ring[(i+1)%ring.length],l=Math.hypot(c[0]-a[0],c[1]-a[1]);
      if (l<24) continue;
      const ux=(c[0]-a[0])/l,uz=(c[1]-a[1])/l;
      let nx=uz,nz=-ux;
      if ((a[0]-f.cx)*nx+(a[1]-f.cz)*nz<0) {nx=-nx;nz=-nz;}
      for (let s=12;s<l-8;s+=26) {
        const at=d=>[a[0]+ux*s+nx*d,a[1]+uz*s+nz*d];
        // The first pavement off the wall, if the lane is wide enough to drive.
        let d=1;
        while (d<9 && !open(...at(d))) d+=.5;
        if (d>=9 || ![1,3,5,6.4].every(k=>open(...at(d+k)))) continue;
        const [x,z]=at(d+1.5);
        // Read from the lane, traffic keeping right with the store beside it.
        const right=-(-uz*nx+ux*nz)>0?1:-1;
        words.push({x,z,dx:ux*right,dz:uz*right,lines:['FIRE LANE'],size:.62,yellow:true});
      }
    }
  }
  return words;
}
