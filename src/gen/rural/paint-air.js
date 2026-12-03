// Airfield paint, drawn with the markings of the streets on the pavement ground/airfield.js lays.
import {drapeRunway} from './runway-paint.js';

const INK={white:[.86,.86,.83],yellow:[.87,.62,.11]};
/** recipes: those of planAir. */
export function paintAirfield(paint,tile) {
  for (const r of tile.airRecipes ?? []) for (const item of drapeRunway(r.paint,tile)) {
    const colour=INK[item.color] ?? INK.white;
    if (!item.shape) {paint.ribbon(item.points,0,item.width,colour);continue;}
    const x=item.shape.reduce((n,p)=>n+p[0],0)/item.shape.length,z=item.shape.reduce((n,p)=>n+p[1],0)/item.shape.length;
    paint.polygon([x,z],1,0,item.shape.map(p=>[p[0]-x,p[1]-z]),colour);
  }
}
