// What a retaining wall is made of and what finishes it. Counted on free photographs of front walls and street walls in hill towns; the
// weights are the kit's, the house's age and the region choose among them, and one lot has one wall.
import {rng,weighted} from '../../core/rng.js';
import {WALL} from '../buildings/style.js';

/**
 * code: cladding of the building kit's wall material. tones: linear colours. bay: metres between steps of the top (0: it runs with the
 * ground). over: how far it stands above the ground it holds. lean: metres back per metre up. cap: {proud, high} of a coping, or null; capped: the
 * share of walls that have it (all, if not said). rough: its top is as uneven as its stones.
 */
export const KINDS={
  // Boulders laid back against the bank, plants in the gaps: the front wall of the Northwest (build.js lays them; what is listed here is the earth and rubble behind).
  rockery:{code:WALL.stone,tones:[[.105,.098,.085],[.12,.11,.09]],bay:0,over:0,lean:.3,cap:null,solid:'stone',wear:[.8,1],boulders:true},
  concrete:{code:WALL.cast,tones:[[.40,.385,.35],[.34,.325,.295],[.45,.435,.40],[.29,.28,.255]],bay:3.05,over:.12,lean:0,cap:null,solid:'concrete',wear:[.35,1]},
  stone:{code:WALL.field,tones:[[.33,.29,.225],[.275,.258,.228],[.36,.31,.225],[.215,.21,.198]],bay:0,over:.08,lean:.07,cap:{proud:.03,high:.09},capped:.2,rough:true,solid:'stone',wear:[.45,1]},
  block:{code:WALL.block,tones:[[.38,.33,.26],[.33,.315,.29],[.27,.24,.20],[.42,.37,.30]],bay:2.44,over:.06,lean:.05,cap:{proud:.02,high:.09},solid:'concrete',wear:[.1,.6]},
  brick:{code:WALL.brick,tones:[[.24,.085,.055],[.28,.12,.08],[.20,.075,.05]],bay:2.4,over:.14,lean:0,cap:{proud:.045,high:.08},solid:'brick',wear:[.3,.9]},
  timber:{code:WALL.lap,tones:[[.16,.115,.075],[.20,.155,.11],[.13,.105,.08]],bay:2.44,over:.05,lean:.03,cap:null,solid:'wood',wear:[.4,1]},
};
// Along a street of houses: what people laid up in front of their own yard, or had laid. Poured concrete is a road builder's, and low where a yard has it.
const OLD={northeast:[['stone',6],['brick',1.4],['block',1.4],['concrete',1]],midwest:[['stone',4.5],['block',2.2],['brick',1.4],['concrete',1.6]],south:[['stone',4],['brick',3],['block',1.4],['concrete',.8]],
  california:[['concrete',3],['brick',2],['stone',2.4],['block',1.4]],northwest:[['rockery',5],['concrete',3],['stone',1.6],['block',1.2]],desert:[['block',4],['stone',4]]};
const NEW={northeast:[['block',4.5],['stone',3],['timber',1.4],['rockery',1]],midwest:[['block',5],['timber',2],['stone',2],['rockery',.8]],south:[['block',4],['timber',1.8],['stone',2],['brick',1.4]],
  california:[['block',5],['stone',1.6],['concrete',1.2],['timber',1]],northwest:[['rockery',6],['block',3.4],['timber',1.2],['stone',1]],desert:[['block',6],['stone',3]]};
const TOWN=[['concrete',7],['stone',2.2],['block',.8]];
const GROUP={florida:'south',texas:'south',southeast:'south',plains:'midwest',mountain:'northwest',highdesert:'desert',alaska:'northwest',hawaii:'california'};
// Ivy or another climber over it, and where none grows by itself.
const IVY=.16,DRY=new Set(['desert']);
const TOP={timber:1.5,brick:2.2,block:2.6,concrete:1.5,rockery:2.4};

/** The wall of one lot: {kind, spec, tone, seed, wear}. rise: metres it holds at most. tags: what the map says of it. */
export function wallOf({lot,rise,use,biome,tags}) {
  const [a,b]=lot.seed,random=rng((Math.round(a)*73856093 ^ Math.round(b)*19349663 ^ 0x5bd1)>>>0),group=GROUP[biome] ?? biome,town=lot.road && (use==='under' || !lot.home),table=town?TOWN:(lot.year<1955?OLD:NEW)[group] ?? (lot.year<1955?OLD:NEW).midwest;
  const said=/brick/.test(tags?.material ?? '')?'brick':/stone|rock|gabion/.test(tags?.material ?? tags?.wall ?? '')?'stone':/block/.test(tags?.material ?? '')?'block':/wood|timber/.test(tags?.material ?? '')?'timber':/concrete/.test(tags?.material ?? '')?'concrete':null;
  let kind=said ?? weighted(random,table);
  if (!said && !town && rise>(TOP[kind] ?? 99)) kind='stone';
  let spec=KINDS[kind];
  const tone=spec.tones[Math.floor(random()*spec.tones.length)],k=.88+.24*random();
  return {kind,spec,tone:tone.map(v=>v*k),seed:Math.floor(random()*256),wear:spec.wear[0]+(spec.wear[1]-spec.wear[0])*random(),chance:random(),...dress()};
  function dress() {
    if (spec.capped!==undefined) spec=random()<spec.capped?{...spec,rough:false}:{...spec,cap:null};
    return {spec,ivy:!spec.boulders && !DRY.has(group) && random()<(lot.year<1955?IVY:IVY*.3)};
  }
}
