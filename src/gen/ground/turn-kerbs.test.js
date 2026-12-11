import test from 'node:test';
import assert from 'node:assert/strict';
import {turnKerbs} from './regions.js';
import {areaOf,intersect,rectRegion} from './clip.js';

test('a divided signal carries kerbs around a slip on both tiles, bounded at the approaches',()=>{
  const a={edges:[]},b={edges:[]},corner={key:'signal'};
  const slip={a,b,half:3,turnFit:{},link:true,points:[[0,0],[15,15]],box:[0,0,15,15]};
  const arm=(a,b,points)=>({a,b,points,divided:true,half:5,lanes:[2,0]});
  const away=arm(b,{},[[15,15],[15,150]]);
  a.edges.push({edge:slip,out:true},{edge:arm(a,corner,[[0,0],[15,0]]),out:true});
  b.edges.push({edge:slip,out:false},{edge:arm(corner,b,[[15,0],[15,15]]),out:false},{edge:away,out:true});
  const control={control:'signal'},controls=new Map([[corner.key,{arms:[control]}]]);
  const read=()=>turnKerbs([slip],controls,[-20,-20,40,175]);
  const region=read();
  assert.ok(areaOf(intersect(region,rectRegion([2,7,7,10])))>5);
  assert.ok(areaOf(intersect(region,rectRegion([19,70,20,90])))>19);
  assert.equal(areaOf(intersect(region,rectRegion([19,110,20,135]))),0);
  assert.deepEqual(region,turnKerbs([slip],controls,[-20,-280,40,-2]));
  a.edges[1].edge.divided=false;
  assert.equal(read().length,0);
  a.edges[1].edge.divided=true;
  control.control='none';
  assert.equal(read().length,0);
});
