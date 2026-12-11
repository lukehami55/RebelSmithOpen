// Local pieces chosen before the road is offset. No raster coordinates enter the alignment.
import {dist,lengthOf,pointAt,project,slice} from '../../core/line.js';
import {span} from './curves.js';
import {designSpeed,taperLength} from './gores.js';
import {asPlanned} from '../streets2/section.js';

function setLine(e,points) {
  if (e.phase) e.phase.scale*=e.length/lengthOf(points);
  e.points=points;e.length=lengthOf(points);
  e.box=points.reduce((b,[x,z])=>[Math.min(b[0],x),Math.min(b[1],z),Math.max(b[2],x),Math.max(b[3],z)],[Infinity,Infinity,-Infinity,-Infinity]);
}
const major=e=>e.rank>=5 && !e.link && !e.bridge && !e.freeway && !e.roundabout && !e.roundApproach;
const parallel=(a,b)=>a.dx*b.dx+a.dz*b.dz;

/** A divided arterial's uncounted approach to a median crossover. Require a surveyed
 * exclusive left on the opposite approach at the same opening, an outgoing
 * cross street, matching through counts and clear room for a lane plus refuge.
 * Split before alignment so pavement, median, markings and routing all see it. */
export function completeApproaches(edges,imagery) {
  for (const e of edges.slice()) {
    const h=e.facts?.hpms,n=e.lanes?.[0];
    if (!major(e) || !e.oneway || !e.name || n<2 || e.length<240 || e.turns?.forward ||
        h?.ft!==2 || h.lanes!==2*n || h.turnL>2 || e.facts.lanes || e.facts.fwd || e.facts.back ||
        e.facts.placement || !asPlanned(e) || e.laneSpec.some(l=>!['lane','shoulder'].includes(l.kind))) continue;
    const across=e.b.edges.filter(q=>q.edge!==e && !q.edge.link && !q.edge.oneway && q.edge.rank>=5 && q.edge.length<32);
    if (across.length!==1) continue;
    const cross=across[0],far=cross.out?cross.edge.b:cross.edge.a;
    const twin=q=>q.edge.oneway && q.edge.name===e.name && q.edge.cls===e.cls && major(q.edge);
    const facing=far.edges.find(q=>!q.out && twin(q))?.edge,other=far.edges.find(q=>q.out && twin(q))?.edge;
    if (!facing || !other || facing.turns?.inferred || facing.lanes[0]!==n+1 || other.lanes[0]!==n ||
        !facing.turns?.forward?.[0]?.includes('left') || facing.turns.forward[0].some(v=>!/left|reverse/.test(v)) ||
        !far.edges.some(q=>q.edge!==cross.edge && q.edge.name!==e.name && q.edge.rank>=4 && !q.edge.link && (!q.edge.oneway || q.out))) continue;
    const lane=e.laneSpec.find(l=>l.kind==='lane'),w=lane.to-lane.from;
    const storage=Math.max(90,Math.min(135,Math.round(designSpeed(e)*6/5)*5));
    const taper=taperLength(w,designSpeed(e));
    if (e.length-storage<taper || w<2.9 || w>3.8) continue;
    // Follow the opposing departure across a slip merge, sampling the gap
    // over the entire proposed pocket. A narrow or diverging median vetoes it.
    const departure=[other,...other.b.edges.filter(q=>q.out && twin(q)).map(q=>q.edge)];
    let fits=true;
    for (let d=5;d<storage+taper;d+=5) {
      const p=pointAt(e.points,e.length-d);
      if (!departure.some(o=>{
        const q=project(o.points,p.x,p.z);
        return q && q.s>.01 && q.s<o.length-.01 && parallel(p,q)<-.96 &&
          (q.x-p.x)*-p.dz+(q.z-p.z)*p.dx<0 && q.distance>=e.half+o.half+w+1.2 && q.distance<26;
      })) {fits=false;break;}
    }
    if (!fits) continue;
    const s=e.length-storage,head=slice(e.points,0,s),tail=slice(e.points,s,e.length);
    const node={key:e.id+'~bay',x:tail[0][0],z:tail[0][1],edges:[],bayJoint:true};
    const first=e.laneSpec.indexOf(lane);
    const laneSpec=e.laneSpec.map((l,i)=>{
      const offset=i<first?-w/2:w/2;
      return {...l,from:l.from+offset,to:l.to+offset};
    });
    laneSpec.half=e.half+w/2;
    laneSpec.splice(first,0,{kind:'lane',dir:1,from:lane.from-w/2,to:lane.from+w/2});
    const forward=[['left'],...Array.from({length:n},()=>[])];
    // A curbside turn bay may serve even a short access road. The national
    // through count excludes it. Require the exit AND repeated arrowheads
    // in an independent strip of pavement outside the through lanes.
    const p=pointAt(e.points,e.length);
    const exit=e.b.edges.some(q=>{
      const o=q.edge;
      if (!q.out || o.link || o===cross.edge || o.length<12 || o.service==='driveway') return false;
      const t=pointAt(o.points,Math.min(10,o.length));
      return p.dx*t.dz-p.dz*t.dx>.77;
    });
    const marks=exit && outerTurnMarks(tail,storage,w*(n+1)/2,imagery);
    if (marks) {
      const i=first+n+1;
      laneSpec.forEach((l,k)=>{const d=k<i?-w/2:w/2;l.from+=d;l.to+=d;});
      const from=laneSpec[i-1].to;
      laneSpec.splice(i,0,{kind:'lane',dir:1,from,to:from+w});
      laneSpec.half+=w/2;
      forward.push(['right']);
    }
    const pocket={...e,id:node.key+'>'+e.b.key,a:node,half:laneSpec.half,laneSpec,lanes:[forward.length,0],
      turns:{forward,inferred:true,...(marks?{marks}:{})},length:storage,
      phase:{...e.phase,at:e.phase.at+e.phase.dir*s*e.phase.scale}};
    e.b.edges.find(q=>q.edge===e).edge=pocket;
    e.b=node;node.edges.push({edge:e,out:false},{edge:pocket,out:true});
    e.length=s;setLine(e,head);setLine(pocket,tail);edges.push(pocket);
  }
}

