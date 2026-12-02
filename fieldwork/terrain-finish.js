import {Color} from '../vendor/three.module.js';
import {groundFinishWeights} from './ground-finish.js';

const palette=['#738b50','#958b53','#767b48'].map(hex=>new Color(hex).toArray());
export const substratePalette=['#ab7b60','#89827a','#c9b99d'].map(hex=>new Color(hex).toArray());

export function buildTerrainFinish(mesh,field,substrate) {
  const {geometry}=mesh;
  const {color:attribute,position,uv}=geometry.attributes;
  const weights=[0,0,0], base=attribute.array.slice(), refined=base.slice();
  for (let i=0;i<position.count;i++) {
    const mineral=uv?.getY(i) ?? 0;
    if (!mineral && uv?.getX(i)>0) continue;
    const colors=mineral ? substratePalette : palette, opacity=mineral ? .72*mineral : .81;
    groundFinishWeights(mineral?substrate:field,position.getX(i),position.getZ(i),weights);
    const blend=(weights[0]+weights[1]+weights[2])*opacity;
    if (!blend) continue;
    for (let channel=0;channel<3;channel++) {
      const index=i*3+channel;
      refined[index]=base[index]*(1-blend)+opacity*(
        colors[0][channel]*weights[0]+colors[1][channel]*weights[1]+colors[2][channel]*weights[2]);
    }
  }
  return {attribute,base,refined,visible:false};
}

export function showTerrainFinish(finish,visible) {
  if (!finish || finish.visible===visible) return;
  finish.visible=visible;
  finish.attribute.array.set(visible?finish.refined:finish.base);
  finish.attribute.needsUpdate=true;
}
