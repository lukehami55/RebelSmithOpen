// The new look, on trial (?qa&look=all, or its parts by name; look=all,-lens is all of it but the lens): nothing here is on unless a tester's
// address asks for it.
//   roads   paving made of single stones, sun gloss, paler to the horizon (render/stones.js)
//   shade   the light falls off faster where much of the sky is hidden (render/chunks.js)
//   deep    the same inside crowns, where leaf hides leaf                 (render/chunks.js)
//   crowns  bare trees that fork out to the tip, not balls of fuzz        (gen/vegetation/sprays.js, model.js)
//   lens    without our blur                                              (render/camera-look.js, this one and the rest)
//   meter   exposed for the street, not for the sky
//   film    by day half as bright again, and a white that is soon reached
//   chroma  colour at half the size of light and dark
//   cast    a slight tint, as every lens and windscreen has
//   sky     a sky full of cloud is as bright as it is over a real street     (render/sky.js)
export const PARTS=['roads','shade','deep','crowns','lens','meter','film','chroma','cast','sky'];
const GROUPS={all:PARTS,camera:['lens','meter','film','chroma','cast','sky']};
export function looks(search) {
  const p=new URLSearchParams(search ?? ''),on=new Set();
  if (p.has('qa')) for (const name of (p.get('look') ?? '').split(',').filter(Boolean)) {
    const off=name[0]==='-',key=off?name.slice(1):name;
    for (const part of GROUPS[key] ?? [key]) if (off) on.delete(part);else on.add(part);
  }
  return on;
}
export const look=looks(typeof document==='undefined'?'':globalThis.location?.search);
