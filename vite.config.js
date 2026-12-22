import {defineConfig} from 'vite';
import {tileVersion} from './tools/tile-version.mjs';

// Finished tiles kept in the browser outlive a release that did not change how they are made (tools/tile-version.mjs).
// Development hot edits bypass this cache.
export default defineConfig(async({command})=>({
  define:{__TILE_VERSION__:JSON.stringify(command==='build'?await tileVersion():'')},
  base:'./',
  worker:{format:'es'},
  build:{target:'es2022',chunkSizeWarningLimit:2000,rollupOptions:{input:{index:'index.html',simulator:'simulator.html'}}},
  optimizeDeps:{include:['geotiff','lerc','pmtiles','proj4','clipper-lib','earcut','three','three/addons/loaders/HDRLoader.js',
    'three/addons/loaders/GLTFLoader.js','postprocessing','n8ao']},
}));
