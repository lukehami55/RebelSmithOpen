// How a parapet ends on the ground: a sloped block where there are curbs, a guardrail that carries on and turns away from
// the traffic where there are none. It follows the approach and stops short of whatever else is paved.
import {lengthOf,pointAt,project} from '../../core/line.js';
import {TOP,guardEnd,guardForm,guardPost,tube,wBeam} from './guard-rail.js';

const BLOCK=2.4,RAIL=15.2,POST=1.9;
const ease=t=>t*t*(3-2*t);

/**
 * joint: where the deck ends (gen/roads/joints.js); ext: {line} its approach; at [x,z]: foot of the parapet's inner face; tall: its height.
 * put: {own, base(x,z), blocked(x,z), concrete: MeshBuilder, kit: SpanKit, solid(collider), state(x,z): FIPS code}
 */
export function terminal(joint,ext,at,tall,put) {
  if (!ext || ext.blunt) return;
  const q=project(ext.line,...at),o=q.distance*q.side,side=Math.sign(o);
  if (q.distance<1 || q.distance>30) return;
  // `out`: metres further from the traffic.
  const place=(s,out=0)=>{const p=pointAt(ext.line,Math.max(.01,q.s+s)),w=o+side*out;return [p.x-p.dz*w,p.z+p.dx*w];};
  const rail=!joint.edge.curbed && joint.edge.rank>=4 && !joint.edge.foot;
  const available=lengthOf(ext.line)-q.s;
  // A compatible mapped guard starts on this shoulder and runs away
  // from the joint. Meet its first post instead of turning down across it.
  let join=null;
  if (rail) for (const g of put.guards ?? []) {
    if (g.kind!=='guard_rail' || g.points.length<2) continue;
    for (const [p,r] of [[g.points[0],g.points[1]],[g.points.at(-1),g.points.at(-2)]]) {
      if (Math.hypot(p[0]-at[0],p[1]-at[1])>21) continue;
      const a=project(ext.line,...p),s=a.s-q.s,out=a.distance-q.distance,dx=r[0]-p[0],dz=r[1]-p[1];
      if (a.side!==side || s<6 || s>Math.min(20,available-.1) || out<0 || out>1.35 ||
          dx*a.dx+dz*a.dz<.94*Math.hypot(dx,dz) || join && join.s<=s) continue;
      join={s,out};
    }
  }
  const want=Math.min(available,join?.s ?? (rail?RAIL:BLOCK));
  const bend=s=>join.out*ease(Math.max(0,Math.min(1,(s-BLOCK)/(join.s-BLOCK))));
  let free=0;
  for (let s=.3;s<want+.5;s+=.5) {
    const t=Math.min(s,want);
    if (put.blocked(...place(t,.42)) || join && put.blocked(...place(t,bend(t)))) break;
    free=t;
  }
  if (free<want) join=null;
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
  const turn=s=>join?bend(s):1.1*Math.max(0,(s-(free-4.6))/4.6)**2,n=Math.round((free-block+.8)/POST),station=k=>block-.8+(free-block+.8)*k/n;
  const form=guardForm(put.state?.(...at),joint.edge),mesh=put.kit.steel,q0=place(1),q1=place(1,1),f=[q0[0]-q1[0],q0[1]-q1[1]];
  for (let k=0;k<n;k++) {
    const s0=station(k),s1=station(k+1),p=place(s0,turn(s0)),r=place(s1,turn(s1)),yp=y(p),yr=y(r);
    if (put.own((p[0]+r[0])/2,(p[1]+r[1])/2)) {
      const A=[p[0],yp,p[1]],B=[r[0],yr,r[1]];
      if (form.rail==='box') tube(mesh,A,B,f,f,{ta:TOP-.05,tb:TOP-.05,h:.152,d:.152,o:.076});
      else wBeam(mesh,A,B,f,f);
      if (k<n-1 || join) guardPost(mesh,B,f,form);
      else {
        // The far end of the rail: whoever drives toward the bridge on this side meets it.
        const l=Math.hypot(r[0]-p[0],r[1]-p[1]) || 1;
        guardEnd(mesh,B,f,[(p[0]-r[0])/l,(p[1]-r[1])/l],form,joint.edge.oneway?joint.end==='a':side<0);
      }
    }
    put.solid({type:'prism',kind:'wall',material:'metal',y0:Math.min(yp,yr)-.1,y1:Math.max(yp,yr)+.78,ring:[p,r,place(s1,turn(s1)+.2),place(s0,turn(s0)+.2)]});
  }
}
