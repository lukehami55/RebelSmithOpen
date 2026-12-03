import {defineConfig} from 'vite';

export default defineConfig({
  base:'./',
  worker:{format:'es'},
  build:{target:'es2022',chunkSizeWarningLimit:2000,rollupOptions:{input:{index:'index.html',simulator:'simulator.html'}}},
  optimizeDeps:{include:['geotiff','lerc','pmtiles','proj4','clipper-lib','earcut','three','three/addons/loaders/HDRLoader.js',
    'three/addons/loaders/GLTFLoader.js','postprocessing','n8ao']},
});
