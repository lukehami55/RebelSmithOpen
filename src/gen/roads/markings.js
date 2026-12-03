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

const WHITE=[.86,.86,.83],YELLOW=[.87,.62,.11];
const LIFT=.013;

export class Paint {
  constructor(bounds,field) {
    Object.assign(this,{bounds,field,position:[],normal:[],color:[],index:[],n:[0,1,0]});
  }
  inside(x,z) {const [w,n,e,s]=this.bounds;return x>=w && x<e && z>=n && z<s;}
  vertex(x,z,c) {
    if (this.over) {
      this.position.push(x,this.over(x,z)+LIFT+.015+(this.lift ?? 0),z);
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
      if (!this.inside(mx,mz) || this.covered?.(mx,mz,a.dx,a.dz,shared)) continue;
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
  /** Convex polygon in a local frame: forward f, right r. */
  polygon(origin,dx,dz,shape,color) {
    if (!this.inside(origin[0],origin[1])) return;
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
      color:Uint8Array.from(this.color,v=>Math.round(v*255)),index:new Uint32Array(this.index),castShadow:false,receiveShadow:true,lod:'all',bounds:b};
  }
}

// Arrow outlines: forward is travel direction. Stem plus head, built of convex parts.
const stem=(f0,f1,w=.14,r=0)=>[[f0,r-w/2],[f1,r-w/2],[f1,r+w/2],[f0,r+w/2]];
function arrow(paint,origin,dx,dz,turns) {
  const part=shape=>paint.polygon(origin,dx,dz,shape,WHITE);
  part(stem(-1.5,turns.includes('s')?.6:.55));
  if (turns.includes('s')) part([[.5,-.4],[1.6,0],[.5,.4]]);
  for (const [k,side] of [['l',-1],['r',1]]) if (turns.includes(k)) {
    part([[.15,0],[.55,0],[.75,side*.45],[.5,side*.5]]);
    part([[.95,side*.42],[.2,side*.5],[.52,side*1.05]]);
  }
}

function edgeLines(paint,edge,s0,s1) {
  const pts=edge.points,{forward,backward,width}=laneOffsets(edge);
  if (edge.oneway) {
    const left=forward[0]-width/2,right=forward.at(-1)+width/2;
    for (let i=1;i<forward.length;i++) paint.dashes(pts,forward[i]-width/2,.11,WHITE,3.05,9.15,s0,s1);
    if (edge.rank>=5 || edge.link) {
      if (edge.half>2.6) paint.ribbon(pts,Math.max(left,-edge.half+.35),.11,YELLOW,s0,s1);
      paint.ribbon(pts,Math.min(right,edge.half-(edge.curbed?.75:.45)),.11,WHITE,s0,s1);
    }
    return;
  }
  const quiet=edge.cls==='residential' || edge.cls==='living_street' || edge.cls==='unclassified' && !edge.rural;
  if (quiet || edge.half<2.9) return;
  if (edge.centre) {
    // Shared turn lane: solid outside, broken inside, arrows facing both ways.
    const c=edge.centre/2,end=Math.min(s1,edge.length);
    for (const side of [-1,1]) {
      paint.ribbon(pts,side*c,.11,YELLOW,s0,s1);
      paint.dashes(pts,side*(c-.22),.11,YELLOW,3.05,9.15,s0,s1);
    }
    for (let d=s0+46;d<end-46;d+=92) for (const sign of [1,-1]) {
      const p=pointAt(pts,d+sign*3.4);
      arrow(paint,[p.x,p.z],p.dx*sign,p.dz*sign,'l');
    }
  } else if (edge.rural && edge.rank<=5) paint.dashes(pts,0,.11,YELLOW,3.05,9.15,s0,s1);
  else for (const o of [-.13,.13]) paint.ribbon(pts,o,.11,YELLOW,s0,s1);
  for (const [list,sign] of [[forward,1],[backward,-1]]) {
    for (let i=1;i<list.length;i++) paint.dashes(pts,sign*(list[i]-width/2),.11,WHITE,3.05,9.15,s0,s1);
    const edgeLine=list.at(-1)+width/2;
    if (edge.rural || edge.half-edgeLine>.75) paint.ribbon(pts,sign*Math.min(edgeLine,edge.half-.35),.11,WHITE,s0,s1);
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

export function buildMarkings(network,controls,vectors,bounds,field,surfaceAt,structures=null,imagery=null) {
  const paint=new Paint(bounds,field);
  for (const edge of network.edges) {
    if (isMinor(edge) && !edge.roundApproach || edge.bridge && !structures?.has(edge) || edge.unpaved || !overlaps(edge.box,bounds,edge.half+2)) continue;
    paint.covered=edge.oneway?neighbours(edge,network.edges):null;
    paint.over=edge.bridge?(x,z)=>structures.height(edge,x,z):null;
    const armAt=(node,end)=>controls.get(node.key)?.arms.find(a=>a.edge===edge && a.end===end);
    const A=armAt(edge.a,'a'),B=armAt(edge.b,'b');
    if ((A?.inner || B?.inner) && ![edge.a,edge.b].some(n=>n.edges.some(q=>q.edge.roundabout))) continue;
    const inset=arm=>!arm?0:arm.trim+(arm.crosswalk?5.2:arm.control==='none'?.4:1.9);
    paintBands(paint,edge,A?inset(A):0,edge.length-(B?inset(B):0));
    if (edge.roundabout) continue;
    edgeLines(paint,edge,Math.max(A?inset(A):0,edge.flareA?Math.min(18,edge.length*.55):0),edge.length-Math.max(B?inset(B):0,edge.flareB?Math.min(18,edge.length*.55):0));
    for (const [arm,points] of [[A,edge.points],[B,edge.points.toReversed()]]) {
      if (!arm) continue;
      // Frame: travelling away from the junction along `points`; entering traffic is on the left.
      const at=d=>pointAt(points,d),{forward,backward,width}=laneOffsets(edge);
      const away=arm.out;
      const entering=edge.oneway?(away?[]:forward.map(o=>-o)):(away?backward:forward).map(o=>-o);
      if (arm.crosswalk) {
        const p=at(arm.trim+1.1),mid=at(arm.trim+2.5);
        const mapped=nearestCrossing(vectors,mid,Math.min(11,edge.half+4));
        if (mapped) {
          const q=project(points,...mapped.point);
          if (q.distance<edge.half && q.s>1) Object.assign(p,at(Math.max(0,q.s-1.375)));
        }
        if (mapped?.tags?.['crossing:markings']!=='no') crosswalk(paint,p,edge.half,readCrossing(imagery,p,edge.half,mapped?.tags ?? edge.streetTags));
      }
      if (entering.length && arm.control!=='signal' && !arm.edge.roundabout && arm.edge.streetTags?.junction!=='roundabout' &&
        (arm.control==='yield' || arm.edge[arm.end].edges.some(q=>q.edge.roundabout || q.edge.streetTags?.junction==='roundabout') || arm.edge.streetTags?.['give_way']==='yes')) {
        const d=arm.trim+(arm.crosswalk?4.9:1.3),shift=edge.oneway?0:flareAt(edge,away?d:edge.length-d);
        yieldTeeth(paint,at(d),Math.min(...entering)-width/2-shift,Math.max(...entering)+width/2-shift);
      }
      if (entering.length && (arm.control==='signal' || arm.control==='stop' && edge.rank>=5)) {
        const p=at(arm.trim+(arm.crosswalk?4.9:1.3));
        const lo=Math.min(...entering)-width/2,hi=Math.max(...entering)+width/2+(edge.centre && arm.control==='signal'?edge.centre*.8:0);
        paint.polygon([p.x,p.z],p.dx,p.dz,[[0,lo],[.5,lo],[.5,hi],[0,hi]],WHITE);
      }
      // The shared lane becomes a left-turn bay at a signal.
      if (edge.centre && arm.control==='signal' && edge.length>arm.trim+45) for (const d of [10,24]) {
        const p=at(arm.trim+d);
        arrow(paint,[p.x,p.z],-p.dx,-p.dz,'l');
      }
      if (arm.control==='signal' && entering.length>1 && edge.length>arm.trim+40) {
        for (const d of [12,30]) entering.forEach((r,i)=>{
          const p=at(arm.trim+d);
          const turns=i===0 && !edge.centre?(entering.length>2 || edge.oneway?'l':'ls'):i===entering.length-1?'sr':'s';
          arrow(paint,[p.x-p.dz*r,p.z+p.dx*r],-p.dx,-p.dz,turns);
        });
      }
    }
  }
  paint.over=paint.covered=null;
  // Tooled joints in mapped concrete walks.
  paint.level='walk';
  for (const path of vectors.paths) {
    if (path.crosswalk || path.bridge || /asphalt|gravel|dirt|unpaved|ground/.test(path.surface) || !(path.sidewalk || path.cls==='footway')) continue;
    const l=lengthOf(path.points),half=path.width?Math.min(3,path.width/2):.8;
    for (let s=.75;s<l;s+=1.5) {
      const p=pointAt(path.points,s);
      if (surfaceAt(p.x,p.z)==='sidewalk') paint.polygon([p.x,p.z],p.dx,p.dz,[[-.007,-half],[.007,-half],[.007,half],[-.007,half]],[.2,.195,.185]);
    }
  }
  paint.level=null;
  // Mapped crosswalk centrelines away from planned arms.
  for (const path of vectors.paths) {
    if (!path.crosswalk) continue;
    const l=lengthOf(path.points);
    if (l<4 || l>45) continue;
    const mid=pointAt(path.points,l/2);
    if ([...controls.values()].some(c=>Math.hypot(c.node.x-mid.x,c.node.z-mid.z)<30 && c.arms.some(a=>a.crosswalk &&
      (a.dir[0]*(mid.x-c.node.x)+a.dir[1]*(mid.z-c.node.z))/(Math.hypot(mid.x-c.node.x,mid.z-c.node.z) || 1)>.6))) continue;
    const p={x:mid.x-mid.dz*1.375,z:mid.z+mid.dx*1.375,dx:mid.dz,dz:-mid.dx};
    const tags=nearestCrossing(vectors,mid,Math.min(6,l*.55))?.tags ?? path.streetTags;
    if (tags?.['crossing:markings']==='no') continue;
    const obs=readCrossing(imagery,p,l/2,tags);
    if (obs.style!=='continental' || obs.confidence>.7) {
      crosswalk(paint,p,l/2,obs);continue;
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
