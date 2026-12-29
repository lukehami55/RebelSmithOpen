import test from 'node:test';
import assert from 'node:assert/strict';
import * as clip from './clip.js';
import {flares} from './foot-flares.js';
import {cutLawns,straightened,footPaving,reach,walkMake} from './foot-paving.js';

const rect=(w,n,e,s)=>({box:[w,n,e,s],outer:[[w,n],[e,n],[e,s],[w,s]],holes:[]}),region=(...a)=>clip.polygonRegion([rect(...a)]),area=r=>Math.abs(clip.areaOf(r ?? []));
const PALE=[176,173,165],DARK=[104,105,108],BRICK=[158,112,94],TURF=[84,120,66];
// A street along the north, a mall 40 m wide south of it between lawns, and a lot at its far end.
function site(colourOf,{padded=[-64,-64,320,320],vectors={},lines=[]}={}) {
  const street=region(-64,-20,320,-4),mall=region(60,0,100,200),walk=region(78,0,82,200),lot=region(60,200,140,240);
  const inside=(x,z)=>x>60 && x<100 && z>0 && z<200,color=(x,z,out)=>{const c=z>-20 && z<-4 || x>60 && x<140 && z>200 && z<240?DARK:inside(x,z)?colourOf(x,z):TURF;for (let i=0;i<3;i++) out[i]=c[i];return out;};
  const paved=(x,z)=>z>-20 && z<-4 || inside(x,z) || x>60 && x<140 && z>200 && z<240;
  const tile={padded,bounds:padded.map((v,i)=>i<2?v+48:v-48),imagery:{color,ndvi:(x,z)=>paved(x,z)?-.1:.3,nir:()=>150},groundTone:(x,z,f)=>{f.pave=140;f.cast=0;f.paved=-.1;f.turf=.3;return f;},walkPlan:{lines},
    vectors:{zones:[{...rect(-64,-64,320,320),subtype:'education',kind:'university'}],land:[],paths:[],paved:[],nearBuildings:[],...vectors}};
  const open=clip.subtract(mall,walk);
  return {tile,given:{hard:{asphalt:open,concrete:[],gravel:[],dirt:[],all:open},walk,cars:[lot],streets:[street]}};
}

const way=(id,surface,points)=>({kind:'walk',half:2,whole:points,points,path:{id,cls:'footway',surface,points,box:[Math.min(points[0][0],points[1][0])-2,Math.min(points[0][1],points[1][1])-2,Math.max(points[0][0],points[1][0])+2,Math.max(points[0][1],points[1][1])+2]}});
const MALL=[way('m','bricks',[[80,0],[80,200]])];

test('a pale mall is one floor with its walk; where cars come out of the lot it stays theirs',()=>{
  const {tile,given}=site(()=>PALE),out=footPaving(tile,given);
  assert.ok(area(out.walk)>6200,String(area(out.walk)));
  assert.equal(out.laid.length,0);
  assert.ok(area(clip.intersect(out.walk,region(62,30,98,150)))>4300);
  assert.ok(area(clip.intersect(out.walk,region(62,190,76,199)))<30);
  // The paving is dealt out once.
  assert.ok(area(clip.intersect(out.walk,given.hard.all))<.01);
  for (const r of [...given.cars,...given.streets]) assert.ok(area(clip.intersect(out.walk,r))<.01);
});

test('ground as dark as the street stays asphalt, and so does paving outside any grounds for people',()=>{
  const a=site(()=>DARK),b=site(()=>PALE,{vectors:{zones:[]}});
  assert.ok(area(footPaving(a.tile,a.given).walk)<900);
  assert.ok(area(footPaving(b.tile,b.given).walk)<900);
});

test('red paving is brick, a plaza mapped as laid stones is pavers where it is grey',()=>{
  const a=site(()=>BRICK,{lines:MALL}),out=footPaving(a.tile,a.given);
  assert.equal(out.laid[0].finish,'brick');
  assert.ok(area(out.laid[0].region)>5000);
  // Tan stone is as warm as brick, but not red.
  const tan=site((x)=>x>78 && x<82?BRICK:[209,196,168],{lines:MALL});assert.ok(area(footPaving(tan.tile,tan.given).laid[0].region)<1900);
  const b=site(()=>PALE,{vectors:{paved:[{...rect(60,0,100,120),kind:'plaza',surface:'paving_stones',id:'p'}]}}),grey=footPaving(b.tile,b.given).laid;
  assert.deepEqual(grey.map(l=>l.finish),['pavers-grey']);
});

