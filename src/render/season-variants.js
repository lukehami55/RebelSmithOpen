// Two builds of the seasonal shaders. While every season weight is neutral (summer in most of the country) a material takes
// SEASON_LEAN and its program leaves the season's work out (season-shade.js): the same pixels, about half the compile at arrival,
// and nothing more is ever linked for seasons nobody picks. Picking one summer cannot draw turns every material full at once,
// behind a short "Loading season" pause (main.js pickSeason).

const live=new Set(),kinds=new WeakMap(); // kinds: a lean material's own SEASON
// Lean, the kinds draw alike (only paint and marks keep theirs): programs that differ by nothing else are one.
const leanKind=k=>k===10 || k===12?k:5;
function lean(m) {
  if (m.defines && 'SEASON_LEAN' in m.defines) return;
  kinds.set(m,m.defines?.SEASON);
  m.defines={...m.defines,SEASON_LEAN:''};
  if (m.defines.SEASON!==undefined) m.defines.SEASON=leanKind(m.defines.SEASON);
  m.needsUpdate=true;
}
function full(m) {
  if (!m.defines || !('SEASON_LEAN' in m.defines)) return;
  const d={...m.defines};
  delete d.SEASON_LEAN;
  if (kinds.get(m)!==undefined) d.SEASON=kinds.get(m);
  m.defines=d;m.needsUpdate=true;
}
let mode='lean';

/** The season state (season-climate.js at) needs nothing the lean build leaves out. */
export const neutral=s=>s.wet===0 && s.autumn===0 && s.litter===0 && s.dormant===0 && Math.max(s.snow,s.hills)<=.002 && (!leafy || s.leaf===1 && s.bloom===0);
// Plants (leanable(m,'leaf')) lean also leave out the turn, the shedding and the bare wood: their summer is full leaf and no blossom too.
let leafy=false;

/** A material whose program carries the season (seasonal(); plants: family 'leaf'). Call before its first use. */
export function leanable(material,family='season') {
  if (family==='leaf') leafy=true;
  if (mode==='lean') {if (material.defines) delete material.defines.SEASON_LEAN;lean(material);} // seasonal() has just set its own SEASON
  if (!live.has(material)) {
    live.add(material);
    material.addEventListener('dispose',function gone() {live.delete(material);material.removeEventListener('dispose',gone);});
  }
  return material;
}
export const isLean=()=>mode!=='full';
/** For tools only (pixel proofs): every material to one build or the other. */
export function flipForTools(toLean,only=()=>true) {for (const m of live) if (only(m)) (toLean?lean:full)(m);}
/** Every material to its full build at once; their programs are made at their next use (main.js links them behind a pause first). */
export function goFull() {
  if (mode==='full') return;
  mode='full';
  for (const m of live) full(m);
}
/** Can a season state be drawn with the materials as they are? */
export const canShow=s=>mode==='full' || neutral(s);
