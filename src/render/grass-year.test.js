import test from 'node:test';
import assert from 'node:assert/strict';
import {onDay,strawYear} from './grass-year.js';
import {yearOf} from './season-climate.js';

const JAN=0,MAR=2,JUL=6,AUG=7,SEP=8;
test('roadside grass by place and month: green all summer in the East, in March on the Gulf; burnt in August in Texas and Montana', () => {
  const iowa=strawYear(41.5,-92.1),gulf=strawYear(30.7,-92.2),texas=strawYear(30.3,-96.6),montana=strawYear(46.6,-112.5),york=strawYear(43,-74);
  for (const y of [iowa,gulf,york]) assert.ok(y[JUL]<.05,String(y));
  assert.ok(gulf[MAR]<.15 && iowa[MAR]>.7 && iowa[JAN]>.7);
  assert.ok(texas[JUL]<.1 && texas[AUG]>.35 && texas[SEP]>.5);
  assert.ok(montana[AUG]>.7);
  assert.equal(strawYear(61,-150),null);assert.equal(strawYear(21.3,-157.8),null);
});
test('it goes evenly from day to day, over New Year too, and from place to place', () => {
  const y=strawYear(35.5,-97.5);
  for (let d=0;d<365;d++) assert.ok(Math.abs(onDay(y,d+1)-onDay(y,d))<.05);
  let last=strawYear(36,-120)[JUL];
  for (let lon=-119.95;lon<-75;lon+=.05) {const v=strawYear(36,lon)[JUL];assert.ok(Math.abs(v-last)<.09,`${lon}`);last=v;}
});
test('the season carries it: the hills of California gold from June to October and green in March, lawns greener where the roadsides stay green', () => {
  const c=yearOf(38.6,-121.5,20),gulf=yearOf(30.7,-92.2,15);
  for (const d of [175,197,230,280]) assert.ok(c.at(d/365).parch>.8,`${d}`);
  assert.ok(c.at(75/365).parch<.45);
  assert.ok(gulf.at(75/365).parch<.12 && gulf.at(75/365).dormant<.4);
  assert.ok(yearOf(30.3,-96.6,100).at(250/365).cured>.3 && yearOf(41.5,-92.1,250).at(197/365).cured===0);
});
