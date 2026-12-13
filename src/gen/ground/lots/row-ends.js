// Select a whole end treatment for a pair of facing rows. Dimensions are in metres, u along
// the stalls' row and v across the module. A long bed bridges two modules and the closed aisle
// between them. Nothing in the photograph supplies a vertex of its outline.
import {rectangle,reserved,storefrontWalks,hasCar} from './storefront.js';
import {Bins,comesNear} from './stalls.js';
import {stripedRun} from './loose.js';
import {curveBeds,oppositeBed} from './curve-beds.js';

function planter(x,z,fx,fz,width,depth,lot,tree=true,fill='rock') {
  const ring=[],r=Math.min(width/2-.05,1.6);
  for (let i=0;i<4;i++) {
    const f=(i===0 || i===3?1:-1)*(width/2-r),t=(i<2?1:-1)*(depth/2-r);
    for (let j=0;j<=4;j++) {
      const a=(4*i+j)*Math.PI/8,u=f+r*Math.cos(a),v=t+r*Math.sin(a);
      ring.push([x+fx*u-fz*v,z+fz*u+fx*v]);
    }
  }
  return {x,z,ring,fx:-fz,fz:fx,width,depth,lot,tree,planted:tree,fill};
}

function endsOf(rows) {
  const grids=new Map(),ends=[];
  for (const row of rows) {
    const g=row.grid;
    // A perimeter or curved row has no facing half on a rectangular grid.
    if (!g || g.alpha<Math.PI/2-.01 || g.halves.length<2 || row.stalls.length<4) continue;
    if (!grids.has(g)) grids.set(g,new Map());
    const bands=grids.get(g);
    for (const dir of [-1,1]) {
      if (dir===1?row.open1:row.open0) continue;
      const k=dir===1?row.k1+1:row.k0,key=row.module+'|'+dir;
      // Indices belong to this bank's fitted spacing. Multiplying them by
      // the lot-wide pitch can put the end hundreds of metres away.
      const {phase,pitch}=g.halves[row.half].read ?? g,edge=phase+k*pitch;
      const last=bands.get(key);
      if (last && (edge-last.edge)*dir<=0) continue;
      const halves=g.halves.filter(h=>h.module===row.module);
      if (halves.length!==2) continue;
      const lo=Math.min(...halves.map(h=>h.v0)),hi=Math.max(...halves.map(h=>h.v1));
      bands.set(key,{grid:g,dir,pitch,lo,hi,edge,lot:row.lot});
    }
  }
  for (const bands of grids.values()) ends.push(...bands.values());
  return ends;
}

// Recover a shallow head that the longer stripe tracker in lay-grid could not resolve.
// Only a module ending beside an established group of flush heads qualifies.
function flushHead(e,photo,hatches) {
  const {grid:{c,s},edge,lo,hi,dir,lot}=e,v=(lo+hi)/2;
  const at=(u,v)=>[u*c-v*s,u*s+v*c];
  const around=hatches.filter(h=>h.lot===lot && h.long<4 && Math.abs(h.x*c+h.z*s-edge)<4 &&
    Math.abs(-h.x*s+h.z*c-v)<48);
  if (around.length<2 || around.some(h=>Math.abs(-h.x*s+h.z*c-v)<5)) return;
  // A provisional row may already occupy the first pitch of the painted box.
  for (const start of [edge,edge-dir*e.pitch]) {
    const read=(t,d)=>photo(...at(start+dir*d,v+t))?.L ?? NaN;
    const q=shortHatch(read);
    if (q) return {...rectangle(...at(start+dir*q.length/2,v),c,s,q.length,hi-lo-.3),lot,lean:q.lean*dir};
  }
}

