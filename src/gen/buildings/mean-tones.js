// The one flat colour a wall or a roof has when its courses are too small to see: what stands in for a building is painted in it.
import {WALL,ROOF,scale} from './style.js';

// What each covering averages to once its courses are below a pixel (see shaders/wall.js and roof.js).
const MORTAR=[.36,.34,.31];
export function farWall(code,c) {
  if (code===WALL.brick) return c.map((v,k)=>(v*.94*.86+(MORTAR[k]*.7+v*.3)*.14)*.975);
  const k={[WALL.lap]:.92,[WALL.stucco]:.97,[WALL.batten]:.965,[WALL.stone]:.9,[WALL.shake]:.9,[WALL.eifs]:.95,[WALL.metal]:.93,[WALL.tilt]:.95,[WALL.block]:.93,[WALL.concrete]:.95,[WALL.panel]:.95}[code] ?? .95;
  return scale(c,k);
}
export function farRoof(code,c) {
  return scale(c,{[ROOF.shingle]:.945,[ROOF.tile]:.83,[ROOF.seam]:.95,[ROOF.membrane]:.965,[ROOF.gravel]:.98}[code] ?? .95);
}
