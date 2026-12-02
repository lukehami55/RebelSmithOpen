// Adapted from GoAnywhere Quality Kit js/grass-appearance.js (MIT).
const clamp = (n) => Math.max(0, Math.min(1, n)), mix = (a, b, t) => a + (b - a) * t, mod = (a, b) => (a % b + b) % b;
function smooth(a, b, value) {
  const t = clamp((value - a) / (b - a));
  return t * t * (3 - 2 * t);
}
const LAWN_APPEARANCE_SETTINGS = Object.freeze({ version: 6, broadFrequency: 0.018, maintenanceToneGain: 0.45, broadGain: 0.26, variationGain: 0.26, dryLoss: 0.2, baseLushness: 0.53 });
const maintenanceTones = Object.freeze({ lawn: 0.5, rough: 0.42, fairway: 0.56, green: 0.62 });
function lawnAppearanceFromMaintenanceClass(value = "lawn") {
  return typeof value === "string" && Object.hasOwn(maintenanceTones, value) ? maintenanceTones[value] : maintenanceTones.lawn;
}
function lawnPaletteHash(x, z) {
  const n = mod(mod(x, 251) * 67 + mod(z, 241) * 29, 251);
  return mod((n * 31 + 17) * n, 251) / 251;
}
function lawnPaletteNoise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z), u = smooth(0, 1, x - ix), v = smooth(0, 1, z - iz);
  return mix(mix(lawnPaletteHash(ix, iz), lawnPaletteHash(ix + 1, iz), u), mix(lawnPaletteHash(ix, iz + 1), lawnPaletteHash(ix + 1, iz + 1), u), v);
}
function representativeLawnAppearance(x, z, { appearance = 0.5, maintenanceClass = null } = {}, out = {}) {
  if (maintenanceClass !== null) appearance = lawnAppearanceFromMaintenanceClass(maintenanceClass);
  const lx = x, lz = z, s = LAWN_APPEARANCE_SETTINGS, broad = lawnPaletteNoise(lx * s.broadFrequency + 23, lz * s.broadFrequency + 61), variation = lawnPaletteNoise(lx * 0.021, lz * 0.021) * 0.58 + lawnPaletteNoise(lx * 0.13, lz * 0.13) * 0.42, dry = smooth(0.57, 0.84, lawnPaletteNoise(lx * 0.054 + 39, lz * 0.054 + 71) * 0.6 + broad * 0.4), cool = lawnPaletteNoise(lx * 0.073 + 79, lz * 0.073 + 19);
  const lush = clamp(s.baseLushness + ((Number.isFinite(appearance) ? clamp(appearance) : 0.5) - 0.5) * s.maintenanceToneGain + (broad - 0.5) * s.broadGain + (variation - 0.5) * s.variationGain - dry * s.dryLoss), grain = mix(0.96, 1.04, variation) * mix(1.04, 0.96, cool);
  out.r = mix(0.1088, 0.0561, lush) * mix(1.035, 0.965, cool) * grain;
  out.g = mix(0.15, 0.104, lush) * grain;
  out.b = mix(0.0525, 0.03, lush) * mix(0.96, 1.04, cool) * grain;
  const rx = 0.8 * lx + 0.6 * lz, rz = -0.6 * lx + 0.8 * lz;
  const mottle = smooth(0.2, 0.8, lawnPaletteNoise(rx * 0.107 + 7, rz * 0.107 + 91) * 0.72 + lawnPaletteNoise(lx * 0.37 + 53, lz * 0.37 + 29) * 0.28);
  const drift = smooth(0.55, 0.8, lawnPaletteNoise(lx * 0.039 + 11, lz * 0.039 + 47) * 0.7 + mottle * 0.3), shade = mix(0.91, 1.07, mottle);
  out.r *= shade * mix(1, 1.17, drift);
  out.g *= shade * mix(1, 1.03, drift);
  out.b *= shade * mix(1, 0.86, drift);
  const clump = lawnPaletteNoise(lx * 0.63 + 113, lz * 0.63 + 17), thatch = smooth(0.57, 0.84, lawnPaletteNoise(lx * 1.17 + 47, lz * 1.17 + 83) * 0.66 + clump * 0.34), shortTone = mix(0.92, 1.09, clump);
  out.r *= shortTone * mix(1, 1.08, thatch);
  out.g *= shortTone * mix(1, 0.995, thatch);
  out.b *= shortTone * mix(1, 0.94, thatch);
  out.lushness = lush;
  out.coolness = cool;
  out.variation = variation;
  out.shortVariation = clump;
  out.thatch = thatch;
  out.heightScale = (0.69 + variation * 0.58 + lawnPaletteNoise(lx * 0.17 + 5, lz * 0.17 + 37) * 0.17) * mix(0.78, 1.1, clump);
  return out;
}
export {
  LAWN_APPEARANCE_SETTINGS,
  lawnAppearanceFromMaintenanceClass,
  lawnPaletteHash,
  lawnPaletteNoise,
  representativeLawnAppearance
};
