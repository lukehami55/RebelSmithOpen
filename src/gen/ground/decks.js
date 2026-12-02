// Bridge decks: a slab between surveyed abutments with parapets and piers.
import {MeshBuilder} from '../../core/packets.js';
import {samples} from '../../core/line.js';

const THICK=1.15;

export function deckProfile(edge,base) {
  const list=samples(edge.points,3),end=p=>base(p.x,p.z);
  const first=list[0],last=list.at(-1);
  const a=end({x:first.x-first.dx*2.5,z:first.z-first.dz*2.5}),b=end({x:last.x+last.dx*2.5,z:last.z+last.dz*2.5});
  const total=last.s || 1;
  return list.map(p=>{
    const t=p.s/total,straight=a+(b-a)*t;
    // Never dip into the ground the survey shows beneath.
    return {...p,y:straight+Math.min(.6,total*.004)*4*t*(1-t),ground:base(p.x,p.z)};
  });
}

export function buildDecks(tile,edges,field) {
  const [w,n,e,s]=tile.bounds,inside=p=>p.x>=w && p.x<e && p.z>=n && p.z<s;
  const road=new MeshBuilder('deck',{castShadow:true}),concrete=new MeshBuilder('concrete',{castShadow:true,uv:true});
  const colliders=[],surfaces=[];
  for (const edge of edges) {
    const list=deckProfile(edge,field.base),half=edge.half+.35;
    for (let i=1;i<list.length;i++) {
      const a=list[i-1],b=list[i];
      if (!inside({x:(a.x+b.x)/2,z:(a.z+b.z)/2})) continue;
      const at=(p,o,y)=>[p.x-p.dz*o,p.y+y,p.z+p.dx*o];
      const uv=(u0,v0,u1,v1)=>[[u0,v0],[u0,v1],[u1,v1],[u1,v0]];
      // top (a-left, b-left, b-right, a-right seen from above is clockwise in x/z, so reverse)
      road.quad(at(a,-half,.02),at(a,half,.02),at(b,half,.02),at(b,-half,.02));
      concrete.quad(at(a,half+.3,-THICK),at(a,-half-.3,-THICK),at(b,-half-.3,-THICK),at(b,half+.3,-THICK),uv(a.s,0,b.s,half*2));
      for (const side of [-1,1]) {
        const o=side*half,q=side*(half+.3);
        const face=(p1,p2,p3,p4,h)=>side>0?concrete.quad(p1,p2,p3,p4,uv(a.s,0,b.s,h)):concrete.quad(p4,p3,p2,p1,uv(a.s,0,b.s,h));
        face(at(a,o,0),at(a,o,.95),at(b,o,.95),at(b,o,0),.95);
        face(at(a,o,.95),at(a,q,.95),at(b,q,.95),at(b,o,.95),.3);
        face(at(a,q,.95),at(a,q,-THICK),at(b,q,-THICK),at(b,q,.95),2);
        colliders.push({type:'prism',kind:'wall',y0:Math.min(a.y,b.y)-THICK,y1:Math.max(a.y,b.y)+.95,
          ring:[[a.x-a.dz*o,a.z+a.dx*o],[b.x-b.dz*o,b.z+b.dx*o],[b.x-b.dz*q,b.z+b.dx*q],[a.x-a.dz*q,a.z+a.dx*q]]});
      }
      if (i%7===0 && a.y-a.ground>4.5) pier(concrete,colliders,a,half);
    }
    surfaces.push({edge:edge.id,half,list});
  }
  return {meshes:[road.packet(),concrete.packet()].filter(Boolean),colliders,surfaces};
}

function pier(mesh,colliders,p,half) {
  const top=p.y-THICK,bottom=p.ground-.4;
  for (const o of half>5?[-half*.55,half*.55]:[0]) {
    const cx=p.x-p.dz*o,cz=p.z+p.dx*o,r=.55,n=12;
    for (let k=0;k<n;k++) {
      const a=k/n*Math.PI*2,b=(k+1)/n*Math.PI*2;
      const q=(t,y)=>[cx+Math.cos(t)*r,y,cz+Math.sin(t)*r];
      mesh.quad(q(a,bottom),q(a,top),q(b,top),q(b,bottom),[[a,0],[a,4],[b,4],[b,0]]);
    }
    colliders.push({type:'cylinder',kind:'pier',x:cx,z:cz,r,y0:bottom,y1:top});
  }
}
