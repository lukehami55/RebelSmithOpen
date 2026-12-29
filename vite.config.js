import {defineConfig} from 'vite';
import {tileVersion} from './tools/tile-version.mjs';
import {ourProjections} from './tools/our-projections.mjs';

// Finished tiles kept in the browser outlive a release that did not change how they are made (tools/tile-version.mjs).
// Development hot edits bypass this cache.
export default defineConfig(async({command})=>({
  define:{__TILE_VERSION__:JSON.stringify(command==='build'?await tileVersion():'')},
  base:'./',
  // One letter past Latin-1 in a script (a curly quote, a sign like ≈) makes the browser hold all of it at two bytes a letter, in the page and again
  // in every worker. So they are written as escapes.
  esbuild:{charset:'ascii'},
  plugins:[ourProjections()],
  worker:{format:'es',plugins:()=>[ourProjections()]},
  build:{target:'es2022',chunkSizeWarningLimit:2000,rollupOptions:{input:{index:'index.html',simulator:'simulator.html'}}},
  optimizeDeps:{include:['geotiff','lerc','pmtiles','proj4','clipper-lib','earcut','three','three/addons/loaders/HDRLoader.js',
    'three/addons/loaders/GLTFLoader.js','postprocessing','n8ao']},
}));
