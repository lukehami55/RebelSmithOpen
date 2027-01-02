import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {madeOf,tileVersion} from '../../tools/tile-version.mjs';

// The site's own files, some hundred megabytes, are read once for all the versions below.
const held=new Map(),read=f=>{if (!held.has(f)) held.set(f,readFileSync(f));return held.get(f);},version=()=>tileVersion({read});
// The version with one source file changed as `edit` would change it. (The bundler asks only about files of that name: each question holds it up.)
const edited=(file,edit)=>tileVersion({read,plugins:[{name:'edit',setup(b) {b.onLoad({filter:new RegExp(file.split('/').at(-1).replace('.','\\.')+'$')},({path})=>path.replaceAll('\\','/').endsWith('/'+file)?{contents:edit(readFileSync(path,'utf8')),loader:'js'}:null);}}]});
const withFile=file=>tileVersion({read:f=>Buffer.concat([read(f),Buffer.from(f===file?'x':'')])});

test('a saved tile outlives a change it could not have come from, and no other',async()=>{
  const now=await tileVersion(); // as the build asks for it
  assert.match(now,/^[0-9a-f]{64}$/);
  assert.equal(await version(),now,'the same source, the same name');
  const line='\nglobalThis.changed=1;',add=s=>s+line;
  // The page, the games, words in a comment, a function only the page takes from a shared file.
  for (const file of ['src/ui/shell.js','src/world/world.js','src/game/people.js','src/render/view.js']) assert.equal(await edited(file,add),now,file);
  assert.equal(await edited('src/world/worker.js',s=>s+'\n// a remark\n'),now);
  assert.equal(await edited('src/world/arrival.js',s=>s+'\nexport const onlyForThePage=()=>1;'),now);
  // What makes a tile, near or far down, what reads its sources, what stores it, and a package it leans on.
  for (const file of ['src/world/worker.js','src/gen/ground/raster.js','src/gen/horizon.js','src/gen/buildings/far-face.js','src/core/rng.js','src/data/net-queue.js','src/data/disk-lru.js','src/world/tile-writer.js','node_modules/earcut/src/earcut.js'])
    assert.notEqual(await edited(file,add),now,file);
});

test('every file the tile workers fetch from the site counts, and what only the page loads does not',async()=>{
  const now=await version(),{files,modules}=await madeOf();
  const has=dir=>files.some(f=>f.startsWith(`public/assets/${dir}`));
  for (const dir of ['roads/','buildings/','lidar/','streets/','ecoregions.json','bedrock.json']) assert.ok(has(dir),dir);
  for (const dir of ['game/','sky/']) assert.ok(!has(dir),dir);
  assert.notEqual(await withFile('public/assets/buildings/homes.bin'),now);
  assert.equal(await withFile('public/assets/game/people-2.glb'),now);
  assert.notEqual(await withFile('vite.config.js'),now);
  // Each kind of thing that stands on a tile is made in the worker: were a kit to move to the page, this list would say so.
  for (const m of ['src/gen/ground/index.js','src/gen/buildings/index.js','src/world/kits.js','src/world/surface-index.js','src/core/packets.js','src/data/imagery.js']) assert.ok(modules.includes(m),m);
});

test('a file a worker would reach by an address of its own stops the build',async()=>{
  await assert.rejects(edited('src/world/worker.js',s=>s+"\nfetch(new URL('./table.bin',import.meta.url));"),/import\.meta/);
});