function shortHatch(read) {
  for (const length of [1.5,2,2.5]) {
    let bright=0;
    const base=(read(-8,length/2)+read(8,length/2))/2;
    for (let t=-4.5;t<=4.5;t+=.5) {
      if (read(t,length/2)>base+10) bright++;
    }
    if (bright<14) continue;
    // A short hatch may be only three pixels deep. Look for the same cycle at several depths,
    // advancing one metre across for each metre along. Remove the bright outline's DC component.
    const pixels=[];
    for (let d=.1;d<length-.2;d+=.25) {
      const samples=[];
      for (let t=-4.5;t<4.5;t+=.25) samples.push(read(t,d));
      const mean=samples.reduce((a,b)=>a+b,0)/samples.length;
      samples.forEach((value,i)=>pixels.push({v:value-mean,t:i*.25,d}));
    }
    let best=0,lean=0;
    for (const period of [1.2,1.3,1.4,1.5,1.6,1.7,1.8]) for (const slope of [-1,1]) {
      let x=0,y=0;
      for (const {v,t,d} of pixels) {
        const a=2*Math.PI*(t+d*slope)/period;
        x+=v*Math.cos(a);y+=v*Math.sin(a);
      }
      const strength=2*Math.hypot(x,y)/pixels.length;
      if (strength>best) {best=strength;lean=slope;}
    }
    if (best>2.8) return {length,lean};
  }
}

// Test a row of tree tops against catalogue beds. The planted strip must continue BETWEEN the
// trees and stop on the aisle side. This rejects the much commoner case of a crown over asphalt.
function bed(e,mate,tops,photo,open,companion=false) {
  const {grid:{c,s},pitch,lo,dir,edge,lot}=e,hi=mate?.hi ?? e.hi;
  const trees=[];
  for (const t of tops) {
    const v=-t.x*s+t.z*c,u=t.x*c+t.z*s;
    // A turning aisle can separate the last stripe from a long bed.
    if (v>lo && v<hi && Math.abs(u-edge)<(mate?4*pitch:7)) trees.push({u,v});
  }
  if (!companion && trees.length<(mate?2:1)) return;
  const at=(u,v)=>[u*c-v*s,u*s+v*c];
  let best;
  for (let k=companion?-2:-3;k<=(mate || companion?2:1);k++) for (const count of [1,2]) {
    const u=edge+dir*(k+count/2)*pitch,width=count*pitch-.2;
    const within=trees.filter(t=>Math.abs(t.u-u)<=width/2+.5);
    if (!companion && !within.length || mate && (!within.some(t=>t.v<e.hi+.75) || !within.some(t=>t.v>mate.lo-.75))) continue;
    let score=0,n=0,bridge=0;
    for (let v=lo+.5;v<hi;v++) {
      const base=photo(...at(u+dir*(width/2+2),v));
      if (!base || base.dark || base.ndvi>.15) continue;
      for (const f of [-.35,0,.35]) {
        const p=at(u+f*width,v),q=photo(...p);
        if (!q || !open(...p)) continue;
        n++;
        const green=q.ndvi-base.ndvi;
        const rock=q.L>base.L+12 && q.L<base.L+45 && green>.035;
        // Some surveys compress the vegetation contrast under crowns. Require a tree in
        // each bank and continuous support through the closed aisle for that weaker signal.
        const planted=green>(mate ? .065 : .1) || green>.045 && q.L>base.L+10;
        if (companion?rock || within.length && green>.055:planted) {
          score++;
          if (mate && v>e.hi && v<mate.lo) bridge++;
        }
      }
    }
    if (n<(hi-lo)*2 || score*3<n*2 || mate && bridge<(mate.lo-e.hi)*1.5) continue;
    if (companion && score<(hi-lo)*2) continue;
    const support=score*width;
    if (!best || support>best.support) best={support,u,width,tree:within.length>0};
  }
  if (best) return {...planter(...at(best.u,(lo+hi)/2),c,s,best.width,hi-lo-.3,lot,best.tree),end:dir};
}

// A pair of trees just beyond a marked walk stands in a narrow, rounded storefront nose.
// Keep its curb on the receiving side. The crossing and its approach stay flush.
function noses(walk,tops) {
  const {x,z,fx,fz,long}=walk;
  const trees=tops.map(t=>({d:(t.x-x)*fx+(t.z-z)*fz-long/2,r:(t.z-z)*fx-(t.x-x)*fz}))
    .filter(t=>t.d>0 && t.d<5 && Math.abs(t.r)<24).sort((a,b)=>a.r-b.r);
  const out=[];
  for (let i=0;i<trees.length;i++) {
    const a=trees[i],b=trees[i+1];
    if (!b || b.r-a.r<3 || b.r-a.r>8 || Math.abs(a.d-b.d)>2.5) continue;
    const r=(a.r+b.r)/2,d=long/2+Math.max(1.5,Math.min(2.5,(a.d+b.d)/2));
    const cap=(t,length)=>out.push(planter(x+fx*d-fz*t,z+fz*d+fx*t,fx,fz,2.8,length));
    // A walk through the nose has a clear, centred passage between the two wells.
    if (a.r<-1 && b.r>1) {
      for (const t of [a.r,b.r]) cap(Math.sign(t)*Math.max(2.6,Math.abs(t)),2.8);
    } else if (Math.abs(r)>(b.r-a.r)/2+2.6) cap(r,Math.round(b.r-a.r)+3);
    i++;
  }
  return out;
}

