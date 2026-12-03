// Where things may stand. Rasterises everything a trunk must avoid, then answers
// point queries; the ground stage's own surfaces are consulted when present.
import {distanceInside,extentOf,fillPolygon,makeGrid,strokeLine} from './raster.js';
import {spaceOf} from '../../world/clearance.js';

const HALF_WIDTH={motorway:8,trunk:7,primary:6.5,secondary:6,tertiary:5.2,residential:4.3,unclassified:4,living_street:4,service:3,
  unknown:3.5,track:2};
// From PLAY on, nothing the ground stage says can make the place plantable.
export const FREE=0,PAVED=1,CROP=2,PLAY=3,WATER=4,RAIL=5,DECK=6,ROOF=7;
const REACH=24;
/** Surfaces nothing grows from. 'ground' is the only one that does. */
const HARD=new Set(['road','curb','sidewalk','driveway','parking','path','water','building','court','pool']);

const rings=p=>[p.outer,...(p.holes ?? [])].filter(r=>r?.length>2);

export function buildSite(tile) {
  const [w,n,e,s]=tile.bounds,grid=makeGrid([w-REACH,n-REACH,e+REACH,s+REACH],.5),v=tile.vectors;
  const kind=new Uint8Array(grid.size),box=[w-REACH,n-REACH,e+REACH,s+REACH];
  const touches=b=>!b || (b[0]<box[2]+20 && b[2]>box[0]-20 && b[1]<box[3]+20 && b[3]>box[1]-20);
  const polygons=(list,value)=>{for (const p of list ?? []) if (p.outer && touches(p.box)) fillPolygon(grid,kind,rings(p),value);};
  const lines=(list,radius,value)=>{
    for (const l of list ?? []) {
      const points=l.points ?? l;
      if (points.length>1 && touches(l.box ?? extentOf(points))) strokeLine(grid,kind,points,radius(l),value);
    }
  };
  const crop=new Uint8Array(grid.size);
  for (const p of v.farmland ?? []) if (touches(p.box)) fillPolygon(grid,crop,rings(p),1);
  for (const p of tile.ruralFarmland ?? []) if (touches(p.box)) fillPolygon(grid,crop,rings(p),1);
  lines(v.paths?.filter(p=>!p.bridge),p=>(p.width ?? 2)/2+.5,PAVED);
  lines(v.roads?.filter(r=>!r.bridge && !r.tunnel),r=>(r.width?r.width/2:HALF_WIDTH[r.cls] ?? 4)+.6,PAVED);
  polygons(v.parking,PAVED);
  polygons(v.pitches,PLAY);
  polygons(v.playgrounds,PLAY);
  polygons((v.golf ?? []).filter(g=>/green|tee|fairway|bunker/.test(g.kind)),PLAY);
  polygons(v.sand,PLAY);
  // Fields, greens and bunkers the recreation kit found in the picture.
  polygons((tile.playOutlines ?? []).filter(p=>touches(p.box)),PLAY);
  lines(v.streams,l=>/river|canal/.test(l.kind)?4:1.2,WATER);
  polygons(v.water,WATER);
  polygons(tile.ruralShoreOutlines,WATER);
  polygons(v.pools,WATER);
  // Ballast and the swept way beside it.
  lines(v.rails?.filter(r=>!r.bridge && !r.tunnel && !/subway|monorail/.test(r.kind ?? '')),()=>3.4,RAIL);
  // Nothing grows up through a deck, and grass fails in its shade.
  const decks=tile.network?.edges?.filter(x=>x.bridge) ?? (v.roads ?? []).filter(r=>r.bridge);
  lines(decks,d=>(d.half ?? (d.width?d.width/2:HALF_WIDTH[d.cls] ?? 4))+1,DECK);
  lines([...(v.paths ?? []),...(v.rails ?? [])].filter(p=>p.bridge),p=>(p.width ?? 3)/2+.8,DECK);
  // Roofs on posts and roofs of parts that start above the ground count as roofs: nothing grows beneath.
  polygons((tile.buildingPlan?.covers ?? []).filter(c=>c.outer),ROOF);
  polygons(v.buildings,ROOF);
  polygons((v.nearBuildings ?? []).flatMap(b=>[b,...(b.grounds ?? [])]),ROOF);
  // Walls as they will be built, where that differs from the map's outline.
  polygons((tile.buildingPlan?.buildings ?? []).filter(b=>b.reg?.ring?.length>2).map(b=>({outer:b.reg.ring})),ROOF);
  const open=new Uint8Array(grid.size);
  for (let k=0;k<open.length;k++) open[k]=kind[k]===ROOF?0:1;
  const roofDistance=distanceInside(open,grid.width,grid.height,grid.step,16);
  const surface=tile.surfaceAt?.bind(tile) ?? null,clearance=tile.clearance?.bind(tile) ?? null,space=surface && tile.buildingPlan?spaceOf(tile):null;
  const site={grid,kind,crop,roofDistance,
    kindAt(x,z) {const k=grid.index(x,z);return k<0?FREE:kind[k];},
    cropAt(x,z) {const k=grid.index(x,z);return k>=0 && crop[k]===1;},
    roofAt(x,z) {const k=grid.index(x,z);return k<0?16:roofDistance[k];},
    /** Playing surfaces found after the ground was read: {outer,holes,box}. Roofs, water and rails keep their own code. */
    addPlay(list) {
      const mark=new Uint8Array(grid.size);
      for (const p of list) if (p.outer?.length>2 && touches(p.box)) fillPolygon(grid,mark,rings(p),1);
      for (let k=0;k<mark.length;k++) if (mark[k] && kind[k]<PLAY) kind[k]=PLAY;
    },
    /** Is this point open ground at all? */
    open(x,z) {
      const k=grid.index(x,z);
      if (k<0) return false;
      return surface?!HARD.has(surface(x,z)) && kind[k]<PLAY:kind[k]===FREE;
    },
    /** May something rooted stand here, `margin` metres from paving and `wall` from a building, clear of whatever else stands there? */
    free(x,z,margin=.5,wall=1,what='plant') {
      if (!site.open(x,z)) return false;
      if (roofDistance[grid.index(x,z)]<wall) return false;
      if (clearance && clearance(x,z)<margin) return false;
      // Blocks the ground stage does not know about (rails, decks, play) keep their own margin.
      for (let a=0;a<8;a++) {
        const q=grid.index(x+Math.cos(a*Math.PI/4)*margin,z+Math.sin(a*Math.PI/4)*margin);
        if (q>=0 && (surface?kind[q]>=PLAY && kind[q]!==ROOF:kind[q]!==FREE && kind[q]!==ROOF)) return false;
      }
      return !space || !space.standing(what,{x,z,r:what==='tree'?.3:.28},{gap:what==='tree'?.45:.12,y1:what==='tree'?4:1});
    },
    /** Share of a disc that is open ground: small on traffic islands and planting strips. */
    openness(x,z,r) {
      let yes=0,all=0;
      for (let dz=-r;dz<=r;dz+=r/4) for (let dx=-r;dx<=r;dx+=r/4) {
        if (dx*dx+dz*dz>r*r) continue;
        all++;
        yes+=Number(site.open(x+dx,z+dz));
      }
      return yes/all;
    },
    /** Nearest free spot within `reach` metres, or null. */
    settle(x,z,reach,margin,wall,what='plant') {
      if (site.free(x,z,margin,wall,what)) return [x,z];
      for (let r=.5;r<=reach;r+=.5) {
        const steps=Math.max(8,Math.ceil(r*9));
        for (let a=0;a<steps;a++) {
          const px=x+Math.cos(a/steps*2*Math.PI)*r,pz=z+Math.sin(a/steps*2*Math.PI)*r;
          if (site.free(px,pz,margin,wall,what)) return [px,pz];
        }
      }
      return null;
    }};
  return site;
}
