import {driveImage,fitRows,rowRead} from './row-fit.js';
import {comesNear} from './stalls.js';

// Project back onto the sampled centreline, including any tangent tails.
function station(p,frame,cols) {
  let at,nearest=Infinity;
  for (const {t} of cols) {
    const {x,z,ux,uz}=frame(t),dx=p.x-x,dz=p.z-z,d=dx*dx+dz*dz;
    if (d<nearest) {nearest=d;at=t+dx*ux+dz*uz;}
  }
  return at;
}

// A planted nose can start a bay earlier on the inside of a double.
// At each end, look across the last outer bay and the one beyond it.
// A sustained obstruction in the approach and foliage in the band mark
// the break. Exclude the nose before measuring pitch on the shorter side.
export function innerStrip(cols,frame,outer) {
  const paired=outer.filter(r=>!r.angle && r.stalls.length>=6);
  if (!paired.length) return cols;
  for (const dir of [-1,1]) {
    const ends=paired.map(r=>dir<0?r.stalls[0]:r.stalls.at(-1));
    const t=dir*Math.max(...ends.map(p=>dir*station(p,frame,cols)));
    const band=cols.filter(c=>dir*(c.t-t)>=-1.35 && dir*(c.t-t)<4.05);
    if (band.length<12 || !band.some(c=>c.plant>.2)) continue;
    if (band.reduce((s,c)=>s+c.aisle,0)>.25*band.length) cols=cols.filter(c=>dir*(c.t-t)<-1.35);
  }
  return cols;
}

// On the outside of a bend, the painted pitch widens relative to the
// tangent. A single comb can insert a bay in the middle of a full row.
// Recheck the curved part alone, measuring standard width at the heads.
export function outerPitch(run,frame,cols,r,limits) {
  const {stalls}=run;
  if (run.angle || stalls.length<12 || stalls[0].pitch>=2.8) return;
  const a=station(stalls[0],frame,cols),b=station(stalls.at(-1),frame,cols);
  const lo=a<limits[0]*r-5?limits[0]*r:a-1.4,hi=b>limits[1]*r+5?limits[1]*r:b+1.4;
  if (hi-lo<Math.max(28,r*.2)) return;
  const part=cols.filter(c=>c.t>=lo && c.t<=hi);
  let best=null;
  for (let pitch=2.74*r/(r-2.7);pitch<=3;pitch+=.02) {
    const k=2*Math.PI/pitch;
    let x=0,z=0;
    for (const c of part) {
      const w=c.cells.reduce((s,p)=>p.green?s:s+p.v-1.55*p.paint-.18,0);
      x+=w*Math.cos(k*c.t);z+=w*Math.sin(k*c.t);
    }
    const score=Math.hypot(x,z)/(part.length*10);
    if (!best || score>best.score) best={pitch,phase:Math.atan2(z,x)/k,score,angle:0,shear:0,sin:1};
  }
  if (!best || best.score<Math.max(.04,run.score)) return;
  const found=fitRows(part,frame,{arc:true,model:best});
  if (found.length!==1) return;
  const revised=found[0].stalls;
  const at=p=>a+(p.k-stalls[0].k)*p.pitch;
  const before=stalls.filter(p=>at(p)<lo-1);
  const after=stalls.filter(p=>at(p)>hi+1);
  if (revised.length+before.length+after.length<stalls.length-3) return;
  // Never overlap the retained tangent. A single missing pitch can be
  // an island at the transition, a longer hole invalidates the refit.
  for (const [p,q] of [[before.at(-1),revised[0]],[after[0],revised.at(-1)]]) {
    if (!p) continue;
    const steps=2*Math.hypot(p.x-q.x,p.z-q.z)/(p.pitch+q.pitch);
    if (steps<1 || steps>2.1) return;
  }
  run.stalls=[...before,...revised,...after];
  run.stalls.forEach((p,i)=>p.k=i);
  run.score=best.score;
}

