// Finish identifiers are passed to the street shader in uv.x. Asphalt needs no attribute.
import {lengthOf,pointAt,project,slice} from '../../core/line.js';
import {overlaps} from '../../data/geography.js';
import {circle,corridor,intersect,offset,polygonRegion,subtract,union} from '../ground/clip.js';
import {mergePackets} from '../ground/mesh.js';
import {isMinor} from './network.js';
import {isLoose,roadFinish} from './surface.js';
export {roadFinish} from './surface.js';

/** Convex outline of a cloud of points. */
function hull(points) {
  const p=[...points].sort((a,b)=>a[0]-b[0] || a[1]-b[1]),half=list=>{
    const out=[];
    for (const q of list) {
      while (out.length>1 && (out.at(-1)[0]-out.at(-2)[0])*(q[1]-out.at(-2)[1])-(out.at(-1)[1]-out.at(-2)[1])*(q[0]-out.at(-2)[0])<=0) out.pop();
      out.push(q);
    }
    return out.slice(0,-1);
  };
  return [...half(p),...half(p.toReversed())];
}

/**
 * A crossing is paved in one go, with the greatest of its streets: {id, area} of a node where three or more sealed streets meet, else
 * null. The others' pavement begins at a straight cut across their mouths, where the corners have run out.
 */
export function crossingFinish(node) {
  const arms=(node?.edges ?? []).filter(({edge})=>!edge.bridge && !isMinor(edge) && !isLoose(edge));
  if (arms.length<3) return null;
  const top=Math.max(...arms.map(({edge})=>edge.rank ?? 0)),votes=new Map();
  for (const {edge} of arms) if ((edge.rank ?? 0)===top) votes.set(roadFinish(edge),(votes.get(roadFinish(edge)) ?? 0)+1);
  const id=[...votes].sort((a,b)=>b[1]-a[1] || a[0]-b[0])[0][0];
  if (arms.every(({edge})=>roadFinish(edge)===id) && !id) return null;
  const mouths=[];
  for (const {edge} of arms) {
    const from=edge.a===node,length=lengthOf(edge.points),widest=Math.max(...arms.filter(a=>a.edge!==edge).map(a=>a.edge.half));
    const reach=Math.min(length,30,Math.max(widest+1,((from?edge.trimA:edge.trimB) ?? 0)+.6)),q=pointAt(edge.points,from?reach:length-reach),w=edge.half+.3;
    mouths.push([q.x-q.dz*w,q.z+q.dx*w],[q.x+q.dz*w,q.z-q.dx*w]);
  }
  return {id,area:polygonRegion([{outer:hull(mouths)}])};
}

// Partition only the finished pavement. No second skin, changes to grip or extra draws.
// A class of street owns its own surface, so a gravel alley cannot spill into a through lane.
export function finishMasks(edges,bounds) {
  const groups={street:new Map(),lot:new Map()},crossings=new Map();
  const crossing=node=>{if (!crossings.has(node)) crossings.set(node,crossingFinish(node));return crossings.get(node);};
  for (const edge of edges) if (!edge.bridge && !isMinor(edge) && overlaps(edge.box,bounds,32)) for (const node of [edge.a,edge.b]) {
    if (!node || crossings.has(node)) continue;
    const met=crossing(node);
    if (met?.id) groups.street.set(met.id,[...groups.street.get(met.id) ?? [],met.area]);
  }
  for (const edge of edges) {
    if (edge.bridge || edge.service==='driveway' || !overlaps(edge.box,bounds,edge.half+1)) continue;
    const id=roadFinish(edge);
    if (!id) continue;
    const group=isMinor(edge)?groups.lot:groups.street;
    if (!group.has(id)) group.set(id,[]);
    let mask=corridor(edge.points,edge.half+.15);
    for (const {x,z,radius} of edge.brows ?? []) mask=union(mask,circle(x,z,radius,48));
    for (const node of [edge.a,edge.b]) {
      if (node?.bulb) {
        const {x,z,radius}=node.bulb;
        mask=union(mask,circle(x,z,radius,48));
      }
      if (id>2 && node && !isMinor(edge)) {
        const met=crossing(node);
        if (met) {if (met.id!==id) mask=subtract(mask,met.area);}
        // Where a street of one stone bends from one way into the next, the two square ends leave a wedge.
        else if (node.edges.some(({edge:o})=>o!==edge && !o.bridge && roadFinish(o)===id)) mask=union(mask,circle(node.x,node.z,edge.half+.15,32));
      }
      // Keep loose shoulders out of a sealed through lane at a junction.
      if (id>2 || !(node?.edges.length>=3)) continue;
      const reserved=[];
      for (const {edge:other} of node.edges) {
        if (other===edge || other.bridge || isMinor(other)!==isMinor(edge) || isLoose(other)) continue;
        const reach=Math.min(other.length,edge.half*3+other.half);
        const arm=other.a===node?slice(other.points,0,reach):slice(other.points,other.length-reach,other.length);
        reserved.push(corridor(arm,other.half));
      }
      if (reserved.length) mask=subtract(mask,...reserved);
      // The rounded corners the junction paves beside this road are the road's own stone, not a patch of asphalt.
      if (node.looseCorners && !isMinor(edge)) mask=union(mask,offset(node.looseCorners,.02));
    }
    group.get(id).push(mask);
  }
  for (const group of Object.values(groups)) for (const [id,rings] of group) group.set(id,union(...rings));
  return groups;
}

