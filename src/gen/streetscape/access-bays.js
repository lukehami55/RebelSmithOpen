import {pointAt} from '../../core/line.js';
import {layoutOf,sidesAt} from '../roads/sections.js';

export const BAY_REACH=95,WALK=1.85;

// The right edge stripe can break across the merge. Require a stripe
// near the return, a long gap of bare asphalt and sustained paint again.
function mergeGap(photo,point,cut,end) {
  let last,paint=0,blank=0,run=0,stop;
  for (let d=Math.floor(cut)-5;d<end;d++) {
    const level=r=>{
      const c=photo.color(...point(d,r));
      return c?(c[0]+c[1]+c[2])/3:NaN;
    };
    const a=level(-1.25),b=level(1.25),peak=Math.max(level(-.5),level(-.25),level(0),level(.25));
    if (peak>Math.max(a,b)+18) {
      if (stop!=null) {
        if (++run>=6) return {stop,resume:d-run+1};
      } else {
        if (d>cut+5) return;
        last=d;
        paint++;
        blank=0;
      }
    } else {
      run=0;
      if (paint>=3 && Math.abs(a-b)<18 && Math.abs(peak-a)<15 && ++blank>=10)
        stop=last+.5;
    }
  }
}

// A wide shoulder, or a turning lane? Look for a lane of the same asphalt
// as the through road followed by the pale band of an attached walk. A car,
// stripe or local shadow can spoil a section, but cannot supply a whole bay.
function pavedWidth(photo,at,off) {
  const rgb=[];
  const level=d=>{
    const p=at(off+d),c=photo.color(...p,rgb);
    const green=photo.ndvi(...p);
    if (!c || !Number.isFinite(green) || green>=.11 || Math.max(...c)-Math.min(...c)>26) return NaN;
    return (c[0]+c[1]+c[2])/3;
  };
  const base=level(-1.3);
  if (!(base>45 && base<180)) return;
  for (const d of [.8,1.6,2.45]) if (!(Math.abs(level(d)-base)<26)) return;
  for (const d of [3,3.25,3.5,3.75]) {
    if (level(d)>base+31 && level(d+.6)>base+40 && level(d+1)>base+32) return d;
  }
}

// Distance along the arterial is measured away from the driveway, on
// either side. Fit a constant section and one smooth taper back to the
// existing kerb, including any widening already supplied by the next road.
export function accessBay(edge,sign,cut,photo) {
  if (!edge?.lanes || !photo?.color || !photo.ndvi || edge.bridge || edge.tunnel || edge.freeway ||
      edge.length<cut+26 || edge.lanes[0]<2 || edge.turns?.forward?.at(-1)?.some(t=>/right/.test(t))) return;
  const lines=layoutOf(edge),line=lines.find(q=>q.group==='right');
  if (!line || lines.some(q=>q.side===1) || edge.half-line.off>2.2) return;
  const station=d=>sign<0?edge.length-d:d;
  const axis=d=>pointAt(edge.points,station(d)),start=axis(0);
  const at=(q,r)=>[q.x-q.dz*r,q.z+q.dx*r];
  const widths=[],limit=Math.min(BAY_REACH,edge.length);
  let last=cut;
  for (let d=cut+2;d<limit && d-last<=(widths.length>=5?12:8);d+=2) {
    const q=axis(d);
    if (q.dx*start.dx+q.dz*start.dz<.998) break;
    const width=pavedWidth(photo,r=>at(q,r),line.off);
    if (!width) continue;
    widths.push(width);
    last=d;
  }
  if (widths.length<7 || widths.length*2<(last-cut)*.6) return;
  const width=Math.max(3.25,widths.sort((a,b)=>a-b)[widths.length>>1]);
  const end=Math.min(limit,last+24),full=Math.min(last,end-14);
  if (full<cut+10) return;
  const curb=[],inside=[],outside=[];
  for (let i=0,n=Math.ceil((end-cut)/2);i<=n;i++) {
    const d=cut+(end-cut)*i/n,q=axis(d),rim=sidesAt(edge,station(d))[1];
    if (q.dx*start.dx+q.dz*start.dz<.998) return;
    const t=Math.max(0,(d-full)/(end-full)),k=1-t*t*(3-2*t);
    const r=rim+Math.max(0,line.off+width-rim)*k;
    curb.push(at(q,r));
    inside.push(at(q,edge.half-.4));
    outside.push(at(q,r+WALK));
  }
  const bay={outer:[...inside,...curb.toReversed()],walk:{outer:[...curb,...outside.reverse()]},width,full,end};
  if (sign>0) {
    const gap=mergeGap(photo,(d,r)=>at(axis(d),line.off+r),cut,last);
    if (gap) bay.merge={edge,gap};
  }
  // The through stripe is also the boundary of the turn lane. Centre the
  // upstream arrow in the full-width reach, before the dashed turn guide.
  if (sign<0 && full-cut>=18) {
    const q=axis((full+cut)/2+1.22);
    bay.arrow=[at(q,line.off+width/2),q.dx,q.dz,'r'];
  }
  return bay;
}
