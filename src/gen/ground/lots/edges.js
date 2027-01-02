// Rows along a service drive. Both kerbs are independent of the main lot grid.
// A single at a wall and a back-to-back pair in an open lot have different
// offsets from the aisle. Score a small set of cross sections before fitting
// pitch and phase. A bend ends the tangent and starts a new search.
import {straightRuns} from './grid.js';
import {driveImage,fitRows,rowRead} from './row-fit.js';

const memo=new Map();
const median=a=>a.sort((a,b)=>a-b)[a.length>>1];

// A pair of accessible spaces shares a narrow striped aisle. Require
// two repeats, four compact symbols and all five internal dividers.
// A row of cars or the kerb line alone is insufficient evidence.
export function accessibleBank([[x,z],[a,b],[c,d]],image) {
  const length=Math.hypot(a-x,b-z),turn=Math.hypot(c-a,d-b);
  if (length<7 || length>23 || turn<7) return;
  const ux=(a-x)/length,uz=(b-z)/length;
  if (Math.abs(ux*(c-a)+uz*(d-b))>.18*turn) return;
  const sign=Math.sign(uz*(c-a)-ux*(d-b)),fx=-uz*sign,fz=ux*sign;
  const rgb=[],at=(s,u)=>[x+s*ux+u*fx,z+s*uz+u*fz];
  const light=(s,u)=>{
    const v=image.color(...at(s,u),rgb);
    return v?(v[0]+2*v[1]+v[2])/4:NaN;
  };
  let best;
  for (let u=4.5;u<=6.5;u+=.5) {
    const peaks=[];
    for (let s=-4;s<=length+5;s+=.25) {
      const v=light(s,u);
      if (!(v>150 && v-light(s,u+1.5)>22 && v-light(s,u-1.5)>20)) continue;
      const score=v-Math.max(light(s-1.15,u),light(s+1.15,u));
      if (!(score>18)) continue;
      if (peaks.length && s-peaks.at(-1).s<1.5) {
        if (score>peaks.at(-1).score) peaks.pop();else continue;
      }
      peaks.push({s,score});
    }
    for (let i=3;i<peaks.length;i++) {
      const [l,m,n,r]=peaks.slice(i-3,i+1).map(p=>p.s);
      const pitch=n-m,space=(r-l-3*pitch)/2;
      if (pitch<2.8 || pitch>3.75 || space<1.15 || space>2.3 || Math.abs((m-l)-(r-n))>.6) continue;
      const mid=(m+n)/2;
      let min=Infinity;
      for (const edge of [-pitch-space,-pitch,0,pitch,pitch+space]) {
        // Symbol centroids can drift by one survey pixel. Move the
        // whole probe together, keeping the resulting layout regular.
        let strongest=-Infinity;
        for (const shift of [-.3,0,.3]) {
          let contrast=0;
          for (let j=1;j<=8;j++) {
            const s=mid+edge+shift,q=u+.5*j;
            contrast+=light(s,q)-(light(s-.65,q)+light(s+.65,q))/2;
          }
          strongest=Math.max(strongest,contrast/8);
        }
        min=Math.min(min,strongest);
      }
      if (min>3 && (!best || min>best.min)) best={min,pitch,space,mid,u};
    }
  }
  if (!best) return;
  const {pitch,space,mid,u}=best,stalls=[];
  let s=mid-2*pitch-space;
  for (const kind of ['accessible','hatch','accessible','accessible','hatch','accessible']) {
    const w=kind==='hatch'?space:pitch,[x,z]=at(s+w/2,u+1.6);
    stalls.push({x,z,ux,uz,fx,fz,pitch:w,depth:5.6,k:stalls.length,kind,symbolOffset:-1.6,support:true,score:1});
    s+=w;
  }
  return {stalls,score:1,pairedAccess:true};
}

