import test from 'node:test';
import assert from 'node:assert/strict';
import {yearOf} from './season-climate.js';
import {leanable,neutral} from './season-variants.js';

const material=()=>{const l=new Set();return {defines:{},addEventListener:(t,f)=>l.add(f),removeEventListener:(t,f)=>l.delete(f),dispose() {for (const f of [...l]) f();}};};

test('with plants lean, midsummer is still neutral (full leaf, no blossom); leaf-out and blossom are not', () => {
  const m=leanable(material(),'leaf');
  assert.ok('SEASON_LEAN' in m.defines && m.defines.SEASON===undefined,'a plant takes no SEASON kind');
  for (const [lat,lon,h] of [[44.98,-93.27,260],[33.45,-112.07,340],[25.77,-80.19,2],[40.71,-74,10],[46.88,-96.79,270],[29.76,-95.37,15]]) {
    const s=yearOf(lat,lon,h).at(.54);
    assert.ok(s.leaf===1 && s.bloom===0 && neutral(s),`${lat},${lon} leaf ${s.leaf} bloom ${s.bloom}`);
  }
  const year=yearOf(44.98,-93.27,260),spring=[];
  for (let p=.25;p<.5;p+=.01) {const s=year.at(p);if (s.leaf<1 || s.bloom>0) spring.push([p,neutral(s)]);}
  assert.ok(spring.length>0,'Minneapolis has a leaf-out');
  assert.ok(spring.every(([,n])=>!n),'no spring state with leaves coming or blossom is drawn lean');
});
