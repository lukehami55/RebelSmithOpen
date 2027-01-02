import test from 'node:test';
import assert from 'node:assert/strict';
import {imagerySampler} from '../../data/imagery.js';
import {createContext,lotSides} from './context.js';
import {frame,rectPoly} from './poly.js';
import {heightAt,roofPlanes} from './roof.js';
import {roofSample,leafLine,districtStyle,houseStyle,ROOF} from './style.js';
import {rng} from '../../core/rng.js';
import {linear} from './palette.js';
import {roofTint,homeTone,paintOf,paintSeen} from './roofcolour.js';

test('survey candidates keep their pitch and hip ends in a rotated wing',()=>{
  const rot=.37,F=frame(0,0,rot),rect=[-4,-3,6,3];
  const sample=(spec,u,v)=>heightAt({planes:roofPlanes(rect,0,{slope:.5,...spec},rot)},...F.world(u,v));
  const hip={type:'gable',axis:'u',hip:[true,false]};
  assert.ok(Math.abs(sample(hip,-3,0)-.5)<1e-12);
  assert.ok(Math.abs(sample(hip,5,0)-1.5)<1e-12);
  assert.ok(Math.abs(sample({type:'shed',rise:3},4,-1)-2)<1e-12);
});

test('bulk and point reads agree on roof colour across missing pixels and tree cover',()=>{
  const size=130,rgb=new Uint8ClampedArray(size*size*4),cir=new Uint8ClampedArray(rgb.length);
  for (let i=0;i<rgb.length;i+=4) {
    rgb[i]=92+i%30;rgb[i+1]=110+i%16;rgb[i+2]=185+i%25;
    cir[i]=i%7?104:205;cir[i+1]=117;
  }
  const block={key:'0,0',bounds:[-4,-4,516,516],size,rgb,cir},bulk=imagerySampler([block]);
  const point={color:bulk.color,ndvi:bulk.ndvi};
  const box=[490,30,518,55],ring=rectPoly(box);
  const sample=imagery=>[roofSample({imagery},ring,()=>true,box),roofTint({imagery},ring,box)];
  const expected=sample(point);
  assert.ok(expected[0] && expected[1].cool && expected[1].share>.9);
  assert.deepEqual(sample(bulk),expected);
  // A missing infrared band still permits a colour read, filtering green by eye.
  assert.equal(roofSample({imagery:{color:()=>[60,144,70]}},ring,()=>true,box),null);
  assert.ok(roofSample({imagery:{color:()=>[160,122,84]}},ring,()=>true,box));
});

test('frontage vegetation needs only infrared and parking transects stop once decided',()=>{
  let reads=0,colours=0;
  const imagery={ndvi:x=>{reads++;return x>0?.3:0;},color:()=>{colours++;return [100,100,100];}};
  const ctx=createContext({imagery,vectors:{roads:[],buildings:[],land:[],parking:[],zones:[]}});
  assert.equal(ctx.vegAt(-1,0),false);
  assert.equal(ctx.vegAt(1,0),true);
  assert.equal(reads,2);
  assert.equal(colours,0);
  for (const [pattern,want,perLine] of [['001111',0,2],['111111',.7,5],['101111',.7,6],['111010',0,6]]) {
    let calls=0;
    const from={inParking:()=>false,pavedAt:()=>pattern[calls++%perLine]==='1'};
    assert.deepEqual(lotSides(from,frame(0,0,0),[-5,-5,5,5],[],true),Array(4).fill(want));
    assert.equal(calls,4*7*perLine);
  }
});

