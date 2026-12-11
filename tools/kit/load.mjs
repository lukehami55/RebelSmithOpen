// Node loader for the exported evidence (tools/kit/ev_export.py).
import fs from 'fs';
import {Evidence} from '../../src/gen/roads/kit/evidence.js';
export const ROOT=new URL('../../',import.meta.url).pathname.replace(/^\/([A-Za-z]:)/,'$1');
export function loadPlace(place) {
  const d=`${ROOT}work/k1/${place}/ev/`;
  const meta=JSON.parse(fs.readFileSync(d+'ev.json'));
  const layers={};
  for (const k of meta.layers) layers[k]=new Uint8Array(fs.readFileSync(d+k+'.u8'));
  const osm=JSON.parse(fs.readFileSync(d+'osm.json'));
  return {meta,ev:new Evidence(meta,layers),osm};
}
