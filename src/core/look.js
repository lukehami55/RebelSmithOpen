// The new look, on trial (?qa&look=all, or its parts by name; look=all,-lens is all of it but the lens): nothing here is on unless a tester's
// address asks for it.
//   lawns   turf that stands up in tufts, and all soft ground, gravel and concrete from scans at their true size (render/textures.js)
//   leaves  fallen leaves with the shape of leaves (render/season-shade.js)
//   walls   boards and shingles that throw their shadow only while the sun shines, none of them ruled; panes that mirror the street (gen/buildings/shaders, render/panes.js)
//   worn    walks, drives and kerbs as years leave them: joints, slabs of another year, stains, cracks, earth in the edges (render/laid.js)
//   flecks  the sun finds its way through a crown in many small soft spots (gen/vegetation/impostor.js, render/chunks.js)
//   shade   the light falls off faster where much of the sky is hidden (render/chunks.js)
//   deep    the same inside crowns, where leaf hides leaf                 (render/chunks.js)
//   lens    without our blur                                              (render/camera-look.js, this one and the rest)
//   meter   exposed for the street, not for the sky
//   film    by day half as bright again, and a white that is soon reached
//   chroma  colour at half the size of light and dark
//   cast    a slight tint, as every lens and windscreen has
//   sky     a white sky is as bright as it is over a real street; under any other its clouds keep their shapes    (render/sky.js)
//   tone    leaf, paving, concrete and house paint as light as photographs have them once the camera is set for the street (TONES)
export const PARTS=['lawns','leaves','walls','worn','flecks','shade','deep','lens','meter','film','chroma','cast','sky','tone'];
const GROUPS={all:PARTS,camera:['lens','meter','film','chroma','cast','sky','tone']};
export function looks(search) {
  const p=new URLSearchParams(search ?? ''),on=new Set();
  if (p.has('qa')) for (const name of (p.get('look') ?? '').split(',').filter(Boolean)) {
    const off=name[0]==='-',key=off?name.slice(1):name;
    for (const part of GROUPS[key] ?? [key]) if (off) on.delete(part);else on.add(part);
  }
  return on;
}
export const look=looks(typeof document==='undefined'?'':globalThis.location?.search);
/**
 * How much light a surface gives back under the street camera, against what its colour was drawn for (leafhue: how much of its colour a leaf keeps, sunhue: the same where the sun is on it; needle: what evergreens have above other trees, brush: what shrubs have; green: turf that grows, thin: its dry and worn places and the grass nobody waters, beside roads and in fields, which in photographs is about as light as the road before it, lawn: turf at rest and the floor of woods; bark: wood in leaf time; cloud is no longer used, the sky holds its own level): fitted to photographs once, for all of them
 * together (camera=street). Until the new look is on for everybody they stand here, not in the colours themselves. A tester may try others: &tone=leaf:.5,paint:.7
 */
export const TONES={bark:.8,leaf:.7,leafhue:.57,sunhue:1,needle:1.14,brush:1.34,lawn:.55,green:.8,thin:.95,road:.68,concrete:.6,paint:.76,cloud:.42};
/** The crowns' own light was fitted for that camera (gen/vegetation/calibration.js), so without it trees would shine; the rest keeps its colour. */
export const PLAIN={leaf:.69,leafhue:.68,sunhue:.68,needle:1.04,brush:1.22};
export function tones(search,on=looks(search)) {
  const p=new URLSearchParams(search ?? ''),own=p.has('qa')?Object.fromEntries((p.get('tone') ?? '').split(',').map(t=>t.split(':')).filter(([k,v])=>k in TONES && Number.isFinite(parseFloat(v))).map(([k,v])=>[k,parseFloat(v)])):{};
  return Object.fromEntries(Object.entries(TONES).map(([k,v])=>[k,on.has('tone')?own[k] ?? v:PLAIN[k] ?? 1]));
}
export const tone=tones(typeof document==='undefined'?'':globalThis.location?.search);
/** Turf, blades and ground alike: how light it is under that camera; what grows is lighter than what is at rest (rest, 0..1: a worn patch in a summer
 *  lawn is no winter lawn). '' or a function of GLSL. */
export const TURF_TONE=tone.lawn===1 && tone.green===1?'':`vec3 turfTone(vec3 c,float rest) {return c*mix(mix(${tone.thin.toFixed(3)},${tone.lawn.toFixed(3)},rest),${tone.green.toFixed(3)},smoothstep(0.,.14,(c.g-c.r)/max(c.g,1e-4)));}\n`;
// What the tile workers are told of the road's look (core/roadlook.js); they never load this file. worn: the joints and slabs that render/laid.js draws are not painted as well.
export const roadLookParam=()=>{const v=typeof document!=='undefined'?new URLSearchParams(globalThis.location?.search ?? '').get('roadlook') ?? '':'';return look.has('worn')?(v || 'islands,wear')+',worn':v;};
