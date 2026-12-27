// Vehicles built from their lines (specs.js): one closed shell from sill over the roof to sill, so that from no side
// can one look through it, and the parts that stand on it. What is painted on it is paint.js. Pure; no three.
import {Shell,M,LIGHT} from './shell.js';
import {buildWheel} from './wheel.js';
import {SPECS,TYPES,DRIVEN,formOf,line} from './specs.js';
import {layoutOf,skinUv} from './skin.js';
import {fitForged,fittings,frames,boxBody,trailerBody} from './parts.js';
import {forgedBody,forgedOf} from './forged.js';

export {SPECS,TYPES,DRIVEN};
const seq=(a,b,n)=>Array.from({length:n+1},(_,i)=>a+(b-a)*i/n);

/** One body type. detail: 'near' | 'mid' | 'low' | 'far' (low, with only what a pixel or two can show). Returns Shell (wheels included except when near). */
export function buildBody(type,detail='near') {
  const spec=SPECS[type],near=detail==='near',far=detail==='far',low=detail==='low' || far,forged=forgedBody(type,detail),S=forged ?? new Shell();
  if (far) detail='low';
  if (forged) fitForged(S,spec,formOf(spec),detail,forgedOf(type));
  else if (spec.trailer) trailerBody(S,spec,detail);
  else {
    S.skinned=true;
    shellOf(S,spec,near,low,far);
    const form=formOf(spec);
    fittings(S,spec,form,detail);
    if (spec.cargo) boxBody(S,spec,detail);
    if (spec.tractor) frames(S,spec,detail);
  }
  S.compact();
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
  if (spec.tractor || spec.tandem) out[1][2]=spec.axles[1]+.65,out.push([x,R,spec.axles[1]-.65,true]);
  return out;
}

function shellOf(S,spec,near,low,far=false) {
  const form=formOf(spec),{half,ends,top,belt,wide,flank,along,over}=form,{front,rear,clear}=spec,R=spec.radius,Ra=R+.062;
  const axles=spec.axles.filter(a=>a>rear);
  // Heights the side is measured at, as shares of the way up to the shoulder: closest about the crease.
  const steps=near?[0,.07,.17,.34,.52,.66,.755,.83,.93]:low?far?[0]:[0,.55]:[0,.17,.755];
  const foot=z=>{
    let y=spec.cabFoot?line(spec.cabFoot,z,0):clear+ends(z).lift;
    if (!low) for (const a of axles) {const d=z-a;if (Math.abs(d)<Ra+1e-6) y=Math.max(y,R+Math.sqrt(Math.max(0,Ra*Ra-d*d)));}
    return Math.min(y,belt(z)-.08);
  };
  const plainSide=Boolean(spec.bus || spec.tractor),bowed=far?.55:1; // the far nose is one flat strip, as long as the round one on the whole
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
    const T=top(z),b=belt(z),y0=foot(z);
    const g=Math.max(.02,T-b),re=Math.min(spec.edge,g*.8),cap=T-re,w=ends(z).w;
    // Over an arch the lowest of them close up on its lip.
    const pts=steps.map((f,k)=>{const y=Math.max(y0,Math.min(b-.004*(steps.length-k),clear+f*(b-clear)));return [w-flank(z,far && !k?y0+.05:y),y];});
    if (plainSide) for (const p of pts) p[0]=w*(p[1]-y0<.05?.965:p[1]>b-.05?.985:1);
    const W=y=>wide(z,y);
    pts.push([W(b),b]);
    if (inBed(z)) {
      const fl=.86;
      pts.push(...(near?[[w*.955,T-.03],[w*.94,T],[w*.87,T],[w*.86,T-.015],[w*.855,fl],[w*.6,fl],[w*.3,fl]]:[[w*.95,T],[w*.87,T],[w*.855,fl]]));
      pts.push([0,fl]);
    } else {
      const e=W(cap)-re,crown=x=>over(x,z);
      if (near) for (const t of [.35,.72,1]) {const y=b+(cap-b)*t;pts.push([W(y),y]);}
      else if (!low) pts.push([W(cap),cap]);
      const r=re-spec.crown*.4;
      if (near) pts.push([e+re*.707,Math.min(crown(e)-.001,cap+Math.max(.004,r)*.66)],[e,crown(e)],[e*.72,crown(e*.72)],[e*.5,crown(e*.5)],[0,T]);
      else if (low) pts.push([e+re*.35,crown(e)-re*.2],[0,T]);
      else pts.push([e+re*.3,crown(e)-re*.12],[e*.55,crown(e*.55)],[0,T]);
    }
    const at=([x,y],s)=>[x*s,y,along(x*bowed,y,z),z,y,x],row=pts.map(p=>at(p,1));
    return [...row,...pts.slice(0,-1).toReversed().map(p=>at(p,-1))];
  });
  const cols=rows[0].length,start=S.count,paint=M.paint;
  S.grid(rows,paint);
  // The nose and the tail: level strips from side to side, each point as far forward as its height and its place across say.
  const levels=(cols+1)/2,across=near?(spec.classic?6:10):far?1:low?2:4,lips=[];
  for (const end of [0,rows.length-1]) {
    const row=rows[end],z=stations[end],strips=[];
    for (let k=0;k<levels;k++) {
      const [x,y]=row[k];
      strips.push(Array.from({length:across+1},(_,i)=>{const u=x*(1-2*i/across);return [u,y,along(u*bowed,y,z),z,y,Math.abs(u)];}));
    }
    S.grid(strips,paint,{flip:end!==0});
    lips.push(strips[0]);
  }
  orient(S,start);
  S.smooth(start,S.count,near?.5:.4);
  S.dress(layoutOf(spec),0,skinUv,undefined,spec.mouth?[spec.mouth[3]+.03,spec.tails?Math.max(spec.tails.y[1],spec.tails.Y[1])+.02:0]:null);
  // The belly runs straight across, the nose bows out before it: the crescent between them.
  if (across>1) for (const lip of lips) {
    const [a,b]=lip,c=lip[across],down=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])<0;
    S.face((down?lip:lip.toReversed()).map(p=>p.slice(0,3)),M.under);
  }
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
