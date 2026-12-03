// Concrete median barriers where two freeway carriageways run close together on the ground.
import {MeshBuilder} from '../../core/packets.js';
import {project,samples} from '../../core/line.js';
import {overlaps} from '../../data/geography.js';

const STEP=4,TALL=.82;
// [half width, height] up one side.
const PROFILE=[[.3,-.25],[.3,.08],[.19,.33],[.11,TALL]];

/** The middle of a narrow median beside a point of a carriageway: {x,z} or null. */
export function medianAt(p,edge,twins) {
  let best=null;
  for (const o of twins) {
    if (p.x<o.box[0]-34 || p.x>o.box[2]+34 || p.z<o.box[1]-34 || p.z>o.box[3]+34) continue;
    const q=project(o.points,p.x,p.z),left=(q.x-p.x)*p.dz-(q.z-p.z)*p.dx;
    if (left<=0 || q.s<.5 || q.s>o.length-.5 || q.dx*p.dx+q.dz*p.dz>-.92) continue;
    const clear=q.distance-edge.half-o.half;
    if (clear<5 && clear>-3 && q.distance>6 && (!best || q.distance<best.d)) best={d:q.distance,x:(p.x*o.half+q.x*edge.half)/(edge.half+o.half),z:(p.z*o.half+q.z*edge.half)/(edge.half+o.half)};
  }
  return best;
}

export function medianBarriers(network,tile,field) {
  const {bounds}=tile,[w,n,e,s]=bounds,mesh=new MeshBuilder('bridge',{castShadow:true}),colliders=[];
  const ways=network.edges.filter(o=>o.freeway && o.oneway && !o.bridge && !o.link);
  for (const edge of ways) {
    if (!overlaps(edge.box,bounds,20)) continue;
    const others=network.edges.filter(o=>!o.bridge && (o.link || !o.freeway) && overlaps(o.box,edge.box,34)),twins=ways.filter(o=>o!==edge && overlaps(o.box,edge.box,34)),list=samples(edge.points,STEP).map(p=>{
      // Each barrier belongs to one of its two carriageways, told by heading.
      if (p.dx<0 || p.dx===0 && p.dz<0) return null;
      const m=medianAt(p,edge,twins);
      // A ramp between the carriageways has the middle to itself.
      if (!m || others.some(o=>m.x>o.box[0]-o.half-1 && m.x<o.box[2]+o.half+1 && m.z>o.box[1]-o.half-1 && m.z<o.box[3]+o.half+1 && project(o.points,m.x,m.z).distance<o.half+.5)) return null;
      return {x:m.x,z:m.z,dx:p.dx,dz:p.dz};
    });
    for (let i=1;i<list.length;i++) {
      const a=list[i-1],b=list[i];
      if (!a || !b) continue;
      const mx=(a.x+b.x)/2,mz=(a.z+b.z)/2,l=Math.hypot(b.x-a.x,b.z-a.z);
      if (l>STEP*2 || l<.5 || mx<w || mx>=e || mz<n || mz>=s) continue;
      const ya=field.base(a.x,a.z),yb=field.base(b.x,b.z),at=(p,y,o,h)=>[p.x-p.dz*o,y+h,p.z+p.dx*o];
      for (const side of [1,-1]) for (let k=1;k<PROFILE.length;k++) {
        const [o0,h0]=PROFILE[k-1],[o1,h1]=PROFILE[k],q=[at(a,ya,side*o1,h1),at(a,ya,side*o0,h0),at(b,yb,side*o0,h0),at(b,yb,side*o1,h1)];
        mesh.quad(...(side>0?q:q.reverse()));
      }
      const [t]=PROFILE.at(-1);
      mesh.quad(at(a,ya,-t,TALL),at(a,ya,t,TALL),at(b,yb,t,TALL),at(b,yb,-t,TALL));
      colliders.push({type:'prism',kind:'wall',material:'concrete',y0:Math.min(ya,yb)-.3,y1:Math.max(ya,yb)+TALL,
        ring:[[a.x+a.dz*.3,a.z-a.dx*.3],[b.x+b.dz*.3,b.z-b.dx*.3],[b.x-b.dz*.3,b.z+b.dx*.3],[a.x-a.dz*.3,a.z+a.dx*.3]]});
    }
  }
  return {meshes:[mesh.packet()].filter(Boolean),colliders};
}