/** Asphalt that runs out into the verge with no kerb to hold its edge: the shader lets that edge crumble. */
export const OPEN_EDGE=6;
// Two lanes of loose stone have a pair of wheel paths each; a narrower road has one pair that both ways share.
const TWO_TRACK=3.1,WIDE=64;
/**
 * Where across a loose road each corner of its mesh lies: x gains up to .4 (how surely the wheels keep to their paths here: not
 * at a junction, where they fan out), y is the metres left or right of the middle, plus WIDE on a road of two lanes.
 */
function wheelPaths({position,uv},edges) {
  for (let i=0,o=0;i<position.length;i+=3,o+=2) {
    const x=position[i],z=position[i+2];
    let best=null,edge=null;
    for (const e of edges) {
      if (x<e.box[0]-e.half-1 || x>e.box[2]+e.half+1 || z<e.box[1]-e.half-1 || z>e.box[3]+e.half+1) continue;
      const q=project(e.points,x,z);
      if (q && (!best || q.distance<best.distance)) {best=q;edge=e;}
    }
    if (!edge) continue;
    const free=(node,s)=>node?.edges.length>=3?Math.max(0,Math.min(1,(s-edge.half*1.6)/(edge.half*2))):1;
    uv[o]+=.4*Math.min(free(edge.a,best.s),free(edge.b,(edge.length ?? Infinity)-best.s));
    uv[o+1]=best.distance*best.side+(edge.half>=TWO_TRACK?WIDE:0);
  }
}

/** Pavement in the pieces its finishes part it into: [{region, id}]. id null: no finish of its own. open: this pavement has no kerb. */
export function finishParts(part,group,open=false) {
  const parts=[];
  for (const id of [...group?.keys() ?? []].sort()) {
    const mask=group.get(id),region=intersect(part,mask);
    if (!region.length) continue;
    parts.push({region,id});
    part=subtract(part,mask);
  }
  if (part.length) parts.push({region:part,id:parts.length || open?open?OPEN_EDGE:0:null});
  return parts;
}
/** One packet from such pieces. edges: the roads of loose stone its wheel paths follow. */
export function partsPacket(parts,make,edges=[]) {
  const packets=[];
  for (const {region,id} of parts) {
    const packet=make(region);
    if (!packet) continue;
    if (id!==null) {
      const uv=packet.uv=new Float32Array(packet.position.length/3*2);
      for (let i=0;i<uv.length;i+=2) uv[i]=id;
      if (id===1 || id===2) wheelPaths(packet,edges);
    }
    packets.push(packet);
  }
  return packets.length?mergePackets(packets):null;
}
export const finishPacket=(part,group,make,{open=false,edges=[]}={})=>partsPacket(finishParts(part,group,open),make,edges);
