import test from 'node:test';
import assert from 'node:assert/strict';
import {centreOdds} from './centre-read.js';
import {centreAsked,centreShown} from './centre-lane.js';
import {buildNetwork} from './network.js';
import {BLOCK,BLOCK_PAD,PREFERRED,imagerySampler} from '../../data/imagery.js';

// A street along x as an aerial photograph has it: grass, asphalt darkened where tyres run, paint blurred over the photograph's half metre.
// off: how far the mapped line lies beside the street's middle.
const noise=(x,z)=>((Math.sin(Math.round(x*2)*12.9898+Math.round(z*2)*78.233)*43758.5453)%1)*5;
function photo({half,yellow,tyres,off=0}) {
  const grass=z=>Math.abs(z-off)>half;
  return {
    ndvi:(x,z)=>grass(z)?.4:-.05,
    color(x,z,c=[]) {
      const o=z-off,n=noise(x,z);
      if (grass(z)) {c[0]=90+n;c[1]=110+n;c[2]=80+n;return c;}
      let v=132+n,y=0;
      for (const t of tyres) if (Math.abs(Math.abs(o)-t)<1.5) v-=9;
      for (const p of yellow) y=Math.max(y,1-Math.abs(o-p)/.6);
      c[0]=v+14*Math.max(0,y);c[1]=v+9*Math.max(0,y);c[2]=v-4*Math.max(0,y);
      return c;
    },
  };
}
const line=[[0,0],[200,0]],street={lanes:1,cls:'secondary',aadt:12000};
const three={half:6.2,yellow:[-1.8,1.8],tyres:[3.7]},two={half:4.4,yellow:[-.15,.15],tyres:[2]};

test('two yellow lines a lane apart with an unworn strip between them are a centre lane; a double yellow is none', () => {
  assert.ok(centreOdds(line,photo(three),street)>.8);
  assert.ok(centreOdds(line,photo(two),street)<.2);
});
test('the mapped line may lie beside the street, and a wide street with one yellow in its middle has no centre lane', () => {
  assert.ok(centreOdds(line,photo({...three,off:1.2}),street)>.8);
  assert.ok(centreOdds(line,photo({half:6.4,yellow:[-.15,.15],tyres:[2.2]}),street)<.5);
});
test('no photograph, or a piece too short, says nothing', () => {
  assert.equal(centreOdds(line,null,street),null);
  assert.equal(centreOdds([[0,0],[20,0]],photo(three),street),null);
});

const road=(tags,hpms,more={})=>({cls:'secondary',oneway:0,points:[[0,0],[90,0]],facts:{lanes:Number(tags.lanes) || undefined,tags,hpms},...more});
test('the photograph is asked of busier two-way streets whose record leaves the middle open', () => {
  assert.deepEqual(centreAsked(road({lanes:'4'})),{lanes:2,sure:.8});
  assert.deepEqual(centreAsked(road({},{lanes:2,ft:2,turnL:4})),{lanes:1,sure:.8});
  assert.equal(centreAsked(road({lanes:'2','lanes:forward':'1','lanes:backward':'1'})).sure,.95);
  assert.equal(centreAsked({...road({}),cls:'residential'}),null);
  assert.equal(centreAsked(road({lanes:'3'})),null);
  assert.equal(centreAsked(road({lanes:'4','turn:lanes:forward':'left|through'})),null);
  assert.equal(centreAsked(road({lanes:'4'},{lanes:4,ft:2,median:3})),null);
  assert.equal(centreAsked({...road({lanes:'2'}),oneway:1}),null);
});
test('a short likely piece takes the word of one sure neighbour, a hidden one that of two, a plain one none', () => {
  const run=odds=>{
    const s=odds.map((_,i)=>road({lanes:'2'},null,{id:'p'+i,name:'Main',points:[[i*90,0],[i*90+90,0]],joints:[{i:0,key:'j'+i},{i:1,key:'j'+(i+1)}]}));
    const out=centreShown(s,r=>odds[s.indexOf(r)]);
    return s.map(r=>out.has(r)?1:0).join('');
  };
  assert.equal(run([.9,.6,.3]),'110');
  assert.equal(run([.9,null,.9]),'111');
  assert.equal(run([.9,null,.3]),'100');
  assert.equal(run([.9,.05,.9]),'101');
  assert.equal(run([.6,.6,.6]),'000');
});

test('a street mapped with nothing but its class gets the middle lane and its room when the photograph shows it', () => {
  const build=shows=>{
    const net=buildNetwork([{id:'m',cls:'secondary',name:'Main',oneway:0,points:[[0,0],[100,0],[200,0]],joints:[],box:[0,0,200,0]}],photo(shows));
    return net.edges[0];
  };
  const wide=build(three),plain=build(two);
  assert.ok(wide.centre>3,`centre ${wide.centre}`);
  assert.deepEqual(wide.lanes,[1,1]);
  assert.ok(wide.half>5.2 && wide.half<7,`half ${wide.half}`);
  assert.ok(!plain.centre);
  assert.ok(plain.half<wide.half-1);
});

test('only the photograph the reading was fitted on is read: another service, or the mosaic that stands in, says nothing', () => {
  const size=1024,pic=photo(three),block=(source,survey,key='0,0')=>{
    const [bx,bz]=key.split(',').map(Number),w=bx*BLOCK-BLOCK_PAD,n=bz*BLOCK-BLOCK_PAD,side=BLOCK+2*BLOCK_PAD,rgb=new Uint8ClampedArray(size*size*4).fill(255),cir=new Uint8ClampedArray(size*size*4).fill(255);
    for (let j=400;j<620;j++) for (let i=0,o=j*size*4;i<size;i++,o+=4) {
      const x=w+(i+.5)*side/size,z=n+(j+.5)*side/size-240,c=pic.color(x,z);
      rgb[o]=c[0];rgb[o+1]=c[1];rgb[o+2]=c[2];const g=pic.ndvi(x,z)>.2;cir[o]=g?200:90;cir[o+1]=g?80:100;
    }
    return {key,bounds:[w,n,w+side,n+side],size,rgb,cir,masked:false,source,survey};
  },along=[[40,240],[300,240]],odds=(...b)=>centreOdds(along,imagerySampler(b),street);
  assert.ok(odds(block('naip',PREFERRED))>.8);
  assert.equal(odds(block('basemap','basemap')),null);
  assert.equal(odds(block('naip','USGSNAIPPlus')),null);
  assert.equal(odds(block('naip without infrared',PREFERRED)),null);
  // A street that leaves the photograph for a stand-in is not read by halves.
  assert.equal(centreOdds([[400,240],[640,240]],imagerySampler([block('naip',PREFERRED),block('basemap','basemap','1,0')]),street),null);
});
