// Where the lanes of a cross-section lie.
import {asPlanned,specOffsets} from '../streets2/section.js';
/** Lateral offsets (metres right of the centreline) of forward and backward lanes. */
export function laneOffsets(edge) {
  // Planned by the street engine (gen/streets2): its lane list says where each lane lies.
  if (asPlanned(edge)) return specOffsets(edge.laneSpec);
  const [f,b]=edge.lanes;
  // Between two walls both directions share the middle.
  if (edge.single && !edge.oneway) return {width:Math.min(2.8,edge.half*1.6),forward:[0],backward:[0]};
  if (edge.oneway) {
    // Freeway shoulders narrow (to 1 m) where the lanes need the room (network.js shoulderOf).
    const inner=edge.half*2-(edge.freeway?Math.max(1,Math.min(3.4,edge.half*2-f*(edge.laneWidth+.15))):1.1),w=Math.min(edge.laneWidth+.15,inner/f);
    return {width:w,forward:Array.from({length:f},(_,i)=>(i-(f-1)/2)*w+(edge.travelShift ?? (edge.freeway?-.5:0))),backward:[]};
  }
  // A section fitted about its through lanes (sides.js): the two ways part at edge.axis, the middle lane between them.
  if (edge.axis!=null) {const w=edge.laneW,C=edge.centre ?? 0,at=(count,m)=>Array.from({length:count},(_,i)=>(i+.5)*w+m+(C?0:.12));return {width:w,forward:at(f,C/2+edge.axis),backward:at(b,C/2-edge.axis)};}
  // A median the inventory knows on a street mapped as one line keeps the two ways apart.
  const gap=edge.centre?0:(edge.median?.width ?? 0)/2,n=Math.max(f,b),middle=edge.centre?edge.centre/2:Math.max(.12,gap),w=Math.min(edge.laneWidth+.3,(edge.half-.35-(edge.centre ?? 0)/2-gap)/n);
  const at=count=>Array.from({length:count},(_,i)=>(i+.5)*w+middle);
  return {width:w,forward:at(f),backward:at(b)};
}
