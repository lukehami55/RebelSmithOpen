import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';

const SRC=new URL('..',import.meta.url),files=[];
const walk=dir=>{for (const e of readdirSync(new URL(dir,SRC),{withFileTypes:true})) if (e.isDirectory()) walk(dir+e.name+'/');else if (/\.js$/.test(e.name) && !/\.test\.js$/.test(e.name)) files.push([dir+e.name,readFileSync(new URL(dir+e.name,SRC),'utf8')]);};
walk('./');
const casts=text=>/castShadow\s*[:=]\s*(?!false)/.test(text);

test('whoever takes a caster out of the watch tells the shadow maps when it changes, and nobody else may',()=>{
  // The town as it is streamed. A new name here needs a new reason: what is not told is watched, and that is always right.
  const known={'./world/world.js':/castersNear/,'./world/horizon.js':/./,'./render/instancer.js':/this\.changed/,'./gen/vegetation/lod.js':/this\.changed/,'./game/vehicles/fleet.js':/\.stood/,'./game/destruction/shell.js':/tell\(mesh\)/};
  const found=files.filter(([name,text])=>/import \{[^}]*\btell\b[^}]*\} from '[^']*casters\.js'/.test(text)).map(([name])=>name).sort();
  assert.deepEqual(found,Object.keys(known).sort());
  for (const [name,text] of files) if (known[name]) assert.match(text,known[name],name);
});

test('a caster whose shader moves it says so itself',()=>{
  // Of what games and players bring: a depth material of its own, or copies placed by the shader, cannot be read by looking at the mesh.
  const helpers=new Set(['./game/vehicles/glass-shadow.js']); // bakes the cars' bodies, which are movers
  for (const [name,text] of files) {
    if (!/^\.\/(game|sim)\//.test(name) || helpers.has(name) || !casts(text)) continue;
    if (/customDepthMaterial|new THREE\.InstancedBufferGeometry/.test(text)) assert.match(text,/\bmoves\(|\.astir\b|\btell\(/,`${name}: its casters move in the shader; give them astir (render/watch.js) or moves() (render/moving.js)`);
  }
});
