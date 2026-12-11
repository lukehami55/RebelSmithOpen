// Painted lines, bars and arrows, draped a hair above the pavement.
import {lengthOf,offsetLine,pointAt,project,samples,slice} from '../../core/line.js';
import {overlaps} from '../../data/geography.js';
import {isMinor} from './network.js';
import {paintWords} from '../ground/lots/lettering.js';
import {flareAt} from './flare.js';
import {neighbours} from './gores.js';
import {readCrossing} from '../streetscape/read-crossing.js';
import {paintBands,crosswalk,yieldTeeth} from '../streetscape/paint.js';
import {laneOffsets} from './lanes.js';
import {surfaceOf} from './joints.js';
import {ARROW_SIZE,arrowSize,laneArrow} from './symbols.js';
import {paintLines} from './sections.js';
import {roadLook} from '../../core/roadlook.js';

const WHITE=[.86,.86,.83],YELLOW=[.87,.62,.11];
const LIFT=.013;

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
      this.field.normal(x,z,this.n);
    }
    this.normal.push(...this.n);
    this.color.push(...c);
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
  packet(material='paint') {
    if (!this.index.length) return null;
    const position=new Float32Array(this.position),b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
    for (let k=0;k<position.length;k+=3) for (let a=0;a<3;a++) {b[a]=Math.min(b[a],position[k+a]);b[a+3]=Math.max(b[a+3],position[k+a]);}
    return {material,position,normal:Int16Array.from(this.normal,v=>Math.round(v*32767)),uv:null,
      color:Uint8Array.from(this.color,v=>Math.round(v*255)),...(this.alpha?{colorSize:4}:{}),index:new Uint32Array(this.index),castShadow:false,receiveShadow:true,lod:'all',bounds:b};
  }
}

// Lane-use arrows (roads/symbols.js, MUTCD proportions): `origin` is the middle of the lane at the arrow's tail; forward is travel.
function arrow(paint,origin,dx,dz,turns,size='standard') {
  paint.shape(origin,dx,dz,laneArrow(turns,size),WHITE);
}
/** Length of a lane-use arrow. */
const arrowLength=(turns,size)=>{const s=ARROW_SIZE[size],t=turns.includes('s'),k=/[lr]/.test(turns);return t && k?s.both:t?s.through:s.turn;};

