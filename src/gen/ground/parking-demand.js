import {hashPoint} from '../../core/rng.js';

// Half the bays follow their own draw, the rest follow a shared one for a
// short stretch. Each is uniform, so a block's expected count stays the same.
// Coordinates are fixed metres. No dependence on row order or tile boundaries.
export function demandRoll(roll,x,z,span,salt) {
  return roll<.5?roll*2:hashPoint(Math.floor(x/span),Math.floor(z/span),salt)/4294967296;
}

/**
 * How far a street of homes is one whose cars all live at the kerb, 0..1: many homes to a hundred metres of it. In street photographs of
 * 18 states, all by day, eight of nine such streets had a car before three homes in four or more; of the others few had one before five.
 */
export const packed=density=>Math.max(0,Math.min(1,((density ?? 0)-PACKED[0])/(PACKED[1]-PACKED[0])));
const PACKED=[16,26];
