// What a street is made of, as the map says it. Kept apart from the finish masks so that planning a cross-section can ask too.

// The federal inventory's word for it (data/pave-facts.js): loose stone, asphalt, concrete, asphalt over a concrete road.
const INVENTORY=[,'gravel','asphalt','concrete','asphalt'];
/** Asphalt sprayed with tar and strewn with chips: a country road's cheap new coat. */
export const CHIPS=7;

/**
 * The finish identifier passed to the street shader: 0 asphalt, 1 gravel, 2 dirt, 3 concrete, 4 stone setts, 5 brick, 7 chip seal.
 * The map's word goes first, then the inventory's; "paved" is no more than a denial of gravel. What was made of the picture comes last.
 */
export function roadFinish(edge) {
  const said=edge.facts?.surface || edge.streetTags?.surface || edge.surface,known=INVENTORY[edge.facts?.pave?.stone];
  let tag=said!=='paved' && said || (said && known==='gravel'?null:known) || edge.likelySurface;
  if (tag==='asphalt' && edge.likelySurface==='chipseal') tag='chipseal';
  // An overlay the inventory tells of and the picture does not show (pavement.js uncovered).
  if (tag==='asphalt' && (!said || said==='paved') && edge.facts?.pave?.stone===4 && edge.likelySurface==='concrete') tag='concrete';
  if (/^(gravel|fine_gravel|compacted|pebblestone|unpaved)$/.test(tag)) return 1;
  if (/^(dirt|earth|ground|sand|mud|clay)$/.test(tag)) return 2;
  if (/^concrete(:plates|:lanes)?$/.test(tag)) return 3;
  if (/^(paving_stones|sett|cobblestone|unhewn_cobblestone)$/.test(tag)) return 4;
  if (tag==='chipseal') return CHIPS;
  return /^(brick|bricks)$/.test(tag)?5:0;
}

/** Asphalt laid over an old concrete road: the joints below come through it. */
export const isOverlaid=edge=>edge.facts?.pave?.stone===4 && roadFinish(edge)===0;

/** Gravel or dirt. Nobody pours a kerb and gutter along loose stone: such a road has none, in town or out. */
export const isLoose=edge=>{const id=roadFinish(edge);return id===1 || id===2;};

/**
 * A private way that nobody mapped the surface of is taken for what it opens on to: off a gravel road it is gravel, unless it also
 * reaches a sealed street. The answer needs its own two ends only, so every tile that lays it gives the same one.
 */
export function likelySurfaces(edges,isMinor) {
  for (const edge of edges) {
    if (!isMinor(edge) || edge.bridge || edge.service==='parking_aisle' || edge.facts?.surface || edge.streetTags?.surface || edge.surface) continue;
    let loose=0,sealed=0;
    for (const node of [edge.a,edge.b]) for (const {edge:o} of node.edges) {
      if (o===edge || isMinor(o)) continue;
      if (isLoose(o)) loose++;else sealed++;
    }
    if (loose && !sealed) edge.likelySurface='gravel';
  }
}
