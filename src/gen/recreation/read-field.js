// Read: grass and turf fields. Where the painted rectangle lies inside the mapped polygon,
// whether the carpet is synthetic, and how a running track wraps it.
import {areaOf,insideRing,makeFrame,rectFrame} from './geometry.js';
import {patch} from './evidence.js';
import {sportsOf} from './read-courts.js';

const FIELD={american_football:'football',football:'football',soccer:'soccer',lacrosse:'lacrosse',field_hockey:'soccer',rugby:'soccer',rugby_union:'soccer',ultimate:'lacrosse',cricket:null};

/** Painted rectangle: {u0,v0,u1,v1,strength} in frame coordinates, or null. */
export function paintedRectangle(tile,f) {
  const step=.5,pu=f.hu+4,pv=f.hv+4,p=patch(tile,f,pu,pv,step);
  if (!p) return null;
  const {cols,rows,lum}=p,o=2,clamp=x=>x!==x?0:Math.max(-12,Math.min(12,x));
  // Prefix sums of line response: along u (columns run) for each row, along v for each column.
  const ru=new Float32Array((cols+1)*rows),rv=new Float32Array(cols*(rows+1));
  for (let j=o;j<rows-o;j++) for (let i=0;i<cols;i++) ru[j*(cols+1)+i+1]=ru[j*(cols+1)+i]+clamp(lum[j*cols+i]-(lum[(j-o)*cols+i]+lum[(j+o)*cols+i])/2);
  for (let i=o;i<cols-o;i++) for (let j=0;j<rows;j++) rv[(j+1)*cols+i]=rv[j*cols+i]+clamp(lum[j*cols+i]-(lum[j*cols+i-o]+lum[j*cols+i+o])/2);
  const alongU=(j,a,b)=>b>a?(ru[j*(cols+1)+b]-ru[j*(cols+1)+a])/(b-a):0,alongV=(i,a,b)=>b>a?(rv[b*cols+i]-rv[a*cols+i])/(b-a):0;
  const peaks=(n,f)=>{
    const v=Array.from({length:n},(_,k)=>k<o || k>=n-o?0:f(k)),out=[];
    for (let k=1;k<n-1;k++) if (v[k]>.6 && v[k]>=v[k-1] && v[k]>v[k+1]) out.push([k,v[k]]);
    return out.sort((a,b)=>b[1]-a[1]).slice(0,9).map(q=>q[0]);
  };
  // Lines may cover only part of the polygon: look at thirds as well as the middle.
  const bands=(n)=>[[.15,.85],[.05,.45],[.55,.95],[.3,.7]].map(([a,b])=>[Math.floor(n*a),Math.floor(n*b)]);
  const gather=(n,other,fn)=>[...new Set(bands(other).flatMap(([a,b])=>peaks(n,k=>fn(k,a,b))))];
  const js=gather(rows,cols,alongU),is=gather(cols,rows,alongV);
  let best=null;
  for (const j0 of js) for (const j1 of js) {
    if ((j1-j0)*step<Math.max(22,f.hv*.75)) continue;
    for (const i0 of is) for (const i1 of is) {
      const L=(i1-i0)*step,W=(j1-j0)*step;
      if (L<Math.max(36,f.hu*.75) || L<W*1.12 || L>W*2.3) continue;
      const sides=[alongU(j0,i0,i1),alongU(j1,i0,i1),alongV(i0,j0,j1),alongV(i1,j0,j1)];
      const mid=alongV((i0+i1)>>1,j0,j1),weak=Math.min(...sides),mean=sides.reduce((a,b)=>a+b)/4;
      if (weak<1.4) continue;
      // Past a point a stronger line is no better evidence: the outer rectangle must win over penalty boxes.
      const score=Math.min(mean,5)*.6+Math.min(weak,3.5)*.9+Math.max(0,Math.min(3,mid))*.5+Math.sqrt(L*W/(f.hu*f.hv*4))*4.5;
      if (!best || score>best.strength) best={u0:p.u(i0),u1:p.u(i1),v0:p.v(j0),v1:p.v(j1),strength:score};
    }
  }
  return best && best.strength>5.5?best:null;
}

const LIMITS={soccer:[[45,120],[28,80],2],football:[[109.73,109.73],[48.77,48.77],0],lacrosse:[[80,110],[46,60],2]};

