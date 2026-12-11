// Aisles can be missing inside a group, or absent altogether on a small
// apron. Look for a family of stripes, not individual lines. A sloping
// divider advances by tan(angle) metres along the row per metre across it.
import {rowRead,fitRows} from './row-fit.js';
const DEG=Math.PI/180;
function spectrum(image,theta,u0,u1,v0,v1) {
  const c=Math.cos(theta),s=Math.sin(theta),w=Math.floor((u1-u0)*2),n=Math.floor((v1-v0)*2);
  const pixels=new Float32Array(w*n),sample=[],rgb=[0,0,0];
  for (let j=0;j<n;j++) {
    const v=v0+j*.5;
    for (let i=0;i<w;i++) {
      const u=u0+i*.5,x=c*u-s*v,z=s*u+c*v;
      if (!image.color(x,z,rgb)) continue;
      const L=(rgb[0]+rgb[1]+rgb[2])/3;
      pixels[j*w+i]=L;
      if (i%4===0 && j%4===0) sample.push(L);
    }
  }
  sample.sort((a,b)=>a-b);
  const base=sample[sample.length>>1];
  const field=new Float32Array(w*n);
  for (let j=0;j<n;j++) for (let i=2;i<w-2;i++) {
    const k=j*w+i,p=pixels[k],a=pixels[k-2],b=pixels[k+2];
    if (!p || !a || !b) continue;
    const ridge=p-(a+b)/2;
    field[k]=Math.abs(p-base)>26?-Math.min(20,Math.abs(p-base)-19):Math.max(-6,Math.min(20,ridge));
  }
  const R=new Float64Array(n),I=new Float64Array(n),bands=new Map();
  for (let pitch=2.52;pitch<4.4;pitch+=.03) {
    const k=2*Math.PI/pitch,dx=Math.cos(k*.5),dy=Math.sin(k*.5);
    for (let j=0;j<n;j++) {
      let r=0,h=0,x=1,y=0;
      for (let i=j*w;i<(j+1)*w;i++) {
        r+=x*field[i];h+=y*field[i];
        const t=x*dx-y*dy;y=x*dy+y*dx;x=t;
      }
      R[j]=r;I[j]=h;
    }
    for (const angle of [0,20,-20,30,-30,40,-40,45,-45]) {
      const width=Math.cos(angle*DEG)*pitch;
      if (width<2.48 || width>3.1) continue;
      if (!bands.has(angle)) bands.set(angle,Array(n));
      const best=bands.get(angle);
      const shear=Math.tan(angle*DEG),a=-k*.5*shear,ca=Math.cos(a),sa=Math.sin(a);
      let r=0,h=0;
      const re=new Float64Array(n),im=new Float64Array(n);
      let x=1,y=0;
      for (let j=0;j<n;j++) {
        r+=re[j]=R[j]*x-I[j]*y;h+=im[j]=R[j]*y+I[j]*x;
        const t=x*ca-y*sa;y=x*sa+y*ca;x=t;
        if (j<8) continue;
        if (j>=9) {r-=re[j-9];h-=im[j-9];}
        const score=Math.hypot(r,h)/(9*w)/(1+Math.abs(width-2.75)*.65);
        if (!(score>best[j-4]?.score) && best[j-4]) continue;
        best[j-4]={v:v0+(j-4)*.5,angle,pitch,score,phase:u0+Math.atan2(h,r)/k+(j-4)*.5*shear};
      }
    }
  }
  return {base,bands};
}

