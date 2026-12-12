// A single parking aisle can change width and direction several times.
// Read each shoulder separately, measuring distance along the bay centres
// so a bend does not squeeze the inside row or spread the outside one.
import {lengthOf,offsetLine,pointAt,roundCorners,samples} from '../../../core/line.js';
import {overlaps} from '../../../data/geography.js';
import {insideAny} from './grid.js';
import {corners} from './stalls.js';
import {straightRuns} from './aisles.js';

function frameOf(line,side) {
  const length=lengthOf(line);
  return t=>{
    const {x,z}=pointAt(line,t);
    const a=pointAt(line,Math.max(0,t-5)),b=pointAt(line,Math.min(length,t+5));
    const d=Math.hypot(b.x-a.x,b.z-a.z) || 1,ux=(b.x-a.x)/d,uz=(b.z-a.z)/d;
    return {x,z,ux,uz,fx:-uz*side,fz:ux*side};
  };
}

// Look for the faint repeated white edges of an empty row, including
// signals weaker than a single bright stripe. Reject long shadow edges
// by clipping the vote of any one column before folding at bay pitch.
function stripes(frame,start,end,image) {
  const rgb=[0,0,0],cols=[],seen=[];
  for (let t=start;t<=end;t+=.4) {
    const {x,z,fx,fz,ux,uz}=frame(t);
    const votes=[];
    let shade=0;
    for (let j=-2;j<=2;j++) {
      const light=u=>{
        const c=image.color(x+j*fx+u*ux,z+j*fz+u*uz,rgb);
        return c?(c[0]+c[1]+c[2])/3:NaN;
      };
      const v=light(0),a=light(-.8),b=light(.8);
      if (v<65) shade++;
      votes.push(v>65 && Math.abs(a-b)<22?Math.max(-10,Math.min(10,v-(a+b)/2)):0);
    }
    cols.push(votes);
    seen.push(shade>=3 || votes.filter(v=>v>2).length>=2);
  }
  let best={score:0};
  const re=new Float64Array(5),im=new Float64Array(5);
  for (let pitch=2.55;pitch<=3.42;pitch+=.02) {
    const k=2*Math.PI/pitch;
    re.fill(0);im.fill(0);
    for (let i=0;i<cols.length;i++) {
      const c=Math.cos(i*.4*k),s=Math.sin(i*.4*k);
      for (let j=0;j<5;j++) {re[j]+=cols[i][j]*c;im[j]+=cols[i][j]*s;}
    }
    for (const angle of [0,15,-15,30,-30]) {
      const shear=Math.tan(angle*Math.PI/180),sin=Math.cos(angle*Math.PI/180),width=pitch*sin;
      if (width<2.54 || width>2.96) continue;
      let x=0,z=0;
      for (let j=0;j<5;j++) {
        const t=-(j-2)*shear*k,c=Math.cos(t),s=Math.sin(t);
        x+=re[j]*c-im[j]*s;z+=re[j]*s+im[j]*c;
      }
      const score=Math.hypot(x,z)/(5*cols.length)/(1+Math.abs(width-2.74)+(angle ? .45 : 0));
      if (score>best.score) best={score,pitch,phase:Math.atan2(z,x)/k,shear,sin};
    }
  }
  // A short stretch of paint must not populate a long bare apron. Allow
  // a few worn dividers. A shadow or a parked vehicle can hide a stripe.
  best.support=t=>{
    const i=Math.round((t-start)/.4);
    return seen.slice(Math.max(0,i-10),i+11).some(Boolean);
  };
  return best;
}

