// Main thread. Recreation prototypes: {[kind]: {geometry, material, range, castShadow}} for render/instancer.js.
import {withDissolve} from '../../render/instancer.js';
import {fabricMaterial,pieceMaterial} from './materials.js';
import {playPieces} from './pieces-play.js';
import {sportPieces} from './pieces-sport.js';
import {sitePieces} from './pieces-site.js';
import {golfPieces} from '../golf/pieces.js';
import {rangePieces} from '../ranges/pieces.js';

/** Piece factories. Kinds with the same range share one material, so a kit needs a handful in all. */
export function pieceFactories() {
  const solid=new Map(),net=new Map();
  const share=(map,range,create)=>{
    if (!map.has(range)) map.set(range,withDissolve(create(),range,map));
    return map.get(range);
  };
  // Ranges step in twenties: sharing matters more than exactness.
  const snap=range=>Math.round(range/20)*20;
  return {
    make:(geometry,range,castShadow=true)=>({geometry,material:share(solid,snap(range),pieceMaterial),range:snap(range),castShadow}),
    makeNet:(geometry,range)=>({geometry,material:share(net,snap(range),()=>fabricMaterial({instanced:true})),range:snap(range),castShadow:false}),
  };
}

export function createRecreationPrototypes(factories=pieceFactories()) {
  const {make,makeNet}=factories;
  return {...playPieces(make),...sportPieces(make,makeNet),...sitePieces(make),...golfPieces(make),...rangePieces(make)};
}
