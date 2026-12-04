import {overlaps} from '../../data/geography.js';
import {insideShape} from '../recreation/geometry.js';
import {fixedOf} from '../../core/fixed.js';
import {hashPoint} from '../../core/rng.js';

const caption=q=>[q.name,q.cls,q.raw?.industrial,q.raw?.railway].join(' ');
export const terminals=tile=>(tile.vectors.sites ?? []).filter(q=>q.outer &&
  /intermodal|container.terminal|logistics park/i.test(caption(q)) && overlaps(q.box,tile.bounds,110));
const light=c=>(c[0]+2*c[1]+c[2])*.25;
function direction(tile) {
  const bins=new Float64Array(180),b=tile.bounds;
  for (const r of tile.vectors.rails ?? []) for (let i=1;i<r.points.length;i++) {
    const [x,z]=r.points[i-1],[a,c]=r.points[i];
    if (!overlaps([Math.min(x,a),Math.min(z,c),Math.max(x,a),Math.max(z,c)],b,90)) continue;
    bins[(Math.round(Math.atan2(c-z,a-x)*180/Math.PI)+180)%180]+=Math.min(270,Math.hypot(a-x,c-z));
  }
  const peak=Math.max(...bins);
  return peak>45?bins.indexOf(peak)*Math.PI/180:null;
}

// A transfer gantry appears as two long parallel warm-coloured girders crossing
// the loading tracks. The pair must end together and span several track centres.
export function readGantries(tile,sites) {
  const angle=direction(tile),im=tile.imagery;
  if (angle==null || !im || !sites.length) return [];
  const dx=Math.cos(angle),dz=Math.sin(angle),at=(u,v)=>[dx*u-dz*v,dz*u+dx*v];
  const [w,n,e,s]=tile.bounds,corners=[[w,n],[e,n],[w,s],[e,s]],us=[],vs=[];
  for (const [x,z] of corners) {us.push(x*dx+z*dz);vs.push(z*dx-x*dz);}
  const tracks=(tile.vectors.rails ?? []).filter(r=>overlaps(r.box,tile.bounds,65));
  const segments=[];
  for (const r of tracks) for (let k=1;k<r.points.length;k++) {
    const [x,z]=r.points[k-1],[xx,zz]=r.points[k],u0=x*dx+z*dz,u1=xx*dx+zz*dz;
    if (Math.abs(u1-u0)<.1 || !overlaps([Math.min(x,xx),Math.min(z,zz),Math.max(x,xx),Math.max(z,zz)],tile.bounds,80)) continue;
    segments.push({lo:Math.min(u0,u1),hi:Math.max(u0,u1),u:u0,v:z*dx-x*dz,slope:((zz-z)*dx-(xx-x)*dz)/(u1-u0)});
  }
  const beams=[],a=[0,0,0],b=[0,0,0],c=[0,0,0];
  for (let u=Math.floor((Math.min(...us)-24)/1.5)*1.5;u<=Math.max(...us)+24;u+=1.5) {
    const crossings=[];
    for (const s of segments) if (u>=s.lo && u<s.hi) crossings.push(s.v+(u-s.u)*s.slope);
    if (crossings.length<3) continue;
    const lo=Math.floor(Math.max(Math.min(...vs)-47,Math.min(...crossings)-45)/2)*2;
    const hi=Math.min(Math.max(...vs)+47,Math.max(...crossings)+45);
    // A painted crossbeam has several warm roof pixels even at eight-metre
    // spacing. Most track-only cross sections end here without a fine scan.
    let warm=0;
    for (let v=lo;v<=hi && warm<2;v+=8) {
      const c=im.color(dx*u-dz*v,dz*u+dx*v,a);
      if (c && c[0]>145 && c[0]-c[2]>22 && c[0]-c[1]>6) warm++;
    }
    if (warm<2) continue;
    const values=[];
    for (let v=lo;v<=hi;v+=2) {
      const x=dx*u-dz*v,z=dz*u+dx*v,r=im.color(x,z,a);
      let yes=0;
      if (r && r[0]>145 && r[0]-r[2]>22 && r[0]-r[1]>6) {
        const l=im.color(x-2.1*dx,z-2.1*dz,b),h=im.color(x+2.1*dx,z+2.1*dz,c);
        yes=l && h && (r[0]-r[2]>(l[0]-l[2]+h[0]-h[2])/2+6 || light(r)>(light(l)+light(h))*.5+12)?1:0;
      }
      values.push(yes);
    }
    let sum=0,best;
    for (let i=0;i<values.length;i++) {
      sum+=values[i]-(i>=32?values[i-32]:0);
      if (i<31 || sum<14 || best && sum<=best.score) continue;
      const v=lo+2*i-31;
      if (crossings.filter(k=>Math.abs(k-v)<34).length>=3) best={u,v,score:sum};
    }
    if (best) beams.push(best);
  }
  const pairs=[];
  for (let i=0;i<beams.length;i++) for (let j=i+1;j<beams.length;j++) {
    const p=beams[i],q=beams[j],gap=q.u-p.u;
    if (gap>24) break;
    if (gap<12 || Math.abs(q.v-p.v)>12) continue;
    const [x,z]=at((q.u+p.u)/2,(q.v+p.v)/2);
    if (sites.some(s=>insideShape(x,z,s))) pairs.push({key:'rtg',x,z,w:gap+1,l:78,yaw:Math.atan2(-dz,dx),
      colour:'white',confidence:(p.score+q.score)/64});
  }
  const out=[],stronger=new Map();
  for (const p of pairs.sort((a,b)=>b.confidence-a.confidence || a.x-b.x)) {
    const i=Math.floor(p.x/55),j=Math.floor(p.z/55);
    let near=false;
    for (let n=j-1;!near && n<=j+1;n++) for (let m=i-1;!near && m<=i+1;m++) {
      near=stronger.get(m+','+n)?.some(q=>(q.x-p.x)**2+(q.z-p.z)**2<3025);
    }
    const key=i+','+j,bucket=stronger.get(key);
    if (bucket) bucket.push(p);else stronger.set(key,[p]);
    if (!near) out.push(p);
  }
  return out;
}

