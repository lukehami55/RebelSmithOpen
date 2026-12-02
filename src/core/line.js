// Polyline helpers. Points are [x,z]. Right of travel is (-dz, dx).
export const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
export function lengthOf(points) {
  let sum=0;
  for (let i=1;i<points.length;i++) sum+=dist(points[i-1],points[i]);
  return sum;
}

/** Position and unit direction at a distance along the line. */
export function pointAt(points,distance) {
  let left=distance;
  for (let i=1;i<points.length;i++) {
    const [ax,az]=points[i-1],[bx,bz]=points[i],l=Math.hypot(bx-ax,bz-az);
    if (l<1e-6) continue;
    if (left<=l || i===points.length-1) {
      const t=left/l;
      return {x:ax+(bx-ax)*t,z:az+(bz-az)*t,dx:(bx-ax)/l,dz:(bz-az)/l};
    }
    left-=l;
  }
  const [x,z]=points[0];
  return {x,z,dx:1,dz:0};
}

/** Sub-line between two distances. */
export function slice(points,from,to) {
  const out=[],total=lengthOf(points),a=Math.max(0,from),b=Math.min(total,to);
  if (b-a<.05) return out;
  const start=pointAt(points,a),end=pointAt(points,b);
  out.push([start.x,start.z]);
  let run=0;
  for (let i=1;i<points.length;i++) {
    run+=dist(points[i-1],points[i]);
    if (run>a+.02 && run<b-.02) out.push(points[i]);
  }
  out.push([end.x,end.z]);
  return out;
}

/** Evenly spaced samples including both ends: {x,z,dx,dz,s}. Directions are smoothed at bends. */
export function samples(points,spacing) {
  const total=lengthOf(points),n=Math.max(1,Math.round(total/spacing)),out=[];
  for (let i=0;i<=n;i++) {
    const s=total*i/n,p=pointAt(points,s);
    out.push({...p,s});
  }
  for (let i=1;i<out.length-1;i++) {
    const dx=out[i+1].x-out[i-1].x,dz=out[i+1].z-out[i-1].z,l=Math.hypot(dx,dz) || 1;
    out[i].dx=dx/l;out[i].dz=dz/l;
  }
  return out;
}

/** Parallel line at a signed lateral offset (positive = right of travel), mitred. */
export function offsetLine(points,offset) {
  const out=[];
  for (let i=0;i<points.length;i++) {
    const a=points[Math.max(0,i-1)],b=points[i],c=points[Math.min(points.length-1,i+1)];
    let n1=null,n2=null;
    const l1=dist(a,b),l2=dist(b,c);
    if (l1>1e-6) n1=[-(b[1]-a[1])/l1,(b[0]-a[0])/l1];
    if (l2>1e-6) n2=[-(c[1]-b[1])/l2,(c[0]-b[0])/l2];
    n1??=n2;n2??=n1;
    if (!n1) continue;
    let mx=n1[0]+n2[0],mz=n1[1]+n2[1];
    const m=Math.hypot(mx,mz);
    if (m<1e-6) {mx=n1[0];mz=n1[1];} else {mx/=m;mz/=m;}
    const k=Math.min(2.2,1/Math.max(.35,mx*n1[0]+mz*n1[1]));
    out.push([b[0]+mx*offset*k,b[1]+mz*offset*k]);
  }
  return out;
}

/** Drop vertices that barely bend the line. Local, so clipped copies agree. */
export function tidy(points,tolerance,keep=()=>false) {
  let line=points;
  for (let pass=0;pass<3;pass++) {
    const out=[line[0]];
    let dropped=false;
    for (let i=1;i<line.length-1;i++) {
      const a=out.at(-1),b=line[i],c=line[i+1],l=dist(a,c);
      const off=l<1e-6?dist(a,b):Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))/l;
      if (!dropped && !keep(b) && off<tolerance && l<90) {dropped=true;continue;}
      dropped=false;
      out.push(b);
    }
    out.push(line.at(-1));
    if (out.length===line.length) break;
    line=out;
  }
  return line;
}

/** Replace sharp vertices with tangent arcs. */
export function roundCorners(points,radius,step=2.2) {
  if (points.length<3) return points.slice();
  const out=[points[0]];
  for (let i=1;i<points.length-1;i++) {
    const a=points[i-1],b=points[i],c=points[i+1],l1=dist(a,b),l2=dist(b,c);
    if (l1<.05 || l2<.05) continue;
    const ux=(a[0]-b[0])/l1,uz=(a[1]-b[1])/l1,vx=(c[0]-b[0])/l2,vz=(c[1]-b[1])/l2;
    const cos=Math.max(-1,Math.min(1,-(ux*vx+uz*vz))),turn=Math.acos(cos);
    if (turn<.02 || turn>2.7) {out.push(b);continue;}
    const tangent=Math.min(l1*.48,l2*.48,radius*Math.tan(turn/2));
    const r=tangent/Math.tan(turn/2),n=Math.max(1,Math.ceil(r*turn/step));
    const p=[b[0]+ux*tangent,b[1]+uz*tangent],q=[b[0]+vx*tangent,b[1]+vz*tangent];
    if (n<2) {out.push(p,q);continue;}
    // Quadratic Bezier is within centimetres of the arc at these angles.
    for (let k=0;k<=n;k++) {
      const t=k/n,s=1-t;
      out.push([p[0]*s*s+2*b[0]*s*t+q[0]*t*t,p[1]*s*s+2*b[1]*s*t+q[1]*t*t]);
    }
  }
  out.push(points.at(-1));
  return out.filter((p,i)=>!i || dist(p,out[i-1])>.03);
}

/** Nearest point on a line: {distance, s, x, z, dx, dz, side}. */
export function project(points,x,z) {
  let best=null,run=0;
  for (let i=1;i<points.length;i++) {
    const [ax,az]=points[i-1],[bx,bz]=points[i],dx=bx-ax,dz=bz-az,l=Math.hypot(dx,dz);
    if (l<1e-6) continue;
    const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(l*l))),px=ax+dx*t,pz=az+dz*t,d=Math.hypot(x-px,z-pz);
    if (!best || d<best.distance) best={distance:d,s:run+t*l,x:px,z:pz,dx:dx/l,dz:dz/l,side:Math.sign((x-px)*-dz+(z-pz)*dx) || 1};
    run+=l;
  }
  return best;
}