// A tree along a curb can hide the heads of several adjacent cars. Carry
// the established phase under it only as far as a visible body or divider.
// A clear approach is required at every step, including the hidden ones.
export function extendShade(run,frame,cols) {
  const {stalls,angle,score}=run;
  if (angle || stalls.length<6 || score<.045) return;
  for (const dir of [-1,1]) {
    const end=dir<0?stalls[0]:stalls.at(-1),extra=[];
    const t0=station(end,frame,cols);
    let last=0;
    for (let j=1;j<=6;j++) {
      const pitch=end.pitch,t=t0+dir*pitch*j;
      const band=cols.filter(c=>Math.abs(c.t-t)<pitch/2);
      if (band.length<7) break;
      const avg=k=>band.reduce((s,c)=>s+c[k],0)/band.length;
      const plant=avg('plant');
      if (avg('aisle')>.08 || plant>.94 || j===1 && plant<.3) break;
      const paint=band.filter(c=>c.cells.filter(p=>p.paint>.35).length>=2).length;
      const rear=band.flatMap(c=>c.cells.slice(0,4)).filter(p=>!p.green && p.v>.65);
      const support=avg('car')>.17 && rear.length>=5 || paint>0 && plant<.45 && j>2 ||
        plant>.55 && rear.filter(p=>p.L>180).length>=3;
      const {x,z,ux,uz,nx,nz}=frame(t);
      extra.push({...end,x,z,ux,uz,fx:nx,fz:nz,k:end.k+j*dir,shade:true,support});
      if (support) last=j;
      if (plant<.25 || j-last>=4 || last && !support && plant>.55) break;
    }
    if (last) {
      const extension=extra.slice(0,last);
      if (dir<0) stalls.unshift(...extension.reverse());else stalls.push(...extension);
    }
  }
}

function bankCandidate(row,part,side,road,x,z) {
  const {stalls,score}=row;
  if (row.angle || score<.055) return;
  const {ux,uz,fx,fz,pitch}=stalls[0];
  const u=p=>(p.x-x)*ux+(p.z-z)*uz;
  const start=u(stalls[0])-pitch/2,end=u(stalls.at(-1))+pitch/2;
  if (side*(start+end)/2<5) return;
  const band=part.filter(c=>c.t>=start && c.t<=end);
  const avg=k=>band.reduce((s,c)=>s+c[k],0)/band.length;
  const car=avg('car'),aisle=avg('aisle');
  if (car<.25 || aisle>.1) return;
  const quality=(score+.15*(car-aisle)-.12*avg('plant'))*Math.sqrt(stalls.length);
  // A leafy verge biases the fit toward the aisle. Allow a small
  // outward correction to keep the lane clear around the corner.
  const clearance=(road.width || 7.3)/2+2.7;
  let shift=0;
  while (shift<=1.5 && stalls.some(p=>comesNear(road.points,p.x+fx*shift,p.z+fz*shift,clearance))) shift+=.25;
  if (shift>1.5) return;
  for (const p of stalls) {p.x+=fx*shift;p.z+=fz*shift;}
  return {...row,quality,head:1};
}

// A planted bed across the entrance may contain a recess just two cars
// wide. Its short run alone cannot establish a heading. Borrow the bank
// opposite and require both cars, clear access and planting at both ends.
export function insetPair(row,cols,road,x,z) {
  if (row.angle || row.stalls.length!==2 || row.score<.065) return;
  const centres=row.stalls.map(p=>(p.x-x)*p.ux+(p.z-z)*p.uz);
  const band=(lo,hi)=>cols.filter(c=>c.t>=lo && c.t<=hi);
  const mean=(cols,key)=>cols.reduce((s,c)=>s+c[key],0)/cols.length;
  const [start,end]=centres;
  if (![band(start-3,start-1.6),band(end+1.6,end+3)].every(b=>b.length>=3 && mean(b,'plant')>.32)) return;
  for (const [i,p] of row.stalls.entries()) {
    const mid=centres[i],body=band(mid-1.2,mid+1.2);
    if (!p.support || body.length<7 || mean(body,'car')<.27 || mean(body,'plant')>.23 ||
        mean(body,'aisle')>.13 || comesNear(road.points,p.x,p.z,(road.width || 7.3)/2+2.7)) return;
  }
  return {...row,inset:true,quality:row.score+mean(band(start,end),'car')*.2};
}

