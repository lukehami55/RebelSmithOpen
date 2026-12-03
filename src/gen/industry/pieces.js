import {Model} from '../recreation/model.js';
import {freightModels} from '../rails/freight-models.js';
import {fleetModels} from './fleet-models.js';
import {stationModels,utilityModels} from './site-models.js';
import {worksModels} from './works-models.js';
import {specs} from './spec.js';

export function createIndustryPrototypes({make}) {
  const out={};
  for (const [key,draw] of Object.entries({...fleetModels,...freightModels,...stationModels,...utilityModels,...worksModels})) {
    const m=new Model(),s=specs[key];draw(m);
    const proto=make(m.build(),s.l>=9 || s.h>6?500:320);
    // The shared instancer supports vertical shear along local Z, for rail grades.
    if (s.group==='freight' || s.group==='fleet' && key!=='doors') proto.wire=true;
    out[s.kind]=proto;
  }
  return out;
}
