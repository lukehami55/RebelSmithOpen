// What a street is made of, as the map says it. Kept apart from the finish masks so that planning a cross-section can ask too.

/** The finish identifier passed to the street shader: 0 asphalt, 1 gravel, 2 dirt, 3 concrete, 4 stone setts, 5 brick. */
export function roadFinish(edge) {
  const said=edge.facts?.surface || edge.streetTags?.surface || edge.surface,tag=(said!=='paved' && said) || edge.likelySurface;
  if (/^(gravel|fine_gravel|compacted|pebblestone|unpaved)$/.test(tag)) return 1;
  if (/^(dirt|earth|ground|sand|mud|clay)$/.test(tag)) return 2;
  if (/^concrete(:plates|:lanes)?$/.test(tag)) return 3;
  if (/^(paving_stones|sett|cobblestone|unhewn_cobblestone)$/.test(tag)) return 4;
  return /^(brick|bricks)$/.test(tag)?5:0;
}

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
