// Where things may stand. Rasterises everything a trunk must avoid, then answers
// point queries; the ground stage's own surfaces are consulted when present.
import {distanceInside,extentOf,fillPolygon,makeGrid,strokeLine} from './raster.js';

const HALF_WIDTH={motorway:8,trunk:7,primary:6.5,secondary:6,tertiary:5.2,residential:4.3,unclassified:4,living_street:4,service:3,
  unknown:3.5,track:2};
export const FREE=0,PAVED=1,ROOF=2,WATER=3,PLAY=4,CROP=5;
const REACH=24;

const rings=p=>[p.outer,...(p.holes ?? [])].filter(r=>r?.length>2);

export function buildSite(tile) {
  const [w,n,e,s]=tile.bounds,grid=makeGrid([w-REACH,n-REACH,e+REACH,s+REACH],.5),v=tile.vectors;
  const kind=new Uint8Array(grid.size),box=[w-REACH,n-REACH,e+REACH,s+REACH];
  const touches=b=>!b || (b[0]<box[2]+20 && b[2]>box[0]-20 && b[1]<box[3]+20 && b[3]>box[1]-20);
  const polygons=(list,value)=>{for (const p of list ?? []) if (touches(p.box)) fillPolygon(grid,kind,rings(p),value);};
  const lines=(list,radius,value)=>{
    for (const l of list ?? []) {
      const points=l.points ?? l;
      if (touches(l.box ?? extentOf(points))) strokeLine(grid,kind,points,radius(l),value);
    }
  };
  const crop=new Uint8Array(grid.size);
  for (const p of v.farmland ?? []) if (touches(p.box)) fillPolygon(grid,crop,rings(p),1);
  polygons(v.pitches,PLAY);
  polygons(v.playgrounds,PLAY);
  polygons((v.golf ?? []).filter(g=>/green|tee|fairway|bunker/.test(g.kind)),PLAY);
  polygons(v.sand,PLAY);
  lines(v.paths?.filter(p=>!p.bridge),p=>(p.width ?? 2)/2+.5,PAVED);
  lines(v.rails?.filter(p=>!p.bridge),()=>2.6,PAVED);
  lines(v.roads,r=>(r.width?r.width/2:HALF_WIDTH[r.cls] ?? 4)+.6,PAVED);
  polygons(v.parking,PAVED);
  lines(v.streams,l=>/river|canal/.test(l.kind)?4:1.2,WATER);
  polygons(v.water,WATER);
  polygons(v.pools,WATER);
  polygons(v.buildings,ROOF);
  polygons(v.nearBuildings,ROOF);
  const open=new Uint8Array(grid.size);
  for (let k=0;k<open.length;k++) open[k]=kind[k]===ROOF?0:1;
  const roofDistance=distanceInside(open,grid.width,grid.height,grid.step,16);
  const surface=tile.surfaceAt?.bind(tile) ?? null,clearance=tile.clearance?.bind(tile) ?? null;
  // Only true paving counts: when the ground stage exists it knows about
  // driveways, parking islands and kerbs that the map does not.
  const hard=new Set(['road','curb','sidewalk','driveway','parking','path','water','building']);
  return {grid,kind,crop,roofDistance,
    kindAt(x,z) {const k=grid.index(x,z);return k<0?FREE:kind[k];},
    cropAt(x,z) {const k=grid.index(x,z);return k>=0 && crop[k]===1;},
    roofAt(x,z) {const k=grid.index(x,z);return k<0?16:roofDistance[k];},
    /** May something rooted stand here, `margin` metres from paving and `wall` from a building? */
    free(x,z,margin=.5,wall=1) {
      const k=grid.index(x,z);
      if (k<0) return false;
      if (surface) {
        const here=surface(x,z);
        if (hard.has(here)) return false;
        if (kind[k]===ROOF || kind[k]===WATER || kind[k]===PLAY) return false;
      } else if (kind[k]!==FREE) return false;
      if (roofDistance[k]<wall) return false;
      if (clearance) return clearance(x,z)>=margin;
      for (let a=0;a<8;a++) {
        const q=grid.index(x+Math.cos(a*Math.PI/4)*margin,z+Math.sin(a*Math.PI/4)*margin);
        if (q>=0 && kind[q]===PAVED) return false;
      }
      return true;
    },
    /** Nearest free spot within `reach` metres, or null. */
    settle(x,z,reach,margin,wall) {
      if (this.free(x,z,margin,wall)) return [x,z];
      for (let r=.5;r<=reach;r+=.5) {
        const steps=Math.max(8,Math.ceil(r*9));
        for (let a=0;a<steps;a++) {
          const px=x+Math.cos(a/steps*2*Math.PI)*r,pz=z+Math.sin(a/steps*2*Math.PI)*r;
          if (this.free(px,pz,margin,wall)) return [px,pz];
        }
      }
      return null;
    }};
}
