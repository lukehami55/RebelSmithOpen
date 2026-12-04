import {defineConfig} from 'vite';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('.',import.meta.url));
export default defineConfig({
  root,base:'./',publicDir:false,server:{fs:{allow:[fileURLToPath(new URL('..',import.meta.url))]}},
  build:{target:'es2022',chunkSizeWarningLimit:1600},
});
