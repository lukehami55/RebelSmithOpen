import test from 'node:test';
import assert from 'node:assert/strict';
import {cropYear,climateOf,dayLength,lying,monthOf,phaseOf,yearOf} from './season-climate.js';

const places={north:[45,-93.4,280],coast:[47.6,-122.3,50],desert:[33.45,-112.07,340],tropic:[25.8,-80.2,2],peak:[39.25,-106.3,3100],south:[33.75,-84.4,320]};
const at=(p,phase)=>yearOf(...places[p]).at(phase);

test('mean warmth and swing are near the records', () => {
  const c=climateOf(...places.north);
  assert.ok(Math.abs(c.mean-7.9)<1.5 && Math.abs(c.swing-16.3)<1.5);
  assert.ok(Math.abs(climateOf(...places.tropic).mean-25)<1.5);
  assert.ok(climateOf(...places.coast).swing<climateOf(...places.north).swing-4);
});

test('snow lies in a northern winter and never in summer or the tropics', () => {
  assert.ok(at('north',.05).snow>.9);
  // By likelihood, not by the calendar: most midwinter days are bare from the Ohio valley to the mid-Atlantic coast, and on the dry high plains.
  for (const p of [[38,-77.5,80],[36.1,-86.8,180],[35.2,-101.8,1100],[38.75,-90.4,160]]) assert.ok(yearOf(...p).at(.12).snow<.1,String(p));
  assert.ok(yearOf(42.3,-71.5,60).at(.12).snow>.3 && yearOf(44.5,-73.15,100).at(.12).snow>.8);
  assert.equal(at('north',.54).snow,0);
  for (let p=0;p<1;p+=.05) assert.equal(at('tropic',p).snow,0);
  assert.equal(at('desert',.05).snow,0);
  assert.ok(at('peak',.3).snow>.9 && at('north',.3).snow<.1);
});

test('the order of the year: leaves turn, fall, then green up after the snow', () => {
  const y=yearOf(...places.north),s=p=>y.at(p);
  assert.ok(s(.54).leaf>.99 && s(.54).autumn<.01);
  // As the records have it: the first colour in early September, half the leaves down in the third week of October, oaks brown into December.
  assert.ok(s(.7).autumn>.05 && s(.7).autumn<.3 && s(.7).leaf>.95);
  assert.ok(s(.77).autumn>.45 && s(.77).leaf>.55 && s(.77).leaf<.85);
  assert.ok(s(.88).leaf>.01 && s(.88).leaf<.2 && s(.88).autumn>.95 && s(.94).leaf<.01);
  // Turf greens (autumn falls) while trees are still bare.
  let seenGreenBare=false;
  for (let p=.25;p<.45;p+=.005) if (s(p).autumn<.5 && s(p).leaf<.2) seenGreenBare=true;
  assert.ok(seenGreenBare);
  assert.ok(at('tropic',.05).leaf>.99 && at('desert',.05).leaf>.35);
});

test('leaves turn and fall over two months, and later where it is warmer', () => {
  const half=(...p)=>{const y=yearOf(...p);let d=230;while (y.at(d/365).leaf>.5) d++;return d;};
  assert.ok(half(45,-93.4,280)<half(40,-89,200) && half(40,-89,200)<half(33.75,-84.4,320));
  // Early October on the northern coast: a third of the way through its colour, most leaves still up.
  const boston=yearOf(42.4,-71.2,40).at(277/365);
  assert.ok(boston.autumn>.25 && boston.autumn<.6 && boston.leaf>.7);
  // Warm places whose spring starts at New Year neither jump nor lose their leaves.
  const texas=yearOf(27.3,-98.1,60);
  assert.ok(Math.abs(texas.at(.9999).autumn-texas.at(0).autumn)<.01 && texas.at(.04).leaf>.5);
});

test('every quantity changes smoothly through the year', () => {
  for (const p of Object.keys(places)) {
    const y=yearOf(...places[p]);
    let last=y.at(0);
    for (let i=1;i<=730;i++) {
      const now=y.at(i/730);
      for (const k of ['snow','autumn','leaf','bloom','litter','ice','dormant']) assert.ok(Math.abs(now[k]-last[k])<.08,`${p} ${k} at ${i}`);
      last=now;
    }
  }
});

test('ice is thick in a northern January and absent in the south', () => {
  assert.ok(at('north',.05).iceDepth>.25);
  assert.equal(at('south',.05).iceDepth,0);
});

test('names and words', () => {
  assert.equal(monthOf(0).name,'January');
  assert.equal(monthOf(.999).name,'December');
  assert.equal(phaseOf('winter'),.055);
  assert.equal(monthOf(phaseOf('oct')).name,'October');
  assert.ok(Math.abs(phaseOf('0.3')-.3)<1e-9);
  assert.equal(phaseOf('nonsense'),null);
  assert.ok(dayLength(45,.47)>15 && dayLength(45,.97)<9);
  assert.equal(lying(-8),0);
});

