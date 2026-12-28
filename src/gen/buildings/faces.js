// Visible wall faces of a set of roof solids: exterior walls down to the ground
// and the strips of taller wings that rise above lower roofs.
import {heightAt,SIDE,within} from './roof.js';

/** Local line of one side, left to right as seen from outside. */
export function sideLine(s,side) {
  const [u0,v0,u1,v1]=s.rect,[p,q]=SIDE[side],c=s.cos ?? 1,n=s.sin ?? 0;
  const start=[[u1,v1],[u0,v1],[u0,v0],[u1,v0]][side],nu=p*c-q*n,nv=p*n+q*c;
  return {u:start[0]*c-start[1]*n,v:start[0]*n+start[1]*c,ru:nv,rv:-nu,nu,nv,len:side%2?u1-u0:v1-v0};
}

function breaks(solids,line) {
  const out=[0,line.len],{u,v,ru,rv,len}=line;
  const add=t=>{if (t>1e-3 && t<len-1e-3) out.push(t);};
  const lines=[];
  for (const s of solids) {
    if (!s.walls) continue;
    for (const [a,b,c] of s.wall) {
      const k=a*ru+b*rv;
      if (Math.abs(k)>1e-6) add(-(a*u+b*v+c)/k);
    }
    for (const p of s.planes) lines.push([p[0]*ru+p[1]*rv,p[0]*u+p[1]*v+p[2]]);
  }
  for (let i=0;i<lines.length;i++) for (let j=i+1;j<lines.length;j++) {
    const k=lines[i][0]-lines[j][0];
    if (Math.abs(k)>1e-6) add((lines[j][1]-lines[i][1])/k);
  }
  out.sort((a,b)=>a-b);
  const kept=out.filter((t,i)=>!i || t-out[i-1]>.012);
  kept[kept.length-1]=len;
  return kept;
}

/**
 * -> [{solid, side, line, spans:[{s0,s1,ground:boolean,b0,b1,t0,t1}]}]
 * b/t are bottom/top heights at both ends; b is null for walls that reach the ground.
 */
export function wallFaces(solids) {
  const faces=[],E=.03;
  solids.forEach((s,i)=>{
    if (!s.walls) return;
    for (let side=0;side<4;side++) {
      const line=sideLine(s,side),cuts=breaks(solids,line),spans=[];
      for (let k=1;k<cuts.length;k++) {
        const s0=cuts[k-1],s1=cuts[k],m=(s0+s1)/2;
        const at=t=>[line.u+line.ru*t,line.v+line.rv*t];
        const [mu,mv]=at(m),ou=mu+line.nu*E,ov=mv+line.nv*E,own=heightAt(s,mu,mv);
        let hidden=false,below=null,outsideOf=[];
        solids.forEach((t,j)=>{
          if (j===i || !t.walls || !within(t,mu,mv,5e-3)) return;
          if (within(t,ou,ov,-1e-4)) {
            const h=heightAt(t,mu,mv);
            outsideOf.push(t);
            if (below===null || h>below) below=h;
          } else {
            const h=heightAt(t,mu,mv);
            // Flush walls: the taller wing owns the face, ties go to the first.
            if (within(t,mu-line.nu*E,mv-line.nv*E,-1e-4) && (h>own+1e-4 || Math.abs(h-own)<=1e-4 && j<i)) hidden=true;
          }
        });
        if (hidden || below!==null && below>=own-.03) continue;
        const a=at(s0),b=at(s1),low=p=>Math.max(...outsideOf.map(t=>heightAt(t,p[0],p[1])));
        const span={s0,s1,ground:below===null,b0:below===null?null:low(a),b1:below===null?null:low(b),
          t0:heightAt(s,a[0],a[1]),t1:heightAt(s,b[0],b[1])};
        const last=spans.at(-1);
        if (last && last.ground===span.ground && Math.abs(last.s1-s0)<1e-6 && straight(last,span)) {last.s1=s1;last.t1=span.t1;last.b1=span.b1;}
        else spans.push(span);
      }
      // A turned wing answers to the building side its wall is closest to.
      if (spans.length) faces.push({solid:i,side:(side+Math.round(s.rot/(Math.PI/2))+8)%4,local:side,line,spans});
    }
  });
  return faces;
}
// Two neighbouring spans that read as one: the joint lies on the line between the outer ends.
const straight=(a,b)=>{
  const k=(a.s1-a.s0)/(b.s1-a.s0),on=(p,q,m,n)=>Math.abs(m-n)<.004 && Math.abs(p+(q-p)*k-m)<.004;
  return on(a.t0,b.t1,a.t1,b.t0) && (a.ground || on(a.b0,b.b1,a.b1,b.b0));
};

/** The stretch [s0,s1] of a face that is wall from y0 up to y1 all along, about s or nearest to it; null where there is none. */
export function stretch(face,s,y0,y1) {
  const out=[];
  for (const q of face.spans) {
    if (!q.ground && Math.max(q.b0,q.b1)>y0+.02) continue;
    let {s0,s1}=q;
    // Under a slope only the part that is high enough.
    if (Math.max(q.t0,q.t1)<y1) continue;
    if (q.t0<y1) s0+=(s1-s0)*(y1-q.t0)/(q.t1-q.t0);else if (q.t1<y1) s1=s0+(s1-s0)*(q.t0-y1)/(q.t0-q.t1);
    const last=out.at(-1);
    if (last && Math.abs(last[1]-s0)<1e-3) last[1]=s1;else out.push([s0,s1]);
  }
  const off=([a,b])=>Math.max(a-s,0,s-b);
  return out.sort((a,b)=>off(a)-off(b))[0] ?? null;
}

/** Contiguous ground runs of a face, for laying out openings: {s0,s1,topAt(s),botAt(s)}. */
export function runs(face,wantGround=true) {
  const out=[];
  for (const p of face.spans) {
    if (p.ground!==wantGround) continue;
    const last=out.at(-1);
    if (last && Math.abs(last.s1-p.s0)<1e-3) {last.s1=p.s1;last.parts.push(p);}
    else out.push({s0:p.s0,s1:p.s1,parts:[p]});
  }
  for (const r of out) {
    const at=(s,a,b)=>{
      const p=r.parts.find(q=>s<=q.s1+1e-6) ?? r.parts.at(-1),k=(s-p.s0)/Math.max(1e-6,p.s1-p.s0);
      return p[a]===null?-Infinity:p[a]+(p[b]-p[a])*Math.max(0,Math.min(1,k));
    };
    r.topAt=s=>at(s,'t0','t1');
    r.botAt=s=>at(s,'b0','b1');
  }
  return out;
}
