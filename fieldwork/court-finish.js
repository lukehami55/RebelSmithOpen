import {contains,extent,insidePolygon} from './geography.js';
import {courtPoint} from './recreation-plan.js';

function finish(rgb) {
  if (!rgb) return null;
  const [r,g,b]=rgb;
  const light=(r+2*g+b)*.25;
  if (light<73 || light>219) return null;
  if (b-g>=5 && b-r>=13 && g-r>=3) return 'blue';
  if (r-g>=15 && r-b>=24) return 'red';
  return null;
}

// Multiple samples in each half reduce false positives from a shadow, a
// brightly coloured object or a border that doesn't cover the playing area.
export function inferCourtFinishes(plans,bounds,sample) {
  const observations=[];
  for (const [index,plan] of plans.entries()) {
    const [w,n,e,s]=plan.outline.box ?? extent(plan.outline.outer);
    if (!contains(bounds,w,n) || !contains(bounds,e,s)) continue;
    const votes={blue:[0,0],red:[0,0]};
    for (const [end,sign] of [-1,1].entries()) {
      for (const u of [.18,.36,.54,.72]) for (const v of [-.56,-.28,0,.28,.56]) {
        const tone=finish(sample(...courtPoint(plan,sign*u*plan.halfLength,v*plan.halfWidth)));
        if (tone) votes[tone][end]++;
      }
    }
    for (const [finishName,[left,right]] of Object.entries(votes)) {
      if (Math.min(left,right)<15) continue;
      observations.push({index,finish:finishName,confidence:(left+right)/40});
    }
  }
  return observations;
}

const paintedPad=rgb=>{
  if (!rgb) return false;
  const [r,g,b]=rgb;
  return g>=103 && g<=200 && g-r>=6 && g-r<=45 && b>=g-16 && b>=r-7 && b<=g+25;
};

// A resolvable dark line at the end of a court pad can suggest an elevated
// back fence. Sample both flanks so a simple turf/pad color break isn't enough.
export function inferCourtEndScreens(aprons,sample) {
  const screens=[];
  const luma=rgb=>rgb ? .21*rgb[0]+.72*rgb[1]+.07*rgb[2] : NaN;
  for (const {outer} of aprons) for (const [a,b] of [[outer[1],outer[2]],[outer[3],outer[0]]]) {
    const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if (len<10) continue;
    const dx=(b[0]-a[0])/len,dz=(b[1]-a[1])/len;
    const point=(t,o)=>[a[0]+dx*t-dz*o,a[1]+dz*t+dx*o];
    const probes=Math.floor((len-2.4)/1.6)+1;
    let best;
    for (const offset of [-1.05,-.525,0,.525,1.05]) {
      let hits=0,longest=0,run=0;
      for (let k=0;k<probes;k++) {
        const t=1.2+k*1.6;
        const center=luma(sample(...point(t,offset)));
        const left=luma(sample(...point(t,offset-1.05)));
        const right=luma(sample(...point(t,offset+1.05)));
        const hit=center>=20 && center<=132 && Math.min(left,right)-center>=7 && (left+right)*.5-center>=14;
        hits+=Number(hit);
        run=hit ? run+1 : 0;
        longest=Math.max(longest,run);
      }
      if (hits/probes>=.67 && longest>=Math.min(8,Math.ceil(probes*.44)) && (!best || hits>best.hits)) best={offset,hits};
    }
    if (best) screens.push({points:[point(.65,best.offset),point(len-.65,best.offset)],
      confidence:Math.min(.86,best.hits/probes),basis:'NAIP linear edge evidence, representative fence'});
  }
  return screens;
}

export function inferCourtAprons(plans,bounds,sample) {
  const aprons=[],assigned=new Set();
  const eligible=plans.filter(p=>p.sport==='tennis' || p.sport==='pickleball');
  for (const plan of eligible) {
    if (assigned.has(plan)) continue;
    const [x,z]=plan.center,[u,v]=plan.axis;
    const local=([a,b])=>[(a-x)*u+(b-z)*v,(b-z)*u-(a-x)*v];
    const frame=eligible.filter(other=>{
      if (assigned.has(other)) return false;
      const [a,b]=local(other.center);
      return Math.abs(other.axis[0]*u+other.axis[1]*v)>.986 &&
        Math.abs(a)<5 && Math.abs(b)<plan.halfWidth+other.halfWidth+6.5;
    });
    if (frame.length<2) continue;
    const knots=frame.flatMap(p=>p.outline.outer.map(local));
    const box=extent(knots);
    const [left,top,right,bottom]=box;
    const supports=(x,z)=>paintedPad(sample(...courtPoint(plan,x,z)));
    function extension(side) {
      const edge=box[side],along=side%2===0;
      const from=along?top:left,to=along?bottom:right;
      const sign=side<2?-1:1;
      let result=0;
      for (let m=.75;m<=7;m+=.75) {
        let hit=0,probes=0;
        for(let at=from+1.5;at<to-1;at+=1.55) {
          const a=edge+sign*m;
          probes++;
          hit+=Number(along?supports(a,at):supports(at,a));
        }
        if (hit<probes*.72) break;
        result=m;
      }
      return result;
    }
    const expansion=box.map((_,i)=>extension(i));
    if (expansion.some(n=>n<.75) || expansion.filter(n=>n>=1.5).length<3) continue;
    let shared=0,total=0;
    for (let a=left+1;a<right;a+=2) for (let b=top+1;b<bottom;b+=2) {
      const point=courtPoint(plan,a,b);
      if (frame.some(c=>insidePolygon(...point,c.outline))) continue;
      total++;
      shared+=Number(supports(a,b));
    }
    if (total<10 || shared/total<.68) continue;
    const [a,b,c,d]=box.map((value,i)=>value+expansion[i]*(i<2?-1:1));
    const outer=[[a,b],[c,b],[c,d],[a,d]].map(p=>courtPoint(plan,...p));
    if (!outer.every(p=>contains(bounds,...p))) continue;
    aprons.push({outer,holes:frame.map(c=>c.outline.outer),confidence:Math.min(.94,shared/total)});
    for (const court of frame) assigned.add(court);
  }
  return aprons;
}
