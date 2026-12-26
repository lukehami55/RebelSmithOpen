import {hashPoint} from '../../core/rng.js';

// Half the bays follow their own draw, the rest follow a shared one for a
// short stretch. Each is uniform, so a block's expected count stays the same.
// Coordinates are fixed metres. No dependence on row order or tile boundaries.
export function demandRoll(roll,x,z,span,salt) {
  return roll<.5?roll*2:hashPoint(Math.floor(x/span),Math.floor(z/span),salt)/4294967296;
}

/**
 * How far a street of homes is one whose cars all live at the kerb, 0..1: many homes to a hundred metres of it. In street photographs
 * by day (18 states) the seven streets of 33 homes and more to the hundred metres had a car at the kerb for every home or nearly; of those
 * with fewer one did, and the others had one for every three homes or less.
 */
export const packed=density=>Math.max(0,Math.min(1,((density ?? 0)-PACKED[0])/(PACKED[1]-PACKED[0])));
const PACKED=[31,36];
