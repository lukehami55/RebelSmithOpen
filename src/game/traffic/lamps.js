// One entry per approach, including a bit for each of the five possible
// overhead heads and the pole repeater. No shader-side traffic clock.
import * as THREE from 'three';
import {hashString} from '../../core/rng.js';
import {leftOnly,phaseOf} from './signals.js';

const SIZE=64,slots=SIZE*SIZE,probes=12;
const data=new Float32Array(slots*4);
export const lampTable=new THREE.DataTexture(data,SIZE,SIZE,THREE.RGBAFormat,THREE.FloatType);
lampTable.needsUpdate=true;
let owner,version;
export function updateLamps(signals) {
  let dirty=false;
  if (owner!==signals || version!==signals.revision) {
    data.fill(0);dirty=true;owner=signals;version=signals.revision;
    for (const c of signals.nodes.values()) {
      c.heads=[];
      const approaches=new Map();
      for (const lane of c.lanes) {
        const key=hashString(lane.signal.node+'|'+lane.edge);
        let h=approaches.get(key);
        if (!h) {
          const low=key&65535,high=(key>>>16)+1;
          let i=0;
          while (i<probes && data[4*((low+i)%slots)+1]) i++;
          if (i===probes) continue; // no entry means red, never another junction's light
          const row=4*((low+i)%slots);
          data[row]=low;data[row+1]=high;
          h={row,phase:phaseOf(lane),allLeft:true};
          approaches.set(key,h);c.heads.push(h);
        }
        if (leftOnly(lane.turns)) data[h.row+2]|=1<<lane.index;
        else h.allLeft=false;
      }
      for (const h of c.heads) if (h.allLeft) data[h.row+2]|=32;
    }
  }
  for (const c of signals.nodes.values()) for (const h of c.heads) {
    const color=h.phase!==c.stage.phase || c.color==='red'?1:c.color==='green'?3:2;
    const state=color*(c.stage.left?-1:1);
    if (data[h.row+3]!==state) {dirty=true;data[h.row+3]=state;}
  }
  if (dirty) lampTable.needsUpdate=true;
}

// Low and high halves keep every hash bit intact in Float32 instance data.
// For a lens, vKind becomes (arrow, colour). Other props retain aVariant.
export const lensShader=`
if (uv.x == -1. && uv.y>.5 && uv.y<4. && aVariant.x>=8.) {
  float lane=mod(aVariant.x,8.);
  float hi=floor(aVariant.x/8.);
  vKind=vec2(0.,-1.);
  for (int i=0;i<${probes};i++) {
    float slot=mod(aVariant.y+float(i),${slots}.);
    vec2 at=vec2(mod(slot,${SIZE}.),floor(slot/${SIZE}.));
    vec4 row=texture2D(uSignals,(at+.5)/${SIZE}.);
    if (row.y==0.) break;
    if (row.y!=hi || row.x!=aVariant.y) continue;
    bool arrow=mod(floor(row.z/exp2(lane)),2.)>.5;
    vKind=vec2(arrow?1.:0.,arrow==(row.w<0.)?-abs(row.w):-1.);
    break;
  }
}`;
