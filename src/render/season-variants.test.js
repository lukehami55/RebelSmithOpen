import test from 'node:test';
import assert from 'node:assert/strict';
import {yearOf} from './season-climate.js';
import {canShow,goFull,isLean,leanable,neutral} from './season-variants.js';

const material=()=>{const l=new Set();return {defines:{SEASON:3},addEventListener:(t,f)=>l.add(f),removeEventListener:(t,f)=>l.delete(f),dispose() {for (const f of [...l]) f();}};};

test('midsummer is neutral where summers have no snow in sight, not where they do', () => {
  for (const [lat,lon,h] of [[44.98,-93.27,260],[33.45,-112.07,340],[25.77,-80.19,2],[40.71,-74,10],[46.88,-96.79,270],[29.76,-95.37,15]]) assert.ok(neutral(yearOf(lat,lon,h).at(.54)),`${lat},${lon}`);
  assert.ok(!neutral(yearOf(39.25,-106.29,3100).at(.54)));
  for (const p of [.06,.35,.78]) assert.ok(!neutral(yearOf(44.98,-93.27,260).at(p)),String(p));
});

test('materials start lean; a season summer cannot draw needs every one full', () => {
  const a=leanable(material()),b=leanable(material());
  assert.ok(isLean() && 'SEASON_LEAN' in a.defines && 'SEASON_LEAN' in b.defines);
  b.dispose();
  assert.ok(canShow(yearOf(44.98,-93.27,260).at(.54)));
  assert.ok(!canShow(yearOf(44.98,-93.27,260).at(.06)));
  goFull();
  assert.ok(canShow(yearOf(44.98,-93.27,260).at(.06)));
  assert.ok(!isLean() && !('SEASON_LEAN' in a.defines) && a.needsUpdate);
  assert.ok('SEASON_LEAN' in b.defines, 'a disposed material is let go');
  const c=leanable(material());
  assert.ok(!('SEASON_LEAN' in c.defines));
  goFull();
});
