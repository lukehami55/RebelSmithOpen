import {Model} from '../recreation/model.js';
import {freightModels} from '../rails/freight-models.js';
import {fleetModels} from './fleet-models.js';
import {stationModels,utilityModels} from './site-models.js';
import {worksModels} from './works-models.js';
import {specs,sizes,sizeKind} from './spec.js';

export function createIndustryPrototypes({make}) {
  const out={};
  for (const [key,draw] of Object.entries({...fleetModels,...freightModels,...stationModels,...utilityModels,...worksModels})) {
    const s=specs[key];
    for (const length of sizes(key) ?? [s.l]) {
      const m=new Model();draw(m);
      if (length!==s.l) {
        // Long panels and beams take the length change. Fittings, axles, caps,
        // cab and door furniture translate to their station on the resized frame.
        const end=Math.min(s.l*.22,2),map=z=>{
          const t=Math.min(1,Math.abs(z)/(s.l/2-end));
          return z+Math.sign(z)*t*(length-s.l)/2;
        };
        for (const g of m.parts) {
          g.computeBoundingBox();
          const {min,max}=g.boundingBox,mid=(min.z+max.z)/2,len=max.z-min.z;
          if (len<s.l*.38) g.translate(0,0,map(mid)-mid);
          else {
            const pos=g.attributes.position;
            for (let i=0;i<pos.count;i++) pos.setZ(i,map(pos.getZ(i)));
            g.computeVertexNormals();
          }
        }
      }
      const proto=make(m.build(),s.l>=9 || s.h>6?500:320);
      if (key==='dropLine' || s.group==='freight' || s.group==='fleet' && !['doors','rollDoor','reeferUnit'].includes(key)) proto.wire=true;
      out[sizeKind(key,length)]=proto;
    }
  }
  return out;
}
