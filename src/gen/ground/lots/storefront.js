// A storefront crossing runs normal to a shop wall. The two catalogue treatments are a contrasting
// walk between transverse lines, and the wider diagonal no-parking box spanning a circulation lane.
import {collide,corners} from './stalls.js';
import {parkedAt} from './read-lot.js';

export function rectangle(x,z,fx,fz,long,wide) {
  const at=(f,r)=>[x+fx*f-fz*r,z+fz*f+fx*r],a=long/2,b=wide/2;
  return {x,z,fx,fz,long,wide,ring:[at(-a,-b),at(a,-b),at(a,b),at(-a,b)]};
}

export function reserved(p,pieces) {
  const reach=((p.long ?? p.width ?? p.pitch)+(p.wide ?? p.depth))/2;
  return pieces.some(q=>{
    const r=(q.long+q.wide)/2+reach;
    return Math.abs(p.x-q.x)<r && Math.abs(p.z-q.z)<r && collide(q.ring,p.ring ?? corners(p,.05));
  });
}

// The car-height returns must agree. Paint, pale gravel and shade alone also trip the photo occupancy test.
export function hasCar(tile,p) {
  return p.byCars || parkedAt(tile.lidar?.vehicles,p.x,p.z,p.fx,p.fz,p.ux,p.uz)?.car;
}

// A painted head and the ordinary dividers can be separated by a short run of
// wider accessible bays. The first visible regular stripe is not the row end
// when a repeated, flush head closes that same uninterrupted run.
export function flushApproach(row,grid,hatches) {
  const h=grid.halves[row.half];
  if (hatches.length<2 || !(row.k0<h.first || row.k1>h.last)) return 0;
  const {c,s}=grid;
  for (const dir of [-1,1]) {
    const p=dir<0?row.stalls[0]:row.stalls.at(-1);
    const gap=dir<0?h.first-p.k:p.k-h.last;
    if (!(gap>0 && gap<=7 && gap<row.stalls.length)) continue;
    for (const q of hatches) {
      const dx=q.x-p.x,dz=q.z-p.z;
      if (q.long>4 || q.wide<8 || Math.abs(dx*s-dz*c)>q.wide/2) continue;
      const space=dir*(dx*c+dz*s)-(q.long+p.pitch)/2;
      if (space<-.1 || space>p.pitch) continue;
      if (hatches.some(m=>m!==q && m.long<=4 && Math.abs((m.x-q.x)*c+(m.z-q.z)*s)<2)) return dir;
    }
  }
  return 0;
}

// Compare the two 45 degree diagonals on the same patches. Along a stripe the luma stays nearly
// constant, across it the two samples span about half a stripe period. A solid walk has neither signal.
function diagonal(read,t0,t1,d0,d1) {
  let a=0,b=0,n=0;
  for (let t=t0+.3;t<t1-.3;t+=.4) for (let d=d0+.3;d<d1-.3;d+=.35) {
    const p=read(t-.2,d-.2),q=read(t+.2,d+.2),r=read(t-.2,d+.2),s=read(t+.2,d-.2);
    if (!Number.isFinite(p+q+r+s)) return 0;
    a+=Math.abs(p-q);b+=Math.abs(r-s);n++;
  }
  return n && Math.max(a,b)>n*4 && Math.max(a,b)>1.65*Math.min(a,b)?(a>b?1:-1):0;
}

