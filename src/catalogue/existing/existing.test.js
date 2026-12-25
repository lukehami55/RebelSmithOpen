import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existing} from './index.js';
import {BASE_FORM_SIZE,BUSH_SIZE,BASE_SPECIES as SPECIES} from '../../gen/vegetation/species.js';

const registered=new Set(existing.flatMap(e=>e.kinds));
function fingerprint(result) {
  assert.ok(result && (result.plant || result.instances?.length || result.meshes?.length),'empty preview');
  const hash=createHash('sha256');
  function visit(x) {
    if(ArrayBuffer.isView(x)) {
      if(x instanceof Float32Array || x instanceof Float64Array) assert.ok(x.every(Number.isFinite),'non-finite vertex data');
      hash.update(x.constructor.name);hash.update(Buffer.from(x.buffer,x.byteOffset,x.byteLength));return;
    }
    if(x && typeof x==='object') {for(const [k,v] of Object.entries(x)){hash.update(k);visit(v);}return;}
    if(typeof x==='number')assert.ok(Number.isFinite(x),'non-finite number');
    hash.update(String(x)+'|');
  }
  for(const p of result.instances ?? [])assert.ok(registered.has(p.kind),'unregistered piece '+p.kind);
  for(const m of result.meshes ?? [])assert.ok(m?.position?.length && m?.index?.length,'empty mesh');
  visit(result);return hash.digest('hex');
}

test('descriptor identities, baseline plant membership, source references and colours',()=>{
  assert.equal(new Set(existing.map(e=>e.id)).size,existing.length);
  assert.equal(Object.keys(BASE_FORM_SIZE).length,35);assert.equal(Object.keys(SPECIES).length,63);
  const plants=existing.filter(e=>e.preview && e.family==='Plants');
  assert.deepEqual(plants.map(e=>e.preview().plant.form).sort(),Object.keys({...BASE_FORM_SIZE,...BUSH_SIZE}).sort());
  for(const [name,[form]] of Object.entries(SPECIES)) {
    const card=plants.find(e=>e.id==='veg:'+form),species=card.options.find(o=>o.key==='species');
    assert.ok(species?species.choices.some(c=>c.value===name):card.preview().plant.species===name,name);
  }
  for(const e of existing) {
    assert.ok(e.what && e.name && !e.isNew && e.evidence.length && e.source.length,e.id);
    for(const s of e.source)assert.match(s,/^src\/.+\.js:\d+$/,e.id+' '+s);
    assert.equal(new Set(e.options.map(o=>o.key)).size,e.options.length,e.id);
    for(const o of e.options) {
      if(o.type==='range')assert.ok(o.min<=o.default && o.default<=o.max && o.max>o.min && o.step>0,e.id+' '+o.key);
      if(o.choices)assert.ok(o.choices.some(c=>c.value===o.default),e.id+' '+o.key);
      for(const c of o.choices ?? [])for(const hex of [...(c.hexes ?? []),...(c.hex?[c.hex]:[])])assert.match(hex,/^#[\da-f]{6}$/i,e.id);
    }
    for(const hex of JSON.stringify(e).match(/#[\w]+/g) ?? [])assert.match(hex,/^#(?:[\da-f]{3}|[\da-f]{6})$/i,e.id+' '+hex);
  }
});

for(const family of new Set(existing.map(e=>e.family)))test(family+' defaults and controls',()=>{
  const issues=[];
  for(const e of existing.filter(e=>e.family===family && e.preview)) {
    let base;
    try{base=fingerprint(e.preview());assert.equal(base,fingerprint(e.preview({})));}catch(err){issues.push(e.id+' default '+err.message);continue;}
    for(const o of e.options) {
      const values=o.choices?.map(c=>c.value) ?? (o.type==='toggle'?[true,false]:[o.min,o.max]);
      const seen=new Map([[base,o.default]]),snaps=e.family==='Buildings' && /^(wall|roof)$/.test(o.key); // snapped colours may share a result
      for(const v of values.filter(v=>v!==o.default))try{
        const digest=fingerprint(e.preview({[o.key]:v}));
        if(seen.has(digest) && !snaps)issues.push(e.id+' '+o.key+' '+v+' matches '+seen.get(digest));
        seen.set(digest,v);
      }catch(err){issues.push(e.id+' '+o.key+' '+v+' '+err.message);}
      if(snaps && seen.size<2)issues.push(e.id+' '+o.key+' has too few results');
    }
  }
  assert.equal(issues.length,0,issues.join('\n'));
});

test('shared colours, attached equipment and fixed-width slides',()=>{
  const byId=id=>existing.find(e=>e.id===id);
  const preview=(id,o)=>byId(id).preview(o).instances;
  const slide=preview('play.slideStraight',{height:1.8,variant:3});
  assert.ok(slide.some(p=>p.kind==='play.deck' && p.y===1.8));
  assert.ok(slide.some(p=>p.kind==='play.posts'));
  assert.deepEqual(slide.find(p=>p.kind==='play.slideStraight').scale,[1,1.5,1.5]);
  assert.ok(slide.every(p=>p.variant===3));
  assert.deepEqual(byId('play.slideStraight').options.find(o=>o.key==='form').choices.map(c=>c.value).sort(),
    ['play.slideDouble','play.slideSpiral','play.slideStraight','play.slideTube','play.slideWave']);
  for(const id of ['sport.net','sport.soccerNet','water.reeds','water.cordgrass','water.lily']){
    assert.ok(!byId(id).options.some(o=>o.key==='tint'));
    assert.match(byId(id).fixed.join(' '),/tint/i);
  }
  assert.equal(preview('signal.mast',{heads:3,offset:4.24}).filter(p=>p.kind==='signal.head' && p.extra===4.24).length,3);
  assert.equal(preview('sport.net',{sport:'tennis'}).filter(p=>p.kind==='sport.netPost').length,2);
  assert.equal(preview('water.canopy',{boat:'pontoon'}).find(p=>p.kind==='boat.pontoon').y,.55);
});
