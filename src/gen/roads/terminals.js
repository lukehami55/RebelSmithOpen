// How a parapet ends on the ground: a sloped block where there are curbs, a guardrail that carries on and turns away from
// the traffic where there are none. It follows the approach and stops short of whatever else is paved.
import {pointAt,project} from '../../core/line.js';

const BLOCK=2.4,RAIL=15.2,POST=1.9,GALV=[.5,.51,.52],WOOD=[.2,.15,.1];
const ease=t=>t*t*(3-2*t);

/**
 * joint: where the deck ends (gen/roads/joints.js); ext: {line} its approach; at [x,z]: foot of the parapet's inner face; tall: its height.
 * put: {own, base(x,z), blocked(x,z), concrete: MeshBuilder, kit: SpanKit, solid(collider)}
 */
export function terminal(joint,ext,at,tall,put) {
  if (!ext || ext.blunt) return;
  const q=project(ext.line,...at),o=q.distance*q.side,side=Math.sign(o);
  if (q.distance<1 || q.distance>30) return;
  // `out`: metres further from the traffic.
  const place=(s,out=0)=>{const p=pointAt(ext.line,Math.max(.01,q.s+s)),w=o+side*out;return [p.x-p.dz*w,p.z+p.dx*w];};
  const rail=!joint.edge.curbed && joint.edge.rank>=4 && !joint.edge.foot,want=rail?RAIL:BLOCK;
  let free=0;
  for (let s=.3;s<=want;s+=.5) {const [x,z]=place(s,.42);if (put.blocked(x,z)) break;free=s;}
  if (free<BLOCK*.6) return;
  const block=Math.min(BLOCK,free),y=p=>put.base(...p),low=rail && free>6?.72:.26;
  const steps=4,row=k=>{const s=block*k/steps,a=place(s),b=place(s,.3),h=tall+(low-tall)*ease(k/steps);return {a,b,ya:y(a),yb:y(b),h};};
  if (put.own(...place(block/2,.15))) for (let k=0;k<steps;k++) {
    const u=row(k),v=row(k+1),P=(p,yy,h)=>[p[0],yy+h,p[1]],f=(A,B,C,D)=>side>0?put.concrete.quad(D,C,B,A):put.concrete.quad(A,B,C,D);
    f(P(u.a,u.ya,-.2),P(v.a,v.ya,-.2),P(v.a,v.ya,v.h),P(u.a,u.ya,u.h));
    f(P(u.a,u.ya,u.h),P(v.a,v.ya,v.h),P(v.b,v.yb,v.h),P(u.b,u.yb,u.h));
    f(P(v.b,v.yb,-.6),P(u.b,u.yb,-.6),P(u.b,u.yb,u.h),P(v.b,v.yb,v.h));
    if (k===steps-1) f(P(v.a,v.ya,-.2),P(v.b,v.yb,-.6),P(v.b,v.yb,v.h),P(v.a,v.ya,v.h));
    put.solid({type:'prism',kind:'wall',material:'concrete',y0:Math.min(u.ya,v.ya)-.4,y1:Math.max(u.ya,v.ya)+(u.h+v.h)/2,ring:[u.a,v.a,v.b,u.b]});
  }
  if (!rail || free<6) return;
  const turn=s=>1.1*Math.max(0,(s-(free-4.6))/4.6)**2,n=Math.round((free-block+.8)/POST),station=k=>block-.8+(free-block+.8)*k/n;
  for (let k=0;k<n;k++) {
    const s0=station(k),s1=station(k+1),p=place(s0,turn(s0)-.04),r=place(s1,turn(s1)-.04),yp=y(p),yr=y(r),drop=k===n-1?.3:0;
    for (const h of [.5,.68]) put.kit.beam([p[0],yp+h,p[1]],[r[0],yr+h-drop,r[1]],.05,.15,GALV);
    put.kit.beam([p[0],yp+.59,p[1]],[r[0],yr+.59-drop,r[1]],.03,.06,GALV);
    const f=place(s1,turn(s1)+.12),yf=y(f);
    put.kit.beam([f[0],yf-.4,f[1]],[f[0],yf+(drop?.4:.72),f[1]],.15,.2,WOOD);
    put.solid({type:'prism',kind:'wall',material:'metal',y0:Math.min(yp,yr)-.1,y1:Math.max(yp,yr)+.78,ring:[p,r,place(s1,turn(s1)+.2),place(s0,turn(s0)+.2)]});
  }
}
