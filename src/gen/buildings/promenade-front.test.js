import test from 'node:test';
import assert from 'node:assert/strict';
import {ringEdges} from './flat.js';
import {promenadeFront} from './promenade-front.js';

const e=ringEdges([[0,0],[24,0],[24,8],[0,8]])[0];
const path={name:'Beach Promenade',points:[[0,-4],[24,-4]]};
const front=(paths,surfaceAt=()=> 'path')=>promenadeFront({vectors:{paths},surfaceAt},e);

test('a named promenade supports a second entrance across multiple mapped ways',()=>{
  assert.equal(front([{...path,points:[[13,-3],[0,-5]]},{...path,points:[[13,-3],[24,-4]]}]),true);
  assert.equal(front([path],(x,z)=>z< -1.8?'road':'path'),false);
  assert.equal(front([path],x=>x<14?'building':'path'),false);
});

test('reject a street sidewalk, grade separation, the hidden side and a short or perpendicular contact',()=>{
  for (const patch of [{name:'Terrace'},{bridge:true},{sidewalk:true},{points:[[0,2],[24,2]]},
    {points:[[0,-15],[24,-15]]},{points:[[0,-2],[7,-2]]},{points:[[5,-2],[7,-9]]}])
    assert.equal(front([{...path,...patch}]),false);
});
