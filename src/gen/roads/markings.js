// Painted lines, bars and arrows, draped a hair above the pavement.
import {roadFinish} from './finish.js';
import {lengthOf,offsetLine,pointAt,project,samples,slice} from '../../core/line.js';
import {overlaps} from '../../data/geography.js';
import {isMinor} from './network.js';
import {paintWords} from '../ground/lots/lettering.js';
import {flareAt} from './flare.js';
import {neighbours} from './gores.js';
import {readCrossing} from '../streetscape/read-crossing.js';
import {paintBands,crosswalk,kerbReach,yieldTeeth} from '../streetscape/paint.js';
import {laneOffsets} from './lanes.js';
import {crossingOf,reachOf,tangentAt,wayAcross} from '../streetscape/crossings.js';
import {BAR_GAP,CROSSWALK} from './control.js';
import {kerbAt} from '../streetscape/sides.js';
import {surfaceOf} from './joints.js';
import {ARROW_SIZE,arrowSize,laneArrow} from './symbols.js';
import {sharedArrow} from './divided-entry.js';
import {layEdgeBreaks} from './edge-breaks.js';
import {dividerBar,mergeGuide,yieldPaint} from './turn-paint.js';
import {turnOffset} from './slip-turn.js';
import {approachStations,bayEntry,bayRun,dashRuns,joins,layWear,layoutOf,paintLines,runsOn,sideLeg} from './sections.js';
import {bayOf} from './sides.js';
import {roadLook} from '../../core/roadlook.js';

const WHITE=[.86,.86,.83],YELLOW=[.87,.62,.11];
export const LIFT=.013;

export class Paint {
  constructor(bounds,field) {
    Object.assign(this,{bounds,field,position:[],normal:[],color:[],index:[],n:[0,1,0]});
  }
  inside(x,z) {const [w,n,e,s]=this.bounds;return x>=w && x<e && z>=n && z<s;}
  vertex(x,z,c) {
    if (this.over) {
      this.position.push(x,this.over(x,z)+LIFT+.03+(this.lift ?? 0),z);
      this.n[0]=this.n[2]=0;this.n[1]=1;
    } else {
      this.position.push(x,this.level==='walk'?this.field.height(x,z)+.006:this.field.base(x,z)+LIFT+(this.lift ?? 0),z);
      if (!this.alpha) this.field.normal(x,z,this.n); // the lane sheet takes no light
    }
    this.normal.push(...this.n);
    // Old paint is told by a little of its light, which the shader takes for what the tyres have left of it (render/ground-materials.js).
    if (this.kept<1 && c[0]>.8) this.color.push(c[0]*this.kept,c[1]*this.kept,c[2]*this.kept);else this.color.push(...c);
    return this.position.length/3-1;
  }
  /** Ribbon along a line at a lateral offset. Tiles own quads by midpoint. */
  ribbon(points,offset,width,color,s0=0,s1=Infinity,shared=true) {
    const line=slice(points,s0,Math.min(s1,lengthOf(points)));
    if (line.length<2) return;
    const list=samples(line,1.6);
    for (let i=1;i<list.length;i++) {
      const a=list[i-1],b=list[i];
      const mx=(a.x+b.x)/2-(a.dz+b.dz)/2*offset,mz=(a.z+b.z)/2+(a.dx+b.dx)/2*offset;
      if (!this.inside(mx,mz) || this.covered?.(mx,mz,a.dx,a.dz,shared) || this.off?.(mx,mz)) continue;
      const v=[];
      for (const p of [a,b]) for (const o of [offset-width/2,offset+width/2]) v.push(this.vertex(p.x-p.dz*o,p.z+p.dx*o,color));
      this.index.push(v[0],v[1],v[2],v[1],v[3],v[2]);
    }
  }
  dashes(points,offset,width,color,on,off,s0=0,s1=Infinity) {
    // Lane lines give way only to the senior road; edge lines break wherever pavement is shared.
    const end=Math.min(s1,lengthOf(points));
    const period=on+off,count=Math.max(1,Math.floor((end-s0+off)/period)),start=s0+(end-s0-(count*period-off))/2;
    for (let k=0;k<count;k++) this.ribbon(points,offset,width,color,start+k*period,start+k*period+on,false);
  }
  /** A prepared symbol (roads/symbols.js: one outline, triangulated) in a local frame: forward f, right r. Each triangle is laid once. */
  shape(origin,dx,dz,sym,color) {
    if (!this.inside(origin[0],origin[1]) || this.off?.(origin[0],origin[1])) return;
    const v=sym.points.map(([f,r])=>this.vertex(origin[0]+dx*f-dz*r,origin[1]+dz*f+dx*r,color)),t=sym.triangles,P=sym.points;
    for (let i=0;i<t.length;i+=3) {
      const a=P[t[i]],b=P[t[i+1]],c=P[t[i+2]],cross=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
      if (cross<0) this.index.push(v[t[i]],v[t[i+1]],v[t[i+2]]);else this.index.push(v[t[i]],v[t[i+2]],v[t[i+1]]);
    }
  }
  /** Convex polygon in a local frame: forward f, right r. */
  polygon(origin,dx,dz,shape,color) {
    if (!this.inside(origin[0],origin[1]) || this.off?.(origin[0],origin[1])) return;
    const v=shape.map(([f,r])=>this.vertex(origin[0]+dx*f-dz*r,origin[1]+dz*f+dx*r,color));
    for (let i=2;i<v.length;i++) {
      const [a,b,c]=[shape[0],shape[i-1],shape[i]];
      const cross=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
      if (cross<0) this.index.push(v[0],v[i-1],v[i]);else this.index.push(v[0],v[i],v[i-1]);
    }
  }
  // A wide, flat quad can disappear under the crown of the road. Drape
  // transverse paint in the same short spans as longitudinal ribbons.
  // All spans share the original owner, even across a tile boundary.
  stopBar(origin,dx,dz,lo,hi,k,start,depth) {
    const count=Math.ceil((hi-lo)*Math.hypot(1,k)/1.6);
    for (let i=0;i<count;i++) {
      const a=lo+(hi-lo)*i/count,b=lo+(hi-lo)*(i+1)/count;
      const f=start+k*a,g=start+k*b;
      this.polygon(origin,dx,dz,[[f,a],[f+depth,a],[g+depth,b],[g,b]],WHITE);
    }
  }
  packet(material='paint') {
    if (!this.index.length) return null;
    const position=new Float32Array(this.position),b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
    for (let k=0;k<position.length;k+=3) for (let a=0;a<3;a++) {b[a]=Math.min(b[a],position[k+a]);b[a+3]=Math.max(b[a+3],position[k+a]);}
    return {material,position,normal:Int16Array.from(this.normal,v=>Math.round(v*32767)),uv:this.uv?new Float32Array(this.uv):null,
      color:Uint8Array.from(this.color,v=>Math.round(v*255)),...(this.alpha?{colorSize:4}:{}),index:new Uint32Array(this.index),castShadow:false,receiveShadow:true,lod:'all',bounds:b};
  }
}

