import test from 'node:test';
import assert from 'node:assert/strict';
import {inside} from '../../data/geography.js';
import {polygonRegion,intersect,areaOf} from '../ground/clip.js';
import {accessApron} from './access.js';
import {accessBay} from './access-bays.js';

// The road axis has been shifted half a metre relative to the map node.
// One side has an obstruction in the bay, the other a break in its line.
function entrance(angle=0,reverse=false) {
  const c=Math.cos(angle),s=Math.sin(angle);
  const at=(u,d)=>[u*c-d*s,u*s+d*c];
  const road=(a,b)=>({cls:'primary',rank:7,curbed:true,lanes:[3,0],half:5.625,laneWidth:3.2,
    travelShift:-.6,oneway:true,length:b-a,points:[at(a,.5),at(b,.5)]});
  const main=road(-80,0),next=road(0,80);
  const node={x:0,z:0,medianAccess:[],edges:[{edge:main,out:false},{edge:next,out:true}]};
  const [x,z]=at(0,30);
  const lot={x,z,edges:[-1,1].map(sign=>({out:true,edge:{service:'parking_aisle',half:3.25,
    length:30,points:[at(0,30),at(sign*30,30)]}}))};
  const drive={a:node,b:lot,service:'driveway',half:2,length:30,points:[at(0,0),at(0,30)]};
  if (reverse) {drive.a=lot;drive.b=node;drive.points.reverse();}
  const photo={
    ndvi(x,z) {
      const d=z*c-x*s,u=Math.abs(x*c+z*s);
      return d>12 && d<26 && u>7.75 && u<15.75?.28:-.04;
    },
    color(x,z) {
      const d=z*c-x*s,u=x*c+z*s;
      const walk=d>8 && d<10 && Math.abs(u)>12;
      const splitter=u>2.6 && u<5.2 && d>5 && d<10;
      const stripe=Math.abs(d-4.825)<.14 && (u<15.5 || u>43.5);
      const car=u<-26 && u>-36 && d>5 && d<7;
      return Array(3).fill(car?235:walk || splitter || stripe?182:97);
    }
  };
  return {main,next,drive,photo,at};
}

test('a planted aisle spine needs a persistent strip, a clear cross aisle and two flanking routes',()=>{
  for (const angle of [0,1.2,-2.4]) {
    const {drive,photo,at}=entrance(angle),lot=drive.b;
    const aisle=(u,reverse=false)=>{
      const points=[at(u,30),at(u,85)];
      return {out:!reverse,edge:{service:'parking_aisle',half:3.3,length:55,points:reverse?points.reverse():points}};
    };
    const arm=lot.edges[0].edge;
    arm.length=13;arm.points[1]=at(-13,30);arm.b={edges:[aisle(-13,true)]};
    lot.edges.push(aisle(0));
    const beds=()=>accessApron(drive,photo).islands.filter(i=>i.planting);
    assert.equal(beds().length,2);
    const original=photo.ndvi;
    let from=34;
    photo.ndvi=(x,z)=>{
      const d=z*Math.cos(angle)-x*Math.sin(angle),u=x*Math.cos(angle)+z*Math.sin(angle);
      return d>from && d<60 && Math.abs(u+6.5)<2?.25:original(x,z);
    };
    const spine=beds()[2];
    assert.ok(inside(...at(-6.5,37),spine.outer));
    assert.ok(!inside(...at(-6.5,34),spine.outer));
    assert.ok(!inside(...at(-6.5,61),spine.outer));
    from=29;
    assert.equal(beds().length,2);
    from=34;arm.b.edges=[];
    assert.equal(beds().length,2);
  }
});

test('two attached walks, a clear lane around the raised exit and two planted aisle ends',()=>{
  for (const [angle,reverse] of [[0,false],[1.3,true],[-2.5,false]]) {
    const {drive,photo,at}=entrance(angle,reverse),entry=accessApron(drive,photo);
    assert.deepEqual(entry.bays.map(b=>b.width),[3.25,3.25]);
    assert.deepEqual(entry.bays[1].merge.gap,{stop:15.5,resume:44});
    assert.deepEqual(entry.arrows.map(a=>a[3]),['s','l','r','r']);
    assert.equal(entry.splitter.length,0);
    assert.deepEqual(entry.islands.map(i=>i.fill),['semi','semi','concrete']);
    const street=polygonRegion([entry,...entry.bays]);
    assert.equal(intersect(street,polygonRegion(entry.walks)).length,0);
    assert.ok(areaOf(intersect(street,polygonRegion(entry.islands.slice(0,2))))<.01);
    for (const sign of [-1,1]) {
      const bay=entry.bays[sign<0?0:1];
      for (let d=15;d<50;d++) {
        assert.ok(inside(...at(sign*d,7.95),bay.outer));
        assert.ok(inside(...at(sign*d,9),bay.walk.outer));
      }
      assert.ok(entry.islands.some(i=>inside(...at(sign*11,23),i.outer)));
    }
    const centre=at(8+5.44,4.825+3.25+5.44);
    for (const [x,z] of entry.islands[2].outer) {
      assert.ok(Math.hypot(x-centre[0],z-centre[1])>=5.44+3.25);
    }
  }
});

test('a pale sidewalk cannot turn a planted or tan shoulder into a lane',()=>{
  const {main,photo}=entrance(),bay=im=>accessBay(main,-1,13,im);
  assert.ok(!bay({...photo,ndvi:(x,z)=>z>6 && z<8?.25:-.05}));
  assert.ok(!bay({...photo,color:(x,z)=>z>6 && z<8?[119,97,79]:photo.color(x,z)}));
  assert.ok(!bay({...photo,color:()=>[99,99,99]}));
  assert.ok(!bay({...photo,ndvi:()=>null}));
  main.turns={forward:[[],[],['right']]};
  assert.ok(!bay(photo));
});

test('retain a continuous stripe and decline an unpaired planting',()=>{
  const {drive,photo}=entrance(),orig=photo.color;
  photo.color=(x,z)=>Math.abs(z-4.825)<.14?[182,182,182]:orig(x,z);
  drive.b.edges.pop();
  const entry=accessApron(drive,photo);
  assert.equal(entry.bays.length,2);
  assert.ok(!entry.bays[1].merge);
  assert.deepEqual(entry.islands.map(i=>i.fill),['concrete']);
});

test('read each bay separately and leave the splitter flush without exit clearance',()=>{
  const {drive,photo}=entrance(),orig=photo.color;
  photo.color=(x,z)=>x>12?[103,103,103]:orig(x,z);
  const entry=accessApron(drive,photo);
  assert.equal(entry.bays.length,1);
  assert.ok(entry.bays[0].arrow);
  assert.equal(entry.walks.length,2);
  assert.ok(entry.splitter.length>2);
  assert.ok(entry.islands.every(i=>i.fill==='semi'));
  const {walk}=entry.bays[0],end=walk.outer[walk.outer.length/2-1];
  assert.ok(Math.abs(end[1]-(.5+5.625))<.001,'taper meets the original kerb');
});