export function edgeRows(roads,padded,about,photo) {
  const out=[];
  if (!photo?.blocks) return out;
  for (const r of roads ?? []) {
    if (r.bridge || r.tunnel || r.cls!=='service' || r.service || !r.box) continue;
    const [w,n,e,s]=r.box;
    if (w>padded[2]+16 || e<padded[0]-16 || n>padded[3]+16 || s<padded[1]-16 || e-w>420 || s-n>420) continue;
    const imagery=driveImage(r.box,photo);
    if (!imagery) continue;
    const {key,inLot}=about(r.box,40),id=[r.id,imagery.signature,key,r.points.join(';')].join('|');
    if (!memo.has(id)) {
      memo.set(id,alongDrive(r,inLot,imagery));
      if (memo.size>256) memo.delete(memo.keys().next().value);
    }
    out.push(...memo.get(id));
  }
  return out;
}

function alongDrive(r,inLot,imagery) {
  const out=[];
  // The outside of a terminal elbow can carry a bank longer than
  // the short mapped arm. Either end may be the end of the drive.
  if (r.points.length>=3) for (const points of [r.points.slice(0,3),r.points.slice(-3).reverse()]) {
    const bank=accessibleBank(points,imagery);
    if (bank && !bank.stalls.some(p=>inLot(p.x,p.z))) {
      out.push({key:'access:'+r.id+':'+points[0].join(','),rows:[bank]});
    }
  }
  for (const [i,run] of straightRuns(r.points,12,1).entries()) {
    const {ax,az,bx,bz,l}=run;
    const ux=(bx-ax)/l,uz=(bz-az)/l;
    const L=[],nd=[],rgb=[0,0,0];
    for (let t=1;t<l;t+=1.5) {
      const x=ax+ux*t,z=az+uz*t,c=imagery.color(x,z,rgb),v=imagery.ndvi(x,z);
      if (c && v!=null) {L.push((c[0]+c[1]+c[2])/3);nd.push(v);}
    }
    if (L.length<l*.56) continue;
    const base={L:median(L),ndvi:median(nd)};
    if (base.L<60 || base.L>205 || base.ndvi>.15) continue;
    for (const side of [-1,1]) {
      const nx=-uz*side,nz=ux*side;
      if ([.2,.5,.8].every(f=>inLot(ax+ux*l*f+nx*6,az+uz*l*f+nz*6))) continue;
      const key=`e:${r.id ?? r.points[0].join(',')}:${i}:${side}`;
      const profile=[];
      // Average contrast by distance from the drive. A kerb or a wall alone
      // makes a narrow peak. A parking band is at least four metres deep.
      for (let j=0;j<=24;j++) {
        let sum=0;
        for (let t=.5;t<l;t+=1) {
          const x=ax+ux*t+nx*j*.5,z=az+uz*t+nz*j*.5,c=imagery.color(x,z,rgb);
          if (!c || imagery.ndvi(x,z)>base.ndvi+.17) continue;
          const diff=Math.abs((c[0]+c[1]+c[2])/3-base.L);
          sum+=Math.min(1,Math.max(0,(diff-9)/28));
        }
        profile.push(sum/l);
      }
      let best=0,d=0;
      for (let j=10;j<=18;j++) {
        const avg=(a,b)=>profile.slice(j+a,j+b).reduce((a,b)=>a+b,0)/(b-a);
        const score=avg(-4,5)-.7*avg(-10,-5)-.25*avg(5,8)-.009*Math.abs(j-13);
        if (score>best) {best=score;d=j*.5;}
      }
      if (l>=18 && profile[7]>.065 && profile[7]>profile[13]) {
        const curb=parallel(run,side,imagery,base);
        if (curb) out.push({key,rows:[curb]});
      }
      if (best<.038) continue;
      // A uniform double can peak on the common head stripe. In that
      // case the first bay centre is half a depth nearer the drive.
      if (d>=8 && profile[12]>.11 && profile[22]>.11) d=6.5;
      const rows=[];
      for (const [head,offset] of [[1,0],[-1,5.4],[1,18.3],[-1,23.7]]) {
        if (offset>12 && (!rows.some(r=>r.head<0) || l>55)) break;
        if (head<0 && (!rows.length || l<18)) continue;
        const distance=d+offset;
        const frame=t=>({x:ax+ux*t+nx*distance,z:az+uz*t+nz*distance,ux,uz,nx:nx*head,nz:nz*head});
        const cols=rowRead(frame,-4,l+4,imagery,base);
        for (const row of fitRows(cols,frame)) {
          if (offset>12 && (row.score<.042 || row.stalls.length>l/2.5)) continue;
          if (row.stalls.length<4 && row.score<.065 || row.angle && row.score<.055 || head<0 && row.score<.044) continue;
          if (!offset) shadeExtension(row,frame,imagery,base,l);
          rows.push({...row,head});
        }
      }
      if (rows.length) out.push({key,rows});
    }
  }
  return out;
}