// Lane-use arrows (roads/symbols.js, MUTCD proportions): `origin` is the middle of the lane at the arrow's tail; forward is travel.
function arrow(paint,origin,dx,dz,turns,size='standard') {
  paint.shape(origin,dx,dz,laneArrow(turns,size),WHITE);
}
/** Length of a lane-use arrow. */
const arrowLength=(turns,size)=>{const s=ARROW_SIZE[size],t=turns.includes('s'),k=/[lr]/.test(turns);return t && k?s.both:t?s.through:s.turn;};

/** How far from its end a shared turn lane is the left-turn pocket of the traffic that comes to a signal there (0: it is none): what queues
 *  in a cycle and no more than two fifths of the block; all of a short piece that a drive or an alley cuts off the block (far: its other arm). */
export const pocketOf=(edge,arm,far)=>{
  if (arm?.control!=='signal' || !(edge.centre>0) || edge.oneway || bayOf(edge)) return 0;
  const run=edge.length-arm.trim;
  return run>45?arm.trim+Math.min(48,run*.4):run>12 && (!far || far.control==='none')?edge.length:0;
};

function edgeLines(paint,edge,s0,s1) {
  paintLines(paint,edge,s0,s1);
  if (!edge.centre || edge.oneway || bayOf(edge)) return;
  // Arrows facing both ways in a shared turn lane, between its pockets.
  const [lo,hi]=paint.pocket ?? [0,edge.length],end=Math.min(s1,hi);
  if (lo>0) s0=Math.max(s0,lo-30);
  const size=arrowSize(edge),L=arrowLength('l',size);
  for (let d=s0+46;d<end-(hi<edge.length?16:46);d+=92) for (const sign of [1,-1]) {
    const p=pointAt(edge.points,d+sign*3.4-sign*L/2);
    arrow(paint,[p.x,p.z],p.dx*sign,p.dz*sign,'l',size);
  }
}

/** A mapped crossing that says it has no paint. */
const unmarked=tags=>tags?.['crossing:markings']==='no' || tags?.crossing==='unmarked' || tags?.crossing==='no' || tags?.crossing_ref==='none';

// Specific crossing-node instructions supplement the footway. A bare
// highway=crossing node must not erase an unmarked path or a mapped finish.
function crossingTags(way,node) {
  if (!way || !node) return node ?? way;
  const tags={...way,...node};
  if (unmarked(way) && !node['crossing:markings'] && node.crossing!=='marked') tags['crossing:markings']='no';
  return tags;
}

/** A crossing tag can continue across a refuge. Only a path that actually intersects
 * the centreline can claim the whole street, or interrupt its lane markings. */
function crossedStreet(edges,mid,path) {
  let best=null;
  for (const edge of edges) {
    if (isMinor(edge) || mid.x<edge.box[0]-edge.half-2 || mid.x>edge.box[2]+edge.half+2 || mid.z<edge.box[1]-edge.half-2 || mid.z>edge.box[3]+edge.half+2) continue;
    const q=project(edge.points,mid.x,mid.z);
    if (!q || q.distance>edge.half+1.5) continue;
    const hit=wayAcross({edge,out:true},[path],edge.length);
    if (!hit || hit.s<1 || hit.s>edge.length-1) continue;
    const {s,w}=hit,t=tangentAt(edge.points,edge.length,s);
    // At least 40 degrees across the street, excluding a path doubling back on itself.
    if (Math.abs(t[0]*w[1]-t[1]*w[0])<.64) continue;
    if (!best || q.distance<best.distance) best={edge,s,w,t,distance:q.distance};
  }
  return best;
}

function nearestCrossing(vectors,p,radius) {
  let best=null;
  for (const c of vectors.crossings ?? []) {
    if (!c.point) continue;
    const d=Math.hypot(c.point[0]-p.x,c.point[1]-p.z);
    if (d<radius) {radius=d;best=c;}
  }
  return best;
}