export function storefrontWalks(tile,open) {
  const img=tile.imagery,found=[],rgb=[];
  if (!img) return found;
  const doors=new Map((tile.buildingPlan?.frontage ?? []).filter(f=>f.door).map(f=>[f.id,f.door]));
  for (const b of tile.buildingPlan?.buildings ?? []) {
    const door=doors.get(b.id),ring=b.reg?.ring;
    if (!door || !ring || !(b.f?.area>2500) || !/^(bigbox|strip|retail|mainstreet)$/.test(b.kind)) continue;
    for (let i=0;i<ring.length;i++) {
      const [x,z]=ring[i],[ex,ez]=ring[(i+1)%ring.length],l=Math.hypot(ex-x,ez-z);
      if (l<14) continue;
      // Use the door's facing to select parallel storefronts, including recessed and projecting entrances.
      // A single inferred door position is often the middle of a two-entrance building.
      const sign=(ez-z)*door.dirX-(ex-x)*door.dirZ>0?1:-1,fx=sign*(ez-z)/l,fz=sign*(x-ex)/l;
      if (fx*door.dirX+fz*door.dirZ<.94 || (x-b.reg.cx)*fx+(z-b.reg.cz)*fz<0) continue;
      const at=(t,d)=>[x-fz*t*sign+fx*d,z+fx*t*sign+fz*d];
      let paved=false;
      for (let t=3;t<l;t+=5) if (open(...at(t,9))) {paved=true;break;}
      if (!paved) continue;
      const read=(t,d)=>{
        const [a,b]=at(t,d),c=img.color(a,b,rgb);
        return c?(c[0]+c[1]+c[2])/3:NaN;
      };
      for (const q of crossings(l,at,read,open)) {
        const [a,b]=at(q.mid,(q.start+q.end)/2);
        found.push({...rectangle(a,b,fx,fz,q.end-q.start,q.width),lean:q.lean*sign,score:q.score});
      }
    }
  }
  const out=[];
  for (const q of found.sort((a,b)=>b.score-a.score)) if (!reserved(q,out)) out.push(q);
  return out;
}

// Score pairs of bright borders against the pavement OUTSIDE each one, integrating over 6 m.
// A pale crossing can be almost as bright as its lines, especially after resampling the photo.
function crossings(length,at,read,open) {
  const out=[],step=.5,columns=[];
  for (let t=-5;t<=length+5;t+=step) {
    const col=[];
    for (let d=0;d<=20;d+=step) col.push(read(t,d));
    columns.push(col);
  }
  const mean=(col,j,n)=>{let m=0;for (let k=j;k<j+n;k++) m+=col[k];return m/n;};
  for (let j=3;j<=20;j++) {
    const profile=columns.map(c=>mean(c,j,12)),left=[],right=[];
    for (let i=4;i<profile.length-4;i++) {
      const p=profile[i];
      if (!(p>=profile[i-1] && p>profile[i+1])) continue;
      for (const s of [-1,1]) {
        const road=(profile[i+s*2]+profile[i+s*3]+profile[i+s*4])/3;
        if (road>65 && p-road>16 && p-profile[i-s*2]>3) (s<0?left:right).push({i,road});
      }
    }
    for (const a of left) for (const b of right) {
      if (b.i-a.i>44) break;
      const width=(b.i-a.i)*step,mid=(a.i+b.i)*step/2-5;
      if (width<4 || mid<0 || mid>length || Math.abs(a.road-b.road)>18) continue;
      const lo=a.i*step-5,hi=b.i*step-5,road=(a.road+b.road)/2;
      if (!open(...at(mid,j*step+3))) continue;
      // A consistent band of bright paving, with a narrow line at each edge and bare asphalt beside it.
      const score=(k,extend=false)=>{
        let n=0;
        for (let i=a.i+1;i<b.i;i++) {
          const p=columns[i][k];
          if (p>road+6 && p<road+70) n++;
        }
        const l=columns[a.i][k]-columns[a.i-3][k],r=columns[b.i][k]-columns[b.i+3][k];
        // A stop line beside an entrance can mask one edge for the last couple of metres.
        return n>=(b.i-a.i-1)*.72 && (l>10 && r>10 || extend && Math.max(l,r)>20);
      };
      let hits=0;
      for (let k=j;k<j+12;k++) if (score(k)) hits++;
      if (hits<10) continue;
      let first=j,last=j+11;
      while (first>2 && (score(first-1,width<=12) || score(first-2,width<=12))) first--;
      while (last<39 && score(last+1)) last++;
      const start=first*step-.25,end=last*step+.25;
      if (end-start>13 || !open(...at(mid,end-.5))) continue;
      const lean=diagonal(read,lo+.4,hi-.4,start+.4,end-.4);
      if (lean?width<8:width>12) continue;
      const strength=profile[a.i]+profile[b.i]-a.road-b.road;
      out.push({mid,width:width+.25,start,end,lean,score:hits+end-start+Math.min(90,strength)*.1});
    }
  }
  return out;
}
