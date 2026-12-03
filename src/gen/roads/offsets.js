// Where the lanes of a cross-section lie.
/** Lateral offsets (metres right of the centreline) of forward and backward lanes. */
export function laneOffsets(edge) {
  const [f,b]=edge.lanes;
  // Between two walls both directions share the middle.
  if (edge.single && !edge.oneway) return {width:Math.min(2.8,edge.half*1.6),forward:[0],backward:[0]};
  if (edge.oneway) {
    const inner=edge.half*2-(edge.freeway?3.4:1.1),w=Math.min(edge.laneWidth+.15,inner/f);
    return {width:w,forward:Array.from({length:f},(_,i)=>(i-(f-1)/2)*w+(edge.travelShift ?? (edge.freeway?-.5:0))),backward:[]};
  }
  const n=Math.max(f,b),middle=edge.centre?edge.centre/2:.12,w=Math.min(edge.laneWidth+.3,(edge.half-.35-(edge.centre ?? 0)/2)/n);
  const at=count=>Array.from({length:count},(_,i)=>(i+.5)*w+middle);
  return {width:w,forward:at(f),backward:at(b)};
}
