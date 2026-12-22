import test from 'node:test';
import assert from 'node:assert/strict';
import {finishOf} from './finishes.js';
import {districtStyle,WALL,ROOF} from './style.js';
import {nearest,rgb,ROOFS,WALLS} from './palette.js';

function sample(kind,b) {
  const region={biome:'midwest'},district=districtStyle(8,3,region,'mid');
  return finishOf({kind,b,district,model:district.models[0],front:1,reg:{box:[0,0,25,18]},
    f:{area:450,region,seed:29,fix:[5,9]},massing:{height:9,storeys:2}});
}

test('mapped finishes agree across shop bays and the side wall without rerolling awnings',()=>{
  const b={facadeMaterial:'concrete',facadeColor:'#a7a39b',roofMaterial:'metal',roofColor:'#34599c'};
  const {finish,style}=sample('mainstreet',b);
  const original=sample('mainstreet',{}).finish;
  for (const part of [...finish.main.fronts,finish.main.side]) {
    assert.equal(part.code,WALL.concrete);
    assert.deepEqual(part.colour,nearest(WALLS.concrete,rgb(b.facadeColor)));
  }
  assert.deepEqual(finish.main.fronts.map(f=>f.awning),original.main.fronts.map(f=>f.awning));
  assert.equal(finish.pal.code,WALL.concrete);
  assert.equal(finish.roof.code,ROOF.seam);
  assert.equal(style.roofCode,ROOF.seam);
  assert.deepEqual(style.roof,nearest(ROOFS.seam,rgb(b.roofColor)));
  assert.deepEqual(style.roof,finish.roof.colour);
});

test('commercial and public walls keep their stated material and ignore unrecognised tags',()=>{
  for (const kind of ['civic','school','warehouse','barn','apartment','strip','retail','pad','bigbox']) {
    const {finish:f}=sample(kind,{facadeMaterial:'brick'});
    assert.equal(f.code ?? f.pal.code ?? f.pal.lower.code,WALL.brick);
    assert.deepEqual(sample(kind,{roofMaterial:'unknown'}),sample(kind,{}));
  }
  assert.equal(sample('warehouse',{facadeMaterial:'metal'}).finish.metal,true);
  assert.equal(sample('house',{roofMaterial:'tile'}).style.roofCode,ROOF.tile);
});

test('light and white roofs keep their lightness, and only the brightest is taken for metal',()=>{
  const region={biome:'midwest'},district=districtStyle(8,3,region,'mid'),l=c=>c[0]*.2126+c[1]*.7152+c[2]*.0722;
  const roof=v=>finishOf({kind:'house',b:{},district,model:district.models[0],front:1,seen:[v,v,v*.97],reg:{box:[0,0,14,9]},
    f:{area:130,region,seed:31,fix:[5,9],near:{count:9}},massing:{height:5,storeys:1}}).style;
  const found=[.04,.1,.2,.3].map(roof);
  for (const s of found) assert.equal(s.roofCode,ROOF.shingle);
  for (let i=1;i<found.length;i++) assert.ok(l(found[i].roof)>l(found[i-1].roof)*1.2);
  assert.equal(roof(.55).roofCode,ROOF.seam);
});
