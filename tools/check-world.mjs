// Run on the actual publication directory, which may still contain old
// bundles for open tabs. Follow the two HTML roots rather than listing files.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {strict as assert} from 'node:assert';

const root=process.argv[2] ?? 'dist';
const read=file=>readFileSync(join(root,file),'utf8');
function entry(page) {
  const file=read(page).match(/<script\b[^>]*\bsrc="\.\/(assets\/[\w.-]+\.js)"/)?.[1];
  assert.ok(file,'Missing entry script in '+page);
  return file;
}
function references(file,chunk,count=1) {
  const pattern=new RegExp('(?:^|[/\'"])('+chunk+'-[a-zA-Z0-9_-]{8}\\.js)[\'"]','g');
  const chunks=[...new Set([...read(file).matchAll(pattern)].map(m=>'assets/'+m[1]))];
  assert.equal(chunks.length,count,file+' should reference '+count+' '+chunk+' bundle(s)');
  return chunks;
}
const drive=entry('index.html'),sim=entry('simulator.html');
const modes=references(sim,'main',3);
const stages=new Set(modes.flatMap(file=>references(file,'stage')));
assert.equal(stages.size,1,'All simulator modes must share one stage');
const [stage]=stages;
const [world]=references(drive,'world'),[horizon]=references(drive,'horizon');
assert.equal(references(stage,'world')[0],world,'Driving and simulator world builds differ');
assert.equal(references(stage,'horizon')[0],horizon,'Driving and simulator renderer builds differ');
const [worker]=references(world,'worker');
for (const file of [horizon,worker]) assert.ok(read(file).length,'Missing '+file);
console.log(JSON.stringify({drive,sim,modes,stage,world,horizon,worker},null,2));
