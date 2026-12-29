import test from 'node:test';
import assert from 'node:assert/strict';
import {BRICK,farWalks,POURED} from './foot-far.js';

const walk=(id,points,o={})=>({id,cls:'footway',points,box:[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))],...o});
test('a campus keeps its walks from afar, brick where they are brick; a street\'s walks and trails are not drawn',()=>{
  const v={zones:[{id:'c',subtype:'education',kind:'college',box:[0,0,200,200],outer:[[0,0],[200,0],[200,200],[0,200]],holes:[]}],land:[],paved:[{kind:'plaza',outer:[[50,50],[70,50],[70,70],[50,70]],box:[50,50,70,70],surface:'bricks'}],
    paths:[walk('a',[[10,10],[100,10],[190,10]]),walk('b',[[10,30],[100,30],[190,30]],{surface:'bricks'}),walk('c',[[10,40],[100,40],[190,40]],{sidewalk:true}),walk('d',[[10,60],[100,60],[190,60]],{surface:'gravel'}),walk('e',[[300,10],[400,10],[500,10]])]};
  const out=farWalks(v,[0,0,1024,1024]);
  assert.deepEqual(out.map(o=>o.tone),[POURED,BRICK,BRICK]);
  assert.ok(out[2].ring && out[0].points.length>=11);
  assert.equal(farWalks({...v,zones:[]},[0,0,1024,1024]).length,1);
});
