import assert from 'node:assert/strict';
import test from 'node:test';
import {Vector3} from 'three';
import {env} from './environment.js';
import {asked,FILM,filmGLSL,FRAME,meter,METER,metered,STREET,weigh} from './camera-look.js';

test('the light meter opens in shade, closes on a bright lot, and only so far',()=>{
  assert.equal(metered(.18),1);
  assert.ok(metered(.07)>1.5 && metered(.27)<.85);
  assert.equal(metered(.001),1.75);
  assert.equal(metered(3),.8);
});
test('a frame that took long opens the picture no more than a short one; only a cut starts right',()=>{
  const eye={position:new Vector3(5,2,5)},{pass}=meter(eye),u=pass.fullscreenMaterial.uniforms,was=env.uTime.value;
  const draw=t=>{env.uTime.value=t;pass.turns++;pass.render({toneMappingExposure:1,setRenderTarget() {},render() {}},{texture:null});return u.gone.value;};
  assert.ok(draw(10)>1.5,'the first picture is metered as it is');
  assert.ok(Math.abs(draw(10.016)-.016)<1e-6);
  for (const long of [.3,.7,2,9]) assert.equal(draw(env.uTime.value+long),FRAME);
  assert.ok(2**(METER.rate*FRAME)<1.02,'less than two parts in a hundred');
  eye.position.x+=3;assert.ok(draw(env.uTime.value+.1)<1.5,'driven on');
  eye.position.x+=500;assert.ok(draw(env.uTime.value+.016)>1.5,'another place');
  pass.turns=60;assert.ok(draw(env.uTime.value+1)>1.5,'the picture was held on purpose');
  pass.fresh=true;assert.ok(draw(env.uTime.value+.016)>1.5);assert.ok(draw(env.uTime.value+.016)<1.5);
  env.uTime.value=was;
});
test('a store the meter never drew into counts as none: nothing is taken from it',()=>{
  const {fragmentShader:text}=meter({position:new Vector3()}).pass.fullscreenMaterial;
  assert.match(text,/known=gone<1\.5 && was>\.01/);
  assert.equal(text.match(/\bwas\b/g).length,4,'its value is used only where it is known');
  assert.match(text,/off=known\?log2\(want\/was\):0\./);assert.match(text,/known\?was\*exp2/);
});
test('the film curve is written with plain numbers and leaves white a way to be reached',()=>{
  assert.doesNotMatch(filmGLSL(),/NaN|undefined|e-\d+[,)]\s*\*/);
  const w=FILM.white**FILM.power,f=x=>x**FILM.power*(1+FILM.middle**FILM.power/w)/(x**FILM.power+FILM.middle**FILM.power);
  assert.ok(f(FILM.white)>.99 && f(.18*FILM.gain)>.1 && f(.18*FILM.gain)<.25);
});
test('the street camera is a trial: only a tool that asks for it gets it, whole or in parts',()=>{
  const off=asked('?camera=street'),all=asked('?qa=1&camera=street'),one=asked('?qa=1&camera=lens,white:2,power:x');
  assert.ok(!off.lens && !off.film && all.lens && all.meter && all.film && all.chroma && one.lens && !one.film);
  assert.deepEqual(one.set({white:8,power:1}),{white:2,power:1});
  assert.equal(METER.street,0);
});
test('a street camera weighs the street, not the sky',()=>{
  const sum=(a,b,street)=>{let s=0;for (let y=a;y<b;y+=.01) s+=weigh(y,street);return s;};
  assert.ok(sum(.56,1,1)/sum(0,1,1)<.25 && sum(.56,1,0)/sum(0,1,0)>.25);
  assert.equal(weigh(.1,0),1);assert.equal(weigh(.9,0),.5);
});
test('after dark the street film gives back the light it takes by day',()=>{
  const curve=(f,g=1)=>x=>{const w=f.white**f.power,a=(x*f.gain*g)**f.power;return a*(1+f.middle**f.power/w)/(a+f.middle**f.power);},screen=v=>255*Math.min(1,v)**(1/2.2);
  for (let x=.01;x<.4;x*=1.3) assert.ok(Math.abs(screen(curve(STREET,STREET.night)(x))-screen(curve(FILM)(x)))<3,`${x}`);
  assert.ok(curve(STREET)(.12)>1.05*curve(FILM)(.12));
  assert.match(filmGLSL(STREET),/dark = smoothstep/);assert.doesNotMatch(filmGLSL(STREET,[.955,1.02,.98]),/NaN|undefined/);
});
