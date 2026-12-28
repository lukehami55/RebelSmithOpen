// What a retaining wall is made of and what finishes it. Counted on free photographs of front walls and street walls in hill towns; the
// weights are the kit's, the house's age and the region choose among them. Along a street one side of it draws once: neighbours have walls of one kind.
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
  stucco:{code:WALL.stucco,tones:[[.56,.53,.46],[.48,.41,.31],[.60,.58,.54],[.42,.33,.24]],bay:2.8,over:.12,lean:0,cap:{proud:.03,high:.06},capped:.4,solid:'concrete',wear:[.35,1]},
  block:{code:WALL.block,tones:[[.38,.33,.26],[.33,.315,.29],[.27,.24,.20],[.42,.37,.30]],bay:2.44,over:.06,lean:.05,cap:{proud:.02,high:.09},solid:'concrete',wear:[.1,.6]},
  brick:{code:WALL.brick,tones:[[.24,.085,.055],[.28,.12,.08],[.20,.075,.05]],bay:2.4,over:.14,lean:0,cap:{proud:.045,high:.08},solid:'brick',wear:[.3,.9]},
  timber:{code:WALL.lap,tones:[[.16,.115,.075],[.20,.155,.11],[.13,.105,.08]],bay:2.44,over:.05,lean:.03,cap:null,solid:'wood',wear:[.4,1]},
};
// Along a street of houses: what people laid up in front of their own yard, or had laid. The shares lean on some fifty walls counted in open street
// photographs of fifteen towns: rough stone nearly everywhere in Appalachia, the South and the Midwest's hills; stone and concrete in the Northeast; concrete,
// painted stucco and block in California; concrete and boulders in the Northwest; brick seldom anywhere, a coping on one in seven.
const OLD={northeast:[['stone',5.8],['concrete',2.8],['block',.8],['brick',.4]],midwest:[['stone',8],['concrete',1.2],['block',.6],['brick',.2]],south:[['stone',12],['concrete',1],['block',.4],['brick',.2]],
  california:[['concrete',4],['stucco',2.6],['block',1.6],['brick',.9],['stone',.9]],northwest:[['rockery',4],['concrete',3.6],['stone',1.4],['block',1]],desert:[['block',3],['stone',3],['concrete',2],['stucco',1]]};
// (Timber is for what the street does not see: beds and levels behind the house.)
const NEW={northeast:[['block',4.2],['stone',4],['concrete',.8],['timber',.5],['rockery',.6]],midwest:[['stone',5],['block',3.6],['rockery',.6],['timber',.9]],south:[['stone',7],['block',2],['concrete',.6],['brick',.2],['timber',.6]],
  california:[['block',4.2],['stucco',2.4],['concrete',2.2],['stone',1],['timber',.3]],northwest:[['rockery',6],['block',3.4],['concrete',1.4],['timber',.4]],desert:[['block',6],['stone',2.4],['stucco',1]]};
// Where the town or a road builder had it made: what holds up a main road.
const TOWN={northeast:[['concrete',5],['stone',4.4]],midwest:[['stone',6],['concrete',4],['block',.4]],south:[['stone',8],['concrete',2]],california:[['concrete',8],['stucco',1],['block',1]],northwest:[['concrete',7.6],['stone',1.4],['block',1]],
  desert:[['concrete',6],['block',2.6],['stone',1.4]]};
const GROUP={florida:'south',texas:'south',southeast:'south',plains:'midwest',mountain:'northwest',highdesert:'desert',alaska:'northwest',hawaii:'california'};
// The counts are of streets, whatever year their houses are of: only a recent street has another mixture.
const RECENT=1975;
// Ivy or another climber over it, and where none grows by itself.
const IVY=.12,DRY=new Set(['desert']);
const TOP={timber:1.5,brick:2.2,block:2.6,stucco:3,concrete:1.5,rockery:2.4};

/**
 * The wall of one lot: {kind, spec, tone, seed, wear}. rise: metres it holds at most. tags: what the map says of it. lot.face: the side of the street it
 * stands on, whose walls are of one kind and colour; lot.back: no street sees it.
 */
export function wallOf({lot,rise,use,biome,tags}) {
  const [a,b]=lot.seed,random=rng((Math.round(a)*73856093 ^ Math.round(b)*19349663 ^ 0x5bd1)>>>0),own=lot.face===undefined?random:rng(lot.face),group=GROUP[biome] ?? biome,town=lot.road && (use==='under' || !lot.home && lot.face===undefined),by=town?TOWN:lot.year<(lot.face===undefined?1955:RECENT)?OLD:NEW,table=(by[group] ?? by.midwest).filter(([k])=>k!=='timber' || lot.back);
  const said=/brick/.test(tags?.material ?? '')?'brick':/stone|rock|gabion/.test(tags?.material ?? tags?.wall ?? '')?'stone':/block/.test(tags?.material ?? '')?'block':/wood|timber/.test(tags?.material ?? '')?'timber':/concrete/.test(tags?.material ?? '')?'concrete':null;
  let kind=said ?? weighted(own,table);
  // Too high for its kind: what holds more, as the region has it. (Concrete holds any height along a street.)
  if (!said && !town && rise>(kind==='concrete' && !lot.back?99:TOP[kind] ?? 99)) kind=weightOf('concrete')>weightOf('stone')?'concrete':'stone';
  let spec=KINDS[kind];
  const tone=spec.tones[Math.floor(own()*spec.tones.length)],k=.88+.24*random();
  return {kind,spec,tone:tone.map(v=>v*k),seed:Math.floor(random()*256),wear:spec.wear[0]+(spec.wear[1]-spec.wear[0])*random(),chance:random(),...dress()};
  function weightOf(k) {return table.find(([name])=>name===k)?.[1] ?? 0;}
  function dress() {
    if (spec.capped!==undefined) spec=random()<spec.capped?{...spec,rough:false}:{...spec,cap:null};
    return {spec,ivy:!spec.boulders && !DRY.has(group) && random()<(lot.year<1955?IVY:IVY*.3)};
  }
}
