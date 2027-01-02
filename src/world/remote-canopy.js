// The crown reading of a tile (gen/vegetation/read.js) is done in the scout, which holds the tile's photographs already (it decodes them
// for the tile workers, data/imagery.js): the tile worker sends the site raster it reads against once its ground plan is settled and
// goes on making the ground; the answer is there by the time the cover is read. Same photographs, same site, same code, same answer.
import {BLOCK,imagerySampler} from '../data/imagery.js';
import {canopyFrom,HALO} from '../gen/vegetation/read.js';
import {makeGrid} from '../gen/vegetation/raster.js';

let line=null,asked=0;
const answers=new Map();

/** Tile worker: its line to the scout. */
export function attachCanopy(port) {
  line=port;
  port.onmessage=({data})=>{
    const a=answers.get(data.id);
    if (!a) return;
    answers.delete(data.id);
    if (data.error) a.reject(new Error(data.error));else a.resolve(data.evicted?undefined:rebuild(data.canopy));
  };
}
export const canopyLine=()=>Boolean(line);

/** Which picture a block shows: the same ground may stand on another in the scout, asked for a moment earlier or later. */
export const pictureOf=b=>`${b.source} ${b.survey} ${b.stamp}`;
/** Tile worker: asks for the reading. site: from buildSite (its kind and crop rasters and their grid are sent). */
export function askCanopy(tile,site,signal) {
  const keys=(tile.imageBlocks ?? []).map(b=>b?.key ?? null);
  if (!line || !tile.imagery || keys.some(k=>!k)) return null;
  const id=++asked,{grid}=site;
  let late;
  const job=new Promise((resolve,reject)=>{
    answers.set(id,{resolve,reject});
    late=()=>{if (answers.delete(id)) {line.postMessage({cancel:id});resolve();}};
    signal?.addEventListener('abort',()=>{if (answers.delete(id)) {line.postMessage({cancel:id});reject(signal.reason);}},{once:true});
  });
  job.catch(()=>{});
  // It has been waited for long enough: the worker reads the same photographs itself, as where the scout has let them go.
  job.late=late;
  const [w,n,e,s]=tile.bounds;
  const nearby=tile.imageBlocks.filter(({key})=>{
    const [x,z]=key.split(',').map(Number);
    return x*BLOCK<e+HALO && (x+1)*BLOCK>w-HALO && z*BLOCK<s+HALO && (z+1)*BLOCK>n-HALO;
  });
  line.postMessage({id,bounds:tile.bounds,origin:tile.origin,keys:nearby.map(b=>b.key),pictures:nearby.map(pictureOf),box:[grid.w,grid.n,grid.e,grid.s],step:grid.step,kind:site.kind,crop:site.crop});
  return job;
}

/** Scout: answers from its own photographs (source() gives the current TileSource). The tile wanted soonest first (turns), not who asked first. */
export function serveCanopy(port,source,turns=null) {
  const jobs=new Map();
  port.onmessage=async ({data})=>{
    if (data.cancel) {jobs.get(data.cancel)?.abort();jobs.delete(data.cancel);return;}
    const controller=new AbortController(),job={tx:data.bounds[0]/256,tz:data.bounds[1]/256,signal:controller.signal};
    jobs.set(data.id,controller);
    try {await turns?.take(job);} catch {return;}
    try {
      const {bounds,origin,keys,pictures,box,step,kind,crop}=data,imagery=source().imagery;
      const blocks=keys.map(k=>imagery.retained(...k.split(',').map(Number),origin));
      // Crowns are read from the picture the tile itself is made of, or by the tile's worker.
      if (blocks.some((b,i)=>!b || pictureOf(b)!==pictures[i])) {port.postMessage({id:data.id,evicted:true});return;}
      const grid=makeGrid(box,step),site={grid,kind,crop,kindAt:(x,z)=>{const k=grid.index(x,z);return k<0?0:kind[k];},cropAt:(x,z)=>{const k=grid.index(x,z);return k>=0 && crop[k]===1;}};
      const canopy=canopyFrom(imagerySampler(blocks),bounds,site);
      // Only transfer arrays allocated for this answer. The shared survey
      // blocks, blur scratch, and the site's masks stay with their owners.
      const transfer=[];
      if (canopy) {
        const {layers,seg,depth}=canopy;
        for (const a of [layers.luma,layers.veg,layers.nir,layers.warm,layers.rgb,layers.valid,
          seg.mask,seg.score,seg.vegMean,seg.rough,depth]) transfer.push(a.buffer);
      }
      port.postMessage({id:data.id,canopy:flat(canopy)},transfer);
    } catch (error) {port.postMessage({id:data.id,error:String(error.message ?? error)});}
    finally {jobs.delete(data.id);turns?.give(job);}
  };
}

// A grid carries functions: it travels as its box and step and is made again on arrival.
const boxOf=g=>({box:[g.w,g.n,g.e,g.s],step:g.step});
function flat(c) {
  if (!c) return null;
  const {grid,layers,...rest}=c,{grid:_,...lay}=layers;
  return {...rest,grid:boxOf(grid),layers:lay};
}
function rebuild(c) {
  if (!c) return null;
  const grid=makeGrid(c.grid.box,c.grid.step);
  return {...c,grid,layers:{...c.layers,grid}};
}
