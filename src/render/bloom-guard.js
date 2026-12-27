// One pixel without a number, or past what the buffer holds, would be spread by the bloom's blur into a black or white square a hand wide
// on the screen. The bloom's first pass reads every such channel as dark; every other pixel goes through as it was.
const READ='vec4 texel=texture2D(inputBuffer,vUv);';
/** The brightest a half-float buffer can say. */
export const MOST='65504.';

/** Mends the first pass of a BloomEffect, in place. */
export function guardBloom(glow) {
  const m=glow.luminancePass.fullscreenMaterial;
  if (!m.fragmentShader.includes(READ)) throw new Error('bloom guard: the first pass of the bloom reads its picture another way now');
  // A choice and no min or max: what those give back for a missing number is left to the card. A comparison with one is always false.
  m.fragmentShader=m.fragmentShader.replace(READ,READ+`texel=mix(vec4(0.),texel,lessThan(abs(texel),vec4(${MOST})));`);
  m.needsUpdate=true;
  return glow;
}
