// What a tall office is walled with. Glass all over is the exception: of the towers over 50 m in 14 downtowns one in five is, most of
// them giants of 140 m and more on a large plate. What the map states comes first, then the year on the building itself; the years
// of the homes near by say nothing about a tower. Draws hang on the building's id alone: the same near, far and on the next visit. Pure.
import {weighted} from '../../core/rng.js';
import {WALLS,rgb} from './palette.js';

/** From this height, metres, an office is a tower or a slab, not a block of its street. */
export const SLAB=25;
const HEX=/^#[\da-f]{6}$/i;
const lightOf=c=>c[0]*.3+c[1]*.59+c[2]*.11;
const CREAM=[...WALLS.ashlar,...WALLS.commercial],GREY=[...WALLS.stone,...WALLS.concrete];
/** Cast stone, concrete and granite of large buildings: all of them, for a stated colour to choose from. */
export const STONEWORK=[...CREAM,...GREY,...WALLS.granite];

/** What a stated wall colour says of the wall: 'glass' (blue, teal or black), 'brick' or 'stone'; null: none stated. */
export function skinOfColour(hex) {
  if (!HEX.test(hex ?? '')) return null;
  const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)),most=Math.max(r,g,b);
  if (most<48 || b>=r+12) return 'glass';
  const light=lightOf(rgb(hex));
  return r-b>60 && (light<.3 || r-b>190)?'brick':'stone';
}

/**
 * The material the map states, but for 'glass' in the colour of stone, cream to brown: that is a stone grid about broad windows, its
 * mapper having named the larger part of it. Grey, blue and black glass is glass, and so is the dark brown of bronze panes.
 */
export function wordOf(b) {
  const said=b.facadeMaterial ?? '',hex=b.facadeColor ?? '';
  if (said!=='glass' || !HEX.test(hex)) return said;
  return parseInt(hex.slice(1,3),16)-parseInt(hex.slice(5,7),16)>=18 && lightOf(rgb(hex))>.08?'':said;
}

/**
 * The chance that a tall building is glass all over, where no material or colour is stated.
 * year: on the building itself, else 0. lot: cars stand about it, outside a downtown.
 */
export function glassOdds({year=0,height,area,lot=false,home=false}) {
  if (year) return year<1950?0:year<1962?.1:year<1980?(home?0:.22):year<2000?(home?0:.33):home?(height>45?.5:.3):height>=50?.68:.5;
  // Of 119 towers in 14 downtowns of which the map says nothing: of those over 140 m on more than 2,000 m2 three in four, else one in fifteen.
  const giant=height>=140;
  if (home) return giant?.45:height>45?.1:.03;
  const tall=giant?area>=2000?.68:.34:height>=100?.16:height>=50?.07:lot?.4:.05;
  return area<1200?tall*.5:tall;
}

/** A tall office that is not glass: {age, style, clad, colours} by its year or, undated, by its plate: small plates are mostly from before the war. */
export function solidSkin({year=0,area,lot=false,broad=false,pick}) {
  const old=broad?false:year?year<1946:!lot && pick()<(area<1300?.75:area<2600?.3:.08);
  const clad=weighted(pick,old?[[1,4.5],[3,5.5]]:[[3,5.5],[2,1.3],[1,1.8]]);
  const style=weighted(pick,old?[[0,8],[1,2]]:broad?[[1,4],[2,3.5],[4,2.5]]:[[0,2.6],[1,2.6],[2,2.2],[4,year>=1955 && year<=1982?2.4:1],[5,.6]]);
  const colours=clad===3?[CREAM,GREY,WALLS.granite][weighted(pick,old?[[0,8],[1,2]]:[[0,4],[1,3],[2,2]])]:null;
  return {old,clad,style,colours};
}

// Grey first, then teal, navy, bronze, near black, silver: as WALLS.glass lists them.
const FAMILY=[[0,2],[1,1.4],[2,1.3],[3,1.2],[4,1.6],[5,1],[6,1],[7,1.5],[8,1]];
export const glassColour=pick=>WALLS.glass[weighted(pick,FAMILY)];