// Require repeated, similarly pitched banks. A solitary slant can also
// come from a zebra crossing, the edge of a roof, or a row of shrubs.
export function angledBanks(image,theta,u0,u1,v0,v1) {
  if (!image || u1-u0<28 || u1-u0>160 || v1-v0<20 || v1-v0>95) return [];
  const inset=Math.min(10,(u1-u0)*.1),c=Math.cos(theta),s=Math.sin(theta);
  const {base,bands}=spectrum(image,theta,u0+inset,u1-inset,v0,v1);
  if (base<60 || base>215) return [];
  let series=[],best=0;
  for (const a of [0,20,30,40,45]) {
    const profile=bands.get(a).map((p,i)=>p.score>bands.get(-a)[i].score?p:bands.get(-a)[i]);
    const peaks=profile.filter((p,i)=>p.score>=1 &&
      profile.slice(Math.max(0,i-3),i+4).every(q=>q.score<=p.score));
    for (const p of peaks) {
      const group=[];
      for (const q of peaks) {
        if (Math.abs(p.pitch-q.pitch)>.27) continue;
        const last=group.at(-1);
        if (!last || q.v-last.v>=4) group.push(q);
        else if (q.score>last.score) group[group.length-1]=q;
      }
      const score=group.reduce((s,q)=>s+q.score-.7,0);
      if (group.length>=3 && score>best) {best=score;series=group;}
    }
  }
  if (!series.length || !series[0].angle) return [];
  // A wide interval can hide the second half of a double. Test only
  // the same hand and pitch at the expected separation from its mate.
  for (let i=1;i<series.length;i++) {
    const a=series[i-1],b=series[i],gap=b.v-a.v;
    if (gap<15 || gap>21) continue;
    let mate=null,weight=.9;
    for (const p of [a,b]) {
      const pos=p.v+(p===a?1:-1)*6.1*Math.cos(p.angle*DEG);
      for (const q of bands.get(p.angle)) if (q && Math.abs(q.v-pos)<1.2 && Math.abs(q.pitch-p.pitch)<.16) {
        const w=q.score-.18*Math.abs(q.v-pos)-Math.abs(q.pitch-p.pitch);
        if (w>weight) {weight=w;mate=q;}
      }
    }
    if (mate) series.splice(i++,0,mate);
  }
  const rows=[],nd=[];
  for (let v=v0;v<v1;v+=2) for (let u=u0;u<u1;u+=2) {
    const n=image.ndvi(c*u-s*v,s*u+c*v);
    if (n!=null) nd.push(n);
  }
  nd.sort((a,b)=>a-b);
  if (!nd.length) return [];
  for (const [i,p] of series.entries()) {
    const left=p.v-(series[i-1]?.v ?? -Infinity),right=(series[i+1]?.v ?? Infinity)-p.v;
    if (Math.min(left,right)>14 || Math.max(left,right)<8) continue;
    const head=left<8?-1:right<8?1:left<right?1:-1;
    const depth=6.1*Math.cos(p.angle*DEG);
    let delta=left<8?(depth-left)/2:right<8?(right-depth)/2:0;
    if (Math.abs(p.angle)<30) {
      const offset=paintedHead(image,base,c,s,u0,u1,p.v+delta,head,depth);
      delta+=offset;
    }
    const v=p.v+delta;
    const frame=t=>({x:c*t-s*v,z:s*t+c*v,ux:c,uz:s,nx:-s*head,nz:c*head});
    const angle=p.angle*head,pitch=p.pitch;
    const model={angle,pitch,shear:Math.tan(angle*DEG),sin:Math.cos(angle*DEG),phase:(p.phase+delta*Math.tan(p.angle*DEG)+pitch/2)%pitch,score:p.score/20};
    const pavement=nd[nd.length>>1],cols=rowRead(frame,u0+1,u1-1,image,{L:base,ndvi:pavement});
    // A grass strip between kerbs is as dark as a car, but is greener
    // than the surrounding concrete even when dry.
    for (const col of cols) {
      const {x,z,nx,nz}=frame(col.t);
      for (const cell of col.cells) if (!cell.green && cell.L<base-22 &&
          image.ndvi(x+nx*cell.q,z+nz*cell.q)>Math.max(.07,pavement+.05)) {
        cell.green=true;col.plant+=.1;col.car-=cell.v*.1;cell.v=0;
      }
    }
    for (const row of fitRows(cols,frame,{model})) rows.push({...row,head});
  }
  return rows.length>=3?rows:[];
}

// A narrow raised strip can separate the heads of the two halves.
// Look for a continuous longitudinal stripe on this side of the strip.
function paintedHead(image,base,c,s,u0,u1,v,head,depth) {
  const rgb=[0,0,0],profile=[];
  for (let i=-7;i<=5;i++) {
    const off=i*.25,r=v+head*(depth/2+off);
    let score=0;
    for (let u=u0+4;u<=u1-4;u+=.5) {
      const lum=q=>{
        const p=image.color(c*u-s*q,s*u+c*q,rgb);
        return p?(p[0]+p[1]+p[2])/3:NaN;
      };
      const m=lum(r),a=lum(r-.7),b=lum(r+.7);
      if (Math.max(Math.abs(m-base),Math.abs(a-base),Math.abs(b-base))<30)
        score+=Math.max(-12,Math.min(16,m-(a+b)/2));
    }
    profile.push({off,score:score/(2*(u1-u0-8))});
  }
  const best=Math.max(...profile.map(p=>p.score));
  const line=profile.find((p,i)=>p.score>Math.max(2.2,best*.5) && p.score>=(profile[i-1]?.score ?? 0) && p.score>=(profile[i+1]?.score ?? 0));
  return line?head*line.off:0;
}
