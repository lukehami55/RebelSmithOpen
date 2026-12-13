import {hashPoint} from '../../core/rng.js';

// Half the bays follow their own draw, the rest follow a shared one for a
// short stretch. Each is uniform, so a block's expected count stays the same.
// Coordinates are fixed metres. No dependence on row order or tile boundaries.
export function demandRoll(roll,x,z,span,salt) {
  return roll<.5?roll*2:hashPoint(Math.floor(x/span),Math.floor(z/span),salt)/4294967296;
}
