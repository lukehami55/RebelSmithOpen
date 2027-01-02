import test from 'node:test';
import assert from 'node:assert/strict';
import {ShaderLib} from 'three';
import {planBuildings} from './plan.js';
import {bodyLevels,podiumHeight} from './highrise.js';
import {standIns} from './stand-in.js';
import {FACE,faceOf,unplanned,wallBytes} from './far-face.js';
import {blocks} from '../horizon.js';
import {Horizon} from '../../world/horizon.js';
import {regionAt} from '../../core/region.js';

const NONE=['paths','rails','water','streams','woods','land','zones','parking','pitches','pools','playgrounds','farmland','wetland','sand','golf','crossings','stops','signals','treeRows','landmarks','trees','places'],flat=()=>200,at={centerLat:41,centerLon:-88},region=regionAt(41.75,-88.3);
const rect=(id,x,z,w,d,kind,height)=>({id,outer:[[x,z],[x+w,z],[x+w,z+d],[x,z+d]],holes:[],box:[x,z,x+w,z+d],area:w*d,part:false,height,minHeight:0,levels:0,kind});
// A downtown of every use and height, from the map alone.
const KINDS=['office','commercial','apartments','hotel','hospital','','residential','university'],town=()=>Array.from({length:48},(_,i)=>rect('tower '+i,20+i%8*58,20+Math.floor(i/8)*74,26+i%5*5,22+i%4*6,KINDS[(i+Math.floor(i/8))%8],16+i*3.1));
const patch=buildings=>({origin:{},region,vectors:{...Object.fromEntries(NONE.map(k=>[k,[]])),buildings,nearBuildings:buildings,roads:[]},imagery:null,housing:null,evidence:null});
const walls=part=>{const out=[];for (let i=0;i<part.position.length/3;i+=6) {const P=part.position,y=[0,1,2].map(k=>P[(i+k)*3+1]);if (y[0]===y[1] && y[1]===y[2]) continue;out.push({bytes:[0,1,2,5].map(k=>[...part.bays?.subarray((i+k)*4,(i+k)*4+4) ?? [0,0,0,0]]),wide:Math.hypot(P[(i+5)*3]-P[i*3],P[(i+5)*3+2]-P[i*3+2]),high:y[1]-y[0]});}return out;};

test('no wall of a tall building is a bare slab from afar, planned or not',()=>{
  const list=town(),looks=standIns(patch(list),[0,0,1024,1024],flat);
  for (const known of [looks,null]) for (const b of list) {
    const [part]=blocks([b],flat,at,[],known,0,region),W=walls(part);
    assert.equal(W.length,4);
    for (const {bytes:[foot,top,far,low],wide} of W) {
      assert.ok(foot[0]>=1 && foot[0]<=6,`${b.id} ${b.kind} ${b.height}`);
      assert.ok(foot[1]===0 && top[1]===0 && far[1]===low[1] && far[1]>=1 && Math.abs(wide/far[1]-3.4)<5.2,'whole bays from side to side');
      assert.ok(top[2]===0 && far[2]===0 && foot[2]===low[2] && foot[2]/2>=foot[3],'rows hang from the roof');
    }
  }
});
test('its rows and bays are those of the finished walls',()=>{
  const list=town(),looks=standIns(patch(list),[0,0,1024,1024],flat),plans=planBuildings({...patch(town()),bounds:[0,0,512,512],padded:[-64,-64,576,576],height:flat,rawHeight:flat,lidar:null,decisions:{}}).buildings;
  let seen=0;
  for (const p of plans) {
    const look=looks.get(p.id),s=p.finish;
    assert.deepEqual(look.face,faceOf(p),p.id);
    if (!s?.floorH || p.parts) continue;
    const high=p.massing.height,podium=podiumHeight(high,true,s.form,0),near=bodyLevels(p,high-1-podium,podium,s.floorH,true),[,,[,n,,rows]]=wallBytes(look.face,30,high+2,high);
    assert.ok(Math.abs(rows-near)<=Math.max(1,near*.25),`${p.id}: ${rows} rows from afar, ${near} near`);assert.equal(n,Math.round(30/s.bay));seen++;
  }
  assert.ok(seen>25,`${seen}`);
});
test('what is made in haste is opened as the plan will have it, mostly',()=>{
  const list=town(),looks=standIns(patch(list),[0,0,1024,1024],flat);let same=0;
  for (const b of list) if (unplanned(b,region).face.style===looks.get(b.id).face?.style) same++;
  assert.ok(same>=list.length*.6,`${same} of ${list.length}`);
});
test('houses, sheds, churches and what is low stay as they were',()=>{
  assert.equal(unplanned(rect('a',0,0,40,40,'warehouse',30)),null);assert.equal(unplanned(rect('a',0,0,12,40,'silo',40)),null);assert.equal(unplanned(rect('a',0,0,40,40,'',9)),null);
  assert.equal(wallBytes({style:FACE.punched,bay:3,floorH:3},20,7,5),null);
  for (const b of [rect('h',0,0,12,10,'house',7),rect('w',0,0,60,40,'warehouse',18)]) assert.equal(blocks([b],flat,at,[],null,0,region)[0].bays,undefined);
  const b=rect('t',0,0,40,40,'office',60),p=blocks([b],flat,at,[],null,0,region)[0];
  assert.equal(p.position.length,90,'not a triangle more');assert.equal(p.bays.length,120);
  // One way of telling it or the other, never both and never neither: face where a game looks from on high, bays everywhere else.
  for (const facades of [0,1,2]) {const q=blocks([b],flat,at,[],null,facades,region)[0];assert.equal(Boolean(q.face),facades>0);assert.equal(Boolean(q.bays),facades===0);}
});
test('the page opens them by day too, and a picture from on high keeps its own way',()=>{
  for (const facades of [false,true]) {
    const h=Object.assign(Object.create(Horizon.prototype),{uniforms:{},facades}),m=h.plain(0,'color'),p={...ShaderLib.lambert,uniforms:{}};m.onBeforeCompile(p);
    assert.equal(p.vertexShader.includes('attribute vec4 aBays'),!facades);assert.equal(p.fragmentShader.includes('if (vBays.x>.5)'),!facades);
    if (!facades) assert.ok(p.fragmentShader.indexOf('bayPx=fwidth')<p.fragmentShader.indexOf('discard'),'asked before any pixel is thrown away');
    m.dispose();
  }
});
