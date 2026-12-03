// Rebuilds a dumped tile (vegetation-dump.mjs) as a Tile object for Node.
import {readFileSync,readdirSync} from 'node:fs';
import {readCover} from '../src/gen/ground/cover.js';

const NAMES=['ground','road','sidewalk','driveway','parking','path','water','building','curb','court','pool'];
export const dumped=(match='',dir='work/plants/dump')=>readdirSync(dir).filter(f=>f.endsWith('.json') && f.includes(match)).map(f=>f.slice(0,-5)).sort();

export function loadTile(stem,dir='work/plants/dump') {
  const json=JSON.parse(readFileSync(`${dir}/${stem}.json`)),bin=readFileSync(`${dir}/${stem}.bin`);
  const raw=k=>{const at=json.bins[k];if (!at) return null;const b=new Uint8Array(at[1]);b.set(bin.subarray(at[0],at[0]+at[1]));return b;};
  const rgb=raw('rgb'),ndvi=new Int8Array(raw('ndvi').buffer),nir=raw('nir'),codes=raw('codes'),clear=raw('clear'),height=new Float32Array(raw('height').buffer);
  const [w,n,e]=json.bounds,side=e-w,PAD=26,S=(side+2*PAD)*2,R=16,Q=(side+2*R)*2,H=side+2*R;
  const at=(x,z)=>{const i=Math.floor((x-w+PAD)*2),j=Math.floor((z-n+PAD)*2);return i<0 || j<0 || i>=S || j>=S?-1:j*S+i;};
  const cell=(x,z)=>Math.max(0,Math.min(Q-1,Math.floor((z-n+R)*2)))*Q+Math.max(0,Math.min(Q-1,Math.floor((x-w+R)*2)));
  const imagery=json.hasImagery?{
    color(x,z,out=[0,0,0]) {const k=at(x,z);if (k<0) return null;out[0]=rgb[k*3];out[1]=rgb[k*3+1];out[2]=rgb[k*3+2];return out;},
    ndvi(x,z) {const k=at(x,z);return k<0?null:ndvi[k]/127;},
    nir(x,z) {const k=at(x,z);return k<0?null:nir[k];},
  }:null;
  const model=raw('model');
  const tile={...json,stem,imagery,lidar:json.lidar && {...json.lidar,model:{...json.lidar.model,height:model && new Float32Array(model.buffer)}},
    buildingPlan:{covers:json.covers ?? [],frontage:json.frontage ?? []},
    surfaceAt:(x,z)=>NAMES[codes[cell(x,z)]],clearance:(x,z)=>clear[cell(x,z)]/20,codeAt:(x,z)=>codes[cell(x,z)],
    height:(x,z)=>height[Math.max(0,Math.min(H-1,Math.floor(z-n+R)))*H+Math.max(0,Math.min(H-1,Math.floor(x-w+R)))]};
  tile.rawHeight=tile.height;
  return tile;
}
/** Canopy truth from the LiDAR height model: height above ground at a point, 0 where nothing grows. */
export function canopyHeight(tile) {
  const m=tile.lidar?.model;
  if (!m?.height) return null;
  return (x,z)=>{const i=Math.floor((x-m.box[0])/m.cell),j=Math.floor((z-m.box[1])/m.cell);return i<0 || j<0 || i>=m.cols || j>=m.rows?0:m.height[j*m.cols+i];};
}
export function coverOf(tile) {
  const area=tile.bounds.map((v,i)=>i<2?v-16:v+16);
  return readCover(tile,area,1,{taken:(x,z)=>tile.codeAt(x,z)>0,isRoad:(x,z)=>tile.codeAt(x,z)===1});
}
