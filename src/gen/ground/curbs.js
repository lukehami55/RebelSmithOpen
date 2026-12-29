// Curbs, swept along the outline of curbed pavement. The face height comes from
// the shared height function, so it sinks to nothing at driveways and ramps.
import {SCALE,circle,offset,subtract,union} from './clip.js';

// A driveway changes the height of the face, not the drainage run.
// At crossings carry ordinary roadway up to the flush ramp. The round
// ends taper the gutter where a curbed road meets an open shoulder.
export function gutterRegion({street,pavement,road},ramps) {
  if (!street.length) return [];
  const breaks=ramps.map(r=>circle(r.x,r.z,1.35,16));
  if (road.length) breaks.push(offset(road,.6,{round:true}));
  return subtract(street,offset(pavement,-.48),...(breaks.length?[union(...breaks)]:[]));
}

/** For each corner of a gutter how far it lies from the kerb (curb: signed distance, below nothing on the paving): dirt gathers by it. */
export function fromKerb(position,curb) {
  const uv=new Float32Array(position.length/3*2);
  for (let k=0;k<uv.length/2;k++) uv[k*2+1]=Math.max(0,-curb(position[k*3],position[k*3+2]));
  return uv;
}

// [outward metres, fraction of curb height, extra metres]
const LIP=.018,FLUSH=.003,BACK=.4; // BACK: how deep the back reaches: where a bank falls away behind it, a shallow one left an open slit
// A poured kerb is a block: a face a few degrees off plumb, an edge tooled round by a couple of centimetres and a flat top.
const UPRIGHT=[[-.07,0,-.08],[-.04,.84,0],[-.012,1,.002],[.14,1,.006],[.17,1,-BACK]];
// Keep the back edge over the ground skirt. Beside a grass verge the face leans
// a little more, and a rolled parking kerb meets the same gutter at grade.
const VERGE=[[-.09,0,-.06],[-.045,.82,0],[-.01,1,.002],[.13,1,.004],[.17,1,-BACK]];
const ROLLED=[[-.24,0,-.045],[-.16,.37,0],[.015,1,.002],[.12,1,.004],[.17,1,-BACK]];
// How far each point's normal turns up. The two points of the face share the face's own normal and the two of the top look
// straight up, so that light falls on two flat planes with a narrow rounded edge between them, not round a pipe.
const UP=new Map([[UPRIGHT,[.2,.26,.98,1,.05]],[VERGE,[.3,.36,.98,1,.05]],[ROLLED,[.5,.8,.97,1,.05]]]);

function clipToBounds(a,b,[w,n,e,s]) {
  let t0=0,t1=1;
  const dx=b[0]-a[0],dz=b[1]-a[1];
  for (const [p,q] of [[-dx,a[0]-w],[dx,e-a[0]],[-dz,a[1]-n],[dz,s-a[1]]]) {
    if (p===0) {if (q<0) return null;continue;}
    if (p<0) t0=Math.max(t0,q/p);else t1=Math.min(t1,q/p);
  }
  return t0<t1?[t0,t1]:null;
}

// Cross sections that a straight sweep between their neighbours already gives are left out.
const LEAST=.005; // a kerb begins as soon as the ground beside the paving stands so high over it: later, and a slit lay open there
const FIT=.005,TURN=Math.cos(.14),REACH=6;
function thin(list) {
  const out=[list[0]];
  let from=0;
  while (from<list.length-1) {
    let to=from+1;
    grow:for (let j=from+2;j<list.length && list[j].s-list[from].s<=REACH;j++) {
      const a=list[from],b=list[j],span=b.s-a.s || 1;
      if (a.profile!==b.profile || a.nx*b.nx+a.nz*b.nz<TURN || (a.h>LEAST)!==(b.h>LEAST) || (a.low==null)!==(b.low==null)) break;
      for (let k=from+1;k<j;k++) {
        const q=list[k],t=(q.s-a.s)/span;
        if (q.profile!==a.profile || (q.h>LEAST)!==(a.h>LEAST) || Math.abs(a.y+(b.y-a.y)*t-q.y)>FIT || Math.abs(a.h+(b.h-a.h)*t-q.h)>FIT ||
          Math.abs((a.x+(b.x-a.x)*t-q.x)*q.nx+(a.z+(b.z-a.z)*t-q.z)*q.nz)>FIT) break grow;
      }
      to=j;
    }
    out.push(list[to]);
    from=to;
  }
  return out;
}

