import test from 'node:test';
import assert from 'node:assert/strict';
import {extent} from '../../data/geography.js';
import {planWalks} from './walks.js';
import {areaOf,intersect,rectRegion,union} from '../ground/clip.js';
import {curbPacket,gutterRegion} from '../ground/curbs.js';
import {rampsOf,rampOpenings} from '../roads/ramps.js';
import {buildMarkings} from '../roads/markings.js';
import {planLandings} from './landings.js';
import {signedDistance} from '../ground/distance.js';
import {createField} from '../ground/field.js';

const walk=(id,points,props={})=>({id,points,box:extent(points),cls:'footway',...props});
const plan=(paths,color,extra={})=>planWalks({vectors:{paths,...extra},padded:[-60,-60,60,60],
  imagery:color && {color,ndvi:()=>0}},{edges:[]}).lines;

test('a corner ends at its crossing connector unless a stop, receiving building or visible walk continues it',()=>{
  for (const reverse of [true,false]) {
    const points=[[-35,0],[0,0],[0,9]];
    const through=walk('side',reverse?points.toReversed():points,{sidewalk:true});
    const connector=walk('link',[[0,0],[3,0]],{sidewalk:true});
    const crossing=walk('cross',[[3,0],[16,0]],{crosswalk:true});
    const end=(color,extras)=>plan([through,connector,crossing],color,extras)[0].points.at(reverse?0:-1);
    const bare=()=>[148,129,91];
    assert.deepEqual(end(bare),[0,0]);
    const branch=walk('branch',[[0,5],[15,5]]);
    assert.deepEqual(plan([through,connector,crossing,branch],bare)[0].points.at(reverse?0:-1),[0,9]);
    assert.deepEqual(end(bare,{busStops:[{point:[0,9]}]}),[0,9]);
    assert.deepEqual(end(bare,{nearBuildings:[{box:[1,8,12,16]}]}),[0,9]);
    assert.deepEqual(end(()=>[170,172,170]),[0,9]);
    assert.deepEqual(end(null),[0,9]);
  }
});

test('continuous bare soil vetoes an unsigned shortcut only with an intact alternative',()=>{
  const link=walk('shortcut',[[0,0],[25,25]]);
  const north=walk('north',[[0,0],[25,0]],{sidewalk:true});
  const east=walk('east',[[25,0],[25,25]],{sidewalk:true});
  const bare=()=>[148,133,111];
  assert.deepEqual(plan([link,north,east],bare).map(l=>l.path.id),['north','east']);
  assert.equal(plan([link,north],bare).length,2);
  assert.equal(plan([link,north,east,walk('branch',[[12,12],[0,20]])],bare).length,4);
  assert.equal(plan([{...link,surface:'asphalt'},north,east],bare).length,3);
  assert.equal(plan([link,north,east],()=>null).length,3);
});

test('short cut-throughs use the measured band between grass shoulders, leaving mapped widths and trunks alone',()=>{
  const branch=walk('short',[[0,0],[24,0]],{cls:'cycleway'});
  const sides=[0,24].map(x=>walk(String(x),[[x,-35],[x,35]],{cls:'cycleway'}));
  const band=(x,z)=>Math.abs(z)<1?[178,179,183]:[90,156,90];
  assert.deepEqual(plan([branch,...sides],band).map(l=>l.half),[.9,1.4,1.4]);
  assert.equal(plan([branch,...sides],()=>[175,175,176])[0].half,1.4);
  assert.equal(plan([{...branch,width:3},...sides],band)[0].half,1.5);
  assert.equal(plan([branch,sides[0]],band)[0].half,1.4);
});

test('a trail crossing a private throat keeps through priority without moving onto the service street',()=>{
  const edge={cls:'service',service:'driveway',privateRun:true,length:80,points:[[0,0],[80,0]],box:[0,0,80,0]};
  const line=x=>{
    const path=walk('trail',[[x,-20],[x,20]],{cls:'cycleway'});
    return planWalks({vectors:{paths:[path]},padded:[-50,-50,100,50]},{edges:[edge]}).lines[0];
  };
  assert.ok(line(9).beside);
  assert.ok(line(9).points.every(([x])=>x===9));
  assert.deepEqual([line(9).points[0],line(9).points.at(-1)],[[9,-20],[9,20]]);
  assert.equal(line(40).beside,false);
  edge.privateRun=false;
  assert.equal(line(9).beside,false);
});

