import {project} from '../../core/line.js';
import {lightness} from '../recreation/palette.js';

// A lane-width concrete divider can sit against either side of the gap.
// Read one continuous band beside a surveyed left lane, even when the
// opposite carriageway is split at a slip. Never follow individual pixels.
const pocket=e=>e.lanes?.[0]>=3 && !!e.turns?.forward?.[0]?.length && e.turns.forward[0].every(v=>/left|reverse/.test(v));

// The lane addition can fall at the end of a short feeder. If its
// concrete continues straight through the joint, use that stretch for
// the taper and leave the surveyed lane at its full width.
function feeder(runs,e,first) {
  if (!e.a || first.dir<0 || first.s>1) return [];
  const before=runs.find(({edge,open,run})=>edge.b===e.a && !open[1] && run.length>=8 && edge.name===e.name &&
    edge.lanes?.[0]+1===e.lanes[0] && edge.length>=16 && edge.length<=32);
  if (!before || before.run.some(q=>q.gap<5.5 || q.gap>6.6 || q.nx*first.q.nx+q.nz*first.q.nz<.99)) return [];
  const last=before.run.at(-1);
  if (Math.hypot(last.mx-first.q.mx,last.mz-first.q.mz)>.3) return [];
  return before.run.slice(0,-1).map(q=>({q,s:q.s-last.s,dir:1}));
}

export function medianShoulders(runs,imagery) {
  if (!imagery?.color) return [];
  const groups=new Map(),out=[];
  for (const {edge,run,open} of runs) for (const q of run) {
    const own=pocket(edge),other=pocket(q.twin);
    if (own===other || edge.medianPocket || q.twin.medianPocket) continue;
    const e=own?edge:q.twin;
    if (e.length<36 || e.length>135 || e.oneway<0 || !e.name || edge.name!==q.twin.name) continue;
    if (!groups.has(e)) groups.set(e,[]);
    const s=own?q.s:project(e.points,q.mx,q.mz).s;
    groups.get(e).push({q,s,dir:own?1:-1,mouth:own?open[1] && q===run.at(-1):open[0] && q===run[0]});
  }
  for (const [e,rows] of groups) {
    rows.sort((a,b)=>a.s-b.s);
    const start=rows[0].s,end=rows.at(-1).s,wide=rows.every(({q})=>q.gap>=5.5 && q.gap<=6.6);
    if (end-start<34 || !rows.some(({q})=>q.gap>3.6) || rows.some(({s},i)=>i && s-rows[i-1].s>4.5)) continue;
    // A wide gap takes an extension of the usual turn bay only where
    // the surveyed pocket leads all the way to an opening.
    if (wide ? !rows.at(-1).mouth || end-start<72 : rows.some(({q})=>q.gap<2.75 || q.gap>=4.6)) continue;
    if (wide) rows.unshift(...feeder(runs,e,rows[0]));
    for (const side of wide?[-1]:[1,-1]) {
      const at=({q,dir},d)=>{
        const t=(d-q.gap/2)*dir*side;
        return [q.mx+q.nx*t,q.mz+q.nz*t];
      };
      let votes=0;
      for (const row of rows) {
        const level=d=>{
          const p=at(row,d),c=imagery.color(...p);
          return c && !(imagery.ndvi?.(...p)>.12)?lightness(c):NaN;
        };
        const band=[level(.75),level(1.5),level(2.25)];
        if (!band.every(Number.isFinite)) continue;
        const mid=band.sort((a,b)=>a-b)[1];
        const base=level(-1.25),far=level(row.q.gap-.2);
        if (mid>150 && mid>Math.max(base,far)+7) votes++;
      }
      if (votes<rows.length*.6) continue;
      // Only add pavement. The existing lanes, crossings and any
      // wider bay cuts keep priority over this shoulder.
      const inside=[],outside=[];
      for (const row of rows) {
        const {s,q}=row;
        const taper=Math.min(1,(s-rows[0].s)/(wide?24:12),rows.at(-1).mouth?1:(end-s)/12);
        const width=wide?3.4:Math.max(0,q.gap-3.2);
        inside.push(at(row,q.gap-width*taper));
        outside.push(at(row,q.gap+.4));
      }
      out.push({outer:[...inside,...outside.reverse()]});
      break;
    }
  }
  return out;
}
