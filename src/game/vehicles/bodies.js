// Vehicles built from their lines (specs.js): one closed shell from sill over the roof to sill, so that from no side
// can one look through it, and the parts that stand on it. What is painted on it is paint.js. Pure; no three.
import {Shell,M,LIGHT} from './shell.js';
import {buildWheel} from './wheel.js';
import {SPECS,TYPES,DRIVEN,formOf,line} from './specs.js';
import {layoutOf,skinUv} from './skin.js';
import {fittings,frames,boxBody,trailerBody} from './parts.js';

export {SPECS,TYPES,DRIVEN};
const seq=(a,b,n)=>Array.from({length:n+1},(_,i)=>a+(b-a)*i/n);

/** One body type. detail: 'near' | 'mid' | 'low' | 'far' (low, with only what a pixel or two can show). Returns Shell (wheels included except when near). */
export function buildBody(type,detail='near') {
  const spec=SPECS[type],near=detail==='near',far=detail==='far',low=detail==='low' || far,S=new Shell();
  if (far) detail='low';
  if (spec.trailer) trailerBody(S,spec,detail);
  else {
    shellOf(S,spec,near,low,far);
    const form=formOf(spec);
    fittings(S,spec,form,detail);
    if (spec.cargo) boxBody(S,spec,detail);
    if (spec.tractor) frames(S,spec,detail);
  }
  if (!near) {
    // Every axle uses spec.radius. Make each drum depth once and mirror the indexed shell.
    const tier=far && !spec.tractor && !spec.trailer?'least':low?'low':'far',drums=[];
    for (const [x,r,z,twin] of wheelsOf(spec)) {
      const wheel=drums[+twin] ??= buildWheel(spec,tier,twin?1.9:1);
      S.append(wheel,[x,r,z]);S.append(wheel,[-x,r,z],true);
    }
  }
  return S;
}

/** Where wheels stand: [x, radius, z, twinned]. The first two are the axles that steer and carry. */
export function wheelsOf(spec) {
  const R=spec.radius,x=spec.track/2,out=[[x,R,spec.axles[0],Boolean(spec.trailer)],[x,R,spec.axles[1],Boolean(spec.tractor || spec.trailer || spec.bus || spec.cargo)]];
  if (spec.tractor) out[1][2]=spec.axles[1]+.65,out.push([x,R,spec.axles[1]-.65,true]);
  return out;
}

