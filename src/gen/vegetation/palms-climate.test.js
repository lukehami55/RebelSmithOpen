import test from 'node:test';
import assert from 'node:assert/strict';
import {chooseSpecies,paletteFor,palmClimate,PALMS,SPECIES,speciesOfTaxon} from './species.js';
import {rng} from '../../core/rng.js';

const share=(region,options)=>{
  const random=rng(9),palette=paletteFor(region);
  let n=0;
  for (let i=0;i<2000;i++) if (PALMS.has(SPECIES[chooseSpecies(palette,{radius:2.2,...options,random})][0])) n++;
  return n/2000;
};

test('palms follow mild winters along the Gulf and the southern Atlantic, none inland north', () => {
  assert.equal(palmClimate({biome:'southeast',lat:33.75,lon:-84.39}),0);
  assert.ok(palmClimate({biome:'southeast',lat:29.95,lon:-90.07})>.5);
  assert.ok(palmClimate({biome:'texas',lat:29.74,lon:-95.46})>.5);
  assert.ok(palmClimate({biome:'southeast',lat:30.3,lon:-81.7})>.9);
  assert.equal(palmClimate({biome:'midwest',lat:44,lon:-93}),0);
  assert.equal(share({biome:'southeast',lat:35,lon:-85},{street:true}),0);
});

test('street plantings in a palm climate are palms more often than yard trees', () => {
  for (const region of [{biome:'southeast',lat:29.95,lon:-90.07},{biome:'florida',lat:25.8,lon:-80.14},{biome:'desert',lat:33.4,lon:-112}]) {
    const yard=share(region,{}),street=share(region,{street:true});
    assert.ok(street>yard+.12 && street<=.8,`${region.biome} ${yard} ${street}`);
  }
});

test('a mapped genus names the palm', () => {
  const p=paletteFor({biome:'southeast',lat:29.95,lon:-90.07});
  assert.equal(speciesOfTaxon('Washingtonia robusta',p),'fan');
  assert.equal(speciesOfTaxon('Sabal palmetto',p),'sabal');
  assert.ok(PALMS.has(SPECIES[speciesOfTaxon('palm',p)][0]));
  assert.equal(speciesOfTaxon('Quercus virginiana',p),null);
  assert.equal(speciesOfTaxon('',p),null);
});
