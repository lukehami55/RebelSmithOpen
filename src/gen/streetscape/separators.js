import {dist,pointAt,project} from '../../core/line.js';
import {designSpeed} from '../roads/gores.js';
import {laneOffsets} from '../roads/offsets.js';
import {railApproaches} from '../rails/index.js';
import {centreLine} from '../roads/marking-rules.js';

const ease=t=>{const u=Math.max(0,Math.min(1,t));return u*u*(3-2*u);};
const leftPocket=e=>e.turns?.forward?.[0]?.length && e.turns.forward[0].every(v=>/left|reverse/.test(v));
const waysOf=list=>[...new Set(list.flatMap(r=>[r.edge,...r.run.map(q=>q.twin)]))];

// The transition from a double centre line to a poured island, then a
// narrower refuge beside an exclusive turn pocket. Only a short, straight
// split ending in one opening can take this piece. Both sides must fit.
export function splitRefuge(list,imagery) {
  if (!imagery || !list.some(r=>r.open.some(Boolean))) return null;
  const ways=waysOf(list),start=ways.find(e=>e.parting?.a!=null);
  if (!start || !ways.some(e=>e.parting?.b!=null && e.b===start.a)) return null;
  const bays=ways.filter(leftPocket);
  if (bays.length!==1 || ways.some(e=>e.oneway<0 || e.facts?.unmarked || e.name!==start.name)) return null;
  const bay=bays[0],node=start.a,rows=list.flatMap(r=>r.run);
  const ends=list.flatMap(r=>[r.open[0] && r.run[0],r.open[1] && r.run.at(-1)]).filter(Boolean);
  if (ends.length!==1 || rows.some(q=>q.gap<2.8 || q.gap>7.5)) return null;
  const tip=ends[0];
  // A pocket already occupying the inside lane moves the gap midpoint
  // half a lane toward the opposite carriageway. Recover the approach
  // axis before fitting the taper, otherwise the lane is counted twice.
  const shift=tip.gap<4.5?1.65:0;
  const p=pointAt(bay.points,bay.length);
  const vx=tip.mx-node.x-p.dz*shift,vz=tip.mz-node.z+p.dx*shift,L=Math.hypot(vx,vz);
  if (L<96 || L>175 || Math.hypot(bay.b.x-tip.mx,bay.b.z-tip.mz)>16) return null;
  const dx=vx/L,dz=vz/L;
  const at=(s,r)=>[node.x+dx*s-dz*r,node.z+dz*s+dx*r];
  const along=(x,z)=>(x-node.x)*dx+(z-node.z)*dz;
  const across=(x,z)=>(z-node.z)*dx-(x-node.x)*dz;
  // Do not claim an edge that continues through another opening or bends
  // out of the frame. A divided road with a planted middle keeps its bed.
  if (ways.some(e=>[e.points[0],e.points.at(-1)].some(([x,z])=>along(x,z)<-4 || along(x,z)>L+12)) ||
      rows.some(q=>Math.abs(across(q.mx,q.mz)+shift*ease((along(q.mx,q.mz)-L+74)/32))>1.2)) return null;
  const nose=Math.ceil(designSpeed(start)*2.3/3)*3,end=L-15;
  const storage=Math.min(30,Math.max(18,end-along(bay.a.x,bay.a.z))),taper=end-storage;
  if (nose<24 || taper-nose<36) return null;
  // The outside edge opens 1.5 m, then holds while the bay-side edge
  // moves 1.5 m over 24 m. Both changes have horizontal end tangents.
  const section=s=>{
    const w=ease((s-nose-1.2)/18),b=ease((s-taper+24)/24);
    return [-1.2-.3*w-.45*b,1.2+.3*w-1.95*b];
  };
  // Score the entire proposed hard top against both running surfaces.
  // Variations in individual pixels never move the nose or either edge.
  const tone=p=>{const c=imagery.color(...p);return c && (c[0]+2*c[1]+c[2])/4;};
  let bright=0,total=0;
  for (let s=nose+2;s<end-1;s+=2) {
    const [a,b]=section(s),mid=at(s,(a+b)/2),l=tone(at(s,a-2)),r=tone(at(s,b+2)),m=tone(mid);
    if (l==null || r==null || m==null) continue;
    if ((imagery.ndvi?.(...mid) ?? 0)>.18) return null;
    if (m>Math.max(l,r)+10) bright++;
    total++;
  }
  if (total<(end-nose)*.35 || bright<total*.5) return null;
  const outer=[],back=[],lines=[[],[]],bars=[];
  for (let s=0;s<=nose;s++) {
    const h=.13+1.27*ease(s/nose);
    lines[0].push(at(s,-h));lines[1].push(at(s,h));
    if (s>=nose*.4 && s%6===0 && s<nose-2) {
      const near=.13+1.27*ease((s-h)/nose),far=.13+1.27*ease((s+h)/nose);
      bars.push([at(s-h,-near),at(s+h,far)]);
    }
  }
  // Semicircular caps tangent to both constant width sections.
  const cap=(s,r,m,sign)=>{for (let j=0;j<=12;j++) {
    const t=j*Math.PI/12;
    outer.push(at(s+sign*r*Math.sin(t),m-sign*r*Math.cos(t)));
  }};
  cap(nose+1.2,1.2,0,-1);
  for (let s=nose+1.5;s<end-.75;s++) {
    const [a,b]=section(s);
    outer.push(at(s,a));back.push(at(s,b));
  }
  cap(end-.75,.75,-1.2,1);
  outer.push(...back.reverse());
  return {ways,outer,lines,bars,nose,end};
}

