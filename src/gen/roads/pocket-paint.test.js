import test from 'node:test';
import assert from 'node:assert/strict';
import {paintLines} from './sections.js';
import {pocketOf} from './markings.js';
import {buildNetwork} from './network.js';
import {laneOffsets} from './offsets.js';
import {plannedSection} from '../streets2/section.js';

test('a shared turn lane is a left-turn pocket at signals only, and never most of its block', () => {
  const edge={centre:3.6,oneway:0,length:200},arm={control:'signal',trim:10,end:'b'};
  assert.equal(pocketOf(edge,arm),58);
  assert.equal(pocketOf({...edge,length:80},arm),38);
  assert.equal(pocketOf({...edge,length:20},arm),0);
  assert.equal(pocketOf({...edge,length:50},arm,{control:'none'}),50);
  assert.equal(pocketOf({...edge,length:50},arm,{control:'stop'}),0);
  assert.equal(pocketOf(edge,{...arm,control:'stop'}),0);
  assert.equal(pocketOf({...edge,centre:0},arm),0);
  assert.equal(pocketOf(edge,undefined),0);
});

test('in a pocket the turn lane has solid white beside the lanes it serves and solid yellow against the others; between pockets it is shared', () => {
  const lane=dir=>({kind:'lane',dir,width:3.4}),plan=[lane(-1),{kind:'centre',dir:0,width:3.6},lane(1)];
  const edge=buildNetwork([{id:'r',cls:'secondary',name:'Main',oneway:0,points:[[0,0],[200,0]],joints:[],facts:{lanes:3,both:1},box:[0,0,200,0]}],null,[],null,null,(r,s)=>plannedSection(r,{...s,curbed:true},plan)).edges[0];
  assert.ok(edge.centre>3);
  // Traffic drives beside it, never in it.
  const {forward,backward,width}=laneOffsets(edge);
  for (const o of [...forward,...backward]) assert.ok(o-width/2>edge.centre/2-.2,`lane ${o} of ${width} beside ${edge.centre}`);
  // Paint along x: which colour lies how far along beside each edge of the middle lane.
  const laid=pocket=>{
    const at=[],paint={index:[],pocket,inside:()=>true,vertex(x,z,c) {at.push([x,z,c[2]<.3?'yellow':'white']);return at.length-1;}};
    paintLines(paint,edge,0,edge.length);
    const has=(x,side)=>{
      const seen=new Set();
      for (let i=0;i<paint.index.length;i+=3) {
        const t=paint.index.slice(i,i+3).map(k=>at[k]),xs=t.map(p=>p[0]),z=(t[0][1]+t[1][1]+t[2][1])/3;
        if (Math.min(...xs)<=x && Math.max(...xs)>=x && Math.sign(z)===side && Math.abs(z)<2.6) seen.add(t[0][2]);
      }
      return [...seen].join();
    };
    return has;
  };
  const all=(has,x0,x1,side)=>new Set(Array.from({length:40},(_,i)=>has(x0+(x1-x0)*i/39,side)));
  const has=laid([0,150]);
  // Traffic towards +x drives on the +z side here and turns left at the signal at 200 m.
  assert.deepEqual([...all(has,155,195,1)],['white']);
  assert.deepEqual([...all(has,155,195,-1)],['yellow']);
  for (const side of [1,-1]) assert.deepEqual([...all(has,20,140,side)],['yellow']);
  const plain=laid(null);
  for (const side of [1,-1]) assert.deepEqual([...all(plain,20,195,side)],['yellow']);
});