// A wall facing a service lane is another possible datum. The head of the
// bay needs room for the kerb and the foot needs an open manoeuvring lane.
// Only a repeated car/stripe signal can admit this family, never wall shade.
export function wallRows(buildings,roads,padded,inLot,imagery) {
  if (!imagery?.blocks) return [];
  const out=[],rgb=[0,0,0],drives=[];
  for (const r of roads ?? []) if (r.cls==='service' && !r.bridge && !r.tunnel && !r.service)
    drives.push(...straightRuns(r.points,12,1));
  for (const b of buildings) {
    if (!b.box || !b.outer || (b.box[2]-b.box[0])*(b.box[3]-b.box[1])<500) continue;
    for (let i=0;i<b.outer.length;i++) {
      const [x,z]=b.outer[i],[a,c]=b.outer[(i+1)%b.outer.length],l=Math.hypot(a-x,c-z);
      if (l<12 || l>200 || Math.min(x,a)>padded[2]+10 || Math.max(x,a)<padded[0]-10 ||
          Math.min(z,c)>padded[3]+10 || Math.max(z,c)<padded[1]-10) continue;
      const ux=(a-x)/l,uz=(c-z)/l;
      for (const r of drives) {
        if (Math.abs((r.bx-r.ax)*ux+(r.bz-r.az)*uz)<r.l*.976) continue;
        const u=(r.ax-x)*ux+(r.az-z)*uz,v=(r.bx-x)*ux+(r.bz-z)*uz;
        const start=Math.max(0,Math.min(u,v)-4),end=Math.min(l,Math.max(u,v)+4);
        if (end-start<10) continue;
        const gap=(-(r.ax+r.bx-2*x)*uz+(r.az+r.bz-2*z)*ux)/2;
        if (Math.abs(gap)<8 || Math.abs(gap)>14) continue;
        const nx=-uz*Math.sign(gap),nz=ux*Math.sign(gap);
        const dist=Math.max(3.5,Math.min(4.25,Math.abs(gap)-6.2));
        const frame=t=>({x:x+ux*t+nx*dist,z:z+uz*t+nz*dist,ux,uz,nx:-nx,nz:-nz});
        const L=[],N=[];
        for (let t=start;t<end;t++) {
          const px=x+ux*t+nx*(dist+5),pz=z+uz*t+nz*(dist+5);
          const col=imagery.color(px,pz,rgb),n=imagery.ndvi(px,pz);
          if (col && n!=null) {L.push((col[0]+col[1]+col[2])/3);N.push(n);}
        }
        if (L.length<8) continue;
        const base={L:median(L),ndvi:median(N)};
        if (base.L<70 || base.L>210) continue;
        const cols=rowRead(frame,start,end,imagery,base);
        const rows=fitRows(cols,frame,{wall:true}).filter(r=>r.angle===0 && r.score>.036 &&
          r.stalls.some(p=>!inLot(p.x,p.z))).map(r=>({...r,head:1,wall:true}));
        if (rows.length) out.push({key:`e:wall:${b.id}:${i}`,rows});
      }
    }
  }
  return out;
}