/** -> {id,sport,frame (u along play),turf,seen} */
export function readField(tile,pitch) {
  const tags=sportsOf(pitch.sport),named=tags.map(t=>FIELD[t]).find(Boolean);
  let f=rectFrame(pitch.outer);
  const sport=named ?? null;
  if (!sport || f.hu<17 || f.hv<11) return null;
  const seen=sport==='football'?null:paintedRectangle(tile,f);
  let frame;
  if (seen) frame=f.shift((seen.u0+seen.u1)/2,(seen.v0+seen.v1)/2,(seen.u1-seen.u0)/2,(seen.v1-seen.v0)/2);
  else if (sport==='football') {
    const k=Math.min(1,(f.hu*2+3)/109.73,(f.hv*2+3)/48.77);
    frame=f.shift(0,0,54.865*k,24.385*k);
  } else {
    const [[,l],[,w],m]=LIMITS[sport];
    frame=f.shift(0,0,Math.min(l/2,f.hu-m),Math.min(w/2,f.hv-m));
  }
  // Synthetic carpet stays green but reflects little infrared.
  const area=tile.imagery && patch(tile,frame,frame.hu*.8,frame.hv*.8,1.5),look=area?.tone(()=>true);
  let spread=99;
  if (area) {let s=0;for (let k=0;k<area.n;k++) s+=Math.abs(area.rgb[k*3]-area.rgb[k*3+1]-(look.rgb[0]-look.rgb[1]));spread=s/area.n;}
  const turf=/artificial|turf|tartan/.test(pitch.surface ?? '') || Boolean(look && look.ndvi<0 && spread<6.5 && look.rgb[1]-look.rgb[0]>14);
  return {id:String(pitch.id),sport,frame,turf,probe:look && [look.ndvi,spread,look.rgb.map(Math.round)],dark:Boolean(look && look.l<92),seen:Boolean(seen),outer:pitch.outer};
}

/** Stadium track: {x,z,ux,uz,straight (half), inner, outer radii, lanes, tone} */
export function readTrack(tile,pitch,fields) {
  const f=rectFrame(pitch.outer);
  if (f.hu<30 || f.hv<18) return null;
  let frame=f,inside=fields.find(q=>insideRing(q.frame.x,q.frame.z,pitch.outer));
  const hole=pitch.holes?.length?pitch.holes.reduce((a,b)=>areaOf({outer:a,holes:[]})>areaOf({outer:b,holes:[]})?a:b):null;
  if (inside && Math.abs(inside.frame.ux*f.ux+inside.frame.uz*f.uz)>.9) frame=makeFrame(f.x,f.z,inside.frame.ux,inside.frame.uz,f.hu,f.hv);
  else inside=null;
  let outer,inner,straight,x=frame.x,z=frame.z;
  if (hole) {
    const h=rectFrame(hole);
    inner=h.hv;straight=Math.max(0,h.hu-h.hv);outer=Math.min(f.hv,inner+12.2);
    x=h.x;z=h.z;
    frame=makeFrame(x,z,h.ux,h.uz,h.hu,h.hv);
  } else {
    // Radii are narrow in practice; a chute or an attached area can stretch the polygon, so trust the field within.
    const spread=extentAcross(pitch.outer,inside?inside.frame:frame);
    outer=Math.min(spread.hv,48);
    if (inside) {x=inside.frame.x;z=inside.frame.z;outer=Math.min(outer,48);frame=inside.frame;}
    inner=outer-(outer>40?9.76:7.32);
    straight=Math.min(Math.max(20,(400-2*Math.PI*(inner+.3))/4),Math.max(20,f.hu-outer));
    if (inside && outer<38) {outer=46.3;inner=36.5;straight=42.2;}
  }
  // A 400 m oval is so standard that anything close to one is one.
  if (Math.abs(inner-36.5)<3.2 && Math.abs(straight-42.2)<7) {inner=36.5;straight=42.2;outer=inner+Math.round((outer-inner)/1.22)*1.22;}
  const lanes=Math.max(4,Math.min(9,Math.round((outer-inner)/1.22)));
  outer=inner+lanes*1.22;
  const g=makeFrame(x,z,frame.ux,frame.uz),look=tile.imagery && patch(tile,g,straight+outer,outer,1)?.tone((u,v)=>{
    const r=Math.hypot(Math.max(0,Math.abs(u)-straight),v);
    return r>inner+1 && r<outer-1;
  });
  return {id:String(pitch.id),x,z,ux:frame.ux,uz:frame.uz,straight,inner,outer,lanes,tone:look,surface:pitch.surface ?? ''};
}
function extentAcross(ring,f) {
  const v=ring.map(([x,z])=>f.local(x,z)[1]).sort((a,b)=>a-b);
  return {hv:Math.min(Math.abs(v[0]),Math.abs(v.at(-1)))};
}
