// Curbs, swept along the outline of curbed pavement. The face height comes from
// the shared height function, so it sinks to nothing at driveways and ramps.
import {SCALE} from './clip.js';

// [outward metres, fraction of curb height, extra metres]
const PROFILE=[[-.085,0,-.08],[-.06,.8,0],[-.02,1,.006],[.14,1,.014],[.17,1,-.12]];

function clipToBounds(a,b,[w,n,e,s]) {
  let t0=0,t1=1;
  const dx=b[0]-a[0],dz=b[1]-a[1];
  for (const [p,q] of [[-dx,a[0]-w],[dx,e-a[0]],[-dz,a[1]-n],[dz,s-a[1]]]) {
    if (p===0) {if (q<0) return null;continue;}
    if (p<0) t0=Math.max(t0,q/p);else t1=Math.min(t1,q/p);
  }
  return t0<t1?[t0,t1]:null;
}

export function curbPacket(region,bounds,field,material,skip=()=>false) {
  const position=[],normal=[],uv=[],index=[];
  for (const ring of region) {
    const pts=ring.map(p=>[p.X/SCALE,p.Y/SCALE]),count=pts.length;
    if (count<3) continue;
    // Clipper outer rings run so that the interior is on the left in x-right,
    // z-down coordinates; holes run the other way. Outward is therefore fixed.
    const normals=pts.map((p,i)=>{
      const a=pts[(i+count-1)%count],b=pts[(i+1)%count];
      let nx=0,nz=0;
      for (const [u,v] of [[a,p],[p,b]]) {
        const l=Math.hypot(v[0]-u[0],v[1]-u[1]) || 1;
        nx+=(v[1]-u[1])/l;nz-=(v[0]-u[0])/l;
      }
      const l=Math.hypot(nx,nz) || 1;
      return [nx/l,nz/l];
    });
    let run=0;
    for (let i=0;i<count;i++) {
      const a=pts[i],b=pts[(i+1)%count],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
      const span=clipToBounds(a,b,bounds);
      if (!span || l<.004) {run+=l;continue;}
      const na=normals[i],nb=normals[(i+1)%count];
      const steps=Math.max(1,Math.ceil(l*(span[1]-span[0])/.45));
      const section=t=>{
        const x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;
        let nx=na[0]+(nb[0]-na[0])*t,nz=na[1]+(nb[1]-na[1])*t;
        const m=Math.hypot(nx,nz) || 1;
        nx/=m;nz/=m;
        return {x,z,nx,nz,y:field.base(x,z),h:skip(x+nx*.3,z+nz*.3)?0:field.curbStep(x+nx*.06,z+nz*.06)};
      };
      let prev=section(span[0]),prevS=run+l*span[0];
      for (let k=1;k<=steps;k++) {
        const t=span[0]+(span[1]-span[0])*k/steps,next=section(t),s=run+l*t;
        if (prev.h>.012 || next.h>.012) {
          const o=position.length/3;
          for (const [q,qs] of [[prev,prevS],[next,s]]) PROFILE.forEach(([out,f,extra],m)=>{
            position.push(q.x+q.nx*out,q.y+q.h*f+extra,q.z+q.nz*out);
            const up=m===0 || m===4?.05:m===1?.5:m===2?.85:1;
            const side=Math.sqrt(Math.max(0,1-up*up))*(m===4?1:-1);
            normal.push(q.nx*side,up,q.nz*side);
            uv.push(qs,m*.1);
          });
          const n=PROFILE.length;
          for (let m=0;m<n-1;m++) index.push(o+m,o+n+m,o+m+1,o+m+1,o+n+m,o+n+m+1);
        }
        prev=next;prevS=s;
      }
      run+=l;
    }
  }
  if (!index.length) return null;
  const p=new Float32Array(position),box=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
  for (let k=0;k<p.length;k+=3) for (let a=0;a<3;a++) {box[a]=Math.min(box[a],p[k+a]);box[a+3]=Math.max(box[a+3],p[k+a]);}
  return {material,position:p,normal:Int16Array.from(normal,v=>Math.round(v*32767)),uv:new Float32Array(uv),color:null,
    index:new Uint32Array(index),castShadow:false,receiveShadow:true,lod:'near',bounds:box};
}
