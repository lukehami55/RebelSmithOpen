import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {registerHooks} from 'node:module';
import {fileURLToPath} from 'node:url';
import {existing} from './index.js';
import {BUSH_SIZE} from '../../gen/vegetation/species.js';

// A separate module URL for every historical source avoids reusing working-tree modules.
test('one descriptor for every kind registered by the six baseline factories',async()=>{
  const root=new URL('../../../',import.meta.url),src=new URL('src/',root).href,tag='?kitCatalogue46789fa';
  const hooks=registerHooks({
    resolve(spec,ctx,next){const r=next(spec,ctx);return r.url.startsWith(src) && !r.url.endsWith(tag)?{...r,url:r.url+tag}:r;},
    load(url,ctx,next){if(!url.endsWith(tag))return next(url,ctx);
      const path=decodeURIComponent(url.slice(root.href.length,-tag.length));
      return {format:'module',shortCircuit:true,source:execFileSync('git',['show','46789fa:'+path],{cwd:fileURLToPath(root)})};}
  });
  const previous=[globalThis.document,globalThis.Path2D],pen=new Proxy({},{get:()=>()=>{}});
  globalThis.document={createElement:()=>({getContext:()=>pen})};globalThis.Path2D=class {constructor(){return pen;}};
  try {
    const factories=[['render/props','createProps',41],['gen/buildings/prototypes','createBuildingKinds',13],['gen/recreation/pieces','createRecreationPrototypes',116],['gen/yards/pieces','createYardPrototypes',14],['gen/rails/materials','createRailKinds',3],['gen/water/prototypes','createWaterPrototypes',19]];
    const ids=[];
    for(const [path,fn,count] of factories){
      const lib=await import(new URL('src/'+path+'.js',root)),table=fn==='createProps'?lib[fn]().kinds:fn==='createBuildingKinds'?lib[fn]({}):fn==='createWaterPrototypes'?lib[fn]({value:0}):lib[fn]();
      assert.equal(Object.keys(table).length,count,fn);ids.push(...Object.keys(table));
    }
    const {FORM_SIZE}=await import(new URL('src/gen/vegetation/species.js',root));ids.push(...Object.keys(FORM_SIZE).map(k=>'veg:'+k));
    ids.push(...['curve','curve.left','chevron','chevron.left','arrows','delineator'].map(k=>'sign.'+k)); // gen/props/warnings.js, gen/props/index.js
    ids.push('road.culvert'); // gen/props/culverts.js
    ids.push('sport.hockeyGoal','sport.hockeyNet','sport.flatNet','sport.flatBand'); // made after the baseline
    ids.push(...['flag','rocker','swing','pot','basket','letters','aircon','dish','hose','bike','trike','lamp','gas','wreath'].map(k=>'home.'+k)); // gen/homefront/pieces.js
    ids.push('play.panelTicTacToe',...['skyduster','royalpalm','coconutpalm','datepalm'].map(k=>'veg:'+k));
    ids.push('pole.line','pole.single','pole.tap','pole.arm','pole.guy','wire.one','wire.low'); // lines along streets: gen/props/pole-lines.js
    ids.push(...Object.keys(BUSH_SIZE).map(k=>'veg:'+k)); // gen/vegetation/bushes.js
    ids.push('site.canopy',...['netPole','flood','target','balls','picker','bay','stall',...[50,75,100,125,150,175,200,250,300].map(y=>'yard'+y)].map(k=>'range.'+k),...['windmill','bridge','rocks','lighthouse'].map(k=>'mini.'+k)); // pass 4: ranges, venues, mini golf, park canopies
    ids.push(...['brick','tan','iron','white'].map(k=>'mailbox.'+k)); // gen/props/index.js
    ids.push('flats.pen','flats.carport','flats.sign'); // gen/props/flats-yard.js
    ids.push('lamp.walk','lamp.acorn','rack.row','help.point','banner.pair','art.figure','art.plates','art.stone','fountain.round'); // gen/props/campus.js
    ids.push('board.menu'); // gen/props/sidewalk.js
    assert.deepEqual(existing.flatMap(e=>e.kinds).sort(),ids.sort());
  }finally{
    hooks.deregister();
    for(const [i,k] of ['document','Path2D'].entries())if(previous[i]===undefined)delete globalThis[k];else globalThis[k]=previous[i];
  }
});