const ARROW={left:'l',sharp_left:'l',slight_left:'l',through:'s',right:'r',sharp_right:'r',slight_right:'r',reverse:'u'};
/** Arrows of the lanes entering a node at `arm`, as the survey gives them ('l','s','r' and their mixes), or null. */
function surveyedArrows(edge,arm,count) {
  const list=edge.turns?.[arm.end==='b'?'forward':'backward'];
  if (list?.length!==count || edge.osm && edge[arm.end].edges.some(q=>q.edge!==edge && q.edge.osm===edge.osm)) return null;
  const out=list.map(t=>{const k=[...new Set(t.map(w=>ARROW[w]).filter(Boolean))].sort((a,b)=>'lsr'.indexOf(a)-'lsr'.indexOf(b)).join('');return k || null;});
  // Every lane straight on says nothing worth painting.
  return out.some(k=>k && k!=='s')?out:null;
}

// One set of stations for the whole approach. Split pieces own their own
// arrows, even when the stop line is on a different tile.
function approachArrows(paint,edge,armOf,surfaceAt,clear) {
  const lanes=laneOffsets(edge),marks=edge.turns.marks,size=marks || edge.leftHeads?'standard':arrowSize(edge);
  for (const q of layoutOf(edge)) {
    if (!q.side) continue;
    const dir=q.dir,key=dir>0?'forward':'backward',list=lanes[key];
    const run=bayRun(edge,dir,q.side),node=run.last[run.end],arm=armOf(run.last,node,run.end);
    // An OSM way can extend inside the signal cluster. The storage ends
    // at its first stop bar, even when the survey continues across it.
    const slip=q.side===1 && node.gore && !edge.freeway && !edge.link && !edge.turns.inferred &&
      node.edges.some(o=>o.out && o.edge.link && !o.edge.freeway);
    if (!arm && !slip || arm?.inner || run.last.osm && !run.last.a.bayJoint &&
        node.edges.some(o=>o.edge!==run.last && o.edge.osm===run.last.osm &&
          !armOf(o.edge,node,o.out?'a':'b')?.inner)) continue;
    const stop=slip?0:arm.stop ?? arm.bar ?? arm.trim+1;
    const line=dir>0?edge.points:edge.points.toReversed();
    for (let i=q.side<0?0:q.index;i<(q.side<0?q.index:list.length);i++) {
      const words=edge.turns[key][i],turns=[...new Set(words.map(w=>ARROW[w]).filter(Boolean))].join('');
      if (!turns || turns.includes('s')) continue;
      const L=arrowLength(turns,size),first=stop+6,last=Math.min(run.length-run.entry-L-3,first+120);
      if (first>last) continue;
      const stations=approachStations(run,edge,q,first,last,L,marks);
      for (const station of stations) {
        if (station<first) continue;
        const tip=station-run.after,tail=tip+L;
        if (tip<0 || tail>edge.length) continue;
        const s=dir>0?edge.length-tail:tip;
        if (!clear(s,s+L).some(([a,b])=>b-a>=L-.01)) continue;
        const p=pointAt(line,edge.length-tail),o=list[i],x=p.x-p.dz*o,z=p.z+p.dx*o;
        if (!paint.inside(x,z) || paint.off?.(x,z)) continue;
        const sym=laneArrow(turns,size);
        if (!edge.bridge && [[0,0],[L/2,sym.box[1]],[L/2,sym.box[3]],[L,0]].some(([f,r])=>surfaceAt(x+p.dx*f-p.dz*r,z+p.dz*f+p.dx*r)!=='road')) continue;
        (paint.placed ??=[]).push({x:+x.toFixed(2),z:+z.toFixed(2),dx:+p.dx.toFixed(3),dz:+p.dz.toFixed(3),turns,size});
        arrow(paint,[x,z],p.dx,p.dz,turns,size);
      }
    }
  }
}

// A disappearing through lane directs traffic into its surviving neighbour.
// A turn-only lane, a ramp or an ordinary width change is not a lane drop.
function dropArrows(paint,edge,clear) {
  if (edge.link || edge.freeway || edge.rank<5 || edge.length<55 || edge.bridge) return;
  const j=joins(edge),lanes=laneOffsets(edge);
  for (const [dir,key,end] of [[1,'forward','b'],[-1,'backward','a']]) {
    const join=j[end],list=lanes[key];
    if (list.length<2 || join?.taper!=='wide' || edge[end].gore || edge.turns?.[key] || join.edge.link) continue;
    const next=laneOffsets(join.edge)[join.edge.a===edge[end]?'forward':'backward'];
    if (next.length!==list.length-1) continue;
    const line=dir>0?edge.points:edge.points.toReversed(),p=pointAt(line,edge.length);
    const other=join.edge.a===edge[end]?join.edge.points[0]:join.edge.points.at(-1);
    const lean=(other[0]-p.x)*-p.dz+(other[1]-p.z)*p.dx;
    const left=Math.abs(lean+next[0]-list[1])<Math.abs(lean+next[0]-list[0]),sign=left?1:-1;
    for (const station of [25,65]) {
      // Keep the upstream symbol beside a dash, centred on its station,
      // so the head cannot read as the next segment of a broken line.
      const from=dir>0?Math.max(0,edge.length-75):50,to=dir>0?edge.length-50:Math.min(edge.length,75);
      const runs=station>40?dashRuns(edge,from,to):[];
      const centres=runs.filter(([a,b])=>b-a>3).map(([a,b])=>dir>0?edge.length-(a+b)/2:(a+b)/2);
      const d=centres.length?centres.reduce((a,b)=>Math.abs(a-62)<Math.abs(b-62)?a:b)+3:station;
      if (d+10>edge.length) continue;
      const s=dir>0?edge.length-d:d-6;
      if (!clear(s,s+6).some(([a,b])=>b-a>=5.99)) continue;
      const t=pointAt(line,edge.length-d),o=left?list[0]:list.at(-1),origin=[t.x-t.dz*o,t.z+t.dx*o];
      const part=pts=>paint.polygon(origin,t.dx,t.dz,pts.map(([f,r])=>[f,sign*r]),WHITE);
      part([[0,-.65],[0,-.4],[4.4,.49],[4.4,.24]]);
      part([[4.5,-.25],[4.25,.94],[6,.72]]);
    }
  }
}