test('a bright picture does not make pale roofs, and a roof far lighter than the rest stays light',()=>{
  const box=[0,0,14,10],light=v=>.3*v[0]+.59*v[1]+.11*v[2];
  const homes=Array.from({length:12},(_,i)=>({box:[i*20,0,i*20+14,10],area:140}));
  const street=(roof,odd=roof)=>({vectors:{nearBuildings:homes},imagery:{color:x=>x<14?[odd,odd,odd]:[roof,roof,roof]}});
  const tone=(tile,lat)=>homeTone(tile,box,roofSample(tile,rectPoly(box),(x,z)=>x>0 && x<14 && z>0 && z<10,box),lat);
  const dim=light(tone(street(110),40).tone),bright=light(tone(street(190),40).tone);
  assert.ok(bright<dim*2.2 && bright<.24,`${dim} ${bright}`);
  assert.ok(light(tone(street(170),27).tone)>light(tone(street(170),40).tone));
  assert.equal(tone(street(170),40).pale,false);
  assert.equal(tone(street(150,245),40).pale,true);
});

test('a picture that reads everything greener still shows its roofs, and its trees still hide them',()=>{
  const box=[0,0,14,10],ring=rectPoly(box);
  // Pavement, roofs and lawns in one block, all .2 greener than usual on the right of the pair.
  const street=(shift,roof)=>({imagery:{
    ndvi:(x,z)=>shift+(x>0 && x<14 && z>0 && z<10?roof:(Math.floor(x/8)+Math.floor(z/8))%2?0:.42),
    color:(x,z)=>x>0 && x<14 && z>0 && z<10 || !((Math.floor(x/8)+Math.floor(z/8))%2 && 1)?[118,114,108]:[126,124,120]}});
  for (const shift of [0,.2]) {
    assert.ok(roofSample(street(shift,.02),ring,()=>true,box),`roof ${shift}`);
    assert.equal(roofSample(street(shift,.4),ring,()=>true,box),null,`tree ${shift}`);
  }
  assert.equal(leafLine({paved:-.2,green:.3}),.14);
  assert.ok(leafLine({paved:.2,green:.55})>.25);
  assert.equal(leafLine({paved:.4,green:.8,known:false}),.14);
});

test('a roof nobody saw is no rare metal roof',()=>{
  const district=districtStyle(0,0,{biome:'midwest',lat:41},'mid'),model=district.models[0];
  let dark=0,bright=0,tan=0;
  for (let i=0;i<4000;i++) {
    assert.notEqual(houseStyle(district,model,rng(i)).roofCode,ROOF.seam);
    if (houseStyle(district,model,rng(i),{roofSeen:[.12,.12,.12]}).roofCode===ROOF.seam) dark++;
    if (houseStyle(district,model,rng(i),{roofSeen:[.3,.3,.3]}).roofCode===ROOF.seam) bright++;
    if (houseStyle(district,model,rng(i),{roofSeen:[.36,.3,.24]}).roofCode===ROOF.seam) tan++;
  }
  // From above most metal is bright: a dark grey roof is nearly always shingle, and so is a tan one.
  assert.ok(dark>0 && dark<20 && tan<20 && bright>dark*4 && bright<200,`${dark} ${bright}`);
});

test('a cold picture does not make blue roofs, and a blue roof among grey ones stays blue',()=>{
  const box=[0,0,14,10],homes=Array.from({length:12},(_,i)=>({box:[i*20,0,i*20+14,10],area:140}));
  const tone=(town,own=town)=>{const tile={vectors:{nearBuildings:homes},imagery:{color:x=>x<14?own:town}};return homeTone(tile,box,roofSample(tile,rectPoly(box),()=>true,box)).tone;};
  const cold=tone([96,112,116]),blue=tone([112,112,110],[84,104,128]),brown=tone([128,112,98]);
  assert.ok(cold[2]<cold[0]*1.02,String(cold));
  assert.ok(blue[2]>blue[0]*1.5,String(blue));
  assert.ok(brown[0]>brown[2]*1.4,String(brown));
});