test('brick runs into the rounded corner where two brick walks meet',()=>{
  const lines=[[[150,100],[250,100]],[[200,60],[200,140]]].map((points,i)=>({kind:'walk',half:1.5,whole:points,points,path:{id:i,cls:'footway',surface:'bricks',points,box:[150,60,250,140]}})),{tile,given}=site(()=>PALE,{lines});
  const webs=flares(lines),walk=clip.union(given.walk,...webs,...lines.map(l=>clip.corridor(l.points,l.half))),out=footPaving(tile,{...given,walk,webs}),here=region(190,90,210,110);
  assert.ok(area(clip.subtract(clip.intersect(out.walk,here),...out.laid.map(l=>l.region)))<.02);
});

test('two tiles lay the same floor across their seam',()=>{
  const look=(x,z)=>z<90?BRICK:PALE,a=site(look,{padded:[-184,-64,136,320],lines:MALL}),b=site(look,{padded:[24,-64,344,320],lines:MALL}),seam=region(72,2,88,198),l=footPaving(a.tile,a.given),r=footPaving(b.tile,b.given);
  const differ=(p,q)=>area(clip.subtract(clip.intersect(p,seam),q))+area(clip.subtract(clip.intersect(q,seam),p));
  assert.ok(differ(l.walk,r.walk)<1);
  assert.ok(differ(l.laid[0].region,r.laid[0].region)<1);
});

test('the make of a walk: by its tag, by colour alone only when there is no doubt',()=>{
  assert.equal(walkMake('paving_stones',null,true),'brick');
  assert.equal(walkMake('paving_stones',null,false),'pavers');
  assert.equal(walkMake('concrete',{red:.2,warm:.4}),null);
  assert.equal(walkMake('',{red:.06,warm:.2}),null);
  assert.equal(walkMake('',{red:.1,warm:.22}),'brick');
  const line=Uint8Array.from({length:30},(_,i)=>i>9 && i<20 && i!==15?1:0),from=new Uint8Array(30);from[20]=0;from[10+9]=0;
  from[9]=1;
  assert.deepEqual([...reach(line,from,10,3,3)].slice(10,20),[0,0,0,0,0,0,0,0,0,0]);
});

test('bare earth beside a walk keeps the edge they share: neither lies over the other',()=>{
  // A walk whose sides waver by less than a centimetre, which the outline is cleaned of, with dirt cut to it.
  const {tile,given}=site(()=>PALE),side=(x,dz)=>Array.from({length:41},(_,i)=>[x+i*.1+(i%2)*.008,i*5+dz]),walk=clip.polygonRegion([{outer:[...side(78,0),...side(82,0).reverse()]}]);
  const dirt=clip.subtract(region(82,40,100,160),walk),open=clip.subtract(region(60,0,100,200),walk,dirt),hard={asphalt:open,concrete:[],gravel:[],dirt,all:clip.union(open,dirt)};
  const out=footPaving(tile,{...given,walk,hard});
  assert.ok(area(out.walk)>1000);
  assert.ok(area(clip.intersect(out.walk,dirt))<.002,`${area(clip.intersect(out.walk,dirt))} m2 twice`);
});

test('a wavy outline is made of a few straight sides; beside a walk and round a wall it stays',()=>{
  const ring=Array.from({length:80},(_,i)=>{const s=i/80*4,k=Math.floor(s),t=(s-k)*20,w=Math.sin(i)*.3;return [[t,w],[20+w,t],[20-t,20+w],[w,20-t]][k];});
  const out=straightened(ring,.9);
  assert.ok(out.length>=4 && out.length<=8,`${out.length}`);
  const square=clip.polygonRegion([{outer:[[-30,-30],[50,-30],[50,50],[-30,50]],holes:[ring]}]),bounds=[-30,-30,50,50],lawn=r=>r.find(p=>clip.areaOf([p])<0);
  assert.equal(lawn(square).length,80);
  assert.ok(lawn(cutLawns(square,()=>true,bounds)).length<=9);
  assert.equal(lawn(cutLawns(square,()=>false,bounds)).length,80);
  // The side along a walk to the west keeps every corner.
  assert.ok(lawn(cutLawns(square,x=>x>.5,bounds)).filter(q=>q.X<500).length>=19);
  assert.ok(Math.abs(area(cutLawns(square,()=>true,bounds))-area(square))<12);
});

