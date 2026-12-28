// Takes recorded walks and runs apart into steps and averages them: one clean cycle (left heel down at 0) for a list of takes.
// Every right step is mirrored onto the left ones, so a cycle is told by its left side alone and closes on itself.
import {Euler,Quaternion,Vector3} from 'three';
import {readBvh} from './bvh.mjs';
export const N=96;
/** What is kept of a moment, in the frame of travel (+z ahead, +y up, +x left): metres for a leg of one metre, and radians. */
export const CHANNELS=['px','py','pz','pyaw','ppitch','proll','cyaw','cpitch','croll','hyaw','hpitch','hroll','ux','uy','uz','fx','fy','fz','ax','ay','az','foot','kx','ky','kz','ty','tz'];
const Y=new Vector3(0,1,0);
/** A take read: its frames seen along a way of travel (between two frames, or the whole take). */
function open(file,{unit=.056444,from=1,every=2}={}) {
  const b=readBvh(file,unit),J=n=>b.index[n],rest=b.frame(0),rate=b.rate/every,F=[];
  for (let i=from;i<b.count;i+=every) F.push(b.frame(i));
  const leg=b.offset[J('LeftLeg')].length()+b.offset[J('LeftFoot')].length();
  return {J,F,rate,leg,along(i0=0,i1=F.length-1) {
    const a=F[i0].p[0],z=F[i1].p[0],way=new Quaternion().setFromAxisAngle(Y,-Math.atan2(z.x-a.x,z.z-a.z));
    const P=F.map(f=>f.p.map(p=>p.clone().sub(a).applyQuaternion(way))),turn=(f,n)=>way.clone().multiply(f.q[J(n)]).multiply(rest.q[J(n)].clone().invert()),e=new Euler();
    const floor=Math.min(...F.map((f,i)=>Math.min(P[i][J('LeftToeBase')].y,P[i][J('RightToeBase')].y)));
    /** One moment seen from one side: mirrored when it is the right one's. */
    const moment=(i,side)=>{
      const s=side==='Left'?1:-1,p=P[i],out={},put=(k,q)=>{e.setFromQuaternion(q,'YXZ');out[k+'yaw']=s*e.y;out[k+'pitch']=e.x;out[k+'roll']=s*e.z;};
      const hip=p[J(side+'UpLeg')],ank=p[J(side+'Foot')],knee=p[J(side+'Leg')],chest=turn(F[i],'Spine1'),into=chest.clone().invert();
      out.px=s*p[0].x/leg;out.py=(p[0].y-floor)/leg;out.pz=p[0].z/leg;
      put('p',turn(F[i],'Hips'));put('c',chest);put('h',turn(F[i],'Head'));
      const dir=(k,from,to)=>{const d=p[J(to)].clone().sub(p[J(from)]).applyQuaternion(into).normalize();out[k+'x']=s*d.x;out[k+'y']=d.y;out[k+'z']=d.z;};
      dir('u',side+'Arm',side+'ForeArm');dir('f',side+'ForeArm',side+'Hand');
      out.ax=s*(ank.x-hip.x)/leg;out.ay=(ank.y-hip.y)/leg;out.az=(ank.z-hip.z)/leg;
      const toe=p[J(side+'ToeBase')];out.ty=(toe.y-floor)/leg;out.tz=(toe.z-hip.z)/leg;
      // The foot's own slope, told past the vertical too, as when a runner's heel comes up to the seat.
      const f=new Vector3(0,0,1).applyQuaternion(turn(F[i],side+'Foot'));out.foot=Math.atan2(-f.y,f.z);if (out.foot<-1.7) out.foot+=2*Math.PI;
      // Which way the knee points off the line from hip to ankle.
      const line=ank.clone().sub(hip).normalize(),k=knee.clone().sub(hip);k.addScaledVector(line,-k.dot(line)).normalize();out.kx=s*k.x;out.ky=k.y;out.kz=k.z;
      return out;
    };
    return {P,moment};
  }};
}
/** The moments from i0 to i1 as N of a cycle, what they carry forward (and, at a slope, up) taken out. */
function closed(M,n,slope=0) {
  const dx=M[n].px-M[0].px,dz=M[n].pz-M[0].pz,mx=M.slice(0,n).reduce((a,m,i)=>a+m.px-dx*i/n,0)/n,row=[];
  for (let k=0;k<N;k++) {
    const t=k/N*n,i=Math.floor(t),w=t-i,o={};
    for (const c of CHANNELS) o[c]=M[i][c]*(1-w)+M[Math.min(n,i+1)][c]*w;
    o.py-=slope*(o.pz-M[0].pz);o.ay-=slope*o.az;
    o.px-=mx+dx*k/N;o.pz-=dz*k/N+M[0].pz;row.push(o);
  }
  return row;
}
export function cyclesOf(file,o) {
  const {J,rate,leg,along}=open(file,o),{P,moment}=along(),out=[];
  for (const side of ['Left','Right']) {
    const ahead=P.map(p=>p[J(side+'Foot')].z-p[0].z),at=[];
    for (let i=6;i<ahead.length-6;i++) if (ahead[i]>.15*leg && ahead[i]===Math.max(...ahead.slice(i-6,i+7)) && (!at.length || i-at.at(-1)>rate*.4)) at.push(i);
    for (let c=0;c+1<at.length;c++) {
      const [i0,i1]=[at[c],at[c+1]],n=i1-i0,v=(P[i1][0].z-P[i0][0].z)*rate/n;
      if (n>rate*1.7) continue;
      const M=[];for (let i=i0;i<=i1;i++) M.push(moment(i,side));
      out.push({file,side,v,leg,time:n/rate,stride:M[n].pz-M[0].pz,row:closed(M,n)});
    }
  }
  return out;
}
/** Steps on a stair, one foot a tread: from a foot's landing to its next, two treads up (dir 1) or down (-1). Heights are told from the line of the stair. */
export function climbsOf(file,dir,o) {
  const {J,F,rate,leg,along}=open(file,o),out=[];
  for (const side of ['Left','Right']) {
    // When the foot lies still, and how high.
    const t=J(side+'ToeBase'),h=J(side+'Foot'),still=F.map((f,i)=>{const a=F[Math.max(0,i-1)].p,b=F[Math.min(F.length-1,i+1)].p;return Math.max(a[t].distanceTo(b[t]),a[h].distanceTo(b[h])*.55)*rate/2<.28;}),rests=[];
    for (let i=0;i<F.length;i++) {
      if (!still[i]) continue;
      let j=i;while (j+1<F.length && still[j+1]) j++;
      if (j-i>rate*.12) {const y=F[(i+j)>>1].p[t].y,was=rests.at(-1);if (was && Math.abs(was.y-y)<.05 && i-was.to<rate*.12) was.to=j;else rests.push({from:i,to:j,y});}
      i=j;
    }
    for (let k=0;k+1<rests.length;k++) {
      const a=rests[k],b=rests[k+1],rise=(b.y-a.y)*dir,n=b.from-a.from;
      if (rise<.3 || rise>.52 || n>rate*2.3) continue;
      const {P,moment}=along(a.from,b.from),M=[];for (let i=a.from;i<=b.from;i++) M.push(moment(i,side));
      const go=P[b.from][t].z-P[a.from][t].z,slope=(b.y-a.y)/go,dz=M[n].pz-M[0].pz;
      if (go<.3) continue;
      out.push({file,side,v:dz*leg*rate/n,leg,time:n/rate,stride:dz,slope,duty:(a.to-a.from)/n,row:closed(M,n,slope)});
    }
  }
  return out;
}
export const mean=(list,near=()=>true)=>{const L=list.filter(near),row=[];for (let k=0;k<N;k++) {const o={};for (const c of CHANNELS) o[c]=L.reduce((a,l)=>a+l.row[k][c],0)/L.length;row.push(o);}
  const m=f=>L.reduce((a,l)=>a+f(l),0)/L.length;return {n:L.length,v:m(l=>l.v),leg:m(l=>l.leg),time:m(l=>l.time),stride:m(l=>l.stride),row};};