function shoulders(lot,road,image) {
  const rows=[],way=roundCorners(road.points,18,2);
  for (const side of [-1,1]) {
    const line=offsetLine(way,side*5.9),length=lengthOf(line),frame=frameOf(line,side);
    let start=null;
    for (let t=2;t<=length+2;t+=2) {
      const p=frame(t),inLot=d=>insideAny(lot.polys,p.x+p.fx*d,p.z+p.fz*d);
      // One bay between a travel lane and a mapped kerb. An open
      // apron beyond either side belongs to the regular lot planner.
      if (t<length && inLot(-6) && inLot(-2) && inLot(1.8) && !inLot(5.6) && !inLot(-18)) {
        start??=t;continue;
      }
      if (start===null) continue;
      const lo=start,hi=t-2;
      start=null;
      if (hi-lo<35) continue;
      const a=frame(lo),b=frame(hi),m=frame((lo+hi)/2);
      if (Math.min(a.ux*m.ux+a.uz*m.uz,b.ux*m.ux+b.uz*m.uz,a.ux*b.ux+a.uz*b.uz)>.965) continue;
      const fit=stripes(frame,lo,hi,image);
      if (fit.score<.2) continue;
      const {pitch,phase,shear,sin}=fit,stalls=[],depth=5.4/sin;
      // Neighbours use the very same divider, even as curvature changes.
      const divider=(p,d)=>[p.x+d*(p.fx+shear*p.ux),p.z+d*(p.fz+shear*p.uz)];
      for (let k=0;;k++) {
        const s=lo+phase+(k+.5)*pitch;
        if (s>hi) break;
        const p=frame(s),a=frame(lo+phase+k*pitch),b=frame(lo+phase+(k+1)*pitch);
        const curvature=((b.fx-a.fx)*p.ux+(b.fz-a.fz)*p.uz)/pitch;
        if (Math.abs(curvature)>1/21 || !fit.support(s)) continue;
        const kitQuad=[divider(a,2.7),divider(b,2.7),divider(b,-2.7),divider(a,-2.7)];
        stalls.push({...p,fx:(p.fx+shear*p.ux)*sin,fz:(p.fz+shear*p.uz)*sin,kitQuad,
          depth,pitch,k,angled:!!shear,slant:!!shear,support:true,paired:false});
      }
      if (stalls.length>=10) rows.push(...runs(stalls,side,fit.score));
    }
  }
  return rows;
}

function runs(stalls,head,score) {
  const rows=[];
  for (let i=0;i<stalls.length;i++) {
    const start=i;
    while (stalls[i+1]?.k===stalls[i].k+1) i++;
    if (i-start>=2) rows.push({head,score,stalls:stalls.slice(start,i+1)});
  }
  return rows;
}

// A tow vehicle and a boat trailer need a long bay, a wider travel lane
// and a turn at each end. Require a mapped launch near a long aisle with
// that much room on both sides. Keep ordinary car lots by the shore.
function trailerRows(lot,road,ramps) {
  const rows=[],depth=12.4,pitch=4,sin=Math.sqrt(.75);
  for (const {ax,az,dx:ux,dz:uz,length} of straightRuns(road.points,45)) {
    if (!ramps.some(r=>Math.min(Math.hypot(ax-r.x,az-r.z),Math.hypot(ax+ux*length-r.x,az+uz*length-r.z))<85)) continue;
    const pair=[];
    for (const head of [-1,1]) {
      const stalls=[],offset=head*(3.8+depth*sin/2);
      for (let k=0;k*pitch<length-14;k++) {
        const s=7+k*pitch;
        const p={x:ax+ux*s-uz*offset,z:az+uz*s+ux*offset,ux,uz,
          fx:-head*uz*sin+ux*.5,fz:head*ux*sin+uz*.5,k,pitch,depth,kind:'tow',
          angled:true,slant:true,support:true,long:depth-1};
        if (corners(p).every(([x,z])=>insideAny(lot.polys,x,z))) stalls.push(p);
      }
      if (stalls.length>=6) pair.push({head,stalls,score:1});
    }
    if (pair.length===2) for (const row of pair) rows.push(...runs(row.stalls,row.head,1));
  }
  return rows;
}

export function aisleBays(tile,lot) {
  if (!lot.mapped || !lot.whole || lot.area<800 || lot.area>16000 || /gravel|dirt|unpaved|grass/.test(lot.surface)) return null;
  const ramps=(tile.ruralPlan ?? []).filter(r=>r.ramp).map(r=>r.ramp);
  const drives=(tile.vectors.roads ?? []).filter(r=>r.cls==='service' && r.service==='parking_aisle' &&
    !r.bridge && !r.tunnel && overlaps(r.box,lot.box) && r.box[2]-r.box[0]<420 && r.box[3]-r.box[1]<420 && lengthOf(r.points)>40 &&
    samples(r.points,12).filter(p=>insideAny(lot.polys,p.x,p.z)).length>=4);
  if (drives.length!==1) return null;
  const road=drives[0];
  const tow=ramps.length?trailerRows(lot,road,ramps):[];
  if (tow.length) return {key:lot.key+'|tow',rows:tow,tow:true};
  if (!tile.imagery || road.points.length<5 || lengthOf(road.points)<65) return null;
  const rows=shoulders(lot,road,tile.imagery);
  return rows.length?{key:lot.key+'|shoulder',rows}:null;
}
