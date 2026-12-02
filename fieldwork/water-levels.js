import {insidePolygon,surfaceHeight} from './geography.js';

const standingClasses=new Set(['lake','pond','reservoir','basin','lagoon','swimming_pool']);
const maxRetained=96;
const standing=feature=>standingClasses.has(feature.kind) || standingClasses.has(feature.subtype);

function estimate(feature,terrain,ground) {
  const [west,north,east,south]=terrain.bounds;
  const left=Math.max(feature.box[0],west), right=Math.min(feature.box[2],east);
  const top=Math.max(feature.box[1],north), bottom=Math.min(feature.box[3],south);
  if (left>=right || top>=bottom) return null;
  const values=[];
  for (let i=0;i<10;i++) for (let j=0;j<10;j++) {
    const x=left+i*(right-left)/9, z=top+j*(bottom-top)/9;
    if (!insidePolygon(x,z,feature)) continue;
    const value=ground(x,z);
    if (Number.isFinite(value)) values.push(value);
  }
  if (!values.length) return null;
  values.sort((a,b)=>a-b);
  const quantile=p=>values[Math.floor(values.length*p)];
  const lower=quantile(.28), middle=quantile(.55), upper=quantile(.85);
  // Mixed DEM coverage can give standing water two flat bands. Use the
  // supported higher band only when the disagreement is small and it stays flat.
  const higherBand=standing(feature) && values.length>=18 && middle-lower>.20 && middle-lower<=.65 && upper-middle<=.15;
  return {level:(higherBand?middle:lower)+.32,samples:values.length};
}

const groundSampler=terrain=>(x,z)=>surfaceHeight(terrain,x,z);
export const waterLevel=(feature,terrain,ground=groundSampler(terrain))=>estimate(feature,terrain,ground)?.level ?? null;

function bodyKey(feature) {
  const {id,source}=feature;
  if (!source || !standing(feature)) return null;
  if (!(typeof id==='string' && id.length>0) && !(Number.isSafeInteger(id) && id>0)) return null;
  return `${source}/${id}`;
}

// Retain a standing body's first supported estimate for the duration of a
// flight. Later chunks reuse it without moving water already on screen.
export class StandingWaterLevels {
  constructor() { this.levels=new Map(); }

  reset() { this.levels.clear(); }

  plan(features,terrain) {
    const plan=new Map(), ground=groundSampler(terrain);
    const hasTerrain=terrain.missing!==terrain.heights.length;
    const completeTerrain=!terrain.missing;
    for (const feature of features) {
      const candidate=estimate(feature,terrain,ground);
      if (!candidate) continue;
      const key=hasTerrain?bodyKey(feature):null;
      let record=key && this.levels.get(key);
      if (!record && key && completeTerrain && candidate.samples>=8) {
        record={level:candidate.level,basis:'shared terrain estimate',key};
      }
      if (record) {
        this.levels.delete(key);
        if (this.levels.size>=maxRetained) this.levels.delete(this.levels.keys().next().value);
        this.levels.set(key,record);
      }
      plan.set(feature,record ?? {level:candidate.level,basis:hasTerrain?'local terrain estimate':'flat fallback'});
    }
    return plan;
  }
}
