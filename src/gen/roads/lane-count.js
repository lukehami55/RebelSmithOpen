// How many lanes a mapped piece of street has, and how sure that is. Surveyors' counts first (OpenStreetMap by way: every
// lane between the kerbs, turn lanes included), then the federal inventory (through lanes only), then nothing: the width
// read from the photograph decides, as before. Pure: reads road.facts, see data/road-facts.js.

/** {lanes:[forward,backward], centre (a shared or turning lane in the middle), sure: 0..1, source} or null. */
export function surveyedLanes(road) {
  const f=road.facts;
  if (!f) return null;
  const flip=road.oneway===-1;
  if (f.lanes || f.fwd || f.back) {
    if (road.oneway) return {lanes:[Math.max(1,Math.min(8,f.lanes ?? (flip?f.back:f.fwd) ?? 1)),0],centre:false,sure:1,source:'osm'};
    let fwd=flip?f.back:f.fwd,back=flip?f.fwd:f.back;
    const total=f.lanes ?? (fwd ?? 0)+(back ?? 0);
    if (fwd && !back) back=Math.max(1,total-fwd);
    if (back && !fwd) fwd=Math.max(1,total-back);
    if (!fwd) {
      // An odd count on a two-way street: the one in the middle turns.
      if (total<=1) return {lanes:[1,1],centre:false,sure:.6,source:'osm',single:true};
      fwd=back=Math.max(1,Math.floor(total/2));
    }
    return {lanes:[Math.min(5,fwd),Math.min(5,back)],centre:total-fwd-back>=1,sure:1,source:'osm'};
  }
  const h=f.hpms;
  if (h?.lanes) {
    if (road.link || h.ft===4) return {lanes:[Math.min(3,h.lanes),0],centre:false,sure:.8,source:'hpms'};
    if (road.oneway) return {lanes:[Math.max(1,Math.min(6,h.ft===2?h.dirLanes ?? Math.ceil(h.lanes/2):h.lanes)),0],centre:false,sure:.8,source:'hpms'};
    if (h.ft===1) return null; // the street is two-way, the record is not about it
    const each=Math.max(1,Math.min(4,Math.floor(h.lanes/2)));
    return {lanes:[each,each],centre:false,sure:.75,source:'hpms'};
  }
  return null;
}

// Shoulders a cross-section keeps beside its lanes, right and left, by kind of street.
export function shoulders({freeway,link,rural,curbed,oneway,rank}) {
  if (freeway) return oneway?[3,1.2]:[2.4,2.4];
  if (link) return [rural?1.8:1.2,.9];
  if (curbed) return [.45,oneway?.45:0];
  return rank>=5?[1.5,oneway?.6:0]:[.6,oneway?.3:0];
}
