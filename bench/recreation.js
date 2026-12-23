import {numberParam} from '../src/core/query.js';
import {benchPoint} from './query.js';
// Recreation and yards bench: ?at=lat,lon &reach=metres &data=1 (evidence only) &zoo=1 (every prototype)
import {loadTiles,aerial} from './recreation-data.js';
import {start} from './recreation-scene.js';

const query=new URLSearchParams(location.search),hud=document.getElementById('hud');
const [lat,lon]=benchPoint(query,[41.7703,-88.1602]);
try {
  const {origin,tiles}=query.has('zoo')?{origin:null,tiles:[]}:await loadTiles(lat,lon,numberParam(query,'reach',200,1,512),(a,b)=>{hud.textContent=`${a}/${b} tiles`;});
  window.bench={origin,tiles,
    aerial:(x,z,span,size,overlays,ndvi)=>aerial(tiles,x,z,span,size,overlays,ndvi).toDataURL('image/png')};
  if (!query.has('data')) await start({origin,tiles,query,hud});
  window.bench.ready=true;
} catch (error) {
  console.error(error.stack);
  window.bench={failed:String(error.stack)};
}
