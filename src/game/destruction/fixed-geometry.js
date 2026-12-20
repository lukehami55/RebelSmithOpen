// Only for finished ruins. Picking uses the world's solids and heap, and the
// colour and shadow passes share GPU buffers. Context loss reopens the place.
// Keep the bounds, attribute counts and index, even when a shadow uploads first.
export function fixedGeometry(g) {
  g.computeBoundingBox();g.computeBoundingSphere();
  for (const a of Object.values(g.attributes)) a.onUpload(release);
  g.index?.onUpload(release);
}

function release() {this.array=null;}
