import test from 'node:test';
import assert from 'node:assert/strict';
import {sunAt} from '../../render/sky.js';
import {SUMMER} from '../../render/season.js';
import {hourFor} from './light.js';

test('the sun stands over the player\'s shoulder whichever way it comes, and never behind the monster if it can be helped',()=>{
  for (const lat of [26,37,48]) for (let heading=0;heading<360;heading+=15) {
    const h=heading*Math.PI/180,path=[[lat,-95],[lat+Math.cos(h)*.008,-95+Math.sin(h)*.008/Math.cos(lat*Math.PI/180)]],hour=hourFor(path),s=sunAt(hour,lat,SUMMER);
    const off=Math.abs(((s.azimuth-heading)%360+540)%360-180);
    assert.ok(hour>=7 && hour<=19.5 && s.elevation>=15,`${lat} ${heading} ${hour}`);
    assert.ok(off<105,`${lat} ${heading}: ${off} degrees off at ${hour}`);
  }
});
