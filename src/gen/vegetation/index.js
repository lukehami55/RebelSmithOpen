// Vegetation kit: read -> plan -> assemble (pure, worker-safe). See docs/ARCHITECTURE.md.
import {STRIDE} from '../../core/packets.js';
import {hashPoint,rng} from '../../core/rng.js';
import {readVegetation} from './read.js';
import {planTrees} from './plan-trees.js';
import {planCover,planPlanting} from './plan-planting.js';
import {tintOf} from './finishes.js';
import {FORM_SIZE,SPECIES} from './species.js';

export {farTrees} from './far-trees.js';
export {FORM_SIZE,SPECIES};

/** Packet kinds carry this prefix so the world can hand them to VegetationLod. */
export const PREFIX='veg:';
const PIECE_TINT={boxwood:[.9,.96,.84],hedge:[.9,.96,.84]};

/** observations -> recipe: plain data, {trees:[piece], planting:[piece], cover} */
export function planVegetation(tile,observations) {
  return {trees:planTrees(tile,observations),planting:planPlanting(tile,observations),cover:planCover(tile,observations)};
}

/** recipe -> packets. `ground(x,z)` is the finished height. */
export function assembleVegetation({trees,planting,cover},ground) {
  const rows=new Map(),colliders=[];
  const put=(form,row)=>{
    const list=rows.get(form);
    if (list) list.push(row);else rows.set(form,[row]);
  };
  for (const t of trees) {
    const random=rng(hashPoint(t.x,t.z,17)),[r,g,b]=tintOf(SPECIES[t.species],t.finish,random),y=ground(t.x,t.z);
    put(t.form,[t.x,y-.06,t.z,t.yaw,t.scaleXZ*(.95+.1*random()),t.scaleY,t.scaleXZ*(.95+.1*random()),0,r,g,b,t.seed]);
    colliders.push({type:'cylinder',x:t.x,z:t.z,r:trunkRadius(t),y0:y-.5,y1:y+Math.min(t.height*.6,8),kind:'tree'});
  }
  for (const p of planting) {
    const random=rng(hashPoint(p.x,p.z,19)),[H]=FORM_SIZE[p.piece],v=p.shade*(.84+.3*random()),warm=(random()-.5)*.14,[r,g,b]=PIECE_TINT[p.piece] ?? [1,1,1],y=ground(p.x,p.z);
    put(p.piece,[p.x,y-.03,p.z,p.yaw,p.sx,p.sy,p.sz,0,r*v*(1+warm),g*v,b*v*(1-warm),random()]);
    if (p.piece==='saguaro' || (p.piece==='rock' && p.sx>.9)) {
      colliders.push({type:'cylinder',x:p.x,z:p.z,r:p.piece==='rock'?.4*p.sx:.25,y0:y-.3,y1:y+H*p.sy*.8,kind:p.piece});
    }
  }
  const instances=[];
  for (const [form,list] of [...rows].sort(([a],[b])=>a<b?-1:1)) {
    const data=new Float32Array(list.length*STRIDE);
    list.forEach((row,i)=>data.set(row,i*STRIDE));
    instances.push({kind:PREFIX+form,count:list.length,data});
  }
  return {meshes:[],instances,colliders,meta:{trees:trees.length,cover}};
}

export function generateVegetation(tile) {
  const observations=readVegetation(tile),recipe=planVegetation(tile,observations),out=assembleVegetation(recipe,tile.height ?? tile.rawHeight);
  out.meta.evidence=observations.measured?'lidar':observations.canopy?'photo':'none';
  out.meta.list=recipe.trees.map(t=>({x:t.x,z:t.z,r:t.radius,h:t.height,species:t.species,finish:t.finish,source:t.source}));
  return out;
}

/** Radius at bumper height. Must stay in step with the modelled trunks in forms.js. */
export function trunkRadius({form,height,scaleXZ}) {
  if (form==='fanpalm' || form==='featherpalm') return .24*scaleXZ;
  if (form==='saguaro') return .26*scaleXZ;
  if (form==='cypress') return .14*scaleXZ;
  return Math.max(.07,Math.min(.75,height*.0155*(.6+.4*scaleXZ)));
}