test('a walk nobody tagged is laid like the walks about it where one make clearly leads, unless it is mapped or seen otherwise',()=>{
  const at=(surface,i,z,x0=130,x1=230)=>{const points=[[x0,z],[x1,z]];return {kind:'walk',half:1.5,whole:points,points,path:{id:i,cls:'footway',surface,points,box:[x0,z-1,x1,z+1]}};};
  const laidAt=(lines,z,look)=>{const {tile,given}=site(()=>PALE,{lines});if (look) Object.assign(tile.imagery,look);const walk=clip.union(given.walk,...lines.map(l=>clip.corridor(l.points,l.half))),out=footPaving(tile,{...given,walk});return out.laid.filter(l=>l.finish==='brick').reduce((n,l)=>n+area(clip.intersect(l.region,region(130,z-3,230,z+3))),0);};
  const three=[at('bricks',1,60),at('paving_stones',2,75),at('bricks',3,105)];
  assert.ok(laidAt([...three,at(undefined,4,90)],90)>280);
  assert.ok(laidAt([...three,at('paved',4,90)],90)>280);
  assert.ok(laidAt([...three,at('concrete',4,90)],90)<1);
  // Half brick, half poured: it stays poured.
  assert.ok(laidAt([three[0],at('concrete',2,75),at('concrete',3,105),at(undefined,4,90)],90)<1);
  // Seen, and pale.
  const pale=(x,z,out)=>{for (let i=0;i<3;i++) out[i]=PALE[i];return out;};
  assert.ok(laidAt([...three,at(undefined,4,90)],90,{color:pale,ndvi:()=>-.1})<1);
});

test("a town's sidewalk nobody tagged is poured beside brick ones, unless the picture shows it red as well",()=>{
  const at=(surface,i,z)=>{const points=[[130,z],[230,z]];return {kind:'walk',half:1.5,whole:points,points,path:{id:i,cls:'footway',surface,sidewalk:true,points,box:[130,z-1,230,z+1]}};};
  const lines=[at('bricks',1,60),at('bricks',2,75),at('bricks',3,105),at('paved',4,90)],laidAt=(zones,colour)=>{
    const {tile,given}=site(()=>PALE,{lines,...(zones?{}:{vectors:{zones:[]}})});
    if (colour) tile.imagery={...tile.imagery,color:(x,z,out)=>{for (let i=0;i<3;i++) out[i]=colour[i];return out;},ndvi:()=>-.1};
    const out=footPaving(tile,{...given,walk:clip.union(given.walk,...lines.map(l=>clip.corridor(l.points,l.half)))});
    return area(clip.intersect(clip.joined(...out.laid.map(l=>l.region)),region(130,85,230,95)));
  };
  assert.ok(laidAt(true)>280);         // on a campus, unseen: it goes with the rest
  assert.ok(laidAt(false)<1);          // in a town, unseen
  assert.ok(laidAt(false,PALE)<1);     // seen, and pale
  assert.ok(laidAt(false,BRICK)>280);  // seen, and red
});

test('a campus with a lot and no unmapped paving keeps its walks as they are',()=>{
  const {tile,given}=site(()=>PALE);
  for (const hard of [null,{asphalt:[],concrete:[],all:[]}]) assert.equal(area(footPaving(tile,{...given,hard}).walk),area(given.walk));
});

test('a small red patch alone in a pale square is leaves, not brick',()=>{
  const {tile,given}=site((x,z)=>x>62 && x<72 && z>40 && z<50?BRICK:PALE),out=footPaving(tile,given);
  assert.equal(out.laid.length,0);
  assert.ok(area(clip.intersect(out.walk,region(62,40,72,50)))>95);
});

test('red in the picture alone is no brick: it takes the map, or many separate walks that are red together',()=>{
  // Leaves over a whole mall, and over one long walk.
  const alone=site(()=>BRICK),one=site(()=>BRICK,{lines:[way('m',undefined,[[80,0],[80,200]])]});
  for (const q of [alone,one]) {const out=footPaving(q.tile,q.given);assert.equal(out.laid.length,0);assert.ok(area(clip.intersect(out.walk,region(62,30,98,150)))>4300);}
  // Four walks, forty metres each, all red: nobody rakes leaves like that.
  const cross=[50,65,80,95].map((z,i)=>way(i,undefined,[[61,z],[99,z]])),many=site(()=>BRICK,{lines:cross}),out=footPaving(many.tile,many.given);
  assert.equal(out.laid[0].finish,'brick');
  assert.ok(area(clip.intersect(out.laid[0].region,region(62,60,98,85)))>850);
  // Two of them red and two pale.
  const half=site((x,z)=>z<72?BRICK:PALE,{lines:cross});assert.equal(footPaving(half.tile,half.given).laid.length,0);
  // The map's word reaches fifty metres, not to the far end of the tile.
  const far=site(()=>BRICK,{lines:[way('f','bricks',[[62,290],[98,290]])]}),there=footPaving(far.tile,far.given);
  assert.ok(area(clip.intersect(clip.joined(...there.laid.map(l=>l.region)),region(60,0,100,200)))<1);
});
