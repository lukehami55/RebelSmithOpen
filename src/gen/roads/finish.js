// Finish identifiers are passed to the street shader in uv.x. Asphalt needs no attribute.
import {slice} from '../../core/line.js';
import {overlaps} from '../../data/geography.js';
import {circle,corridor,intersect,subtract,union} from '../ground/clip.js';
import {mergePackets} from '../ground/mesh.js';
import {isMinor} from './network.js';

export function roadFinish(edge) {
  const tag=edge.facts?.surface || edge.streetTags?.surface || edge.surface;
  if (/^(gravel|fine_gravel|compacted|pebblestone|unpaved)$/.test(tag)) return 1;
  if (/^(dirt|earth|ground|sand|mud|clay)$/.test(tag)) return 2;
  if (/^concrete(:plates|:lanes)?$/.test(tag)) return 3;
  if (/^(paving_stones|sett|cobblestone|unhewn_cobblestone)$/.test(tag)) return 4;
  return /^(brick|bricks)$/.test(tag)?5:0;
}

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
        if (other===edge || other.bridge || isMinor(other)!==isMinor(edge) || [1,2].includes(roadFinish(other))) continue;
        const reach=Math.min(other.length,edge.half*3+other.half);
        const arm=other.a===node?slice(other.points,0,reach):slice(other.points,other.length-reach,other.length);
        reserved.push(corridor(arm,other.half));
      }
      if (reserved.length) mask=subtract(mask,...reserved);
    }
    group.get(id).push(mask);
  }
  for (const group of Object.values(groups)) for (const [id,rings] of group) group.set(id,union(...rings));
  return groups;
}

export function finishPacket(part,group,make) {
  if (!group?.size) return make(part);
  const packets=[];
  function add(region,id) {
    const packet=region.length && make(region);
    if (!packet) return;
    const uv=packet.uv=new Float32Array(packet.position.length/3*2);
    for (let i=0;i<uv.length;i+=2) uv[i]=id;
    packets.push(packet);
  }
  for (const id of [...group.keys()].sort()) {
    const mask=group.get(id),cut=intersect(part,mask);
    if (!cut.length) continue;
    add(cut,id);
    part=subtract(part,mask);
  }
  if (!packets.length) return make(part);
  add(part,0);
  return mergePackets(packets);
}