export function curbPacket(region,bounds,field,material,skip=()=>false,surfaceAt) {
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
    let run=0,chain=[];
    const flush=()=>{if (chain.length>1) sweep(thin(chain));chain=[];};
    for (let i=0;i<count;i++) {
      const a=pts[i],b=pts[(i+1)%count],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
      const span=clipToBounds(a,b,bounds);
      if (!span || l<.004) {if (!span) flush();run+=l;continue;}
      const na=normals[i],nb=normals[(i+1)%count];
      const steps=Math.max(1,Math.ceil(l*(span[1]-span[0])/.45));
      const section=t=>{
        const x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;
        let nx=na[0]+(nb[0]-na[0])*t,nz=na[1]+(nb[1]-na[1])*t;
        const m=Math.hypot(nx,nz) || 1;
        nx/=m;nz/=m;
        // Where the curb comes down for a drive or a ramp it runs on flush (3 mm over the apron: what a wheel or a foot may meet), so that no joint opens between gutter and apron.
        const on=skip(x+nx*.3,z+nz*.3)?0:field.kerbStep(x+nx*.06,z+nz*.06),step=on>LEAST?field.curbStep(x+nx*.06,z+nz*.06):0;
        const back=surfaceAt?.(x+nx*.55,z+nz*.55);
        const profile=back==='sidewalk' || back==='path'?UPRIGHT:
          surfaceAt?.(x-nx*.55,z-nz*.55)==='parking'?ROLLED:back==='ground'?VERGE:UPRIGHT;
        return {x,z,nx,nz,profile,y:field.base(x,z),h:on>LEAST?Math.max(step,Math.min(on,LIP)):0,low:on>LEAST && step<LIP?Math.max(0,step):null};
      };
      if (span[0]>0) flush();
      for (let k=chain.length?1:0;k<=steps;k++) {
        const t=span[0]+(span[1]-span[0])*k/steps;
        const q={...section(t),s:run+l*t};
        // Where a retaining wall crosses the outline the kerb goes on at the other level; it does not climb the wall.
        if (chain.length && Math.abs(chain.at(-1).y-q.y)>.35) flush();
        chain.push(q);
      }
      if (span[1]<1) flush();
      run+=l;
    }
    flush();
  }
  function sweep(list) {
    let last=-1;
    for (let i=1;i<list.length;i++) {
      const prev=list[i-1],next=list[i];
      if (prev.h<=LEAST && next.h<=LEAST) {last=-1;continue;}
      const put=q=>{
        const o=position.length/3;
        q.profile.forEach(([out,f,extra],m)=>{
          const y=q.low==null?q.h*f+(extra>0?extra*Math.min(1,q.h/.1):extra):m===0 || m===4?q.low*f+extra:Math.min(q.low*f+FLUSH,q.h*f+extra);
          position.push(q.x+q.nx*out,q.y+y,q.z+q.nz*out);
          const up=UP.get(q.profile)[m];
          const side=Math.sqrt(Math.max(0,1-up*up))*(m===4?1:-1);
          normal.push(q.nx*side,up,q.nz*side);
          uv.push(q.s,m*.1);
        });
        return o;
      };
      const a=last<0?put(prev):last,b=put(next),n=UPRIGHT.length;
      for (let m=0;m<n-1;m++) index.push(a+m,b+m,a+m+1,a+m+1,b+m,b+m+1);
      last=b;
    }
  }
  if (!index.length) return null;
  const p=new Float32Array(position),box=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
  for (let k=0;k<p.length;k+=3) for (let a=0;a<3;a++) {box[a]=Math.min(box[a],p[k+a]);box[a+3]=Math.max(box[a+3],p[k+a]);}
  return {material,position:p,normal:Int16Array.from(normal,v=>Math.round(v*32767)),uv:new Float32Array(uv),color:null,
    index:new Uint32Array(index),castShadow:false,receiveShadow:true,lod:'near',bounds:box};
}