// Vote in the carriageway frame. Look for a bright head toward the kerb,
// a narrower stem behind and ordinary pavement in front and on both sides.
// Isolated cars, long edge stripes and a uniformly pale walk cannot vote.
export function outerTurnMarks(path,length,offset,imagery) {
  if (!imagery?.color) return false;
  const rows=[],rgb=[];
  for (let d=18;d<length-9;d+=.5) {
    const p=pointAt(path,length-d),row=[];
    for (let i=-5;i<=5;i++) {
      const r=offset+i*.3,x=p.x-p.dz*r,z=p.z+p.dx*r,c=imagery.color(x,z,rgb);
      const l=c && !(imagery.ndvi?.(x,z)>.13)?(c[0]+c[1]+c[2])/3:0;
      row.push(l);
    }
    rows.push(row);
  }
  if (rows.filter(r=>r.every(v=>v>65)).length<rows.length*.8) return false;
  let first=null;
  for (let i=4;i<rows.length-8;i++) {
    const floor=rows.slice(i-4,i+9).flat().sort((a,b)=>a-b)[62];
    if (floor<85) continue;
    const lit=(k,j,t)=>rows[i+k][j]>Math.max(156,floor+t);
    for (let j=2;j<=5;j++) {
      if (!lit(0,j+3,21) || !lit(0,j+4,17) || lit(-3,j+3,10) || lit(4,j+3,10)) continue;
      if ([1,2,3,4,5,6].filter(k=>lit(k,j,8) || lit(k,j-1,8)).length<4) continue;
      if (first!=null && i-first>=32) return [18+first*.5,18+i*.5];
      first??=i;
    }
  }
  return false;
}

// A short diagonal between two long tangents (or two arcs of the same
// curvature) is a shift only if the approach and departure predict the same
// lateral step. No intersections, branches, width changes or abrupt turns.
export function fitShifts(edges) {
  const unit=(a,b)=>{const l=dist(a,b);return [(b[0]-a[0])/l,(b[1]-a[1])/l];};
  const cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
  const probe=(line,s)=>{const p=pointAt(line,s);return [p.x,p.z];};
  const end=(line,s)=>{
    const a=probe(line,s+20),b=probe(line,s+10),c=probe(line,s);
    const u=unit(a,b),v=unit(b,c),k=cross(u,v)/10;
    return {p:c,t:unit(a,c),k};
  };
  for (const e of edges) {
    if (!major(e) || e.length<6 || e.length>36 || e.a.edges.length!==2 || e.b.edges.length!==2) continue;
    const [a,b]=[e.a,e.b].map(n=>n.edges.find(q=>q.edge!==e));
    if (![a,b].every(q=>q && major(q.edge) && q.edge.length>110 && q.edge.name===e.name && q.edge.cls===e.cls &&
      q.edge.oneway===e.oneway && String(q.edge.lanes)===String(e.lanes) && Math.abs(q.edge.half-e.half)<.2)) continue;
    const A=a.out?a.edge.points:a.edge.points.toReversed(),B=b.out?b.edge.points:b.edge.points.toReversed();
    // Both lines read from the joint outward. Estimate offset about the
    // bisector, which cancels the sagitta on a constant radius bend.
    const l=end(A,18),r=end(B,18),t=unit(r.t,l.t),chord=[r.p[0]-l.p[0],r.p[1]-l.p[1]];
    const step=Math.abs(cross(t,chord)),k=(l.k-r.k)/2;
    const expected=(dist(l.p,r.p)+20)*k;
    if (step<1.6 || step>4.6 || Math.abs(l.k+r.k)>.0015 || Math.abs(k)>.004 ||
        Math.abs(cross(l.t,r.t.map(x=>-x))-expected)>.04 || Math.abs(cross(t,unit(e.points[0],e.points.at(-1))))<.065) continue;
    const reach=Math.max(24,(taperLength(step,designSpeed(e))-e.length)/2);
    if (reach+22>Math.min(a.edge.length,b.edge.length)/2) continue;
    const P=probe(A,reach),Q=probe(B,reach),u=unit(probe(A,reach+3),probe(A,reach-3)),v=unit(probe(B,reach-3),probe(B,reach+3));
    const length=reach*2+e.length;
    const path=[P,...span(P,u,k,length,Q,v,k,length)],total=lengthOf(path),cut=total*reach/length;
    const left=[...slice(path,0,cut).reverse(),...slice(A,reach,a.edge.length).slice(1)];
    const right=[...slice(path,total-cut,total),...slice(B,reach,b.edge.length).slice(1)];
    setLine(a.edge,a.out?left:left.reverse());setLine(b.edge,b.out?right:right.reverse());
    setLine(e,slice(path,cut,total-cut));
    [e.a.x,e.a.z]=e.points[0];[e.b.x,e.b.z]=e.points.at(-1);
  }
}