function shellOf(S,spec,near,low,far=false) {
  const form=formOf(spec),{half,ends,top,belt,wide}=form,{front,rear,clear}=spec,R=spec.radius,Ra=R+.062;
  const axles=spec.axles.filter(a=>a>rear);
  const bowed=(x,z)=>z-spec.bow*(x/half)**2*Math.max(0,1-(front-z)/1.5)+spec.bow*.7*(x/half)**2*Math.max(0,1-(z-rear)/.8);
  const foot=z=>{
    let y=spec.cabFoot?line(spec.cabFoot,z,0):clear+ends(z).lift;
    if (!low) for (const a of axles) {const d=z-a;if (Math.abs(d)<Ra+1e-6) y=Math.max(y,R+Math.sqrt(Math.max(0,Ra*Ra-d*d)));}
    return Math.min(y,belt(z)-.08);
  };
  const inBed=z=>spec.bed && !low && z>spec.bed[0] && z<spec.bed[1];
  // ---- stations ----
  const zs=new Set([rear,front]);
  (near?[.012,.035,.07,.13,.22]:far?[]:low?[.1]:[.035,.14]).forEach(d=>{zs.add(rear+d);zs.add(front-d);});
  if (!low) for (const a of axles) {
    const n=near?12:6;
    for (let k=0;k<=n;k++) zs.add(a+Ra*Math.cos(Math.PI*k/n));
    zs.add(a+Ra+.004);zs.add(a-Ra-.004);
  }
  if (spec.bed) for (const z of spec.bed) {zs.add(z);zs.add(z+.004);}
  const clearOf=z=>[...zs].every(q=>Math.abs(q-z)>(near?.03:.06));
  for (const [z] of spec.top) if (low || near || clearOf(z)) zs.add(z);
  if (near) { // the steep parts and the long ones
    const knots=spec.top.map(p=>p[0]);
    for (let k=1;k<knots.length;k++) {const g=knots[k]-knots[k-1],n=Math.ceil(g/.26);for (let j=1;j<n;j++) zs.add(knots[k-1]+g*j/n);}
  }
  let stations=[...zs].sort((a,b)=>a-b).filter((z,i,l)=>i===0 || z-l[i-1]>.0025);
  if (low) { // what makes the outline, and no more
    const keep=[stations[0]];
    for (let i=1;i<stations.length-1;i++) {
      const a=keep.at(-1),b=stations[i+1],z=stations[i],t=(z-a)/(b-a);
      if (Math.abs(top(a)+(top(b)-top(a))*t-top(z))>(far?.05:.035)) keep.push(z);
    }
    keep.push(stations.at(-1));
    if (spec.back && !spec.livery && (spec.bed || spec.panes.length>=2)) {
      // The one-pass tolerance can accumulate across an entire shallow roof.
      // Spend the same number of rings on the crown and largest remaining
      // profile errors (including the vertical break behind a pickup cab).
      const peak=stations.reduce((a,z)=>top(z)>top(a)?z:a);
      const shape=[stations[0],peak,stations.at(-1)];
      while (shape.length<keep.length) {
        let worst=-1,at=0,k=0;
        for (let i=1;i<shape.length;i++) {
          const a=shape[i-1],b=shape[i],h=top(a),slope=(top(b)-h)/(b-a);
          for (const z of stations) if (z>a && z<b) {
            const delta=Math.abs(top(z)-h-slope*(z-a));
            if (delta>worst) {worst=delta;at=z;k=i;}
          }
        }
        if (!k) break;
        shape.splice(k,0,at);
      }
      stations=shape;
    } else stations=keep;
  }
  const rows=stations.map(z=>{
    const {w}=ends(z),T=top(z),b=belt(z),y0=foot(z),h=Math.max(.02,b-y0);
    // Over a wheel the side stands out a little.
    const flare=low?0:axles.reduce((s,a)=>s+.016*Math.max(0,1-((z-a)/(Ra+.2))**2),0),wl=w+Math.min(flare,.016);
    const g=Math.max(.02,T-b),re=Math.min(spec.edge,g*.8),cap=T-re,pts=near?
      [[wl*.957,y0],[wl*.985,y0+Math.min(.05,h*.15)],[wl,y0+h*.4],[wl*.996,y0+h*.75],[wl*.985,b-Math.min(.03,h*.1)]]:
      far?[[wl*.985,y0]]:low?[[wl*.97,y0],[wl,y0+h*.55]]:[[wl*.96,y0],[wl,y0+h*.4],[wl*.994,b-Math.min(.06,h*.2)]];
    const W=y=>wide(z,y),lower=pts.length;
    pts.push([W(b),b]);
    if (inBed(z)) {
      const fl=.86;
      pts.push(...(near?[[w*.955,T-.03],[w*.94,T],[w*.87,T],[w*.86,T-.015],[w*.855,fl],[w*.4,fl]]:[[w*.95,T],[w*.87,T],[w*.855,fl]]));
      pts.push([0,fl]);
    } else {
      const e=W(cap)-re,crown=x=>T-spec.crown*(x/Math.max(.1,e))**2;
      if (near) for (const t of [.35,.72,1]) {const y=b+(cap-b)*t;pts.push([W(y),y]);}
      else if (!low) pts.push([W(cap),cap]);
      const r=re-spec.crown*.4;
      if (near) pts.push([e+re*.707,cap+Math.max(.004,r)*.66],[e,crown(e)],[e*.55,crown(e*.55)],[0,T]);
      else if (low) pts.push([e+re*.35,crown(e)-re*.2],[0,T]);
      else pts.push([e+re*.3,crown(e)-re*.12],[e*.55,crown(e*.55)],[0,T]);
    }
    void lower;
    const at=([x,y],s)=>[x*s,y,bowed(x,z),z,y,x],row=pts.map(p=>at(p,1));
    return [...row,...pts.slice(0,-1).toReversed().map(p=>at(p,-1))];
  });
  const cols=rows[0].length,start=S.count,paint=M.paint;
  S.grid(rows,paint);
  for (const r of [0,rows.length-1]) {
    const row=rows[r],mid=row[(cols-1)/2],y=(row[0][1]+mid[1])/2,out=r?.006:-.006,c=S.vertex(0,y,mid[2]+out,paint,0,null,[mid[3],y,0]);
    const ids=row.map(p=>S.vertex(p[0],p[1],p[2],paint,0,null,p.slice(3)));
    for (let k=0;k<cols-1;k++) if (r) S.tri(c,ids[k],ids[k+1]); else S.tri(c,ids[k+1],ids[k]);
    if (r) S.tri(c,ids[cols-1],ids[0]); else S.tri(c,ids[0],ids[cols-1]);
  }
  orient(S,start);
  S.smooth(start,S.count,near?.5:.4);
  S.dress(layoutOf(spec),0,skinUv);
  // The belly: the shell closed from sill to sill, over the wheels too.
  const belly=S.count,w=rows[0].length;
  rows.forEach((row,r)=>{
    const z=stations[r],a=axles.find(a=>Math.abs(z-a)<=Ra+.005);
    const dz=a===undefined?0:(a-z)/Ra,ny=-Math.sqrt(Math.max(0,1-dz*dz));
    // Roll the sill into the wheel well. The inner lip follows the same bowed
    // stations as the body, so light cannot leak through at the arch ends.
    for (const p of [row[0],row[w-1]]) {
      const s=Math.sign(p[0]);
      if (near && s<0) S.vertex(p[0]+.038,p[1]+.012,p[2],M.under,0,[0,ny,dz]);
      S.vertex(p[0],p[1],p[2],near && a!==undefined?M.rubber:M.under,0,[0,ny,dz]);
      if (near && s>0) S.vertex(p[0]-.038,p[1]+.012,p[2],M.under,0,[0,ny,dz]);
    }
  });
  const stride=near?4:2;
  for (let r=0;r<rows.length-1;r++) for (let j=0;j<stride-1;j++) {
    const a=belly+r*stride+j;S.quad(a,a+stride,a+stride+1,a+1);
  }
  // Between the wheels, so that no light shows through the arches.
  const core=spec.track/2-(near?.16:.12),y1=Math.max(...axles.map(()=>R+Ra-.02),clear+.2);
  if (!low) for (const a of axles) S.box(-core,clear-.03,a-Ra-.02,core,y1,a+Ra+.02,M.under,0,'Y');
  S.box(-half*.72,clear-.04,Math.max(rear+.25,(axles.at(-1) ?? rear)+Ra),half*.72,clear+.05,(axles[0] ?? front)-Ra,M.under,0,'Y');
}

/** Turn a closed shell the right way out: its volume must be positive. */
function orient(S,from) {
  let volume=0;
  const P=S.p,list=[];
  for (let t=0;t<S.i.length;t+=3) if (S.i[t]>=from) {
    const [a,b,c]=[S.i[t]*3,S.i[t+1]*3,S.i[t+2]*3];
    list.push(t);
    volume+=P[a]*(P[b+1]*P[c+2]-P[b+2]*P[c+1])+P[a+1]*(P[b+2]*P[c]-P[b]*P[c+2])+P[a+2]*(P[b]*P[c+1]-P[b+1]*P[c]);
  }
  if (volume<0) for (const t of list) [S.i[t+1],S.i[t+2]]=[S.i[t+2],S.i[t+1]];
}
void LIGHT;void seq;
