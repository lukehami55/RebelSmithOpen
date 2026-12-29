// What grows by itself at a place: the kinds of trees in its woods and their shares, how tall they stand, how much of the wild land is brush
// and how high. A small raster of odds made from two nationwide maps of the US Government (tools/woods.py): the Forest Service's
// biomass of every tree species and LANDFIRE's vegetation height. Odds, not a survey: which tree is which the crown itself says.
import raster from '../../../public/assets/woods.json' with {type:'json'};
import {unpack} from '../../core/packed.js';
import {hashPoint} from '../../core/rng.js';

const {west,north,dx,dy,width,height,stands}=raster;
let grid=null;
function decode() {
  const bytes=unpack(raster.runs),out=new Uint8Array(width*height);
  let k=0;
  for (let i=0;i<bytes.length;i+=2) {const n=bytes[i+1];out.fill(bytes[i],k,k+n);k+=n;}
  if (k!==out.length) throw Error('Invalid woods raster length');
  return out;
}
const cell=(i,j)=>i>=0 && i<width && j>=0 && j<height?(grid??=decode())[j*width+i]:0;

/** Index of the community at a place, or -1. Between cells each few metres of ground belong to the one or the other by chance, nearer ones
 *  sooner, so that one wood goes over into the next; the same for whoever asks. */
export function standAt(lat,lon) {
  if (lat==null || lon==null) return -1;
  const h=hashPoint(Math.floor(lon*16000),Math.floor(lat*16000),223),u=(lon-west)/dx+((h&65535)/65536-.5),v=(north-lat)/dy+((h>>>16)/65536-.5);
  return (cell(Math.floor(u),Math.floor(v)) || cell(Math.floor((lon-west)/dx),Math.floor((north-lat)/dy)))-1;
}

const NEEDLES=new Set(['loblolly','slash','longleaf','shortleaf','scrubpine','whitepine','redpine','ponderosa','lodgepole','pinyon','limber','aleppo','spruce','engelmann','balsam',
  'subalpineFir','juniperus','redcedar','arborvitae','redwood','douglas','hemlock','baldcypress','larch']);
const LEAVES=new Set(['coastoak','liveoak','magnolia']);
const table=stands.map(([tall,share,brush,kinds])=>{
  // Cypress stands in water: only where the ground is wet (species.js).
  const swamp=(kinds.baldcypress ?? 0)/100,list=Object.entries(kinds).filter(([k])=>k!=='baldcypress'),wild=list.filter(([k])=>NEEDLES.has(k)),woods=list.filter(([k])=>!NEEDLES.has(k)),sum=l=>l.reduce((s,[,w])=>s+w,0);
  const needles=sum(wild),all=needles+sum(woods),leaves=sum(woods.filter(([k])=>LEAVES.has(k)));
  return {tall,share,brush,swamp,thorn:all+swamp*100>0?sum(woods.filter(([k])=>k==='mesquite'))/all:0,
    // A kind of wood hardly met here keeps what the region is known for.
    wild:needles>=4?wild:null,woods:all-needles>=4?woods:null,
    needles:all?needles/all:null,leafy:needles+leaves>0?leaves/(needles+leaves):0};
});
/** {tall, share, brush (metres), swamp: the share of cypress, thorn: of mesquite and its kin, wild: [needle kinds], woods: [broad kinds], needles: their share, leafy: of the evergreens those with broad leaves} or null. */
export const woodsAt=(lat,lon)=>table[standAt(lat,lon)] ?? null;

// (In the humid South what the land cover calls evergreen forest is pine; its live oaks and magnolias stand in the mixed woods.)
const ramp=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
// One cell of the West holds a whole mountainside. How far below the timberline each kind is at home there.
const HIGH=new Set(['engelmann','subalpineFir','limber','aspen','spruce']),LOW=new Set(['juniperus','pinyon','mesquite','cottonwood','oak','sycamore']),TALL=new Set(['ponderosa','douglas','whitepine','lodgepole']);
const made=new Map();
/** The palette of a region with the woods of the place in it. */
export function withWoods(palette,region) {
  const at=standAt(region.lat,region.lon);
  if (at<0) return palette;
  const slope=region.lon<-102 && region.treeline>0?Math.max(0,Math.min(11,Math.floor((region.treeline-region.elevation)/250))):-1,dry=slope>=0 && region.arid,key=(at*16+slope+1)*2+dry;
  let own=made.get(palette);
  if (!own) made.set(palette,own=new Map());
  let p=own.get(key);
  if (!p) {
    const s=table[at],below=slope*250+125,lift=list=>slope<0 || !list?list:list.map(([k,w])=>[k,w*(HIGH.has(k)?.06+.94*ramp(1250,600,below):LOW.has(k)?.06+.94*ramp(650,1250,below):dry && TALL.has(k)?ramp(2450,1950,below):1)]);
    p={...palette,wild:lift(s.wild) ?? palette.wild,woods:lift(s.woods) ?? palette.woods,...(s.needles==null?{}:{natural:s.needles,leafy:s.leafy*(region.lon<-97?1:.3)}),stand:s};
    own.set(key,p);
  }
  return p;
}
