// The windows of a large building that stands for its tile from afar: the same family, bay and floor height its finished walls will have
// (shaders/facade.js), told to the page in four bytes a corner. What draws them is in world/horizon.js. Pure.
import {towerFinish} from './finishes.js';
import {farWall} from './mean-tones.js';

/** How a wall is opened, as the page's shader knows it; 0: nothing to draw. */
export const FACE={punched:1,pairs:2,ribbon:3,glass:4,piers:5,deck:6};
const {punched,pairs,ribbon,glass,piers,deck}=FACE;
// By the style of the finished wall (shaders/facade.js); a stadium's concourse is left out.
const OF=[punched,pairs,ribbon,glass,piers,pairs,deck,punched,punched,glass,0,pairs,punched,punched,punched,punched];
/** Under this height, metres, a block by itself is told by its roof and its colour. */
export const LEAST=9;
const PLAIN=/^(warehouse|barn|tank|church|canopy|greenhouse|garage|shed|strip-garage)$/,STORES=/^(strip|bigbox|pad|retail)$/;
const face=f=>({style:OF[f.style] ?? pairs,bay:f.bay,floorH:f.floorH});

/** Of a finished plan (plan.js): {style,bay,floorH} or null. */
export function faceOf(p) {
  if (p.kind==='parking') return {style:deck,bay:8.4,floorH:3.2};
  if (PLAIN.test(p.kind) || STORES.test(p.kind) || /^(stadium|church)$/.test(p.parts?.style)) return null;
  const f=p.parts?.tower ?? p.finish;
  if (f?.bay && f.floorH) return face(f);
  return p.kind==='apartment'?{style:punched,bay:3.2,floorH:2.95}:/^(school|civic|mainstreet)$/.test(p.kind)?{style:punched,bay:3.3,floorH:4}:null;
}

const WORKS=/industrial|warehouse|factory|manufacture|hangar|agricultural|barn|farm|silo|tank|cowshed|stadium|grandstand|roof|canopy|greenhouse/,HOMES=/^(apartments|residential|dormitory|residential_apartments|condominium)$/;
/**
 * Of a tall building nobody has planned yet (a patch made in haste): what its tile will draw for it by its name, its height and its use alone.
 * The planner's own draw (finishes.js), which hangs on the building's id and not on what stands around it. -> {wall, face} or null.
 */
export function unplanned(b,region=null) {
  const h=b.height || 0,kind=b.kind ?? '';
  if (h<14 || WORKS.test(kind)) return null;
  if (kind==='parking') return {wall:null,face:{style:deck,bay:8.4,floorH:3.2}};
  const [x0,z0,x1,z1]=b.box,wid=Math.min(x1-x0,z1-z0),home=HOMES.test(kind);
  const f=towerFinish({b,kind:/^(hotel|motel)$/.test(kind) && h<38?'hotel':home || h>=38?'tower':'office',f:{area:b.area,wid,region:region ?? {},zone:{},year:b.year || 0},era:'new',built:null,district:null,massing:{height:h}});
  return {wall:farWall(undefined,f.colour),face:face(f)};
}

const byte=v=>Math.max(0,Math.min(255,Math.round(v)));
/**
 * The four bytes of each corner of one wall, near side foot and top, far side top and foot: style; bays from the near side; half floors
 * below the roof; rows of windows over the street floor. wide: of the wall; high: from its foot; roof: of the building over the street. null: a plain wall.
 */
export function wallBytes({style,bay,floorH},wide,high,roof) {
  if (!style || roof<LEAST || wide<2.4) return null;
  // As highrise.js divides a wall: a coping, whole rows, and a street floor of its own; a deck is all rows.
  const body=Math.max(floorH,roof-(style===deck?1:6.2)),rows=Math.max(1,Math.min(250,Math.round(body/floorH))),n=byte(Math.max(1,wide/bay)),low=byte(high/(body/rows)*2);
  return [[style,0,low,rows],[style,0,0,rows],[style,n,0,rows],[style,n,low,rows]];
}