// Where a flush left pocket ends before a light-rail reservation, the
// straight opposing edge already supplies the yellow line. Do not add a
// second one following the pocket's changing lane count.
export function railPocket(list,crossings) {
  const ways=waysOf(list),out=[];
  for (const {edge,at} of crossings) {
    if (!edge?.oneway || !edge.name || !ways.includes(edge) || !at.some(q=>q.track?.kind==='light_rail')) continue;
    const p=pointAt(edge.points,0);
    for (const e of ways) {
      if (!leftPocket(e) || e.name!==edge.name || e.length>100 || e.facts?.unmarked) continue;
      const q=pointAt(e.points,e.length/2);
      const ahead=(p.x-q.x)*p.dx+(p.z-q.z)*p.dz;
      const lateral=(q.x-p.x)*p.dz-(q.z-p.z)*p.dx;
      if (ahead<0 || ahead>110 || lateral<3 || lateral>26 || q.dx*p.dx+q.dz*p.dz>-.94) continue;
      const beside=list.filter(r=>r.edge===e || r.run.some(v=>v.twin===e));
      if (beside.every(r=>r.run.every(v=>v.gap<6))) out.push(e);
    }
  }
  return out;
}

// Two or three short width samples may form the same flare. Fit one
// rounded nose across all of them, from the flush seam to the wide bed.
export function bedNose(rows) {
  const a=rows[0],b=rows.at(-1),L=Math.hypot(b.mx-a.mx,b.mz-a.mz);
  if (L<6 || L>24 || b.gap<5 || b.gap<a.gap+1 || a.nx*b.nx+a.nz*b.nz<.98) return null;
  const at=(s,r)=>[a.mx+(b.mx-a.mx)*s/L+b.nx*r,a.mz+(b.mz-a.mz)*s/L+b.nz*r];
  const upper=[],lower=[],radius=1.2,join=1.05+radius;
  // The preceding pour overlaps by 1 m. Its edge stops just before the tip.
  for (let i=0;i<=12;i++) {
    const t=i*Math.PI/12;
    upper.push(at(join-radius*Math.sin(t),-radius*Math.cos(t)));
  }
  for (let i=1;i<=16;i++) {
    const t=i/16,s=join+(L-join)*t,w=radius+(b.gap/2+.4-radius)*ease(t);
    upper.push(at(s,w));lower.push(at(s,-w));
  }
  return {outer:[...upper,...lower.reverse()]};
}

// Low modular separator on the unmarked two-lane approach. Use exactly
// the no-passing line's datum and railApproaches' skew-aware stop station.
// A central bright band on both approaches is evidence for a post run.
export function railSeparators(tile) {
  const out=[];
  for (const c of tile.railPlan?.crossings ?? []) {
    const e=c.edge;
    if (!tile.imagery || !e || e.oneway || e.single || e.bridge || e.tunnel || e.centre || e.median ||
        e.lanes?.[0]!==1 || e.lanes[1]!==1 || c.at.some(q=>q.track.kind!=='standard_gauge' || q.sin<.75)) continue;
    const {width,forward,backward}=laneOffsets(e),offset=(forward[0]-backward[0])/2;
    if (width<3.1-1e-6 || e.half-Math.abs(offset)<3.3 || centreLine(e,2*width,1)) continue;
    const groups=[];
    for (const {stop,sign,mark} of railApproaches(c)) {
      const modules=[];
      const station=d=>{
        const s=stop-sign*d,p=pointAt(e.points,s);
        return {x:p.x-p.dz*offset,z:p.z+p.dx*offset,yaw:Math.atan2(-p.dz,p.dx),s};
      };
      for (let d=2;d<=18 && d<Math.abs(mark-stop)-6;d+=2.05) {
        const p=station(d);
        if (p.s<(e.trimA ?? 0)+3 || p.s>e.length-(e.trimB ?? 0)-3 ||
            (tile.vectors.paths ?? []).some(w=>w.crosswalk && project(w.points,p.x,p.z)?.distance<3) ||
            (tile.vectors.crossings ?? []).some(w=>dist(w.point ?? w,[p.x,p.z])<3)) break;
        modules.push(p);
      }
      if (modules.length>=4) groups.push(modules);
    }
    if (groups.length!==2) continue;
    const supported=group=>{
      let votes=0;
      for (const {s} of group) {
        const p=pointAt(e.points,s),light=r=>{
          const c=tile.imagery.color(p.x-p.dz*r,p.z+p.dx*r);
          return c?(c[0]+c[1]+c[2])/3:NaN;
        };
        // Allow a common photo/road registration error of up to 1.5 m.
        if ([-1.5,-.75,0,.75,1.5].some(r=>{
          const u=r+offset;
          return light(u)>Math.max(light(u-1.5),light(u+1.5))+7;
        })) votes++;
      }
      return votes>=group.length/3;
    };
    if (!groups.every(supported)) continue;
    for (const group of groups) for (const [k,{x,z,yaw}] of group.entries()) {
      if (tile.surfaceAt(x,z)!=='road') continue;
      out.push({kind:'street.separator',x,z,yaw,box:[1,.15],h:.13});
      if (k%2===0 || k===group.length-1) out.push({kind:'street.flexPost',x,z,yaw,variant:3,dy:.11,box:[.06,.06],h:.84});
    }
  }
  return out;
}