// At a marked frontage the line of crowns can be wider than the kerb.
// Fit a shallow nose to the walk's landing, leaving the crossing itself
// to the two separate wells. Look for foliage across both half-rows.
function frontageNose(e,w,photo) {
  const {grid:{c,s},lo,hi,dir,edge,lot}=e,v=(lo+hi)/2;
  if (-dir*(c*w.fx+s*w.fz)<.98) return;
  const side=Math.abs(v-(-w.x*s+w.z*c));
  if (side<12 || side>40) return;
  const u=w.x*c+w.z*s-dir*(w.long/2+2.7);
  if ((u-edge)*dir<1.5 || (u-edge)*dir>7) return;
  const at=(d,t)=>[(u+d*dir)*c-t*s,(u+d*dir)*s+t*c];
  let count=0;
  for (let t=lo+.5;t<hi;t++) {
    const base=photo(...at(6,t)),q=photo(...at(0,t));
    if (q && base && !base.dark && q.ndvi>base.ndvi+.12) count++;
  }
  if (count<(hi-lo)*.7) return;
  return {...planter(...at(0,v),c,s,2.8,hi-lo-.3,lot),end:dir};
}

// Low rock-filled noses have no trunk, and can be too pale to trip the
// mulch test. Require a broad warm ridge, bounded by darker asphalt both
// along and across the bank. A white stop line has no such interior.
function gravelHead(e,photo,clear) {
  const {grid:{c,s},lo,hi,dir,edge,lot}=e;
  const at=(d,t)=>[(edge+dir*d)*c-t*s,(edge+dir*d)*s+t*c];
  const mid=(lo+hi)/2;
  let hits=0;
  for (let t=lo+.75;t<hi-.25;t++) {
    const base=photo(...at(3,t)),a=photo(...at(.5,t)),b=photo(...at(1,t));
    if (!base || !a || !b || base.dark || !a.warm || !b.warm) continue;
    const contrast=(a.L+b.L)/2-base.L;
    if (contrast>14 && contrast<55 && Math.min(a.sat,b.sat)>.1 && Math.max(a.ndvi,b.ndvi)<.1) hits++;
  }
  if (hits<(hi-lo)*.65) return;
  const centre=photo(...at(.75,mid));
  if (!centre || ![lo-2,hi+2].every(t=>photo(...at(.75,t))?.L<centre.L-8)) return;
  const b=planter(...at(.85,mid),c,s,1.5,hi-lo-.3,lot,false);
  if (b.ring.every(p=>clear(...p))) return b;
}

// lay-grid can see a large hatch as one long head and a shorter wing. Replace their internal
// seam with one crossing, leaving the last head as deep as its neighbours on the same grid.
function joinedHatch(q,hatches) {
  const parts=hatches.filter(h=>h.long>5 && reserved(q,[h]));
  if (!q.lean || parts.length<2) return;
  const main=parts.reduce((a,b)=>a.long>b.long?a:b);
  if (parts.some(h=>h.lot!==main.lot || Math.abs(q.fx*h.fx+q.fz*h.fz)<.999)) return;
  const sign=Math.sign(main.fx*q.fx+main.fz*q.fz),fx=main.fx*sign,fz=main.fz*sign;
  const along=h=>(h.x-main.x)*fx+(h.z-main.z)*fz;
  const heads=hatches.filter(h=>h.lot===main.lot && h.long<=4 && Math.abs(along(h)+h.long/2-main.long/2)<2);
  if (!heads.length) return;
  const lengths=heads.map(h=>h.long).sort((a,b)=>a-b),depth=lengths[lengths.length>>1];
  const reach=main.long-depth;
  if (reach<q.long-1 || reach>q.long+3 || reach>13) return;
  const sides=parts.flatMap(h=>{
    const r=(h.z-main.z)*fx-(h.x-main.x)*fz;
    return [r-h.wide/2,r+h.wide/2];
  });
  const lo=Math.min(...sides),hi=Math.max(...sides),r=(hi+lo)/2;
  if (Math.abs(hi-lo-q.wide)>1.5) return;
  const cross=rectangle(main.x-fx*depth/2-fz*r,main.z-fz*depth/2+fx*r,fx,fz,reach,hi-lo);
  const head=rectangle(main.x+fx*reach/2,main.z+fz*reach/2,fx,fz,depth,main.wide);
  return {parts,cross:{...cross,lean:q.lean},head:{...head,lot:main.lot,lean:q.lean}};
}