function berthTurn(tile,angle) {
  const [w,n,e,s]=tile.bounds,im=tile.imagery,turns=[-60,60,90],counts=turns.map(()=>0);
  const axes=turns.map(t=>[Math.cos(angle+t*Math.PI/180),Math.sin(angle+t*Math.PI/180)]);
  const a=[0,0,0],b=[0,0,0],rgb=[0,0,0];
  const cell=21,left=Math.floor((w-35)/cell),top=Math.floor((n-35)/cell);
  const cols=Math.ceil((e+35)/cell)-left+1,rows=Math.ceil((s+35)/cell)-top+1;
  const masks=turns.map(()=>new Uint8Array(cols*rows));
  for (let z=Math.ceil(n/7)*7;z<s;z+=7) for (let x=Math.ceil(w/7)*7;x<e;x+=7) {
    const c=im.color(x,z,rgb);if (!c || light(c)<115 || (im.ndvi?.(x,z) ?? 0)>.23) continue;
    const v=light(c);
    for (let k=0;k<axes.length;k++) {
      const [dx,dz]=axes[k],l=im.color(x-3.25*dx,z-3.25*dz,a),r=im.color(x+3.25*dx,z+3.25*dz,b);
      if (!l || !r || Math.abs(v-light(l))+Math.abs(v-light(r))>33) continue;
      const f=im.color(x-1.95*dz,z+1.95*dx,a),g=im.color(x+1.95*dz,z-1.95*dx,b);
      if (f && g && Math.min(Math.abs(v-light(f)),Math.abs(v-light(g)))>16) {
        counts[k]++;
        const id=(Math.floor(z/cell)-top)*cols+Math.floor(x/cell)-left;
        for (let j=-1;j<=1;j++) for (let i=-1;i<=1;i++) masks[k][id+j*cols+i]=1;
      }
    }
  }
  // Parallel well-car roofs in the loading tracks have their own stock reader.
  const best=counts.indexOf(Math.max(...counts)),mask=masks[best];
  return {turn:turns[best],active:(x,z)=>mask[(Math.floor(z/cell)-top)*cols+Math.floor(x/cell)-left]};
}

