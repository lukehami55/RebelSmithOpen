import {cropForms} from './crop-forms.js';
// Every plant form and its geometry tiers (pure). FORM_SIZE in species.js holds
// the nominal sizes; instances scale from them.
import {FORM_SIZE} from './species.js';
import {scaleOf} from './calibration.js';
import {KINDS} from './kinds.js';
import {growModel,plainModel} from './model.js';
import {brush,bush,fallen,fanPalm,featherPalm,lump,rosette,joshua,saguaro,tuft} from './palms.js';

// One model whose cards thin out with distance (glsl.js vegGrown); only solid lumps keep a second, coarser model.
const two=near=>({near});
const lumps=(near,far)=>({near,far});

const BUILD={
  ...Object.fromEntries(Object.entries(cropForms()).map(([k,v])=>[k,v.build])),
  featherpalm(H,R) {
    return {near:featherPalm({H,R,crownY:H*.8,trunk:.2,fronds:30,seed:173,fill:[]},2)};
  },
  fanpalm(H,R) {
    return {near:fanPalm({H,R,crownY:H*.88,trunk:.19,fronds:54,seed:181,fill:[]},2)};
  },
  joshua:(H,R)=>lumps(joshua(H,R,8,28),joshua(H,R,4,10)),
  saguaro(H,R) {
    return {near:saguaro({H,R,seed:191,fill:[]},2)};
  },
  boxwood:(H,R)=>two(bush({rx:R,ry:H*.5,rz:R,y:H*.5,seed:3,layer:'shrub',size:.62},90)),
  shrub:(H,R)=>two(bush({rx:R,ry:H*.5,rz:R,y:H*.54,seed:5,layer:'shrub',size:.8,stems:5,lumpy:.34},110)),
  juniper:(H,R)=>two(bush({rx:R,ry:H*.5,rz:R,y:H*.42,seed:7,layer:'twigCedar',size:.8},80)),
  hedge:(H,R)=>two(bush({rx:R,ry:H*.5,rz:.42,y:H*.5,seed:9,layer:'shrub',size:.6,box:1},96)),
  sapling:(H,R)=>two(bush({rx:R,ry:H*.44,rz:R,y:H*.55,seed:13,layer:'twigFine',size:1.1,stems:4,lumpy:.5},88)),
  // Brush, brambles and young growth closing the foot of a wood: one wide piece to about two metres of its edge.
  thicket:(H,R)=>two(brush({H,R,seed:33,layer:'clumpFine',size:1.12,stems:9,cards:54,arch:.3,low:.12,deep:.85})),
  // Young stems standing up through it, and bramble canes that bow over beside it.
  whips:(H,R)=>two(brush({H,R,seed:41,layer:'twigFine',size:.86,stems:8,cards:46,arch:.08,low:.3,wood:.014})),
  bramble:(H,R)=>two(brush({H,R,seed:43,layer:'clumpOval',size:.8,stems:12,cards:56,arch:.95,low:.15,wood:.009})),
  // The thorn brush of dry warm country: many crooked stems and a thin crown of leaflets, down to the ground.
  thornbrush:(H,R)=>two(brush({H,R,seed:47,layer:'clumpPinnate',size:1.08,stems:10,cards:58,arch:.42,low:.1,wood:.024})),
  deadfall:(H,R)=>two(fallen({H,R,seed:37})),
  creosote:(H,R)=>two(bush({rx:R,ry:H*.5,rz:R,y:H*.52,seed:15,layer:'clumpPinnate',size:.95,stems:6},58)),
  bunchgrass:(H,R)=>two(tuft({r:R,h:H,seed:17,layer:'grass',cards:16})),
  flowers:(H,R)=>two(tuft({r:R,h:H,seed:19,layer:'flower',cards:9,lean:.5,wide:.75})),
  fern:(H,R)=>two(tuft({r:R,h:H,seed:21,layer:'twigPinnate',cards:13,lean:.8,wide:.85})),
  agave:(H,R)=>two(rosette({r:R,h:H,seed:23,blades:30,width:.2})),
  yucca:(H,R)=>two(rosette({r:R,h:R,seed:25,blades:44,width:.07,up:-.3,stem:H*.5})),
  barrel:(H,R)=>lumps(lump({r:R,h:H*.9,seed:27,rough:.03,ribs:10,leaf:1},7,30),lump({r:R*scaleOf('barrel','far'),h:H*.9,seed:27,rough:.03,leaf:1},4,9)),
  mulch:(H,R)=>lumps(lump({r:R,h:H,seed:31,rough:.2,leaf:1},4,14),lump({r:R*scaleOf('mulch','far'),h:H,seed:31,rough:.2,leaf:1},3,9)),
  rock:(H,R)=>lumps(lump({r:R,h:H*.8,seed:29,rough:.42},6,12),lump({r:R*scaleOf('rock','far'),h:H*.8,seed:29,rough:.42},3,7)),
};
/** Linear multipliers for forms drawn with the neutral texture. */
export const FORM_TINT={saguaro:[.3,.42,.2],barrel:[.34,.44,.2],rock:[.7,.66,.62],mulch:[.15,.088,.05],flowers:[.62,.62,.62],bunchgrass:[.72,.74,.66]};

/** {near, far?} vertex arrays for one form: far only for solid lumps and crops. Of a grown tree the first individual (the game draws them from grove.js). */
export function buildForm(name) {
  if (KINDS[name]) return {near:plainModel(growModel(name))};
  return BUILD[name](...FORM_SIZE[name]);
}