// Seat a broad hatch on the near edge of the flush head it meets. Its wall and the parking
// grid can differ by a fraction of a degree, or a stop bar can hide the last metre of paint.
function meetHead(q,hatches) {
  if (!q.lean) return q;
  let best=null;
  for (const h of hatches) {
    const dot=q.fx*h.fx+q.fz*h.fz;
    if (h.long>4 || Math.abs(dot)<.999) continue;
    const fx=Math.sign(dot)*h.fx,fz=Math.sign(dot)*h.fz,dx=h.x-q.x,dz=h.z-q.z;
    const gap=dx*fx+dz*fz-(q.long+h.long)/2;
    if (Math.abs(gap)>2.5 || Math.abs(dz*fx-dx*fz)>(q.wide+h.wide)/2-2) continue;
    if (!best || Math.abs(gap)<Math.abs(best.gap)) best={fx,fz,gap};
  }
  if (!best) return q;
  const {fx,fz,gap}=best;
  if (q.long+gap<5 || q.long+gap>13) return q;
  return {...q,...rectangle(q.x+fx*gap/2,q.z+fz*gap/2,fx,fz,q.long+gap,q.wide)};
}

// Each half reads the same box independently. Their union may extend up to
// 60 cm over the last divider (the tolerance in lay-grid). End the paint
// at that divider without sacrificing a surveyed car on the other side.
function trimHead(h,bins) {
  if (h.long>4 || h.wide<8) return h;
  let lo=-h.long/2,hi=h.long/2;
  for (const p of bins.near(h.x,h.z,h.wide/2+5)) {
    if (p.lot!==h.lot || Math.abs(p.ux*h.fx+p.uz*h.fz)<.9999) continue;
    const dx=p.x-h.x,dz=p.z-h.z,u=dx*h.fx+dz*h.fz;
    if (Math.abs(dx*h.fz-dz*h.fx)>h.wide/2) continue;
    if (u<0) lo=Math.max(lo,u+p.pitch/2);
    else hi=Math.min(hi,u-p.pitch/2);
  }
  if (hi-lo<1.2 || hi-lo>=h.long || h.long-(hi-lo)>.61) return h;
  const d=(lo+hi)/2;
  return {...h,...rectangle(h.x+h.fx*d,h.z+h.fz*d,h.fx,h.fz,hi-lo,h.wide)};
}

// A marked crossing establishes the circulation lane at its two sides. Only the contiguous
// stretches of plain asphalt qualify. A painted stall, a vehicle or a planted verge ends the run.
function aisleSides(w,photo,open) {
  const out=[];
  for (const sign of [-1,1]) {
    let length=0;
    for (let i=0;i<40;i++) {
      const t=(w.wide/2+i+.5)*sign,values=[];
      for (let j=-2;j<=2;j++) {
        const d=j*w.long*.15,x=w.x+w.fx*d-w.fz*t,z=w.z+w.fz*d+w.fx*t;
        const p=photo(x,z);
        if (p && !p.dark && open(x,z)) values.push(p.L);
      }
      values.sort((a,b)=>a-b);
      if (values.length<4 || values[values.length-2]-values[1]>15) {
        if (i-length>=2) break;
      } else length=i+1;
    }
    if (length<5) continue;
    const t=sign*(w.wide+length)/2;
    out.push(rectangle(w.x-w.fz*t,w.z+w.fx*t,w.fx,w.fz,w.long*.72,length));
  }
  return out;
}