test('lawns: brown in a cold winter and in a southern one, green through a mild wet one', () => {
  const seattle=yearOf(47.6,-122.3,50);
  for (let p=0;p<1;p+=.02) assert.ok(seattle.at(p).dormant<.1);
  assert.ok(at('north',.05).dormant>.5 && at('south',.05).dormant>.5);
  for (const p of Object.keys(places)) assert.ok(at(p,.6).dormant<(p==='peak'?.15:.02)); // where there are lawns: at 3100 m summer hardly comes
  assert.ok(at('tropic',.05).dormant<.02);
  // They fade slowly and look their worst at the end of winter (airfield grass seen by satellite): some green left at New Year, green again by May.
  for (const y of [yearOf(38,-77.5,80),yearOf(42.9,-78.7,220),yearOf(41.5,-93.7,290)]) {
    assert.ok(y.at(.97).dormant>.25 && y.at(.97).dormant<.6,'olive by Christmas');
    assert.ok(y.at(.19).dormant>.55 && y.at(.19).dormant>y.at(.97).dormant,'worst in March');
    assert.ok(y.at(.38).dormant<.1 && y.at(.84).dormant<.1);
  }
  // Not the trees' autumn: a northern lawn is still green while the leaves turn.
  assert.ok(at('north',.77).autumn>.3 && at('north',.77).dormant<.1);
});

test('fields: sown when the ground is warm, green in July, tan in September, stubble from the harvest to the next sowing', () => {
  const year=(...a)=>cropYear(climateOf(...a)),iowa=year(41.5,-93.7,290),delta=year(33.4,-90.8,40),dakota=year(47,-98,440);
  assert.ok(iowa.sown>115 && iowa.sown<140 && iowa.cut>270 && iowa.cut<305,`${iowa.sown} ${iowa.cut}`);
  assert.ok(delta.sown<iowa.sown-20 && delta.cut<iowa.cut-20 && dakota.cut>iowa.cut);
  for (const y of [iowa,delta,dakota]) {
    // The default day is midsummer: as the palettes have it, or summer would not be the neutral season.
    const s=y.at(197),w=y.at(20);
    assert.ok(s.grown>.98 && s.ripe<.35 && s.stubble===0,JSON.stringify(s));
    assert.ok(w.grown===0 && w.stubble>.5);
    let last=y.at(364.9);
    for (let d=0;d<365;d+=.5) {const q=y.at(d);for (const k of ['grown','stubble']) assert.ok(Math.abs(q[k]-last[k])<.06,`${k} ${d}`);last=q;}
  }
});
test('tall grass: dead and tan through a northern winter, gold in a California summer and green in its winter', () => {
  const y=yearOf(39.5,-85.9,240),c=yearOf(38.6,-121.5,20);
  assert.ok(y.at(.04).cured>.9 && y.at(.54).cured===0 && y.at(.9).cured>.5);
  const w=c.at(.12);assert.ok(w.cured>.5 && w.wild[1]>w.wild[0],'the hills are green in February');
  assert.equal(c.at(.54).cured,0,'the palette itself is gold');
});
test('moss: on bare trees of the rainy Northwest alone, and none seen under the leaves', () => {
  const y=yearOf(47.6,-122.1,60);
  assert.ok(y.at(.1).moss>.9 && y.at(.54).moss===0);
  for (const p of ['north','south','desert']) assert.equal(at(p,.1).moss,0);
});

test('a mown lawn grows while it rains, and is let go straw only where winter rain brings it back', () => {
  const july=(...p)=>yearOf(...p).at(.54),humid=[[43.3,-72,200],[40.5,-83,280],[35.4,-80.8,230],[42.5,-92.4,280],[33.1,-96.8,200],[26.6,-81.9,3]];
  for (const p of humid) {const s=july(...p);assert.ok(s.lush>.95 && s.thirst<.02,String(p));}
  for (const p of [[47.3,-122.4,90],[45.5,-122.8,60]]) {const s=july(...p);assert.ok(s.lush<.05 && s.thirst>.55,String(p));}
  // What is a lawn in the dry interior is watered, or it would not be there.
  for (const p of [[40.7,-111.9,1300],[38.9,-104.8,1900]]) {const s=july(...p);assert.ok(s.lush<.05 && s.thirst<.1,String(p));}
  // At rest in winter it is neither.
  const s=at('north',.05);assert.ok(s.lush<.01 && s.thirst<.05);
});

test('a lake opens in the weeks it is recorded to: early in April in Wisconsin, by midsummer at 3,700 m',()=>{
  // Day by which half the ice is gone, looking from March on.
  const opens=(...place)=>{const y=yearOf(...place);for (let d=60;d<260;d++) if (y.at(d/365).ice<.5) return d;return null;};
  const mendota=opens(43.1,-89.4,259),high=opens(37.2,-118.6,3690),yellowstone=opens(44.45,-110.4,2357);
  assert.ok(mendota>75 && mendota<105,`${mendota}`);
  assert.ok(yellowstone>120 && yellowstone<160,`${yellowstone}`);
  assert.ok(high>165 && high<205,`${high}`);
  for (const h of [1500,2500,3700]) assert.equal(yearOf(39,-106,h).at(.62).ice,0,`open in August at ${h}`);
});
