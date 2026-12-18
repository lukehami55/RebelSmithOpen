import {defineConfig} from 'vite';
import {createHash} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';

// Any change in the application, its dependencies or bundled source data
// invalidates finished packets. Development hot edits bypass this cache.
function tileVersion() {
  const hash=createHash('sha256');
  function add(path) {
    const data=readFileSync(path);
    hash.update(JSON.stringify([path,data.length])).update(data);
  }
  function tree(path) {
    for (const entry of readdirSync(path,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name,'en'))) {
      const child=path+'/'+entry.name;
      if (entry.isDirectory()) tree(child);else add(child);
    }
  }
  for (const file of ['vite.config.js','package.json','package-lock.json','index.html','simulator.html']) add(file);
  tree('src');
  tree('public/assets');
  return hash.digest('hex');
}

export default defineConfig(({command})=>({
  define:{__TILE_VERSION__:JSON.stringify(command==='build'?tileVersion():'')},
  base:'./',
  worker:{format:'es'},
  build:{target:'es2022',chunkSizeWarningLimit:2000,rollupOptions:{input:{index:'index.html',simulator:'simulator.html'}}},
  optimizeDeps:{include:['geotiff','lerc','pmtiles','proj4','clipper-lib','earcut','three','three/addons/loaders/HDRLoader.js',
    'three/addons/loaders/GLTFLoader.js','postprocessing','n8ao']},
}));