/**
 * Where a bay's arrows stand (metres from the junction to each arrow's tip): one about 6 m back from the stop line or crosswalk, one
 * where the bay reaches its full width (past the taper where the street gains the lane on this piece), more between on a long bay,
 * every 30-60 m with the speed. Never inside the taper, never two closer than an arrow and 12 m.
 */
/**
 * A one-way left-turn bay's arrows (metres from the junction to each tip): one 6 m back from the stop line, one where the storage
 * begins past the bay taper (sections.js bayEntry), a third between on storage longer than 150 m (MUTCD 3B.20, Fig. 3B-21:
 * near the stop line and at the bay's upstream end, not repeated along it).
 */
export function bayStations(edge,arm,stop,L) {
  const [e0,e1]=bayEntry(edge,arm.end==='b'?1:-1),taper=e1-e0,first=stop+6,last=edge.length-taper-4-L;
  if (last<first) return edge.length-2-L>=first?[first]:[];
  if (last-first<L+12) return [first];
  return last-first>150?[first,(first+last)/2,last]:[first,last];
}
export function arrowStations(edge,arm,stop,L,bay) {
  // On a long slip the turn arrows belong to the straight storage lane.
  // Keep them off the opening taper and out of the actual turn.
  if (edge.turnFit?.start>0 && edge.turns?.forward?.[0]?.includes('right')) {
    const tip=edge.turnFit.start-12;
    return [tip,tip-31,tip-62].filter(s=>s>L+20 && s<edge.length-stop-L).map(s=>edge.length-s);
  }
  const v=edge.facts?.speed ?? edge.facts?.hpms?.speed ?? (edge.rank>=6?20:13),first=stop+6;
  const node=arm.end==='a'?edge.b:edge.a,upstream=node?.edges?.find(q=>q.edge!==edge && q.edge.oneway===edge.oneway && (q.edge.name || '')===(edge.name || ''))?.edge;
  const count=e=>(e.lanes?.[0] ?? 0)+(e.lanes?.[1] ?? 0),opens=bay && upstream && count(upstream)<count(edge);
  // A way the survey tags with turn lanes may run far back from the junction: a bay's arrows stay within its likely storage (6 s of travel).
  const taper=opens?Math.max(15,Math.min(30,v*1.1)):0,full=Math.min(edge.length-taper-2-L,first+Math.max(45,v*6));
  if (full<first) return edge.length-2-L>=first?[first]:[];
  const out=[first],spacing=Math.max(30,Math.min(60,v*2.2)),room=full-first;
  if (room<L+12) return out;
  const n=Math.max(1,Math.round(room/spacing));
  for (let k=1;k<=n;k++) out.push(first+room*k/n);
  return out;
}