function edgeLines(paint,edge,s0,s1) {
  paintLines(paint,edge,s0,s1);
  if (!edge.centre || edge.oneway) return;
  // Arrows facing both ways in a shared turn lane.
  const end=Math.min(s1,edge.length);
  const size=arrowSize(edge),L=arrowLength('l',size);
  for (let d=s0+46;d<end-46;d+=92) for (const sign of [1,-1]) {
    const p=pointAt(edge.points,d+sign*3.4-sign*L/2);
    arrow(paint,[p.x,p.z],p.dx*sign,p.dz*sign,'l',size);
  }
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

/**
 * Where a bay's arrows stand (metres from the junction to each arrow's tip): one about 6 m back from the stop line or crosswalk, one
 * where the bay reaches its full width (past the taper where the street gains the lane on this piece), more between on a long bay,
 * every 30-60 m with the speed. Never inside the taper, never two closer than an arrow and 12 m.
 */
export function arrowStations(edge,arm,stop,L,bay) {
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

export function buildMarkings(network,controls,vectors,bounds,field,surfaceAt,structures=null,imagery=null) {
  const paint=new Paint(bounds,field),paved=structures?.paved ?? (()=>false);
  // (roads-y3 wear) Tyre tracks: their own see-through layer (colour and alpha per vertex), laid with the lane lines (sections.js).
  if (roadLook('wear')) {paint.wear=new Paint(bounds,field);paint.wear.alpha=true;}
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
    loose.push({path,l,mid});
  }
  const painted=edge=>!(isMinor(edge) && !edge.roundApproach || edge.bridge && !structures?.has(edge) || edge.unpaved || !overlaps(edge.box,bounds,edge.half+2));
  const armOf=(edge,node,end)=>controls.get(node.key)?.arms.find(a=>a.edge===edge && a.end===end);
  // Where each arm's crosswalk lies (metres from the junction along the arm, the survey's crossing where mapped), first for every street:
  // a crosswalk an arm paints past its own short piece lies on the next piece of the street too.
  const crossingsOf=new Map(),across=[];
  // Paint of a crosswalk keyed `key` gives way inside every crosswalk with a lesser key (a corner where two arms' crosswalks meet; loose ones last).
  const yieldTo=key=>(x,z)=>across.some(c=>c.key<key && Math.abs((x-c.x)*c.dx+(z-c.z)*c.dz)<c.half+.15 && Math.abs(-(x-c.x)*c.dz+(z-c.z)*c.dx)<c.wide);
  for (const edge of network.edges) {
    if (!painted(edge)) continue;
    const crossings=new Map();
    for (const [arm,points] of [[armOf(edge,edge.a,'a'),edge.points],[armOf(edge,edge.b,'b'),edge.points.toReversed()]]) {
      if (!arm?.crosswalk) continue;
      const at=d=>pointAt(points,d),mapped=nearestCrossing(vectors,at(arm.trim+2.5),Math.min(11,edge.half+4));
      let s0=arm.trim+1.1;
      if (mapped) {const q=project(points,...mapped.point);if (q.distance<edge.half && q.s>1) s0=Math.max(0,q.s-1.375);}
      const look=mapped?.tags?.['crossing:markings']!=='no'?readCrossing(imagery,at(s0),edge.half,mapped?.tags ?? edge.streetTags):null;
      const c={s0,look,far:s0+(look?.width ?? 2.75)};
      crossings.set(arm,c);
      // Each crosswalk is a rectangle on its own arm (`key` orders them alike in every tile: where two meet at a corner, the lesser keeps it).
      if (look) {const m=at((c.s0+c.far)/2);c.key=`${edge.id}:${arm.end}`;across.push({edge,key:c.key,x:m.x,z:m.z,dx:m.dx,dz:m.dz,half:(c.far-c.s0)/2,wide:edge.half});}
    }
    crossingsOf.set(edge,crossings);
  }
  for (const edge of network.edges) {
    if (!painted(edge)) continue;
    // Stretches of the street clear of those crosswalks (a crosswalk runs up to 3 m one side of its line, 4.4 m wide at most), and of the
    // crosswalks other pieces paint across this one's line.
    const cuts=loose.map(({mid})=>{const q=project(edge.points,mid.x,mid.z);return q && q.distance<edge.half+1.5 && Math.abs(q.dx*mid.dx+q.dz*mid.dz)<.6?[q.s-4.4,q.s+4.4]:null;})
      .concat(across.map(c=>{
        if (c.edge===edge || c.x<edge.box[0]-edge.half-6 || c.x>edge.box[2]+edge.half+6 || c.z<edge.box[1]-edge.half-6 || c.z>edge.box[3]+edge.half+6) return null;
        const q=project(edge.points,c.x,c.z);
        return q && q.distance<edge.half+1 && Math.abs(q.dx*c.dx+q.dz*c.dz)>.8?[q.s-c.half-1.2,q.s+c.half+1.2]:null;
      })).filter(Boolean).sort((a,b)=>a[0]-b[0]);
    const clear=(a,b)=>{const out=[];let at=a;for (const [c0,c1] of cuts) {if (c1<=at || c0>=b) continue;if (c0>at) out.push([at,c0]);at=Math.max(at,c1);}if (at<b) out.push([at,b]);return out;};
    paint.covered=edge.oneway?neighbours(edge,network.edges):null;
    paint.over=surfaceOf(edge,structures,field);
    paint.off=edge.bridge?null:off;
    const A=armOf(edge,edge.a,'a'),B=armOf(edge,edge.b,'b');
    if ((A?.inner || B?.inner) && ![edge.a,edge.b].some(n=>n.edges.some(q=>q.edge.roundabout))) continue;
    // Every line, band and bar of the street stops short of its arms' crosswalks, so no paint runs into crosswalk paint.
    const crossings=crossingsOf.get(edge);
    const inset=arm=>!arm?0:Math.max(arm.trim+(arm.crosswalk?5.2:arm.control==='none'?.4:1.9),(crossings.get(arm)?.far ?? -9)+1.2);
    for (const [a,b] of clear(A?inset(A):0,edge.length-(B?inset(B):0))) paintBands(paint,edge,a,b);
    if (edge.roundabout) continue;
    for (const [a,b] of clear(Math.max(A?inset(A):0,edge.flareA?Math.min(18,edge.length*.55):0),edge.length-Math.max(B?inset(B):0,edge.flareB?Math.min(18,edge.length*.55):0))) edgeLines(paint,edge,a,b);
    for (const [arm,points] of [[A,edge.points],[B,edge.points.toReversed()]]) {
      if (!arm) continue;
      // Frame: travelling away from the junction along `points`; entering traffic is on the left.
      const at=d=>pointAt(points,d),{forward,backward,width}=laneOffsets(edge);
      const away=arm.out;
      const entering=edge.oneway?(away?[]:forward.map(o=>-o)):(away?backward:forward).map(o=>-o);
      const cross=crossings.get(arm);
      if (cross?.look) {paint.avoid=yieldTo(cross.key);crosswalk(paint,at(cross.s0),edge.half,cross.look);paint.avoid=null;}
      // Bars stand behind the crosswalk.
      const bar=cross?Math.max(arm.trim+4.9,cross.far+1):arm.trim+1.3;
      if (entering.length && arm.control!=='signal' && !arm.edge.roundabout && arm.edge.streetTags?.junction!=='roundabout' &&
        (arm.control==='yield' || arm.edge[arm.end].edges.some(q=>q.edge.roundabout || q.edge.streetTags?.junction==='roundabout') || arm.edge.streetTags?.['give_way']==='yes')) {
        const d=bar,shift=edge.oneway?0:flareAt(edge,away?d:edge.length-d);
        yieldTeeth(paint,at(d),Math.min(...entering)-width/2-shift,Math.max(...entering)+width/2-shift);
      }
      if (entering.length && (arm.control==='signal' || arm.control==='stop' && edge.rank>=5)) {
        const p=at(bar);
        const lo=Math.min(...entering)-width/2,hi=Math.max(...entering)+width/2+(edge.centre && arm.control==='signal'?edge.centre*.8:0);
        paint.polygon([p.x,p.z],p.dx,p.dz,[[0,lo],[.5,lo],[.5,hi],[0,hi]],WHITE);
      }
      const size=arrowSize(edge),stop=cross?.look || arm.control==='signal' || arm.control==='stop'?bar:arm.trim+1;
      // Where a lane's middle lies at a station (d from the junction): its offset, moved out with the entry flare of a two-way street.
      const middle=(r,d)=>edge.oneway || !edge.flareA && !edge.flareB?r:r+Math.sign(r)*flareAt(edge,away?d:edge.length-d);
      const lay=(r,d,turns)=>{
        const L=arrowLength(turns,size),tail=d+L,p=at(tail),o=middle(r,d+L/2),x=p.x-p.dz*o,z=p.z+p.dx*o,sym=laneArrow(turns,size);
        // The whole arrow on the street's own pavement, tail to tip and side to side.
        if (!edge.bridge && [[0,0],[L*.5,sym.box[1]],[L*.5,sym.box[3]],[L,0]].some(([f,q])=>surfaceAt(x-p.dx*f+p.dz*q,z-p.dz*f-p.dx*q)!=='road')) return;
        if (paint.inside(x,z)) (paint.placed ??=[]).push({x:+x.toFixed(2),z:+z.toFixed(2),dx:+(-p.dx).toFixed(3),dz:+(-p.dz).toFixed(3),turns,size});
        arrow(paint,[x,z],-p.dx,-p.dz,turns,size);
      };
      // The shared lane becomes a left-turn bay at a signal.
      if (edge.centre && arm.control==='signal' && edge.length>arm.trim+45) for (const d of arrowStations(edge,arm,stop,arrowLength('l',size),false)) lay(0,d,'l');
      // Surveyed turn lanes (OSM turn:lanes, at the end of the mapped way) paint what each lane may do.
      const told=surveyedArrows(edge,arm,entering.length);
      if (told) for (const d of arrowStations(edge,arm,stop,Math.max(...told.filter(Boolean).map(t=>arrowLength(t,size))),true)) entering.forEach((r,i)=>{if (told[i]) lay(r,d,told[i]);});
      // No surveyed turn lanes: no arrows (what a lane may do is not guessed; a shared centre lane's bay is painted above).
    }
  }
  paint.over=paint.covered=paint.off=null;
  // Tooled joints in walks: streetscape/assemble.js, along the walks as planned.
  // Mapped crosswalk centrelines away from planned arms.
  for (const {path,l,mid} of loose) {
    const p={x:mid.x-mid.dz*1.375,z:mid.z+mid.dx*1.375,dx:mid.dz,dz:-mid.dx};
    const tags=nearestCrossing(vectors,mid,Math.min(6,l*.55))?.tags ?? path.streetTags;
    if (tags?.['crossing:markings']==='no') continue;
    const obs=readCrossing(imagery,p,l/2,tags);
    if (obs.style!=='continental' || obs.confidence>.7) {
      paint.avoid=yieldTo('~');crosswalk(paint,p,l/2,obs);paint.avoid=null;continue;
    }
    for (let s=.9;s<l-.6;s+=1.22) {
      const p=pointAt(path.points,s);
      paint.polygon([p.x,p.z],p.dx,p.dz,[[-.3,-1.35],[.3,-1.35],[.3,1.35],[-.3,1.35]],WHITE);
    }
  }
  return paint;
}
// Complete the mapped rail kit's X on ordinary approaches with room for the warning.
export function railLetters(paint,rails) {
  for (const {edge,from,to,at} of rails?.crossings ?? []) {
    if (isMinor(edge) || edge.half<2.6 || at[0].track.kind==='tram') continue;
    const {forward,backward,width}=laneOffsets(edge);
    for (const [s,sign,lanes,c] of [[from,1,forward,at[0]],[to,-1,edge.oneway?[]:backward,at.at(-1)]]) {
      const mark=s-sign*(24+4.6/Math.max(.45,c.sin));
      if (mark<3 || mark>edge.length-3) continue;
      const q=pointAt(edge.points,mark),dx=q.dx*sign,dz=q.dz*sign;
      for (const lane of lanes) for (const side of [-1,1]) {
        const o=lane+side*Math.min(1.12,width*.35);
        paintWords(paint,{x:q.x-dz*o-dx*.55,z:q.z+dx*o-dz*.55,dx,dz,lines:['R'],size:.57},WHITE);
      }
    }
  }
}
export {WHITE,YELLOW,offsetLine};
