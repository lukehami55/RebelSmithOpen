// Run on the actual publication directory, which may still contain old
// bundles for open tabs. Follow the two HTML roots rather than listing files.
import {existsSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {strict as assert} from 'node:assert';

const root=process.argv[2] ?? 'dist';
const read=file=>readFileSync(join(root,file),'utf8');
function entry(page) {
  const file=read(page).match(/<script\b[^>]*\bsrc="\.\/(assets\/[\w.-]+\.js)"/)?.[1];
  assert.ok(file,'Missing entry script in '+page);
  return file;
}
/** Every script a page can come to load, by way of what each one names. */
function reach(first) {
  const seen=new Set([first]);
  for (const file of seen) for (const m of read(file).matchAll(/['"`/]([\w.-]+-[\w-]{8}\.js)['"`]/g)) if (existsSync(join(root,'assets',m[1]))) seen.add('assets/'+m[1]);
  return [...seen];
}
const called=(files,name)=>files.filter(f=>new RegExp('^assets/'+name+'-[\\w-]{8}\\.js$').test(f));
const drive=entry('index.html'),sim=entry('simulator.html'),driving=reach(drive),simulator=reach(sim);
// The target game, Destruction, Getaway, Fire Brigade and Save the City.
const modes=[...read(sim).matchAll(/['"/](main-[\w-]{8}\.js)['"]/g)].map(m=>'assets/'+m[1]).filter((f,i,all)=>all.indexOf(f)===i);
assert.equal(modes.length,5,sim+' should reference 5 games');
const shared={};
for (const name of ['world','worker','world-view']) {
  const [a,b]=[driving,simulator].map(files=>called(files,name));
  assert.equal(b.length,1,'The simulator should have one '+name);
  assert.deepEqual(a,b,'Driving and simulator builds of '+name+' differ');
  shared[name]=b[0];
}
const [stage,...more]=called(simulator,'stage');
assert.ok(stage && !more.length,'All simulator modes must share one stage');
for (const file of modes) {
  const files=reach(file);
  assert.ok(files.includes(stage) && files.includes(shared.world),file+' does not use the shared stage and world');
}
console.log(JSON.stringify({drive,sim,modes,stage,...shared},null,2));