// Resample in the berth direction. Each scanline passes down the length of
// the boxes. The two flanking scanlines see the apron or the shaded gap.
export function terminalSlots(tile,sites) {
  const direction0=direction(tile),im=tile.imagery;
  if (direction0==null || !im) return [];
  const [w,n,e,s]=tile.bounds,box=[[w-16,n-16],[e+16,n-16],[w-16,s+16],[e+16,s+16]];
  const rails=(tile.vectors.rails ?? []).filter(r=>overlaps(r.box,tile.bounds,24));
  const candidates=[],rgb=[0,0,0];
  const {turn,active}=berthTurn(tile,direction0);
  const angle=direction0+turn*Math.PI/180,dx=Math.cos(angle),dz=Math.sin(angle);
  const us=box.map(([x,z])=>x*dx+z*dz),vs=box.map(([x,z])=>z*dx-x*dz);
  const u0=Math.floor(Math.min(...us)/1.5),v0=Math.floor(Math.min(...vs));
  const nu=Math.ceil(Math.max(...us)/1.5)-u0+1,nv=Math.ceil(Math.max(...vs))-v0+1;
  const tone=new Uint8Array(nu*nv),red=new Int8Array(nu*nv);
  const first=new Int32Array(nv),last=new Int32Array(nv);
  const ux=1.5*dx,uz=1.5*dz;
  for (let j=0;j<nv;j++) {
    const v=v0+j,x0=dx*u0*1.5-dz*v,z0=dz*u0*1.5+dx*v;
    // Clip this rotated scanline once at the tile's rectangular image window.
    const ax=(w-16-x0)/ux,bx=(e+16-x0)/ux,az=(n-16-z0)/uz,bz=(s+16-z0)/uz;
    const loX=Math.abs(ux)>1e-9?Math.min(ax,bx):x0>=w-16 && x0<=e+16?0:nu;
    const hiX=Math.abs(ux)>1e-9?Math.max(ax,bx):nu-1;
    const loZ=Math.abs(uz)>1e-9?Math.min(az,bz):z0>=n-16 && z0<=s+16?0:nu;
    const hiZ=Math.abs(uz)>1e-9?Math.max(az,bz):nu-1;
    const lo=Math.max(0,Math.ceil(Math.max(loX,loZ))),hi=Math.min(nu-1,Math.floor(Math.min(hiX,hiZ)));
    first[j]=Math.min(nu,lo);last[j]=Math.max(-1,Math.min(nu-1,hi+1));
    for (let i=lo;i<=hi;i++) {
      const x=x0+i*dx*1.5,z=z0+i*dz*1.5;
      if (!active(x,z)) continue;
      const c=im.color(x,z,rgb);if (!c) continue;
      tone[j*nu+i]=light(c);red[j*nu+i]=(c[0]-c[2])*.5;
    }
  }
  for (let j=2;j<nv-2;j++) {
    let start=-1,quality=0;
    for (let i=first[j];i<=last[j];i++) {
      const k=j*nu+i,m=tone[k],a=tone[k-2*nu],b=tone[k+2*nu];
      const dl=Math.abs(m-a)+Math.abs(red[k]-red[k-2*nu]),dr=Math.abs(m-b)+Math.abs(red[k]-red[k+2*nu]);
      const solid=m>62 && (m>108 || Math.abs(red[k])>9) && a && b && Math.min(dl,dr)>10 && dl+dr>43 &&
        Math.abs(tone[k-nu]-tone[k+nu])<Math.max(75,(dl+dr)*.95);
      if (solid) {if (start<0) start=i;quality+=Math.min(125,dl+dr);continue;}
      const count=i-start;
      if (start>=0 && count>=4 && count<=11) {
        const u=(u0+(start+i-1)/2)*1.5,v=v0+j,x=u*dx-v*dz,z=u*dz+v*dx;
        if ((im.ndvi?.(x,z) ?? 0)<.23 && sites.some(q=>insideShape(x,z,q))) candidates.push({x,z,u,v,dx,dz,yaw:Math.atan2(dx,dz),
          w:2.44,l:count*1.5<8?6.06:12.19,kind:'container',pitch:3.3,confidence:.8,score:quality/count+Math.min(9,count)*2});
      }
      start=-1;quality=0;
    }
  }
  if (!candidates.length) return [];
  // All roofs use the same berth coordinates. Index them once in that plane
  // to avoid repeated world projections and string-keyed neighbourhood walks.
  let umin=Infinity,vmin=Infinity,umax=-Infinity,vmax=-Infinity;
  for (const p of candidates) {umin=Math.min(umin,p.u);vmin=Math.min(vmin,p.v);umax=Math.max(umax,p.u);vmax=Math.max(vmax,p.v);}
  const cols=Math.floor((umax-umin)/16)+3,rows=Math.floor((vmax-vmin)/16)+3;
  const buckets=Array.from({length:cols*rows},()=>({all:[],kept:[]}));
  for (const p of candidates) {
    p.bin=(Math.floor((p.v-vmin)/16)+1)*cols+Math.floor((p.u-umin)/16)+1;
    buckets[p.bin].all.push(p);
  }
  const offsets=[-cols-1,-cols,-cols+1,-1,0,1,cols-1,cols,cols+1],out=[];
  for (const p of candidates.sort((a,b)=>b.score-a.score || a.x-b.x || a.z-b.z)) {
    let paired=0,overlap=false;
    for (const offset of offsets) {
      const bin=buckets[p.bin+offset];
      for (const q of bin.kept) {
        if (Math.abs(q.u-p.u)<(p.l+q.l)*.48 && Math.abs(q.v-p.v)<2.65) {overlap=true;break;}
      }
      if (overlap) break;
      if (paired>=3) continue;
      for (const q of bin.all) {
        const v=Math.abs(q.v-p.v);
        if (v>2.45 && v<12 && Math.abs(q.u-p.u)<2.4+v*.7 && ++paired>=3) break;
      }
    }
    if (overlap || paired<3 || rails.some(r=>onRails(r,p))) continue;
    buckets[p.bin].kept.push(p);out.push(p);
  }
  return out;
}
function onRails(r,p) {
  if (p.x<r.box[0]-3 || p.x>r.box[2]+3 || p.z<r.box[1]-3 || p.z>r.box[3]+3) return false;
  for (let i=1;i<r.points.length;i++) {
    const [x,z]=r.points[i-1],[a,b]=r.points[i],dx=a-x,dz=b-z,t=((p.x-x)*dx+(p.z-z)*dz)/(dx*dx+dz*dz || 1);
    if (t>=0 && t<=1 && Math.abs(p.x-x-t*dx)<2.9 && Math.abs(p.z-z-t*dz)<2.9) return true;
  }
  return false;
}

