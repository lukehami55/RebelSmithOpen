// Where trees stand over mown grass: the grounds of a school, a hospital, a church or a cemetery, a town green, a park where the picture or
// the survey shows the grass go on beneath them, and the yards about houses. There somebody mows to the trunk: no brush grows under a crown,
// a grown tree is limbed up so that a mower and a person pass beneath it, and a small crown is a young tree, not a thicket.
import {mownOf} from '../ground/mown.js';
import {boxBlur} from './raster.js';
import {SHRUB} from './shrub-size.js';
import {beamsAt,brushSeen} from './wood-edge.js';

const GROUNDS=/^(education|medical|religious|cemetery)$/,PARK=/^(park|recreation_ground|dog_park|school|schoolyard|college|university|kindergarten|village_green)$/;
/** Half the side of the window a wood is told by, metres, and the share of it crowns must close: a clump on a lawn never fills it. */
const WIDE=26,WOOD=.8;
/** Half the side of the square a grove is told by, metres, the beams that must reach its ground, and of what they met below a tree's crown the share brush may have. */
const GROVE=8,REACHED=60,CLEAN=.025;

const MADE=new WeakMap();
/** -> {at(x,z): kept beneath the trees; grounds(x,z): the same on kept grounds alone, not in a yard}. tile, and what read.js made of it. */
export function keptOf(tile,{site,canopy}) {
  const made=MADE.get(tile);
  if (made && made.site===site) return made;
  const out=read(tile,site,canopy);
  out.site=site;MADE.set(tile,out);
  return out;
}

function read(tile,site,canopy) {
  const {vectors}=tile,mown=mownOf(vectors,tile.bounds),brush=brushSeen(tile.lidar?.vehicles),beams=beamsAt(tile.lidar?.vehicles);
  if (!mown) return {at:()=>false,grounds:()=>false,young:()=>false};
  const whole=(vectors.zones ?? []).filter(p=>p.outer && GROUNDS.test(p.subtype)),parks=(vectors.grounds ?? []).filter(p=>p.outer && PARK.test(p.kind)),
    greens=(vectors.land ?? []).filter(p=>p.outer && /^(village_green|cemetery|garden)$/.test(p.kind));
  let closed=null,turf=null;
  if (canopy) {
    const {grid,seg}=canopy,r=Math.round(WIDE/grid.step/2),grass=new Uint8Array(grid.size);
    // Short even grass in the light, as in wood-edge.js.
    for (let k=0;k<grid.size;k++) grass[k]=!seg.mask[k] && seg.vegMean[k]>.075 && seg.rough[k]<.05?1:0;
    const over=mask=>boxBlur(boxBlur(mask,grid.width,grid.height,r),grid.width,grid.height,r),a=over(seg.mask),b=over(grass);
    closed=(x,z)=>{const k=grid.index(x,z);return k>=0?a[k]:0;};turf=(x,z)=>{const k=grid.index(x,z);return k>=0?b[k]:0;};
  }
  /** Closed crowns as far as one sees, and no grass between them: a wood, whoever owns it. */
  const wood=(x,z)=>closed!==null && closed(x,z)>WOOD && turf(x,z)<.06;
  const grove=(x,z)=>{const m=beams(x,z,GROVE);return m!==null && m.bare*m.n>=REACHED && m.brush<CLEAN*(m.bare+m.brush);};
  const known=new Map();
  // 0 wild, 1 a yard, 2 kept grounds: asked for many plants of one place, so answered by the two metres.
  const rank=(x,z)=>{
    const key=Math.floor(x/2)*1000003+Math.floor(z/2);
    let v=known.get(key);
    if (v===undefined) known.set(key,v=judge(x,z));
    return v;
  };
  const judge=(x,z)=>{
    if (site.cropAt?.(x,z)) return 0;
    const own=whole.some(p=>within(p,x,z)) || greens.some(p=>within(p,x,z)) || site.lawnAt?.(x,z),park=!own && parks.some(p=>within(p,x,z));
    // The map calls many a grove on a lawn a wood. The laser tells them apart: under the one it met the ground and nothing over it.
    if (site.woodAt?.(x,z) || wood(x,z)) return (own || park) && grove(x,z)?2:0;
    if (own) return 2;
    // A park is mown in part: where grass goes on between the crowns, or the laser met nothing over the ground beneath them.
    if (park && (turf===null || turf(x,z)>.12 || brush(x,z)===0)) return 2;
    return mown.home(x,z)>0 && (site.roofAt(x,z)<15 || !(brush(x,z)>.3) && !(closed?.(x,z)>.62))?1:0;
  };
  const grounds=(x,z)=>rank(x,z)>1;
  return {at:(x,z)=>rank(x,z)>0,grounds,
    /** A small crown that stands free on kept grounds, away from any wall: a young tree with its stake just off, not a bush. */
    young:c=>c.source==='photo' && c.radius<SHRUB && c.radius>=.75 && site.roofAt(c.x,c.z)>5 && grounds(c.x,c.z)};
}

function within(p,x,z) {
  if (p.box && (x<p.box[0] || x>p.box[2] || z<p.box[1] || z>p.box[3])) return false;
  let odd=false;
  for (let k=-1,n=p.holes?.length ?? 0;k<n;k++) {
    // Indexed, not destructured: most corners lie on one side of the line and are passed over.
    const ring=k<0?p.outer:p.holes[k];
    for (let i=0,q=ring[ring.length-1];i<ring.length;i++) {
      const a=q,b=q=ring[i],az=a[1],bz=b[1];
      if ((az>z)!==(bz>z) && x<a[0]+(z-az)/(bz-az)*(b[0]-a[0])) odd=!odd;
    }
  }
  return odd;
}

/** Kinds that carry their limbs high once grown, and small ones that branch low however they are pruned. */
const HIGH=new Set(['elm','oak','redoak','ash','cottonwood','sycamore','silvermaple','locust','eucalyptus']),LOW=new Set(['ornamental','crepe','mesquite']);
/**
 * Metres of clear trunk under a broad crown over mown grass, by its form and height: a person's height under a young one, up to twice that under an old elm.
 * hang, base: metres under which the survey met a sixtieth and a twentieth of the crown's returns (null: not surveyed). It is raised where the laser met
 * nothing lower, and lowered only where a real share of the crown hangs lower: a car, a bench or a person under a tree is no bough.
 */
export function clearTrunk({form,height,seed,hang=null,base=null,yard=false}) {
  const own=(.8+.15*height)*(HIGH.has(form) && height>9?1.12:LOW.has(form)?.68:1)*(yard?.88:1),most=height*(LOW.has(form)?.32:.38);
  let clear=Math.min(HIGH.has(form)?4.2:3.5,own+.7*(seed-.5));
  if (base!==null) {
    if (base-.4>clear) clear=Math.min(base,clear+1.2);
    else if (base<clear-.5 && (hang ?? base)<clear-.8) clear=Math.max(1.3,Math.min(clear,base-.1));
  }
  return Math.max(Math.min(1.2,height*.36),Math.min(most,clear));
}
