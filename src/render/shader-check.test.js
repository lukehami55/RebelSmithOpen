import test from 'node:test';
import assert from 'node:assert/strict';
import {checkLink,createLinkCheck} from './shader-check.js';

const card=()=>{const asked=[];return {asked,LINK_STATUS:1,lost:false,isContextLost() {return this.lost;},getProgramParameter(p) {asked.push('status');return p.linked;},getProgramInfoLog() {asked.push('log');return 'no such varying';},getShaderInfoLog() {asked.push('log');return '';}};};
const listen=f=>{const was=console.error,said=[];console.error=x=>said.push(x);try {f();} finally {console.error=was;}return said;};

test('a program that linked is asked once and none of its logs; one that did not is told of, once',()=>{
  const gl=card(),good={program:{linked:true}},bad={program:{linked:false},name:'wall',type:'Lambert'};
  assert.deepEqual(listen(()=>{checkLink(gl,good);checkLink(gl,good);}),[]);
  assert.deepEqual(gl.asked,['status']);
  const said=listen(()=>{assert.equal(checkLink(gl,bad),false);checkLink(gl,bad);});
  assert.equal(said.length,1);assert.match(said[0],/Shader Error: wall[^]*no such varying/);
  gl.lost=true;
  assert.deepEqual(listen(()=>checkLink(gl,{program:{linked:false}})),[],'a lost card is not a bad shader');
});
test('a page without anyone who asks: what is still being linked is left alone until it is',()=>{
  const gl=card(),programs=[],check=createLinkCheck({info:{programs},getContext:()=>gl}),p={program:{linked:false},name:'late',ready:false,isReady() {return this.ready;}};
  programs.push(p);
  assert.deepEqual(listen(()=>{check();check();}),[]);assert.deepEqual(gl.asked,[]);
  p.ready=true;
  assert.equal(listen(()=>{check();check();}).length,1);
  gl.asked.length=0;check();assert.deepEqual(gl.asked,[]);
});