// Resolve all grids together, before finalising the rows, short caps and accessibility assignments.
// Only provisional stalls can yield. Preserve even a short remainder if it has confirmed parking.
export function lotInterfaces(tile,plan,{open,photo,tops,clearBed=open}) {
  if (!photo || !plan.rows.length) return plan;
  const {stalls,rows,hatches,islands}=plan,ends=endsOf(rows),cuts=[],beds=[],walks=[],removed=new Set();
  const bins=new Bins(12);
  for (const p of stalls) bins.add(p);
  for (let i=0;i<hatches.length;i++) hatches[i]=trimHead(hatches[i],bins);
  const reserve=(q,terminal=0)=>{
    if (!q || reserved(q,cuts)) return false;
    const hits=bins.near(q.x,q.z,Math.max(q.long,q.wide)+5).filter(p=>{
      if (reserved(p,[q])) return true;
      // No single orphaned bay on the traffic side of a row end.
      if (!terminal || p.lot!==q.lot) return false;
      const dx=p.x-q.x,dz=p.z-q.z,u=terminal*(dx*q.fz-dz*q.fx);
      return u>0 && u<q.width/2+p.pitch && Math.abs(dx*q.fx+dz*q.fz)<q.depth/2;
    });
    if (hits.some(p=>hasCar(tile,p))) return false;
    for (const p of hits) removed.add(p);
    cuts.push(q);
    return true;
  };
  for (const e of ends) {
    const q=flushHead(e,photo,hatches);
    if (reserve(q)) hatches.push(q);
  }
  for (const w of storefrontWalks(tile,open)) {
    const joined=joinedHatch(w,hatches);
    if (joined) {
      if (reserve(joined.cross)) {
        for (const part of joined.parts) hatches.splice(hatches.indexOf(part),1);
        hatches.push(joined.cross,joined.head);
      }
      continue;
    }
    const q=meetHead(w,hatches);
    // The end of a marked walk continues between the noses. Reserve its clear passage too,
    // so an earlier short cap cannot sit across the exit under a shadow.
    const reach=q.long/2+2;
    const exit=rectangle(q.x+q.fx*reach,q.z+q.fz*reach,q.fx,q.fz,4,2);
    if (!q.lean && bins.near(exit.x,exit.z,8).some(p=>reserved(p,[exit]) && hasCar(tile,p))) continue;
    if (reserved(q,hatches.filter(h=>h.long>5))) continue;
    if (!reserve(q)) continue;
    if (q.lean) hatches.push(q);
    else {
      walks.push(q);
      cuts.push(exit);
      for (const p of bins.near(exit.x,exit.z,8)) if (reserved(p,[exit])) removed.add(p);
    }
  }
  for (const w of walks) for (const lane of aisleSides(w,photo,open)) {
    // The side meets the crossing edge exactly. Keep the two reservations independent.
    for (const p of bins.near(lane.x,lane.z,lane.wide/2+6)) {
      if (!reserved(p,[lane]) || hasCar(tile,p)) continue;
      const dx=p.x-lane.x,dz=p.z-lane.z;
      // A short secondary grid may follow an oblique bend in the mapped
      // aisle. A bay straddling the wall-side edge still blocks the lane.
      const along=dx*lane.fx+dz*lane.fz;
      const follows=p.row?.grid?.source==='aisle' && Math.abs(p.fx*lane.fx+p.fz*lane.fz)>.95;
      if (along>=lane.long/2 || along<-(follows?w.long*.6:lane.long/2) ||
        Math.abs(dz*lane.fx-dx*lane.fz)>=lane.wide/2) continue;
      const g=p.row?.grid;
      if (!g) continue;
      const u=p.x*g.c+p.z*g.s;
      if (!stripedRun(g,g.halves[p.row.half],u-1.5*g.pitch,u+1.5*g.pitch,tile.imagery)) removed.add(p);
    }
    cuts.push(lane);
  }
  const heads=[];
  for (const e of ends) {
    if (e.grid.source!=='aisles') continue;
    const b=gravelHead(e,photo,clearBed);
    if (b) heads.push({b,e});
  }
  for (const {b,e} of heads) {
    if (!heads.some(({e:m})=>m.grid===e.grid && m.dir===e.dir && Math.abs(m.edge-e.edge)<1.5 &&
      Math.abs(m.lo-e.lo)>15 && Math.abs(m.lo-e.lo)<23)) continue;
    if (!reserved(b,hatches) && reserve({...b,long:b.width,wide:b.depth})) beds.push(b);
  }
  if (tops.length) {
    const routes=[...(tile.vectors?.roads ?? []).filter(r=>r.cls==='service'),...(tile.vectors?.paths ?? [])]
      .filter(r=>!r.bridge && !r.tunnel && r.points?.length>1);
    const add=b=>{
      if (!b) return;
      const q={...b,long:b.width,wide:b.depth};
      // A tree crown can bridge a footpath in the imagery. Check the entire
      // bed along its long axis, including the gaps between the two banks.
      if (!open(b.x,b.z)) return;
      const reach=(b.depth+b.width)/2+2;
      for (const r of routes) {
        if (r.box && (r.box[0]>b.x+reach || r.box[2]<b.x-reach || r.box[1]>b.z+reach || r.box[3]<b.z-reach)) continue;
        const radius=b.width/2+(r.cls==='service'?1.5:.75);
        for (let d=1-b.depth/2;d<b.depth/2;d+=2) if (comesNear(r.points,b.x+b.fx*d,b.z+b.fz*d,radius)) return;
      }
      if (!reserved(q,hatches) && reserve(q,b.end)) {
        beds.push(b);
        return true;
      }
    };
    for (const e of ends) {
      const mate=ends.find(m=>m.grid===e.grid && m.dir===e.dir && m.lo-e.hi>4 && m.lo-e.hi<10 && Math.abs(m.edge-e.edge)<16);
      if (mate) add(bed(e,mate,tops,photo,open));
    }
    for (const w of walks) for (const b of noses(w,tops)) add(b);
    for (const w of walks) for (const e of ends) {
      const b=frontageNose(e,w,photo);
      if (!add(b)) continue;
      // The head moved out to the tree line. Retire any provisional
      // narrow kerb between it and the last divider on this same bank.
      const {c,s}=e.grid,d=b.x*c+b.z*s-e.edge;
      cuts.push(rectangle(b.x-c*d/2,b.z-s*d/2,c,s,Math.abs(d),b.depth));
    }
    for (const e of ends) add(bed(e,null,tops,photo,open));
    // A long landscaped end may be flanked by unplanted, pale gravel caps. Require the same
    // alignment, continuous rock colour and a clear aisle. Try whole and half-module sizes.
    const long=beds.filter(b=>b.depth>20);
    for (const e of ends) {
      const {c,s}=e.grid;
      const anchor=long.find(b=>b.lot===e.lot && b.end===e.dir && Math.abs(b.x*c+b.z*s-e.edge)<4*e.pitch &&
        Math.abs(-b.x*s+b.z*c-(e.lo+e.hi)/2)<55);
      if (!anchor) continue;
      const mid=(e.lo+e.hi)/2;
      for (const band of [e,{...e,lo:mid},{...e,hi:mid}]) {
        const cap=bed(band,null,tops,photo,open,true);
        if (cap && Math.abs((cap.x-anchor.x)*c+(cap.z-anchor.z)*s)<e.pitch) add(cap);
      }
    }
  }
  const addCurve=b=>{
    const q=planter(b.x,b.z,b.ux,b.uz,b.width,b.depth,b.lot,true,'grass');
    if (q.ring.some(p=>!clearBed(...p)) || reserved(q,hatches)) return false;
    if (!reserve({...q,long:q.width,wide:q.depth})) return false;
    beds.push(q);
    return true;
  };
  for (const b of curveBeds(rows,bins,photo,open,clearBed)) {
    if (addCurve(b) && b.interior) {
      const repeat=oppositeBed(b,bins,photo,clearBed);
      if (repeat) addCurve(repeat);
    }
  }
  if (!cuts.length) return plan;
  const kept=[];
  for (const row of rows) {
    let run;
    for (const p of row.stalls) {
      if (removed.has(p)) {run=null;continue;}
      if (!run) {
        run={...row,k0:p.k,stalls:[],open0:row.open0 && p.k===row.k0};
        kept.push(run);
      }
      run.k1=p.k;run.open1=row.open1 && p.k===row.k1;
      run.stalls.push(p);p.row=run;
    }
  }
  return {...plan,rows:kept,stalls:stalls.filter(p=>!removed.has(p)),walks,
    islands:[...beds,...islands.filter(i=>!reserved(i,cuts))]};
}
