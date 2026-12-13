import {discOverlap} from '../physics/shapes.js';

const half=1.61,depth=.46;
function offset(p,x,z) {
  const u=Math.sin(p.yaw),v=Math.cos(p.yaw);
  return [p.x+x*v+z*u,p.z-x*u+z*v];
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function clearance(p,a,b) {
  const x=b.x-a.x,z=b.z-a.z;
  const t=Math.max(0,Math.min(1,((p.x-a.x)*x+(p.z-a.z)*z)/(x*x+z*z || 1)));
  return Math.hypot(a.x+t*x-p.x,a.z+t*z-p.z);
}

// The host samples a corridor along the approach, never the objective
// centre. Reject a candidate if even one foot would float or block a lane.
export function locateCheckpoints(world,origin,sites,bays) {
  const path=[origin,...sites],placed=[],hit={};
  for(let i=0;i<3;i++) {
    const a=path[i],b=path[i+1],yaw=Math.atan2(b.x-a.x,b.z-a.z);
    const length=dist(a,b);
    if(length<22) continue;
    for (const side of [-1,1]) {
      for (const t of [.48,.33,.62,.76]) {
        const [x,z]=offset({...a,yaw},side*5.15,length*t);
        const p={x,z,yaw:yaw+Math.PI-side*.23,stage:i,side};
        if (path.some((q,j)=>dist(p,q)<8 || j && clearance(p,path[j-1],q)<4.8) ||
            bays.some(q=>q && dist(p,q)<6.2) || placed.some(q=>dist(p,q)<4.5)) continue;
        const mid=world.groundAt(x,z,a.y+(b.y-a.y)*t+1.6);
        if(!mid || !(mid.ny>.964) || !Number.isFinite(mid.y)) continue;
        p.y=mid.y;
        const u=Math.sin(p.yaw),v=Math.cos(p.yaw);
        p.roll=Math.atan2((mid.nz || 0)*u-(mid.nx || 0)*v,mid.ny);
        p.pitch=Math.atan2((mid.nx || 0)*u+(mid.nz || 0)*v,mid.ny);
        const walls=world.colliders(x,z,3);
        let clear=true;
        for(let j=-2;j<=2 && clear;j++) {
          const dx=j*.69,[cx,cz]=offset(p,dx,0);
          if(walls.some(c=>!c.open && !c.gone && c.y0<p.y+2.85 && c.y1>p.y+.08 &&
            discOverlap(c,cx,cz,.69,hit))) {clear=false;break;}
          for(const dz of [-.38,.38]) {
            const [sx,sz]=offset(p,dx,dz),g=world.groundAt(sx,sz,p.y+.85);
            if(!g || g.provisional || !Number.isFinite(g.y) || g.surface==='water' || g.surface==='ice' ||
              Math.abs(g.y-p.y-Math.sin(p.roll)*dx+Math.sin(p.pitch)*dz)>.13) {clear=false;break;}
          }
        }
        if(clear) {placed.push(p);break;}
      }
    }
  }
  return placed;
}

export const validPosts=posts=>Array.isArray(posts) && posts.length<=6 && posts.every(p=>
  p && [p.x,p.y,p.z,p.yaw,p.pitch,p.roll].every(n=>Number.isFinite(n) && Math.abs(n)<1e6) &&
  Math.abs(p.pitch)<.36 && Math.abs(p.roll)<.36 && [0,1,2].includes(p.stage) && (p.side===1 || p.side===-1));

export function postCover(p) {
  const ring=[[-half,-depth],[half,-depth],[half,depth],[-half,depth]].map(([x,z])=>offset(p,x,z));
  return {type:'prism',x:p.x,z:p.z,ring,kind:'metal',r:1.75,y0:p.y-.32,y1:p.y+2.49,unseen:true};
}