test('dark slate under haze is no blue paint, and its shingles are grey',()=>{
  const box=[0,0,14,10],ring=rectPoly(box),homes=Array.from({length:12},(_,i)=>({box:[i*20,0,i*20+14,10],area:140}));
  const tile=own=>({vectors:{nearBuildings:homes},imagery:{color:(x,z,c=[])=>{(x<14?own:[150,148,140]).forEach((v,k)=>{c[k]=v;});return c;}}});
  const slate=tile([66,78,98]),paint=tile([90,122,190]);
  assert.equal(roofTint(slate,ring,box).cool,true);
  assert.equal(roofTint(slate,ring,box).sure,false);
  assert.equal(roofTint(paint,ring,box).sure,true);
  const grey=homeTone(tile([112,116,121]),box,roofSample(tile([112,116,121]),ring,()=>true,box)).tone;
  assert.ok(Math.max(...grey)<Math.min(...grey)*1.02,String(grey));
});

test('a metal roof is drawn from a darker entry than a shingle one of the same look',()=>{
  const district=districtStyle(0,0,{biome:'south',lat:33},'old'),model=district.models[0],light=c=>c[0]+c[1]+c[2];
  const drawn=code=>{for (let i=0;;i++) {const s=houseStyle(district,model,rng(i),{roofSeen:[.13,.13,.13],country:true});if (s.roofCode===code) return light(s.roof);}};
  assert.ok(drawn(ROOF.seam)<drawn(ROOF.shingle)*.8);
});

test('a picture that is blank white shows no roof, a white roof in a yard does',()=>{
  const box=[0,0,14,10],ring=rectPoly(box),white=x=>[255,255,255],yard=(x,z)=>x>0 && x<14 && z>0 && z<10?[255,255,255]:[120,118,110];
  assert.equal(roofSample({imagery:{color:white}},ring,()=>true,box),null);
  assert.ok(roofSample({imagery:{color:yard}},ring,()=>true,box));
});

test('a teal roof washed out by the sun stays teal, a pale blue one blue',()=>{
  const paint=(...c)=>paintOf({cool:true,hue:3,colour:c.map(v=>linear(v/255))});
  const teal=paint(118,165,165),blue=paint(125,155,185);
  assert.ok(teal[1]>=teal[2]*.95 && teal[1]>teal[0]*1.5,`teal ${teal}`);
  assert.ok(blue[2]>blue[1]*1.1,`blue ${blue}`);
});

test('what lies in the shade is not read as a colour of the roof: the rest of it tells, or nothing does',()=>{
  const box=[0,0,14,10],ring=rectPoly(box),lit=[150,146,138],dim=[58,70,92],black=[62,62,64];
  // Streets and yards about it: pavement of an ordinary light, grass.
  const place=roof=>({imagery:{ndvi:(x,z)=>x>0 && x<14 && z>0 && z<10?.02:Math.floor(x/16)%2?.02:.4,color:(x,z,c=[])=>{(x>0 && x<14 && z>0 && z<10?roof(x):Math.floor(x/16)%2?[170,166,158]:[90,120,70]).forEach((v,k)=>{c[k]=v;});return c;}}});
  const read=roof=>roofSample(place(roof),ring,()=>true,box),whole=read(()=>lit),half=read(x=>x<7?lit:dim);
  assert.equal(read(()=>dim),null);
  assert.ok(half && half.every((v,k)=>Math.abs(v-whole[k])<.01),`${half} ${whole}`);
  assert.ok(read(()=>black),'a black roof in the sun is a black roof');
});

test('a cool tint is paint only where it is sure; on a slope a light one may be faded metal',()=>{
  const tint=(o,...colour)=>({share:.8,cool:true,hue:3,sure:false,colour,...o});
  assert.equal(paintSeen(tint({},.126,.206,.257),.5),null,'solar panels');
  assert.equal(paintSeen(tint({},.065,.1,.13),.5,false),null,'a dark membrane');
  assert.ok(paintSeen(tint({sure:true},.13,.34,.45),.5));assert.ok(paintSeen(tint({},.2,.26,.3),.5,false));
  assert.ok(paintSeen(tint({cool:false,hue:0},.3,.1,.08),.5));
  assert.equal(paintSeen(tint({sure:true,share:.4},.13,.34,.45),.5),null);
});