test('both approaches to an island keep a clear walking strip across the four kerb faces',()=>{
  const pavement=union(rectRegion([-20,-10,20,-1]),rectRegion([-20,1,20,10]));
  const lines=[-1,1].map(side=>({x:0,z:5.5*side,dx:1,dz:0,left:4.5,right:4.5}));
  const {landings,walks}=planLandings(lines,pavement,[],[]);
  assert.equal(landings.length,4);
  const bounds=[-20,-20,20,20],open=union(...rampOpenings(landings.map(l=>({...l,dx:-l.ux,dz:-l.uz})),bounds));
  const field=createField({bounds,step:1,side:41,heights:new Float32Array(41*41)},{
    curb:signedDistance(pavement,bounds,3,()=>-1),open:signedDistance(open,bounds,3,()=>3)});
  const through=union(...walks);
  for (const dir of [-1,1]) for (const x of [-.9,0,.9]) {
    for (const z of [-10,-1,1,10]) assert.ok(field.curbStep(x,z+dir*.06)<.003);
    for (const z of [-.8,0,.8]) assert.ok(areaOf(intersect(through,rectRegion([x-.05,z-.05,x+.05,z+.05])))>.009);
  }
});

test('a skew crosswalk has opposing ramps along the walking axis and a flush clear throat in both directions',()=>{
  const edge={points:[[0,0],[30,0]],length:30,half:5,curbed:true};
  const arm={out:true,crosswalk:true,edge,line:{s:12,k:.5}};
  const ramps=rampsOf(new Map([[0,{arms:[arm]}]]));
  const open=union(...rampOpenings(ramps,[-30,-30,30,30]));
  for (const [i,r] of ramps.entries()) {
    const b=ramps[1-i];
    assert.ok(Math.abs((b.x-r.x)*r.dz-(b.z-r.z)*r.dx)<1e-6);
    assert.ok((b.x-r.x)*r.dx+(b.z-r.z)*r.dz>10);
    for (const d of [-1,0,1]) {
      const x=r.x+d;
      assert.ok(areaOf(intersect(open,rectRegion([x-.1,r.z-.1,x+.1,r.z+.1])))>.039);
    }
  }
});

test('the gutter carries across drives, ends at ramps and shoulders, and the face changes with its setting',()=>{
  const street=rectRegion([-20,-5,20,0]),road=rectRegion([20,-5,30,0]);
  const g=gutterRegion({street,pavement:union(street,road),road},[{x:0,z:0}]);
  const has=x=>areaOf(intersect(g,rectRegion([x-.05,-.4,x+.05,-.1])))>.02;
  assert.ok(has(-7) && !has(0) && has(12) && !has(19.8));
  const field={base:()=>0,kerbStep:()=>.15,curbStep:x=>Math.abs(x)<2?0:.15};
  const profile=kind=>curbPacket(street,[-10,-1,10,1],field,'curb',()=>false,()=>kind).position;
  const walk=profile('sidewalk'),grass=profile('ground'),lot=profile('parking');
  assert.notDeepEqual(grass,walk);assert.notDeepEqual(lot,grass);
  for (const p of [walk,grass,lot]) for (let i=0;i<p.length;i+=3) {
    if (Math.abs(p[i])<1.5) assert.ok(p[i+1]<=.00301);
  }
});

test('an unmarked service throat with blank asphalt does not acquire stray zebra bars',()=>{
  const path=walk('walk',[[0,-6],[0,6]],{crosswalk:true});
  const edge={cls:'service',points:[[-10,0],[10,0]],box:[-10,0,10,0],length:20};
  const draw=tags=>buildMarkings({edges:[edge]},new Map(),{paths:[{...path,streetTags:tags}]},
    [-20,-20,20,20],{base:()=>0,normal:()=>{}},()=>'parking',null,{color:()=>[130,130,130]});
  assert.equal(draw({}).index.length,0);
  assert.ok(draw({'crossing:markings':'zebra'}).index.length>0);
  const bareNode=buildMarkings({edges:[edge]},new Map(),{paths:[{...path,streetTags:{crossing:'unmarked'}}],
    crossings:[{point:[0,0],tags:{highway:'crossing'}}]},[-20,-20,20,20],{base:()=>0,normal:()=>{}},()=>'parking');
  assert.equal(bareNode.index.length,0);
});
