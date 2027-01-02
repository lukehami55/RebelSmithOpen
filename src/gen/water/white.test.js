import test from 'node:test';
import assert from 'node:assert/strict';
import {ElevationBlocks} from '../../data/elevation-blocks.js';
import {brokenWater,churnOf,onwardOf,whiteSeen} from './white.js';

// A river 80 m wide running east along z 128, 2 m lower at the far end of every 200 m unless it is level.
const RIVER=[60,74,70];
const scene=({paint=()=>RIVER,slope=.01,vectors={},ground=null,w=0}={})=>{
  const level=x=>50-slope*x;
  return {tile:{bounds:[w,0,w+256,256],vectors,evidence:{coarseColor(x,z,out){const c=paint(x,z);if (!c) return false;out[0]=c[0];out[1]=c[1];out[2]=c[2];return true;}},onward:ground ?? ((x,z)=>Math.abs(z-128)<40?level(x):58)},
    plan:{distance:(x,z)=>Math.abs(z-128)-40,level}};
};
const at=(s,x,z)=>brokenWater(s.tile,s.plan)(x,z,s.plan.distance(x,z),[0,0]);
const foam=(x,z)=>(Math.floor(x/8)+Math.floor(z/8))%2 && Math.abs(x-128)<30 && Math.abs(z-128)<20?[190,200,200]:RIVER;
const most=(s,x0=100,x1=156)=>{let m=0;for (let x=x0;x<=x1;x+=2) for (let z=112;z<=144;z+=2) m=Math.max(m,at(s,x,z)[0]);return m;};

test('a river is white where the photograph has broken water and the ground falls away, and nowhere else',()=>{
  const s=scene({paint:foam});
  assert.ok(most(s)>.7,`white ${most(s)}`);
  assert.equal(most(s,20,60),0);
});

test('glare on a level river is no rapid, not even with a road cut lower than it behind the bank',()=>{
  assert.equal(most(scene({paint:foam,slope:0})),0);
  assert.equal(most(scene({paint:foam,slope:0,ground:(x,z)=>Math.abs(z-128)<40?50:z>220?40:58})),0);
});

test('a smooth bar of gravel and a bridge are as pale as foam and are not white water',()=>{
  const bar=(x,z)=>Math.abs(x-128)<30 && z<126?[220,214,205]:RIVER;
  assert.ok(most(scene({paint:bar}))<.1,`${most(scene({paint:bar}))}`);
  const deck=(x,z)=>Math.abs(x-128)<7?[200,200,198]:RIVER,bridge={points:[[128,60],[128,200]]};
  assert.ok(most(scene({paint:deck}))>.3);
  assert.equal(most(scene({paint:deck,vectors:{bridges:[bridge]}})),0);
});

test('two tiles see the same white along the edge they share',()=>{
  const paint=(x,z)=>foam(x-128,z),a=scene({paint}),b=scene({paint,w:256});
  for (let z=100;z<=156;z+=3) assert.deepEqual(at(a,256,z),at(b,256,z));
});

test('a river falls white by its slope where there is no photograph, and by the photograph where it tells',()=>{
  assert.ok(churnOf(.07,-20,0,0)>.9);
  assert.ok(churnOf(.07,-20,0,1)<.2);
  assert.equal(churnOf(0,-20,0,1),0);
  assert.ok(churnOf(0,-20,1,1)>.8);
});

test('a fall is full where its water is white, bare where there is dark rock beside white, and untold in shade',()=>{
  const face=paint=>{const s=scene({paint});return (x,z)=>whiteSeen(s.tile,s.plan)(x,z,[0,0]);};
  const white=face((x,z)=>z<130?[215,220,222]:[95,92,88]);
  assert.ok(white(128,112)[0]>.9 && white(128,112)[1]>.9);
  assert.ok(white(128,150)[0]<.1 && white(128,150)[1]>.9);
  assert.equal(face(()=>[70,74,72])(128,128)[1],0);
  assert.equal(face(()=>null)(128,128)[1],0);
});

test('ground is read for the way down where a river is drawn, not for a lake or a river elsewhere',()=>{
  const sheet=(kind,x)=>({kind,outer:[[x,80],[x+900,80],[x+900,160],[x,160]],box:[x,80,x+900,160]}),b=[0,0,256,256];
  assert.equal(onwardOf({water:[sheet('river',-400)]},b).length,1);
  assert.equal(onwardOf({water:[sheet('river',600)]},b).length,0);
  assert.equal(onwardOf({water:[sheet('lake',-400)]},b).length,0);
  assert.equal(onwardOf({water:[sheet('water',-400)],streams:[{kind:'river',points:[[-400,120],[500,120]]}]},b).length,1);
  assert.ok(onwardOf({water:[sheet('river',-400)]},b)[0][0]===-208);
});

test('of a stream a few metres wide the photograph tells nothing, its texels hold the banks',()=>{
  const s=scene({paint:(x,z)=>x<124?[215,214,210]:[80,82,76]});
  s.plan.distance=(x,z)=>Math.abs(z-128)-4;
  assert.ok(whiteSeen(s.tile,s.plan)(130,128,[0,0])[1]<.1);
});

test('smooth green water beside white tells nothing; grey rock beside it is bare',()=>{
  const face=c=>{const s=scene({paint:(x,z)=>z<126?[215,220,222]:c});return whiteSeen(s.tile,s.plan)(128,150,[0,0]);};
  assert.ok(face([62,110,100])[1]<.1);
  assert.ok(face([95,92,88])[1]>.9);
});

test('a tile in the middle of a river reads the way down even where its own middle is an island',()=>{
  const river={kind:'river',outer:[[-900,-300],[900,-300],[900,900],[-900,900]],holes:[[[90,90],[170,90],[170,170],[90,170]]],box:[-900,-300,900,900]};
  assert.equal(onwardOf({water:[river]},[0,0,256,256]).length,1);
});

test('looking down a river asks for no height sheet that the tile does not read anyway',()=>{
  const sheets=ElevationBlocks.prototype.sheetsUnder;
  for (let c=0;c<4;c++) for (let r=0;r<4;r++) {
    const b=[c*256,r*256,c*256+256,r*256+256],river={kind:'river',points:[[b[0]-9,b[1]+99],[b[2]+9,b[1]+99]]};
    assert.deepEqual(sheets(onwardOf({streams:[river]},b)[0]),sheets(b.map((v,i)=>i<2?v-64:v+64)));
  }
});
