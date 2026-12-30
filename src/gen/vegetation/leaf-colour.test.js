import test from 'node:test';
import assert from 'node:assert/strict';
import {LEAF_COLOUR,LIGHT} from './glsl.js';

// The open spectra of 850 summer leaves of broad-leaved trees as linear red, green and blue (CABO 2018-19): what comes off a leaf, what comes through.
const OFF=[.060,.087,.037],THROUGH=[.068,.094,.005];
const vec=(text,name)=>text.match(new RegExp(`${name}=vec3\\(([^)]*)\\)`))[1].split(',').map(Number);
const fresh=LIGHT.match(/float vegFresh\(vec3 c\) \{return clamp\(\(c\.g-max\(c\.r,c\.b\)\)\/max\(c\.g,1e-4\)\*([\d.]+)-([\d.]+),0\.,1\.\);\}/).slice(1).map(Number);
const freshOf=([r,g,b])=>Math.max(0,Math.min(1,(g-Math.max(r,b))/g*fresh[0]-fresh[1]));

test('light comes through a leaf as it was measured: more yellow than off it, hardly any blue, and not brighter than real',()=>{
  const f=vec(LIGHT,'vegFilter'),real=THROUGH.map((t,i)=>t/OFF[i]);
  for (const i of [0,1]) assert.ok(f[i]>real[i]*.9 && f[i]<real[i]*1.25,`${f[i]} against ${real[i]}`);
  assert.ok(f[2]<.25);
});

test('a green leaf keeps its colour in sun and shade; what turns, is dry or silver is left to the season',()=>{
  assert.equal(freshOf(OFF),1);
  // Gold, orange, straw, the grey of sagebrush.
  for (const c of [[.2,.16,.03],[.2,.08,.02],[.2,.17,.09],[.11,.12,.1]]) assert.equal(freshOf(c),0);
  for (const name of ['vegPale','vegSunned']) assert.ok(+LIGHT.match(new RegExp(`vec3 ${name}\\(vec3 c\\) \\{return mix\\(c,.*?,mix\\([\\d.]+,([\\d.]+),vegFresh`))[1]<=.1,name);
  assert.ok(+LEAF_COLOUR.match(/VEG_GROWN[^]*?mix\(\.92,([\d.]+),green\)/)[1]>=.7);
});
