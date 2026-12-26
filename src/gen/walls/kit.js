// What a retaining wall is made of and what finishes it. Counted on free photographs of front walls and street walls in hill towns; the
// weights are the kit's, the house's age and the region choose among them, and one lot has one wall.
import {rng,weighted} from '../../core/rng.js';
import {WALL} from '../buildings/style.js';

/**
 * code: cladding of the building kit's wall material. tones: linear colours. bay: metres between steps of the top (0: it runs with the
 * ground). over: how far it stands above the ground it holds. lean: metres back per metre up. cap: {proud, high} of a coping, or null.
 */
export const KINDS={
  concrete:{code:WALL.concrete,tones:[[.40,.385,.35],[.34,.325,.295],[.45,.435,.40],[.29,.28,.255]],bay:3.05,over:.12,lean:0,cap:null,solid:'concrete',wear:[.35,1]},
  stone:{code:WALL.stone,tones:[[.30,.265,.21],[.25,.235,.21],[.34,.29,.215],[.20,.195,.185]],bay:0,over:.08,lean:.07,cap:{proud:.03,high:.09},solid:'stone',wear:[.4,1]},
  block:{code:WALL.block,tones:[[.38,.33,.26],[.33,.315,.29],[.27,.24,.20],[.42,.37,.30]],bay:2.44,over:.06,lean:.05,cap:{proud:.02,high:.09},solid:'concrete',wear:[.1,.6]},
  brick:{code:WALL.brick,tones:[[.24,.085,.055],[.28,.12,.08],[.20,.075,.05]],bay:2.4,over:.14,lean:0,cap:{proud:.045,high:.08},solid:'brick',wear:[.3,.9]},
  timber:{code:WALL.lap,tones:[[.16,.115,.075],[.20,.155,.11],[.13,.105,.08]],bay:2.44,over:.05,lean:.03,cap:null,solid:'wood',wear:[.4,1]},
};
const OLD={northeast:[['concrete',4],['stone',4],['brick',1.4],['block',1]],midwest:[['concrete',4.5],['stone',3],['block',1.4],['brick',1]],south:[['stone',3],['concrete',3],['brick',2.4],['block',1.2]],
  california:[['concrete',6],['brick',1.6],['stone',1.4],['block',1]],northwest:[['concrete',5],['stone',3],['block',1.2],['brick',.6]],desert:[['block',4],['stone',3],['concrete',2]]};
const NEW={northeast:[['block',4.5],['stone',2.6],['timber',1.6],['concrete',1.4]],midwest:[['block',5],['timber',2],['stone',1.6],['concrete',1.4]],south:[['block',4],['timber',1.8],['stone',1.8],['brick',1.4],['concrete',1]],
  california:[['concrete',3],['block',4],['timber',1],['stone',1]],northwest:[['block',3.6],['stone',3],['concrete',2.2],['timber',1.6]],desert:[['block',6],['stone',2.4],['concrete',.8]]};
const TOWN=[['concrete',7],['stone',2.2],['block',.8]];
const GROUP={florida:'south',texas:'south',southeast:'south',plains:'midwest',mountain:'northwest',highdesert:'desert',alaska:'northwest',hawaii:'california'};
const TOP={timber:1.5,brick:2.2,block:4};

/** The wall of one lot: {kind, spec, tone, seed, wear}. rise: metres it holds at most. tags: what the map says of it. */
export function wallOf({lot,rise,use,biome,tags}) {
  const [a,b]=lot.seed,random=rng((Math.round(a)*73856093 ^ Math.round(b)*19349663 ^ 0x5bd1)>>>0),group=GROUP[biome] ?? biome,table=use==='under' || !lot.home?TOWN:(lot.year<1955?OLD:NEW)[group] ?? (lot.year<1955?OLD:NEW).midwest;
  const said=/brick/.test(tags?.material ?? '')?'brick':/stone|rock|gabion/.test(tags?.material ?? tags?.wall ?? '')?'stone':/block/.test(tags?.material ?? '')?'block':/wood|timber/.test(tags?.material ?? '')?'timber':/concrete/.test(tags?.material ?? '')?'concrete':null;
  let kind=said ?? weighted(random,table);
  if (!said && rise>(TOP[kind] ?? 99)) kind=lot.year<1955 && random()<.45?'stone':'concrete';
  const spec=KINDS[kind],tone=spec.tones[Math.floor(random()*spec.tones.length)],k=.88+.24*random();
  return {kind,spec,tone:tone.map(v=>v*k),seed:Math.floor(random()*256),wear:spec.wear[0]+(spec.wear[1]-spec.wear[0])*random(),chance:random()};
}
