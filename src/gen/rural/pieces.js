import {Model} from '../recreation/model.js';
import {fieldModels} from './models-field.js';
import {airModels} from './models-air.js';
import {siteModels} from './models-site.js';

export function createRuralPrototypes({make}) {
  const out={};
  for (const [name,build] of Object.entries({...fieldModels,...airModels,...siteModels})) {
    const m=new Model();build(m);
    const crop=/^(corn|soybean|grain|cotton|vegetable|sorghum|plasticulture|bare|hay)$/.test(name);
    const range=crop?120:/pivot|airliner|beacon|grainBin|rubble|jettyLight|businessJet/.test(name)?560:/Wing|twin|windmill|mausoleum/.test(name)?360:180;
    const prototype=make(m.build(),range,!crop);
    if (name==='pivotSpan') prototype.wire=true;
    out['rural.'+name]=prototype;
  }
  return out;
}
