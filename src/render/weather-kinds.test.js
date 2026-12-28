import test from 'node:test';
import assert from 'node:assert/strict';
import {fallName,GOALS,isWeather,skyIn,snowShare,staysAt,thunders,WEATHERS,weatherOf,weatherWords} from './weather-kinds.js';
import {SKIES} from './sky-kinds.js';
import {yearOf} from './season-climate.js';
import {neutral} from './season-variants.js';

test('six weathers; what falls follows from the warmth of the day, not from the name of the season',()=>{
  assert.deepEqual(WEATHERS.map(([k])=>k),['clear','partly','overcast','fog','precipitation','storm']);
  assert.ok(WEATHERS.every(([k])=>GOALS[k] && isWeather(k)) && !isWeather('snow') && !isWeather(''));
  const at=(lat,lon,height,phase)=>yearOf(lat,lon,height).at(phase).tempC;
  // A Florida winter rains, a northern one snows, and an autumn high in Colorado may.
  assert.equal(fallName('precipitation',at(25.8,-80.2,2,.06)),'Rain');
  assert.equal(fallName('precipitation',at(45,-93,280,.06)),'Snow');
  assert.equal(fallName('storm',at(45,-93,280,.06)),'Snowstorm');
  assert.equal(fallName('storm',at(45,-93,280,.54)),'Thunderstorm');
  assert.equal(fallName('precipitation',at(39.3,-106.3,3100,.83)),'Snow');
  assert.equal(fallName('precipitation',at(39.7,-105,1600,.775)),'Rain');
  assert.equal(fallName('precipitation',1.5),'Sleet');
  for (let t=-20;t<30;t+=.25) assert.ok(snowShare(t)>=snowShare(t+.25) && staysAt(t)<=snowShare(t)+1e-9,'nothing lies that did not fall as snow');
  assert.ok(thunders('storm',20) && !thunders('storm',-3) && !thunders('precipitation',20));
});

test('the words are in the units the player reads',()=>{
  assert.equal(weatherWords('precipitation',18.2,'metric'),'Rain · 18 °C');
  assert.equal(weatherWords('precipitation',-4,'metric'),'Snow · −4 °C');
  assert.equal(weatherWords('precipitation',18,'imperial'),'Rain · 64 °F');
  assert.equal(weatherWords('fog',0,'metric'),'0 °C');
  assert.equal(weatherWords('clear',-.3,'metric'),'0 °C');
});

test('a place keeps its own sky where it is one of the weather asked for, and none picked changes nothing',()=>{
  for (const name of Object.keys(SKIES)) {
    const own={name,mirror:-1,other:0};
    assert.equal(skyIn('',own,40,-90),own);
    assert.ok(isWeather(weatherOf(name)));
    for (const [mode] of WEATHERS) {const s=skyIn(mode,own,40,-90);assert.ok(SKIES[s.name] && s.mirror===-1);if (mode!=='fog' && GOALS[mode].fall===0) assert.equal(weatherOf(s.name),mode);}
  }
});

test('wherever it is cold enough for snow to lie the seasonal shaders are already the full ones',()=>{
  for (let lat=26;lat<49;lat+=3.5) for (let lon=-123;lon<-70;lon+=8) for (const height of [0,1200,2600,3900]) {
    const year=yearOf(lat,lon,height);
    for (let day=0;day<365;day+=9) {const s=year.at(day/365);if (staysAt(s.tempC)>.02) assert.ok(!neutral(s),`${lat},${lon},${height} on day ${day}`);}
  }
});
