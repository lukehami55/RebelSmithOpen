import {cropForms} from './crop-forms.js';
// Every plant form and its geometry tiers (pure). FORM_SIZE in species.js holds
// the nominal sizes; instances scale from them.
import {FORM_SIZE} from './species.js';
import {scaleOf} from './calibration.js';
import {KINDS} from './kinds.js';
import {growModel,plainModel} from './model.js';
import {BUSHES,growBush} from './bushes.js';
import {PALM,fallen,fanPalm,featherPalm,lump,rosette,joshua,saguaro} from './palms.js';

// One model whose cards thin out with distance (glsl.js vegGrown); only solid lumps keep a second, coarser model.
const two=near=>({near});
const lumps=(near,far)=>({near,far});

const BUILD={
  ...Object.fromEntries(Object.entries(cropForms()).map(([k,v])=>[k,v.build])),
  ...Object.fromEntries(Object.entries(PALM).map(([name,k])=>[name,(H,R)=>({near:k.stalk?fanPalm(k,H):featherPalm(k,H,R)})])),
  joshua:(H,R)=>lumps(joshua(H,R,8,28),joshua(H,R,4,10)),
  saguaro(H,R) {
    return {near:saguaro({H,R,seed:191,fill:[]},2)};
  },
  deadfall:(H,R)=>two(fallen({H,R,seed:37})),
  agave:(H,R)=>two(rosette({r:R,h:H,seed:23,blades:30,width:.2})),
  yucca:(H,R)=>two(rosette({r:R,h:R,seed:25,blades:44,width:.07,up:-.3,stem:H*.5})),
  barrel:(H,R)=>lumps(lump({r:R,h:H*.9,seed:27,rough:.03,ribs:10,leaf:1},7,30),lump({r:R*scaleOf('barrel','far'),h:H*.9,seed:27,rough:.03,leaf:1},4,9)),
  mulch:(H,R)=>lumps(lump({r:R,h:H,seed:31,rough:.2,leaf:1},4,14),lump({r:R*scaleOf('mulch','far'),h:H,seed:31,rough:.2,leaf:1},3,9)),
  rock:(H,R)=>lumps(lump({r:R,h:H*.8,seed:29,rough:.42},6,12),lump({r:R*scaleOf('rock','far'),h:H*.8,seed:29,rough:.42},3,7)),
};
/** Linear multipliers for forms drawn with the neutral texture. */
export const FORM_TINT={saguaro:[.3,.42,.2],barrel:[.34,.44,.2],rock:[.7,.66,.62],mulch:[.15,.088,.05]};

/** {near, far?} vertex arrays for one form: far only for solid lumps and crops. Of a grown tree or bush the first individual (the game draws them from grove.js). */
export function buildForm(name) {
  if (KINDS[name]) return {near:plainModel(growModel(name))};
  if (BUSHES[name]) return {near:plainModel(growBush(name))};
  return BUILD[name](...FORM_SIZE[name]);
}
