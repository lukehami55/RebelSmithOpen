// What large public buildings are built of, by place: tools/wallstock.py made the map from the register of historic buildings and from map tags.
// Kinds: 0 red brick, 1 tan brick, 2 stone, 3 stucco, plaster or concrete.
import raster from '../../../public/assets/wallstock.json' with {type:'json'};
import {unpack} from '../../core/packed.js';
import {mappedWall} from './style.js';

const {west,north,width,height,scale}=raster,clamp=(v,n)=>Math.max(0,Math.min(n-1,Math.floor(v)));
let cells=null;
/** Shares of the four kinds round a place, half a degree at a time. */
export function wallOdds(lat,lon) {
  cells??=unpack(raster.runs);
  const at=clamp((north-lat)*scale,height)*width+clamp((lon-west)*scale,width),tan=cells[at]>>4,stone=cells[at]&15,pale=cells[at+width*height];
  // A register of historic buildings leans to stone: 20 in a hundred by the map where 9 of the halls on 108 tagged campuses are of it. Two thirds of it fits them better and still leaves stone where the ground is of it.
  const odds=[Math.max(1,16-tan-stone-pale),tan,stone*.65,pale],sum=odds[0]+tan+stone*.65+pale;
  return odds.map(v=>v/sum);
}
/** The kind a mapped colour stands for; null for what is none of the four. Colours are linear. */
export function kindOfColour(c) {
  const [r,g,b]=c.map(v=>v**(1/2.2)),most=Math.max(r,g,b),span=most-Math.min(r,g,b),light=.3*r+.59*g+.11*b;
  if (span<most*.12) return light>.45?3:null;
  if (most!==r || b>g+span*.3) return null;
  const hue=(g-b)/span;
  return hue<.42 && light<.62?0:hue<1.17 && (light>.42 || hue>.5)?1:null;
}
/** The kind the map gives a building outright, or null: brick is red unless its colour says otherwise. */
export function kindSaid(b) {
  const said=mappedWall(b),clad=said?.clad,seen=said?.colour?kindOfColour(said.colour):null;
  if (clad==='brick') return seen===1 || seen===3 || /cream/.test(b.facadeMaterial)?1:0;
  return clad==='stone'?2:clad==='stucco' || clad==='block'?3:clad?null:seen;
}
/**
 * What the halls next to one are of, as far as the map says: four halls in five are of what the mapped ones within 250 m are.
 * told: [{x,z,kind}]. Null where none is near.
 */
export function kindNear(told,x,z) {
  const votes=[0,0,0,0];
  for (const t of told) {const d=Math.hypot(t.x-x,t.z-z);if (d<250) votes[t.kind]+=Math.exp(-d/80);}
  const most=Math.max(...votes);
  return most>0?votes.indexOf(most):null;
}