export function buildMarkings(network,controls,vectors,bounds,field,surfaceAt,structures=null,imagery=null,landings=[]) {
  const paint=new Paint(bounds,field),paved=structures?.paved ?? (()=>false);
  // The lane sheet: a see-through layer of its own, laid with the lane lines (sections.js laneSheet).
  if (roadLook('wear')) {paint.wear=new Paint(bounds,field);paint.wear.alpha=true;paint.wear.apart=true;paint.wear.uv=[];}
  // Nothing is painted where the pavement gave way to something else.
  const off=(x,z)=>!/^(road|parking|driveway|hard|gravel|dirt|curb)$/.test(surfaceAt(x,z)) && !paved(x,z);
  // Mapped crosswalks away from the junction arms that paint their own (drawn below): the street's lines stop a metre short of them too.
  const loose=[];
  for (const path of vectors.paths) {
    if (!path.crosswalk) continue;
    const l=lengthOf(path.points);
    if (l<4 || l>45) continue;
    const mid=pointAt(path.points,l/2);
    if ([...controls.values()].some(c=>Math.hypot(c.node.x-mid.x,c.node.z-mid.z)<30 && c.arms.some(a=>a.crosswalk &&
      (a.dir[0]*(mid.x-c.node.x)+a.dir[1]*(mid.z-c.node.z))/(Math.hypot(mid.x-c.node.x,mid.z-c.node.z) || 1)>.6))) continue;
    const street=crossedStreet(network.edges,mid,path);
    if (!street && off(mid.x,mid.z)) continue;
    loose.push({path,l,mid,street});
  }
  const painted=(edge,margin=2)=>!(isMinor(edge) && !edge.roundApproach && !edge.leg || edge.bridge && !structures?.has(edge) || edge.unpaved || [1,2].includes(roadFinish(edge)) || !overlaps(edge.box,bounds,edge.half+margin));
  const armOf=(edge,node,end)=>controls.get(node.key)?.arms.find(a=>a.edge===edge && a.end===end);
  // Where each arm's crosswalk lies (metres from the junction along the arm, the survey's crossing where mapped), first for every street:
  // a crosswalk an arm paints past its own short piece lies on the next piece of the street too.
  const crossingsOf=new Map(),across=[];
  // Paint of a crosswalk keyed `key` gives way inside every crosswalk with a lesser key (a corner where two arms' crosswalks meet; loose ones last).
  const yieldTo=key=>(x,z)=>across.some(c=>{
    if (c.key>=key) return false;
    const r=-(x-c.x)*c.dz+(z-c.z)*c.dx,f=(x-c.x)*c.dx+(z-c.z)*c.dz-c.k*r;
    return Math.abs(f)<c.half+.15 && r>-c.left && r<c.right;
  });
  // Planned a little past the tile, so a crosswalk at its edge meets the same neighbours here as in the next tile.
  for (const edge of network.edges) {
    if (!painted(edge,30)) continue;
    const crossings=new Map();
    for (const [arm,points] of [[armOf(edge,edge.a,'a'),edge.points],[armOf(edge,edge.b,'b'),edge.points.toReversed()]]) {
      if (!arm?.crosswalk) continue;
      // The same line the ramps stand at and medians open on (streetscape/crossings.js): corner to corner, the mapped crossing where there is one.
      const line=crossingOf(arm,vectors.crossings ?? []),mapped=nearestCrossing(vectors,line,Math.min(6,edge.half+2));
      const tags=crossingTags(arm.crossingTags,mapped?.tags);
      const o=pointAt(points,Math.max(0,line.s-1.375)),look=unmarked(tags)?null:readCrossing(imagery,{x:o.x,z:o.z,dx:line.dx,dz:line.dz},edge.half,tags ?? edge.streetTags);
      // As wide as the survey reads it, within the room before the stop line (control.js plans 10 ft).
      const width=Math.min(look?.width ?? 2.75,CROSSWALK),[near,far]=reachOf(line,width);
      if (look) {
        look.width=width;
        if (paint.wear && edge.lanes && !edge.bridge && !edge.turnFit && !edge.roundabout) {
          // Crossing coordinates run away from the junction at either end.
          const {forward,backward,width:w}=laneOffsets(edge),dir=arm.out?1:-1;
          if (w>=2.7 && w<=5.2) look.tracks=forward.map(o=>dir*o).concat(backward.map(o=>-dir*o));
        }
      }
      // s0: the near edge on the centreline; far: the furthest the crosswalk reaches along the street.
      const c={line,s0:line.s-width/2,look,near:line.s+near,far:line.s+far};
      crossings.set(arm,c);
      // Each crosswalk is a rectangle on its own arm (`key` orders them alike in every tile: where two meet at a corner, the lesser keeps it).
      if (look) {c.key=`${edge.id}:${arm.end}`;across.push({edge,key:c.key,x:line.x,z:line.z,dx:line.dx,dz:line.dz,k:line.k,half:width/2,left:line.left,right:line.right,reach:(far-near)/2,ends:arm.line?.ends ?? null});}
    }
    crossingsOf.set(edge,crossings);
  }
  // One set of bars on the open pavement between two refuges. Both arms keep
  // their own stop controls and approach cutbacks. An unmarked half stays so.
  for (const line of new Set(landings.map(l=>l.line).filter(c=>c.arms))) {
    const halves=line.arms.map(arm=>crossingsOf.get(arm.edge)?.get(arm));
    if (!halves.every(c=>c?.look && !c.look.rainbow && !c.look.paired && /^(continental|zebra)$/.test(c.look.style))) continue;
    const {x,z,dx,dz,width,pitch}=line;
    paint.off=off;
    crosswalk(paint,{x:x-dx*width/2,z:z-dz*width/2,dx,dz},0,{width,pitch,colour:halves[0].look.colour},line.span ?? line);
    for (const c of halves) c.joined=line;
  }
  // Kerb to kerb: each crosswalk runs on across its corner's flare to where the pavement ends or another crosswalk (as planned) begins;
  // what it reaches is known to every crosswalk that yields to it.
  const base=across.map(c=>({...c})),inBase=(c,x,z)=>{const r=-(x-c.x)*c.dz+(z-c.z)*c.dx,f=(x-c.x)*c.dx+(z-c.z)*c.dz-c.k*r;return Math.abs(f)<c.half+.15 && r>-c.left && r<c.right;};
  for (const c of across) {
    if (c.edge.bridge) continue;
    // Only over the street's own pavement (not a lot or a drive beside it), never into another way's carriageway (an adjacent approach
    // at a many-legged junction, an access), nor past the mapped crossing's ends.
    const others=network.edges.filter(e=>e!==c.edge && !e.bridge && e.box[0]<c.x+30 && e.box[2]>c.x-30 && e.box[1]<c.z+30 && e.box[3]>c.z-30);
    const street=(x,z)=>others.some(e=>{const q=project(e.points,x,z);return q && q.distance<e.half-.3 && q.s>.5 && q.s<e.length-.5;});
    const o={x:c.x-c.dx*c.half,z:c.z-c.dz*c.half,dx:c.dx,dz:c.dz},spans=kerbReach(o,c.half*2,c,(x,z)=>surfaceAt(x,z)!=='road' && !paved(x,z),(x,z)=>street(x,z) || base.some(b=>b.key!==c.key && inBase(b,x,z)));
    if (c.ends) {spans.left=Math.min(spans.left,Math.max(c.left,c.ends.left));spans.right=Math.min(spans.right,Math.max(c.right,c.ends.right));}
    c.left=spans.left;c.right=spans.right;
  }
  for (const edge of network.edges) {
    if (!painted(edge)) continue;
    // Stretches of the street clear of those crosswalks (a crosswalk runs up to 3 m one side of its line, 4.4 m wide at most), and of the
    // crosswalks other pieces paint across this one's line.
    const cuts=loose.map(({street})=>street?.edge===edge?[street.s-4.4,street.s+4.4]:null)
      .concat(across.map(c=>{
        if (c.edge===edge || c.x<edge.box[0]-edge.half-6 || c.x>edge.box[2]+edge.half+6 || c.z<edge.box[1]-edge.half-6 || c.z>edge.box[3]+edge.half+6) return null;
        const q=project(edge.points,c.x,c.z);
        return q && q.distance<edge.half+1 && Math.abs(q.dx*c.dx+q.dz*c.dz)>.8?[q.s-c.reach-1.2,q.s+c.reach+1.2]:null;
      })).filter(Boolean).sort((a,b)=>a[0]-b[0]);
    const clear=(a,b)=>{const out=[];let at=a;for (const [c0,c1] of cuts) {if (c1<=at || c0>=b) continue;if (c0>at) out.push([at,c0]);at=Math.max(at,c1);}if (at<b) out.push([at,b]);return out;};
    paint.covered=edge.oneway?neighbours(edge,network.edges):null;
    paint.over=surfaceOf(edge,structures,field);
    paint.kept=1-.14*(edge.faded ?? 0);
    // Traffic wears a deck as it wears the road before it.
    if (paint.wear) paint.wear.over=edge.bridge?paint.over:null;
    paint.off=edge.bridge?null:off;
    const A=armOf(edge,edge.a,'a'),B=armOf(edge,edge.b,'b');
    const receiving=edge.a.divider && edge.b.channelised && !edge.link;
    if (!receiving && (A?.inner || B?.inner) && ![edge.a,edge.b].some(n=>n.edges.some(q=>q.edge.roundabout))) {
      // A carriageway inside a junction carries no lines, only the crosswalk the junction lays across it.
      for (const [arm,points] of [[A,edge.points],[B,edge.points.toReversed()]]) {
        const cross=arm && crossingsOf.get(edge)?.get(arm);
        if (!cross?.look || cross.joined) continue;
        const spans=across.find(q=>q.key===cross.key),o=pointAt(points,cross.s0),{line}=cross;
        paint.avoid=yieldTo(cross.key);crosswalk(paint,{x:o.x,z:o.z,dx:line.dx,dz:line.dz},edge.half,cross.look,{k:line.k,left:spans?.left ?? line.left,right:spans?.right ?? line.right});paint.avoid=null;
      }
      continue;
    }
    // Every line, band and bar of the street stops short of its arms' crosswalks, so no paint runs into crosswalk paint.
    const crossings=crossingsOf.get(edge);
    const barred=arm=>arm.bar!=null && (arm.control==='signal' || arm.control==='stop' && (edge.rank>=5 || arm.barred));
    // The leaving half of a merge belongs to the same intersection
    // cluster, but no traffic stops on it and the crossing is on the slip.
    const continuous=arm=>arm===B && receiving || !edge.link && edge[arm.end].merge && !arm.crosswalk &&
      (edge[arm.end].channelised || arm.control==='none' && edge[arm.end].edges.some(q=>q.edge.turnFit));
    const inset=arm=>!arm || continuous(arm)?0:Math.max(arm.trim+(arm.crosswalk?5.2:arm.control==='none'?.4:1.9),(crossings.get(arm)?.far ?? -9)+1.2,barred(arm)?arm.stop-.3:0);
    for (const [a,b] of clear(A?inset(A):0,edge.length-(B?inset(B):0))) paintBands(paint,edge,a,b);
    if (edge.roundabout) continue;
    if (paint.wear) {
      paint.wear.brakeA=A && barred(A) && !continuous(A)?A.bar:null;
      paint.wear.brakeB=B && barred(B) && !continuous(B)?B.bar:null;
    }
    // Wear pays no heed to a crosswalk between two crossings, nor to a corner where nobody stops: it goes through.
    if (paint.wear) {
      const free=(e,end)=>{const arm=armOf(e,e[end],end);return !arm || arm.control==='none';};
      const on={a:runsOn(edge,'a',free),b:runsOn(edge,'b',free)};
      const from=on.a?0:Math.max(A?inset(A):0,edge.flareA?Math.min(18,edge.length*.55):0),to=on.b?0:Math.max(B?inset(B):0,edge.flareB?Math.min(18,edge.length*.55):0);
      layWear(paint,edge,from,edge.length-to,on);
    }
    if (B && edge.turnFit) mergeGuide(paint,edge,crossings.get(B),WHITE);
    const pockets=[pocketOf(edge,A,B),pocketOf(edge,B,A)];
    paint.pocket=pockets[0] || pockets[1]?[pockets[0],edge.length-pockets[1]]:null;
    for (const [a,b] of clear(Math.max(A?inset(A):0,edge.flareA?Math.min(18,edge.length*.55):0),edge.length-Math.max(B?inset(B):0,edge.flareB?Math.min(18,edge.length*.55):0))) edgeLines(paint,edge,a,b);
    paint.pocket=null;
    layEdgeBreaks(paint,edge,A?A.trim+2:0,edge.length-(B?B.trim+2:0),surfaceAt);
    for (const arm of [A,B]) {
      if (!arm || arm.control!=='none' || arm.crosswalk || !sideLeg(edge,arm.end)) continue;
      const reach=inset(arm),start=arm.end==='a';
      for (const [a,b] of clear(start?0:edge.length-reach,start?reach:edge.length)) paintLines(paint,edge,a,b,true);
    }
    // A long storage lane can run past a side street. Keep a repeated
    // arrow out of that opening even if the final stop line is far away.
    if (edge.turns) approachArrows(paint,edge,armOf,surfaceAt,
      (a,b)=>clear(Math.max(a,inset(A)),Math.min(b,edge.length-inset(B))));
    dropArrows(paint,edge,clear);
    for (const [arm,points] of [[A,edge.points],[B,edge.points.toReversed()]]) {
      if (!arm) continue;
      // Frame: travelling away from the junction along `points`; entering traffic is on the left.
      const at=d=>pointAt(points,d),{forward,backward,width}=laneOffsets(edge);
      const away=arm.out;
      const entering=edge.oneway?(away?[]:forward.map(o=>-o)):(away?backward:forward).map(o=>-o);
      const cross=crossings.get(arm);
      if (cross?.look && !cross.joined) {
        const {line}=cross,o=at(cross.s0);
        const spans=across.find(q=>q.key===cross.key);
        paint.avoid=yieldTo(cross.key);crosswalk(paint,{x:o.x,z:o.z,dx:line.dx,dz:line.dz},edge.half,cross.look,{k:line.k,left:spans?.left ?? line.left,right:spans?.right ?? line.right});paint.avoid=null;
      }
      // Bars stand behind the crosswalk: 4 ft behind it and parallel to it (MUTCD 3B.16), never ahead of where traffic is told to stop.
      const k=cross?arm.k ?? 0:0,bar=arm.bar ?? (cross?cross.s0+CROSSWALK+1.2:arm.trim+1.3);
      if (entering.length && yieldPaint(arm) && arm.control!=='signal' && !arm.edge.roundabout && arm.edge.streetTags?.junction!=='roundabout' &&
        (arm.control==='yield' || arm.control!=='stop' && arm.edge[arm.end].edges.some(q=>q.edge.roundabout || q.edge.streetTags?.junction==='roundabout') || arm.edge.streetTags?.['give_way']==='yes')) {
        const d=arm.yieldStation ?? bar,shift=edge.oneway?0:flareAt(edge,away?d:edge.length-d);
        yieldTeeth(paint,at(d),Math.min(...entering)-width/2-shift,Math.max(...entering)+width/2-shift);
      }
      if (entering.length && (arm.control==='signal' || arm.control==='stop' && (edge.rank>=5 || arm.barred))) {
        const p=at(bar),[dx,dz]=cross?[cross.line.dx,cross.line.dz]:[p.dx,p.dz];
        const lo=Math.min(...entering)-width/2,hi=Math.max(...entering)+width/2+(!edge.centre?0:bayOf(edge)?(bayOf(edge)==='forward')===(arm.end==='b')?edge.centre-.15:0:arm.control==='signal'?edge.centre*.8:0);
        const observed=dividerBar(edge,cross?.line,imagery);
        if (observed) {
          const {lo,hi,d}=observed,{line}=cross;
          const f=Math.min(d,-(cross.look?.width ?? 2.75)/2-.32);
          paint.stopBar([line.x,line.z],dx,dz,lo,hi,k,f-.13,.26);
        } else {
          // A bend or flare between the two stations can shift the bar
          // towards the crossing. Check the actual gap at BOTH lane edges
          // in the crossing frame, retaining a more conservative stop.
          const c=cross?.joined || cross?.line;
          let back=0;
          if (c && cross.look) {
            const along=dx*c.dx+dz*c.dz-c.k*(dz*c.dx-dx*c.dz);
            if (along>.7) for (const r of [lo,hi]) {
              const x=p.x+dx*k*r-dz*r-c.x,z=p.z+dz*k*r+dx*r-c.z;
              const gap=x*c.dx+z*c.dz-c.k*(z*c.dx-x*c.dz)-(c.width ?? cross.look.width)/2;
              back=Math.max(back,(BAR_GAP-gap)/along);
            }
          }
          paint.stopBar([p.x,p.z],dx,dz,lo,hi,k,back,.5);
        }
      }
      // Where traffic stops: the bar's furthest point back (a car waits behind all of it).
      const size=arrowSize(edge),stop=cross?.look || arm.control==='signal' || arm.control==='stop'?arm.stop ?? bar:arm.trim+1;
      // Where a lane's middle lies at a station (d from the junction): its offset, moved out with the entry flare of a two-way street.
      const middle=(r,d)=>edge.turnFit?.parallel!=null?-turnOffset(edge,edge.length-d,-r):
        edge.oneway || !edge.flareA && !edge.flareB?r:r+Math.sign(r)*flareAt(edge,away?d:edge.length-d);
      const lay=(r,d,turns)=>{
        const L=arrowLength(turns,size),tail=d+L,p=at(tail),o=middle(r,d+L/2),x=p.x-p.dz*o,z=p.z+p.dx*o,sym=laneArrow(turns,size);
        // The whole arrow on the street's own pavement, tail to tip and side to side.
        if (!edge.bridge && [[0,0],[L*.5,sym.box[1]],[L*.5,sym.box[3]],[L,0]].some(([f,q])=>surfaceAt(x-p.dx*f+p.dz*q,z-p.dz*f-p.dx*q)!=='road')) return;
        if (paint.inside(x,z)) (paint.placed ??=[]).push({x:+x.toFixed(2),z:+z.toFixed(2),dx:+(-p.dx).toFixed(3),dz:+(-p.dz).toFixed(3),turns,size});
        arrow(paint,[x,z],-p.dx,-p.dz,turns,size);
      };
      // The shared lane becomes a left-turn bay at a signal.
      // A bay used one way (sides.js bayOf): its arrows in the bay's middle, for the way it serves only, whatever the control.
      const bay=bayOf(edge),mid=(edge.axis ?? 0)*(away?1:-1);
      if (bay) {if ((bay==='forward')===(arm.end==='b')) for (const d of bayStations(edge,arm,stop,arrowLength('l',size))) lay(mid,d,'l');}
      else {
        const L=arrowLength('l',size),pocket=pocketOf(edge,arm,arm.end==='a'?B:A);
        if (pocket) for (const d of arrowStations(edge,arm,stop,L,false)) if (d+L<pocket) lay(mid,d,'l');
      }
      // Surveyed turn lanes (OSM turn:lanes, at the end of the mapped way) paint what each lane may do.
      const told=surveyedArrows(edge,arm,entering.length);
      if (told) {
        const roles=layoutOf(edge).filter(q=>q.side && q.dir===(away?-1:1));
        const mixed=told.map((t,i)=>!t || roles.length && (t==='s' || roles.some(q=>q.side<0?i<q.index:i>=q.index))?null:t);
        if (mixed.some(Boolean)) for (const d of arrowStations(edge,arm,stop,Math.max(...mixed.filter(Boolean).map(t=>arrowLength(t,size))),true)) {
          entering.forEach((r,i)=>{if (mixed[i]) lay(r,d,mixed[i]);});
        }
      }
      // Only the remaining through/left approach of a separated right turn.
      // The map must allow the continuation and the image must show the mark.
      if (!told && !edge.turns && !away && arm.control==='signal' && edge.b.divider && entering.length===1 &&
          edge.b.edges.some(q=>q.out && !q.edge.oneway && q.edge.name===edge.name)) {
        const L=arrowLength('ls',size),d=sharedArrow(imagery,at,entering[0],stop+4,edge.length);
        if (d!=null) {
          const tip=Math.min(d,edge.length-L-.15);
          lay(entering[0],tip,'ls');
          // An independent, full-width right turn beside the observed
          // shared arrow. Align the tails in the same approach frame.
          if (edge.pocketCentre!=null && tip+L>edge.length-6)
            lay(-edge.pocketCentre,tip+L-arrowLength('r',size),'r');
        }
      }
    }
  }
  paint.over=paint.covered=null;paint.kept=1;
  paint.off=off;
  for (const e of network.edges) if (e.accessGuide?.path) {
    const {path,arrows,hub,splitter}=e.accessGuide;
    paint.dashes(path,0,.2,WHITE,.61,1.22);
    for (const [p,dx,dz,turn] of arrows) arrow(paint,p,dx,dz,turn);
    paint.polygon(hub,1,0,splitter,[.68,.68,.64]);
  }
  // Tooled joints in walks: streetscape/assemble.js, along the walks as planned.
  // Mapped crosswalks away from planned arms: across the street they cross, kerb to kerb, its bars with its traffic, leaning along the
  // mapped path where that crosses aslant. Clipped to the pavement like every other crosswalk.
  for (const {path,l,mid,street} of loose) {
    const tags=crossingTags(path.streetTags ?? path.tags,nearestCrossing(vectors,mid,Math.min(6,l*.55))?.tags);
    if (unmarked(tags)) continue;
    if (street) {
      const {edge,s,t,w}=street,q=pointAt(edge.points,s),wt=w[0]*t[0]+w[1]*t[1],wn=w[1]*t[0]-w[0]*t[1];
      const k=Math.max(-.84,Math.min(.84,wt/wn)),obs=readCrossing(imagery,{x:q.x,z:q.z,dx:t[0],dz:t[1]},edge.half,tags),width=obs.width ?? 2.75;
      const right=kerbAt(edge,s,1),left=kerbAt(edge,s,-1);
      paint.off=edge.bridge?null:off;
      paint.avoid=yieldTo('~');crosswalk(paint,{x:q.x-t[0]*width/2,z:q.z-t[1]*width/2,dx:t[0],dz:t[1]},edge.half,obs,{k,left,right});paint.avoid=null;
      continue;
    }
    // No street under it (a lot, a drive): along the path's own chord, never bending with it.
    // Its bars run across the path (with the traffic it crosses), its lines along it.
    const a=path.points[0],b=path.points.at(-1),chord=Math.hypot(b[0]-a[0],b[1]-a[1]) || 1,w=[(b[0]-a[0])/chord,(b[1]-a[1])/chord];
    const p={x:mid.x+w[1]*1.375,z:mid.z-w[0]*1.375,dx:-w[1],dz:w[0]};
    // Walking routes across service entrances are often unmarked. Preserve
    // the crossing and ramps without inventing bars on clear, blank asphalt.
    const look=readCrossing(imagery,p,l/2,tags);
    const access=!tags?.crossing && !tags?.['crossing:markings'] && look.style==='continental' &&
      network.edges.some(e=>e.cls==='service' && !e.bridge && overlaps(e.box,[mid.x,mid.z,mid.x,mid.z],l/2) &&
        wayAcross({edge:e,out:true},[path],e.length));
    if (access && look.confidence===0) continue;
    paint.off=off;
    paint.avoid=yieldTo('~');
    if (access) {
      // A sliver of visible pavement between two aprons does not support
      // a zebra. Require a coherent row before emitting inferred paint.
      const bars=[];
      crosswalk({off,avoid:paint.avoid,polygon:(...args)=>bars.push(args)},p,l/2,look);
      if (bars.length>=3) for (const bar of bars) paint.polygon(...bar);
    } else crosswalk(paint,p,l/2,look);
    paint.avoid=null;
  }
  paint.off=null;
  return paint;
}
// Complete the mapped rail kit's X on ordinary approaches with room for the warning: the R either side of it, where rails/index.js sites it.
export function railLetters(paint,approaches) {
  for (const {sign,lanes,width,mark,street,total,span} of approaches) {
    if (span) continue;
    if (mark+street.at<3 || mark+street.at>total-3) continue;
    const q=pointAt(street.points,mark+street.at),dx=q.dx*sign,dz=q.dz*sign;
    for (const lane of lanes) for (const side of [-1,1]) {
      const o=lane+side*Math.min(1.12,width*.30),size=Math.min(.57,width*.17);
      paintWords(paint,{x:q.x-dz*o-dx*size*.95,z:q.z+dx*o-dz*size*.95,dx,dz,lines:['R'],size},WHITE);
    }
  }
}
export {WHITE,YELLOW,offsetLine};
