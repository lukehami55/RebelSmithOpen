// Where a fallen piece is at a moment: the sum of the vertex shader (wreck.js MOVE) over again, for tests and tools that have no picture.
import {Quaternion,Vector3} from 'three';
import {EACH} from './wreck.js';
import {carried,turned} from './sections.js';

const clamp=(v,a,b)=>v<a?a:v>b?b:v;
/** data: a page's texels; i: the piece's place; clock: s. -> {at [x,y,z] of its middle, q how it lies, part: 'stands' | 'held' | 'flies' | 'down'} */
export function poseOf(data,i,clock) {
  const T=k=>data.subarray((i*EACH+k)*4,(i*EACH+k+1)*4),a=T(0),b=T(1),r=T(2),s=T(3),e=T(4),h=T(5),t=clock-a[3],q=new Quaternion();
  let at=[a[0],a[1],a[2]],part='stands';
  if (e[0]>=0) {
    const j=e[0],S=k=>data.subarray((j*EACH+k)*4,(j*EACH+k+1)*4),[p,x,g,w]=[S(0),S(1),S(2),S(3)],time=Math.min(clock,a[3])-p[3];
    if (time>0) {const sec={p,axis:[...x.subarray(0,3)],k:x[3],acc:g,th0:g[3],w:w[0],free:w[1]};at=carried(sec,at,time).slice(0,3);q.setFromAxisAngle(new Vector3(...sec.axis),turned(sec,time));part='held';}
  }
  if (t<=0) return {at,q,part};
  const fly=Math.max(b[3],.01),u=Math.min(t,fly)/fly,f=u*fly,over=Math.max(0,t-fly),fall=Math.max(.08,Math.sqrt(Math.abs(h[1])*h[2]*.3)),k=over/fall,slid=1-Math.min(1,over/Math.max(Math.abs(e[3])%1,.01));
  const flop=h[1]*(k<1?1-k*k:k<1.7?.5*(k-1)*(1.7-k):0),axis=new Vector3(Math.cos(h[0]),0,Math.sin(h[0])),rest=new Quaternion(r[0],r[1],r[2],r[3]),lean=v=>new Quaternion().setFromAxisAngle(axis,v).multiply(rest);
  if (u>=1) return {at:[b[0]-e[1]*slid*slid,b[1]+h[3]*slid*slid+h[2]*Math.sin(Math.abs(flop)),b[2]-e[2]*slid*slid],q:lean(flop),part:'down'};
  const d=lean(h[1]).multiply(q.clone().conjugate());
  if (d.w<0) d.set(-d.x,-d.y,-d.z,-d.w);
  const n=Math.hypot(d.x,d.y,d.z),turns=Math.hypot(s[0],s[1],s[2]);
  if (n>1e-4) q.premultiply(new Quaternion().setFromAxisAngle(new Vector3(d.x/n,d.y/n,d.z/n),2*Math.atan2(n,clamp(d.w,-1,1))*u));
  if (turns>.01) q.premultiply(new Quaternion().setFromAxisAngle(new Vector3(s[0]/turns,s[1]/turns,s[2]/turns),6.2832*Math.round(turns)*u));
  return {at:[at[0]+(b[0]-e[1]-at[0])*u,at[1]+s[3]*f-4.905*f*f,at[2]+(b[2]-e[2]-at[2])*u],q,part:'flies'};
}
