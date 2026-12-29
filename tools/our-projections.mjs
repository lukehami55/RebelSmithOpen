/**
 * proj4 brings every projection of the world, a military grid and a reader of WKT along, some 80 KB in each worker. The surveys the game reads
 * lie in UTM or in Albers' projection and are named by plain strings (data/elevation.js, seamless-dem.js, survey-index.js): the build takes these.
 * A string that needs another one is an error at once ("Could not get projection name"), and src/data/our-projections.test.js compares the numbers.
 */
const OURS=['tmerc','etmerc','utm','aea'],CORE='\0our-projections',WKT='\0no-wkt';
export const ourProjections=()=>({
  name:'our-projections',apply:'build',enforce:'pre',
  resolveId(id,from) {
    if (id==='proj4') return CORE;
    if (id==='wkt-parser') return WKT;
    return from===CORE?this.resolve(id,process.cwd()+'/package.json',{skipSelf:true}):null;
  },
  load(id) {
    if (id===CORE) return `import core from 'proj4/lib/core.js';import Proj from 'proj4/lib/Proj.js';${OURS.map(p=>`import ${p} from 'proj4/lib/projections/${p}.js';`).join('')}
      for (const p of [${OURS}]) Proj.projections.add(p);export default core;`;
    return id===WKT?`export default ()=>{throw new Error('No WKT here: tools/our-projections.mjs');}`:null;
  },
});