// Where a radial drive turns across the ends of the arcs, its mapped
// centreline can cut the corner. Fit each straight bank independently,
// starting with the tangent of the approaching rows.
function banksAt(x,z,theta,length,imagery,base,road) {
  const rows=[];
  for (const side of [-1,1]) {
    let best=null;
    const lo=side<0?-length-8:-3,hi=side<0?3:length+8;
    for (const turn of [-4,0,4]) {
      const a=theta+turn*Math.PI/180,ux=Math.cos(a),uz=Math.sin(a),nx=uz,nz=-ux;
      for (let d=2;d<=11;d++) {
        const frame=t=>({x:x+ux*t+nx*d,z:z+uz*t+nz*d,ux,uz,nx,nz});
        const cols=rowRead(frame,lo,hi,imagery,base);
        // Also try beyond the junction, where a planted corner or a car
        // crossing the drive can obscure the regular spacing on the far side.
        for (const part of [cols,cols.filter(c=>side*c.t>=10)]) {
          for (const row of fitRows(part,frame,{arc:true,min:4})) {
            const candidate=bankCandidate(row,part,side,road,x,z);
            if (candidate && (!best || candidate.quality>best.quality)) best=candidate;
          }
        }
      }
    }
    if (!best) continue;
    rows.push(best);
    let pair;
    const {ux,uz,fx:nx,fz:nz}=best.stalls[0];
    for (let d=-13;d<=-6;d+=.5) {
      const frame=t=>({x:x+ux*t+nx*d,z:z+uz*t+nz*d,ux,uz,nx,nz});
      const cols=rowRead(frame,lo,hi,imagery,base);
      for (const row of fitRows(cols,frame,{arc:true,min:2})) {
        const q=insetPair(row,cols,road,x,z);
        if (q && (!pair || q.quality>pair.quality)) pair=q;
      }
    }
    if (pair) rows.push(pair);
  }
  return rows;
}

const cache=new WeakMap();
export function turnBanks(f,roads,imagery) {
  if (!cache.has(f)) cache.set(f,new Map());
  const memo=cache.get(f),rows=[];
  for (const road of roads) {
    if (road.cls!=='service' || road.bridge || road.tunnel || road.service || !road.box) continue;
    if (road.box[2]-road.box[0]>=420 || road.box[3]-road.box[1]>=420) continue;
    const P=road.points;
    for (let i=1;i<P.length-1;i++) {
      const [x,z]=P[i];
      for (const sign of [-1,1]) {
        const [ax,az]=P[i-sign],[bx,bz]=P[i+sign];
        const length=Math.hypot(bx-x,bz-z),l=Math.hypot(ax-x,az-z);
        if (l<25 || length<14 || length>36) continue;
        const nx=(x-ax)/l,nz=(z-az)/l;
        if (Math.abs(nx*(bx-x)+nz*(bz-z))>.35*length) continue;
        let sx=0,sz=0,n=0;
        for (const row of f.rows) {
          if (row.angle || row.stalls.length<6) continue;
          for (const p of [row.stalls[0],row.stalls.at(-1)]) {
            const dx=x-p.x,dz=z-p.z,t=dx*nx+dz*nz;
            if (t<0 || t>l || Math.abs(dx*nz-dz*nx)>14 || Math.abs(nx*p.ux+nz*p.uz)>.3) continue;
            const dir=Math.sign(nx*p.uz-nz*p.ux);
            sx+=p.ux*dir;sz+=p.uz*dir;n++;
            break;
          }
        }
        if (n<3) continue;
        const photo=driveImage(road.box,imagery);
        if (!photo) continue;
        const key=[photo.signature,road.width,P.join(';'),i,sign].join('|');
        if (!memo.has(key)) memo.set(key,banksAt(x,z,Math.atan2(sz,sx),length,photo,f.base,road));
        rows.push(...memo.get(key));
      }
    }
  }
  return rows;
}
