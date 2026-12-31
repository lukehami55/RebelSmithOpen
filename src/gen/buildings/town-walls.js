// Public and commercial walls. A material and its colour are one draw.
// The clay of an orange school and the ochre render on a shop are not interchangeable.
import {pick,rng} from '../../core/rng.js';
import {rgb,WALLS} from './palette.js';
import {WALL} from './style.js';

const red=[WALL.brick,['#703925','#824429','#783f26','#713826','#8d502f','#743a23'].map(rgb)];
const buff=[WALL.brick,['#b28962','#b8875b','#c59a6d','#a97e5e'].map(rgb)];
const white=['#edece3','#e6e5df','#f0ede4','#dadbd7'].map(rgb);
const boards=[WALL.lap,white],painted=[WALL.brick,white];
const render=[WALL.stucco,WALLS.stuccoLight],stone=[WALL.stone,WALLS.ashlar];
const block=[WALL.block,WALLS.concrete],solid=[WALL.concrete,WALLS.concrete];
const pale=['#ece6da','#ddd9d0','#e9e8e1','#dbceb7'].map(rgb);

/** Every colour drawn here, for the test that no wall has a colour of its own making. */
export const TOWN_COLOURS=[...red[1],...buff[1],...white];

// Recurring finishes in the estimation half of 492 Commons exteriors, grouped
// by material and colour. Pool isolated colours within a material. Preserve
// the specialist kits where resampling did no better (notably schools and shops).
const mix=(...pairs)=>pairs.flatMap(([n,wall])=>Array(n).fill(wall));
const walls={
  post:mix([6,red],[5,buff],[2,boards],[1,painted]),
  library:mix([4,red],[2,buff],[2,stone],[2,block],[2,render]),
  motel:mix([5,red],[3,render],[2,buff],[2,boards]),
  church:mix([6,red],[5,boards],[1,buff],[1,stone]),
  office:mix([6,red],[1,buff],[1,render],[1,solid])
};
const westernPost=mix([2,boards],[1,painted]),brick=mix([2,red],[1,buff]);
const churchBrick=mix([6,red],[1,buff]);

function useOf(p,finish) {
  const {kind,b}=p;
  if (kind==='church') return p.worship?.top==='cross' && !/cathedral|basilica/i.test(b.kind+' '+(b.name || ''))?'church':'';
  const place=p.biz?.anchor?.place?.category || b.kind;
  if (kind==='hotel') return place==='motel'?'motel':'';
  if (kind==='office') return finish.use==='office' && finish.form!=='brutalist' && (p.massing.height ?? 20)<=24?'office':'';
  if (p.clinic) return 'clinic';
  if (p.publicUse==='clubhouse') return 'clubhouse';
  if (p.branch==='library' || b.kind==='library') return 'library';
  if (place==='post_office' || b.kind==='post_office') return 'post';
  return '';
}

function choice(p,use,random) {
  const {group}=p.district,west=group==='desert' || group==='northwest' || group==='california';
  const warm=group==='desert' || group==='california' || group==='florida';
  // Only a date on this structure. The tract's housing vintage can be centuries off.
  const early=p.f.year && p.f.year<1946;
  if (use==='church') {
    const small=p.f.area<650 && !p.obs?.flat && p.b.roofShape!=='flat';
    if (small && p.f.near?.count<8 && !p.apron && !p.corner?.length && !warm) return boards;
    // A spire indicates a tall roof. It tells us little about the wall.
    if (warm) return render;
    if (!small) return pick(random,churchBrick);
  }
  // Restrict the light, stone-footed entrance to the low pitched clinic.
  // A flat-roofed medical block follows the ordinary public wall palette.
  if (use==='clinic') {
    const sunny=warm || p.f.region.biome==='southeast';
    return sunny && p.f.area<=1000 && p.obs?.good && !p.obs.flat && p.obs.eave<6.5?render:null;
  }
  if (use==='clubhouse') return warm?render:pick(random,brick);
  if (use==='post' && west) return pick(random,westernPost);
  if (use==='library' && !warm && !west && p.f.area<1600) return pick(random,brick);
  if (early && (use==='office' || use==='post')) return pick(random,brick);
  return pick(random,walls[use]);
}

// Run after the ordinary draws. The roof, awning, brand and door must not be
// rerolled when a mapper adds a wall. No tile-dependent sampling here.
export function townFinish(p,finish,stated) {
  if (p.brand || p.wharf || p.district.adobe || finish.residential || finish.style===3 ||
      stated || /metal|steel|alumini?um|glass|panel/.test(p.b.facadeMaterial)) return;
  const use=useOf(p,finish);
  if (!use) return;
  const random=rng((p.f.seed^0x94d1)>>>0);
  const sample=choice(p,use,random);
  if (!sample) return;
  const [code,entries]=sample,colour=pick(random,entries);
  if (use==='church') {
    finish.church={code,colour};
    return;
  }
  if (finish.clad!=null) {
    // Keep their glazing and bay spacing. The motel gallery reads the
    // solid wall code, its fallback office shell has only four claddings.
    const clad=code===WALL.brick?1:code===WALL.concrete?3:0;
    finish.clad=clad;
    if (finish.baseColour===finish.colour) {finish.baseColour=colour;finish.baseCode=code;}
  }
  if (finish.colour) {finish.code=code;finish.colour=colour;}
  if (finish.trim && code===WALL.brick && random()<.68) finish.trim=pick(random,pale);
  if (use==='clinic') finish.skirt=pick(random,WALLS.ashlar);
}
