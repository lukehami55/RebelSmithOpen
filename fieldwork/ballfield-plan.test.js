import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fitBallfield} from './ballfield-plan.js';
import {inferRecreationSurfaces} from './surface-evidence.js';
import {buildBallfieldDetails} from './ballfield-kit.js';
import {makeMaterials} from './materials.js';

const field={sport:'baseball',id:'test-field',box:[-4,-4,92,92],holes:[],
  outer:[[-4,0],[0,-4],[90,-4],[92,10],[81,38],[60,60],[39,81],[11,92],[-4,90]]};
const bounds=[-25,-25,110,110];
const clay=[187,140,104], grass=[103,142,84];
const crop=(x,z)=>Math.hypot(x-11,z-11)<28 && !(x>4 && x<23 && z>4 && z<23) ? clay:grass;

test('the aerial worker fits a diamond from a chamfered map outline and resolved infield',()=>{
  const [patch]=inferRecreationSurfaces({courts:[field]},bounds,crop);
  const {layout}=patch;
  assert.ok(layout);
  assert.equal(layout.provenance,'representative-map-and-naip-fit');
  assert.ok(layout.home.every(edge=>Math.abs(edge)<9));
  assert.ok(layout.lengths.every(length=>length>layout.spacing));
  assert.ok(Math.abs(layout.axis[0]*layout.other[0]+layout.axis[1]*layout.other[1])<1e-10);
  const reversed=fitBallfield({...field,outer:field.outer.toReversed()},patch.polygons,bounds);
  assert.ok(reversed);
  assert.ok(Math.hypot(layout.home[0]-reversed.home[0],layout.home[1]-reversed.home[1])<=2.2);

  const terrain={bounds,side:2,heights:[12,13,14,15]};
  const materials=makeMaterials();
  const {objects,layouts,backstops}=buildBallfieldDetails(terrain,materials,[patch]);
  assert.equal(layouts,1);
  assert.equal(backstops,1);
  assert.equal(objects.length,4);
  assert.ok(objects.every(mesh=>mesh.geometry.attributes.position.array.every(Number.isFinite)));
  const [a,b]=patch.layout.backstop;
  const box=[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])];
  assert.equal(buildBallfieldDetails(terrain,materials,[patch],[{kind:'fence',box}]).backstops,0);
});

test('an isolated or chunk-cut soil patch cannot place a representative diamond',()=>{
  const isolated={outer:[[38,25],[52,25],[52,44],[38,44]],holes:[]};
  assert.equal(fitBallfield(field,[isolated],bounds),null);
  const [patch]=inferRecreationSurfaces({courts:[field]},bounds,crop);
  assert.equal(fitBallfield(field,patch.polygons,[0,0,100,100]),null);
  assert.deepEqual(buildBallfieldDetails({bounds,side:2,heights:[0,0,0,0]},makeMaterials(),[{layout:null}]),
    {objects:[],layouts:0,backstops:0});
});
