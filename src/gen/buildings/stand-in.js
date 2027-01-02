// What stands for a building until its tile is there: the tile's own planner, asked of what a far patch has read (the same map, the same
// housing survey), says how it is walled and roofed. A block in these colours does not change them when the finished house takes its place.
import {planBuildings} from './plan.js';
import {farWall,farRoof} from './mean-tones.js';
import {ROOF,mix} from './style.js';
import {area} from './poly.js';
import {faceOf} from './far-face.js';

const HOMES=/^(house|mobilehome|rowhouse|townhouse|tripledecker)$/,OWN=/^(garage|shed|barn|church)$/;

/** Mean colour of the walls and the roof, as a tile draws them: {wall, roof}, linear. */
export function tonesOf(p) {
  const {finish={},style}=p;
  if (p.parts?.solids?.length) {
    const main=p.parts.solids.reduce((a,b)=>!a || Math.abs(area(b.ring))>Math.abs(area(a.ring))?b:a,null),w=main.wallF ?? p.parts.finish?.wall;
    if (w?.colour) return {wall:farWall(w.code,w.colour),roof:main.roofF?farRoof(main.roofF.code,main.roofF.colour):farRoof(ROOF.membrane,main.deckColour ?? finish.painted ?? p.parts.finish?.flat ?? finish.roof?.colour ?? [.3,.29,.27])};
  }
  if (p.design || HOMES.test(p.kind) && !finish.colour) {
    const wall=farWall(style.code,style.wall),{accent,wainscot}=style,tall=(p.design?.solids[0]?.eave ?? 0)>3.6;
    // Two storeys of two coverings, or a skirt of stone that goes round, are one mean from here.
    return {wall:accent && tall?mix(wall,farWall(accent.code,accent.colour),.5):wainscot?.round?mix(wall,farWall(wainscot.code,wainscot.colour),Math.min(.6,wainscot.height/2.7)):wall,roof:farRoof(style.roofCode,style.roof)};
  }
  const {pal,church,main}=finish,w=p.kind==='church' && church?church:p.kind==='apartment' && pal?.lower?null:main?.side ?? (pal?.wall?{code:pal.code ?? finish.code,colour:pal.wall}:finish.colour?{code:finish.code,colour:finish.colour}:{code:style.code,colour:style.wall});
  return {wall:w?farWall(w.code,w.colour):mix(farWall(pal.lower.code,pal.lower.colour),farWall(pal.upper.code,pal.upper.colour),.5),
    roof:finish.painted?farRoof(ROOF.seam,finish.painted):finish.roof?farRoof(finish.roof.code,finish.roof.colour):farRoof(style.roofCode,style.roof)};
}

/** The roof of the main mass: {eave (above the floor), slope, ridge:[x,z] its direction, hip}; null: flat; undefined: the plan does not say (yet). */
function roofOf(p) {
  const s=p.design?.solids?.[0];
  if (!s || s.type==='flat') return !s && (OWN.test(p.kind) || p.b.roofShape && p.b.roofShape!=='flat')?undefined:null;
  // A finished plan keeps the angle of its frame, not the frame itself (plan.js strip).
  const a=p.reg.angle+(s.rot ?? 0)+(s.axis==='u'?0:Math.PI/2);
  return {eave:s.eave,slope:s.slope,ridge:[Math.cos(a),Math.sin(a)],hip:Boolean(s.hipped)};
}

// How far about a building the planner looks to say what it is, metres (only where a few are asked about).
const NEAR=60;
// How light a roof is drawn hangs on the roofs its tile sees around it (roofcolour.js levelOf): the tile's own 256 m and what it reads beyond.
const TILE=256,HALO=64;
function tilesOver(tile,list) {
  const held=new Map();
  return box=>{
    const tx=Math.floor((box[0]+box[2])/2/TILE),tz=Math.floor((box[1]+box[3])/2/TILE),key=`${tx},${tz}`;
    if (!held.has(key)) {
      const padded=[tx*TILE-HALO,tz*TILE-HALO,(tx+1)*TILE+HALO,(tz+1)*TILE+HALO];
      held.set(key,{imagery:tile.imagery,padded,vectors:{nearBuildings:list.filter(({box:b})=>b[0]<padded[2] && b[2]>padded[0] && b[1]<padded[3] && b[3]>padded[1])}});
    }
    return held.get(key);
  };
}

/**
 * tile: what a far patch knows, in the shape of a tile ({bounds, vectors, region, housing, imagery, evidence, origin}); heightAt: its ground.
 * -> Map(building id -> {wall, roof, top, face}); top: see roofOf; face: how its walls are opened (far-face.js). The planner writes on the buildings it is given: it gets its own.
 * some: only these matter (b => boolean): they and what stands close about them are planned, no more.
 */
export function standIns(tile,bounds,heightAt,some=null) {
  const v=tile.vectors,asked=some?v.buildings.filter(some):null,about=([x0,z0,x1,z1])=>!asked || asked.some(({box:q})=>x0<q[2]+NEAR && x1>q[0]-NEAR && z0<q[3]+NEAR && z1>q[1]-NEAR);
  const own=v.buildings.filter(b=>about(b.box)).map(b=>({...b})),out=new Map();
  const plans=planBuildings({...tile,about:tilesOver(tile,own),bounds,padded:bounds,height:heightAt,far:heightAt,rawHeight:heightAt,decisions:{},degraded:[],still:new Map(),exposure:null,lidar:null,buildingPlan:null,vectors:{...v,buildings:own,nearBuildings:own,places:v.places?.filter(q=>about([q.x,q.z,q.x,q.z]))}}).buildings;
  for (const p of plans) if (p.kind!=='canopy') out.set(p.id,{...tonesOf(p),top:roofOf(p),face:faceOf(p)});
  return out;
}
