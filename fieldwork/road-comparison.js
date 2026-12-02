import {BufferGeometry,Mesh} from '../vendor/three.module.js';

// Move the changed road spans to the end of the existing index buffer. Two
// draw ranges then share the same vertex and index attributes until the chunk
// leaves the scene, including during the comparison fade.
export function splitBaseRoad(mesh,changedRoads) {
  const spans=mesh?.userData.roadSpans;
  if (!spans) return null;
  const ids=new Set(changedRoads);
  const affected=[...spans].reduce((count,[id,[,length]])=>count+(ids.has(id)?length:0),0);
  if (!affected) return null;

  const {geometry,material}=mesh;
  const {index}=geometry;
  const stable=index.count-affected;
  if (stable) {
    const reordered=new index.array.constructor(index.count);
    let keptAt=0,changedAt=stable;
    for (const [id,[start,length]] of spans) {
      const range=index.array.subarray(start,start+length);
      if (ids.has(id)) {
        reordered.set(range,changedAt);
        changedAt+=length;
      } else {
        reordered.set(range,keptAt);
        keptAt+=length;
      }
    }
    index.array.set(reordered);
    index.needsUpdate=true;
  }

  const baseline=new BufferGeometry();
  for (const [name,attribute] of Object.entries(geometry.attributes)) baseline.setAttribute(name,attribute);
  baseline.setIndex(index);
  baseline.setDrawRange(stable,affected);
  const before=new Mesh(baseline,material);
  before.receiveShadow=mesh.receiveShadow;
  geometry.setDrawRange(0,stable);
  mesh.visible=stable>0;
  delete mesh.userData.roadSpans;
  return before;
}
