// The name of the generator that makes finished tiles (src/world/finished-tiles.js keeps them between visits under it). A tile kept by one
// release is used by the next only if nothing that could have made it otherwise has changed. That is worked out, not listed by hand:
// - the code: what the bundler really puts in the workers that read, make and store a tile, with every module, package and data file
//   they import, written out without comments, spacing or what is never used. A change to the page alone, to a game or to a test is not in it.
// - the files they fetch from the site: every folder of public/assets whose name that code holds as a path. A folder it never names
//   cannot be asked for by it, for the page hands the workers nothing but where the assets lie.
// - the packages it takes from and the tools and settings that build it.
// Where this cannot be sure it says so and stops the build (a file reached by an address of its own), or counts one thing too many.
import {createHash} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';
import path from 'node:path';
import {build} from 'esbuild';

export const ENTRIES=['src/world/worker.js','src/data/net-worker.js','src/world/tile-writer.js'],ASSETS='public/assets';
const TOOLS=['vite.config.js','tools/tile-version.mjs','tools/our-projections.mjs','node_modules/vite/package.json','node_modules/rollup/package.json','node_modules/esbuild/package.json'];

/** The files under a folder, in one order on every machine. */
function tree(dir,out=[]) {
  for (const e of readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name<b.name?-1:1)) if (e.isDirectory()) tree(`${dir}/${e.name}`,out);else out.push(`${dir}/${e.name}`);
  return out;
}
const packageOf=file=>/^(?:.*\/)?node_modules\/(?:@[^/]+\/)?[^/]+/.exec(file)?.[0];

/** What a tile is made of: {code: [text], files: [paths], modules: [paths]}. plugins: for the tests. */
export async function madeOf({root=process.cwd(),plugins=[]}={}) {
  const {outputFiles,metafile}=await build({absWorkingDir:root,entryPoints:ENTRIES,bundle:true,write:false,metafile:true,minifySyntax:true,minifyWhitespace:true,format:'esm',target:'es2022',outdir:'out',
    define:{__TILE_VERSION__:'""'},logLevel:'error',plugins});
  const code=outputFiles.map(f=>f.text),modules=Object.keys(metafile.inputs),at=p=>path.join(root,p);
  for (const text of code) if (/import\.meta/.test(text)) throw new Error('Tile version: a tile worker reaches a file through import.meta, which is not counted. Import it, or teach tools/tile-version.mjs to follow it.');
  const files=[];
  for (const e of readdirSync(at(ASSETS),{withFileTypes:true})) {
    // As `name/…` or as a word of its own in quotes or between slashes.
    const named=new RegExp(`(^|[^\\w.-])${e.name.replace(/\W/g,'\\$&')}(/|["'\`])`);
    if (!e.isDirectory()) files.push(`${ASSETS}/${e.name}`);
    else if (code.some(text=>named.test(text))) files.push(...tree(at(`${ASSETS}/${e.name}`)).map(f=>path.relative(root,f).replaceAll('\\','/')));
  }
  const packages=[...new Set(modules.map(packageOf).filter(Boolean))].map(p=>`${p}/package.json`);
  return {code,files:[...files,...packages,...TOOLS].sort(),modules};
}

export async function tileVersion({root=process.cwd(),plugins=[],read=file=>readFileSync(path.join(root,file))}={}) {
  const {code,files}=await madeOf({root,plugins}),hash=createHash('sha256');
  const add=(name,data)=>hash.update(JSON.stringify([name,data.length])).update(data);
  code.forEach((text,i)=>add(ENTRIES[i],Buffer.from(text)));
  for (const file of files) add(file,read(file));
  return hash.digest('hex');
}
