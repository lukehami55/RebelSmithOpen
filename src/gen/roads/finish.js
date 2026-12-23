// Finish identifiers are passed to the street shader in uv.x. Asphalt needs no attribute.
import {project,slice} from '../../core/line.js';
import {overlaps} from '../../data/geography.js';
import {circle,corridor,intersect,offset,subtract,union} from '../ground/clip.js';
import {mergePackets} from '../ground/mesh.js';
import {isMinor} from './network.js';
import {isLoose,roadFinish} from './surface.js';
export {roadFinish} from './surface.js';

// Partition only the finished pavement. No second skin, changes to grip or extra draws.
// A class of street owns its own surface, so a gravel alley cannot spill into a through lane.
export function finishMasks(edges,bounds) {
  const groups={street:new Map(),lot:new Map()};
  for (const edge of edges) {
    if (edge.bridge || edge.service==='driveway' || !overlaps(edge.box,bounds,edge.half+1)) continue;
    const id=roadFinish(edge);
    if (!id) continue;
    const group=isMinor(edge)?groups.lot:groups.street;
    if (!group.has(id)) group.set(id,[]);
    let mask=corridor(edge.points,edge.half+.15);
    for (const node of [edge.a,edge.b]) {
      if (node?.bulb) {
        const {x,z,radius}=node.bulb;
        mask=union(mask,circle(x,z,radius,48));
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

/** open: this pavement has no kerb. edges: the roads of loose stone its wheel paths follow. */
export function finishPacket(part,group,make,{open=false,edges=[]}={}) {
  if (!group?.size && !open) return make(part);
  const packets=[];
  function add(region,id) {
    const packet=region.length && make(region);
    if (!packet) return;
    const uv=packet.uv=new Float32Array(packet.position.length/3*2);
    for (let i=0;i<uv.length;i+=2) uv[i]=id;
    if (id===1 || id===2) wheelPaths(packet,edges);
    packets.push(packet);
  }
  const rest=open?OPEN_EDGE:0;
  group??=new Map();
  for (const id of [...group.keys()].sort()) {
    const mask=group.get(id),cut=intersect(part,mask);
    if (!cut.length) continue;
    add(cut,id);
    part=subtract(part,mask);
  }
  if (!packets.length && !open) return make(part);
  add(part,rest);
  return packets.length?mergePackets(packets):null;
}