// Curb parking on a narrow service loop. Require three car lengths with
// contrasting bodies over a clear travel lane and a planted verge beyond.
function parallel(run,side,imagery,base) {
  const {ax,az,bx,bz,l}=run,fx=(bx-ax)/l,fz=(bz-az)/l,ux=-fz*side,uz=fx*side;
  const rgb=[0,0,0],cols=[];
  for (let i=0;i<l*2;i++) {
    const x=ax+fx*i*.5,z=az+fz*i*.5;
    let body=0,verge=0,lane=0;
    for (const d of [0,1,3,3.5,4,4.5,5.5,6.5]) {
      const a=x+ux*d,b=z+uz*d,c=imagery.color(a,b,rgb);
      if (!c) return null;
      const green=(imagery.ndvi(a,b) ?? -1)-base.ndvi;
      const L=(c[0]+c[1]+c[2])/3,diff=Math.abs(L-base.L);
      if (d>5) verge+=green>.16;
      else if (d<2) lane+=diff>38;
      else body+=green<.26 && (diff>38 || Math.max(...c)-Math.min(...c)>44);
    }
    cols.push({body:body/4,verge:verge/2,lane:lane/2});
  }
  let best=null;
  for (let start=0;start<12;start++) {
    let stalls=[],score=0;
    for (let i=start;i+11<cols.length;i+=12) {
      let mid=0,end=0,verge=0,lane=0;
      for (let j=0;j<12;j++) {
        const c=cols[i+j];
        if (j>=2 && j<10) mid+=c.body;else end+=c.body;
        verge+=c.verge;lane+=c.lane;
      }
      if (mid<1.3 || verge<6 || lane>10) {stalls=[];score=0;continue;}
      const t=(i+5.5)*.5,x=ax+fx*t+ux*3.75,z=az+fz*t+uz*3.75;
      stalls.push({x,z,fx,fz,ux,uz,pitch:2.3,depth:6,k:stalls.length,kind:'parallel',support:true});
      score+=mid-end;
      if (stalls.length>=3 && score>stalls.length*1.5 && (!best || score>best.quality))
        best={quality:score,stalls:stalls.slice(),score:.08,head:1,parallel:true};
    }
  }
  return best;
}

// A tree may hide several dividers at the outer kerb. Carry a well established
// phase through shade only to a second group of bright cars on the same line.
// The unobstructed drive must continue along the entire gap.
function shadeExtension(row,frame,imagery,base,length) {
  const stalls=row.stalls,p=stalls[0],rgb=[0,0,0];
  if (p.angled || stalls.length<6 || row.score<.045) return;
  const origin=frame(0);
  for (const dir of [-1,1]) {
    const end=dir<0?stalls[0]:stalls.at(-1);
    const u=(end.x-origin.x)*p.ux+(end.z-origin.z)*p.uz,extra=[];
    let last=0,shade=0,obscured=0;
    for (let j=1;j<=(last?Math.min(last+4,16):10);j++) {
      const t=u+dir*j*p.pitch;
      if (t<0 || t>length) break;
      const {x,z,nx,nz}=frame(t);
      let bright=0,pale=0,leaves=0,lane=0,approach=0;
      let low=Infinity,high=-Infinity;
      for (const v of [-.65,0,.65]) for (const q of [-5,-4,-2,-1,0,1,2]) {
        const a=x+v*p.ux+q*nx,b=z+v*p.uz+q*nz,c=imagery.color(a,b,rgb);
        if (!c) return;
        const L=(c[0]+c[1]+c[2])/3,n=imagery.ndvi(a,b) ?? -1;
        if (q===-5) {lane+=Math.abs(L-base.L)<25;continue;}
        if (q===-4) {approach+=Math.abs(L-base.L)<25;continue;}
        if (q===-2) {low=Math.min(low,L);high=Math.max(high,L);}
        if (n>base.ndvi+.17) leaves++;
        const tone=Math.max(...c)-Math.min(...c);
        if (L>base.L+45 && tone<50) bright++;
        if (L>base.L+30 && tone<30) pale++;
      }
      // Beyond a confirmed pair, a passing car may hide the centre
      // of the drive. Require a clear approach and another bright body
      // within four bays, with no more than one such gap.
      if (lane<2 && (!last || approach<3 || ++obscured>1)) break;
      if ((j===1 || last) && leaves<6 || last && approach<2) break;
      shade+=leaves>=6;
      // Under dense foliage the rear of a dark car can be all that
      // shows. Count it only beside a confirmed car, with a light edge
      // and a dark body across the same narrow strip at the mouth.
      const rear=last===j-1 && last>0 && low<base.L-30 && high>base.L+10 && high-low>50;
      const support=bright>=2 || last>0 && (pale>=4 || rear);
      extra.push({...end,x,z,k:end.k+dir*j,shade:true,support});
      if (support && (last || shade>=2 && j>=3 && extra[j-2].support)) last=j;
    }
    if (last) {
      const extension=extra.slice(0,last);
      if (dir<0) stalls.unshift(...extension.reverse());else stalls.push(...extension);
    }
  }
}