const lines=['red','blue','green','white','orange','grey'];
export function containerRows(im,slots,origin=null) {
  const containers=slots.filter(p=>p.kind==='container');
  for (const p of containers) {
    const c=im.color(p.x,p.z);
    if (!c) continue;
    // Faded paint is often almost neutral on the sunlit roof. Keep a line's
    // side colour coherent over a row of boxes, with occasional leased equipment.
    const seed=hashPoint(...fixedOf(p.x,p.z,origin).map(v=>Math.floor(v/27)),83);
    const [r,g,blue]=c;
    p.colour=r>blue+18 && r>g+8?(r-g>23?'red':'orange'):blue>r+6?'blue':g>r+5 && g>blue+7?'green':
      Math.min(...c)>180?(seed%4?'white':lines[seed%6]):lines[seed%6];
    let shade=0;
    for (const s of [-1,1]) {
      let run=0;
      for (let u=1.9;u<8;u+=.9) {
        const v=im.color(p.x+s*u*Math.cos(p.yaw),p.z-s*u*Math.sin(p.yaw));
        if (!v || light(v)>Math.min(125,light(c)*.72)) break;
        run++;
      }
      shade=Math.max(shade,run);
    }
    p.stack=shade>=6?3:shade>=3?2:1;
    if (p.stack===1 && p.l>10) {
      // A mounted box shows the tongue beyond one end, with bare apron either side.
      for (const side of [-1,1]) {
        const read=(u,v)=>im.color(p.x+Math.cos(p.yaw)*u+Math.sin(p.yaw)*v,p.z-Math.sin(p.yaw)*u+Math.cos(p.yaw)*v);
        if (![.55,1.15].every(d=>{
          const v=side*(p.l/2+d),a=read(0,v),l=read(-1.5,v),r=read(1.5,v);
          return a && l && r && light(a)+18<Math.min(light(l),light(r));
        })) continue;
        p.mounted=true;if (side<0) p.yaw+=Math.PI;break;
      }
    }
  }
}
