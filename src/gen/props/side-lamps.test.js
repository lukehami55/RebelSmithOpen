import test from 'node:test';
import assert from 'node:assert/strict';
import {along,CLOSE_HOMES,LONG,SEEN,sideLamps} from './side-lamps.js';
import {buildNetwork} from '../roads/network.js';

const nodes=new Map(),node=(x,z)=>{const k=x+','+z;if (!nodes.has(k)) nodes.set(k,{key:k,x,z});return nodes.get(k);};
const edge=(id,a,b,more={})=>({id,name:id.replace(/\d+$/,''),cls:'residential',rank:4,half:4,density:12,trimA:5,trimB:5,points:[a,b],a:node(...a),b:node(...b),
  length:Math.hypot(b[0]-a[0],b[1]-a[1]),box:[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])],...more});
// Two streets that cross at 200,100, and one that ends on the first at 400,100.
const town=()=>[edge('Oak1',[0,100],[200,100]),edge('Oak2',[200,100],[400,100]),edge('Oak3',[400,100],[600,100]),
  edge('Elm1',[200,0],[200,100]),edge('Elm2',[200,100],[200,300]),edge('Ash1',[400,100],[400,300])];
const at=(list,x,z,r)=>list.filter(q=>Math.hypot(q.p.x-x,q.p.z-z)<r);

const lit=(list,x,z)=>at(list.filter(q=>q.corner),x,z,16).length;
// A row of streets that end on Oak from the south, so far apart.
const row=(step,n=4,more={})=>[edge('Oak0',[-200,0],[0,0],more),...Array.from({length:n},(_,i)=>edge(`Oak${i+1}`,[i*step,0],[(i+1)*step,0],more)),...Array.from({length:n},(_,i)=>edge(`${'ABCDEFGHIJ'[i]}st1`,[i*step,0],[i*step,300],more))];

test('where four ways meet stands one lamp, just past the curve of the kerb, whatever the age of the homes',()=>{
  for (const year of [1920,1985,2010,null]) {
    const list=sideLamps(town(),()=>year);
    assert.equal(lit(list,200,100),1);
    for (const q of list.filter(q=>q.corner)) assert.equal(Math.min(q.d,q.edge.length-q.d),8);
  }
  // The street that goes on has it, not the one that ends there.
  assert.ok(at(sideLamps(town()),400,100,16)[0].edge.name==='Oak');
});
test('corners of three ways: all lit among older homes; among newer ones only those that stand alone',()=>{
  const count=(step,year,more)=>{const list=sideLamps(row(step,6,more),()=>year);return Array.from({length:6},(_,i)=>lit(list,i*step,0)).reduce((a,b)=>a+b);};
  assert.equal(count(60,1940),6);
  assert.equal(count(60,null),6);
  assert.equal(count(60,1995),0);
  assert.equal(count(150,1995),6);
  // Hardly a home about.
  assert.equal(count(150,1940,{density:3}),0);
});
test('between two lit corners: none in a common block, one in a long one, more where homes stand close',()=>{
  const block=(length,density=12)=>sideLamps([edge('Oak1',[0,0],[length,0],{density}),edge('Elm1',[0,-90],[0,0]),edge('Elm2',[0,0],[0,90]),edge('Fir1',[length,-90],[length,0]),edge('Fir2',[length,0],[length,90])]).filter(q=>q.edge.id==='Oak1' && !q.corner).map(q=>q.d);
  assert.equal(block(LONG-5).length,0);
  assert.deepEqual(block(120),[60]);
  assert.equal(block(200).length,1);
  assert.equal(block(200,CLOSE_HOMES+2).length,2);
  for (const l of [95,140,210,300,420]) for (const density of [12,30]) {const d=[0,...block(l,density),l].sort((a,b)=>a-b);for (let i=1;i<d.length;i++) assert.ok(d[i]-d[i-1]>=45,`${l}: ${d}`);}
});
test('a court has its lamp at the end; a short one has none',()=>{
  const court=l=>sideLamps([edge('Oak1',[-200,0],[0,0]),edge('Oak2',[0,0],[200,0]),edge('Elm1',[0,-90],[0,0]),edge('Court1',[0,0],[0,l])]).filter(q=>q.edge.id==='Court1' && !q.corner).map(q=>q.d);
  assert.deepEqual(court(70),[60]);
  assert.deepEqual(court(40),[]);
});
test('a street has its lamps on one side, whichever way its pieces were drawn, and the order of the list does not matter',()=>{
  const turned=town().map(e=>e.id==='Oak2'?edge('Oak2',[400,100],[200,100]):e);
  for (const list of [sideLamps(town()),sideLamps(turned)]) {
    const oak=list.filter(q=>q.edge.name==='Oak').map(q=>Math.sign(q.p.dx)*q.side);
    assert.equal(new Set(oak).size,1);
  }
  const key=l=>l.map(q=>`${q.edge.id} ${q.d.toFixed(3)} ${q.side}`).sort().join();
  assert.equal(key(sideLamps(town())),key(sideLamps(town().reverse())));
});
test('main streets, freeways, drives and bridges are left to their own rules, but a corner on a main street is lit',()=>{
  const list=sideLamps([edge('Main1',[0,0],[200,0],{rank:6,cls:'secondary'}),edge('Main2',[200,0],[400,0],{rank:6,cls:'secondary'}),edge('Elm1',[200,0],[200,180]),
    edge('Drive1',[200,180],[260,180],{cls:'service',rank:1}),edge('Span1',[200,180],[200,400],{bridge:true})]);
  assert.ok(list.length && list.every(q=>q.edge.name==='Elm'));
  assert.equal(at(list,200,0,12).length,1);
});
test('a stretch of any length: no two lamps close together, and the ends of a longer one are lit without asking for the other',()=>{
  const lit={},dark={dark:true},court={dark:true,court:true};
  for (const gap of [90,140,200]) for (const [a,b] of [[lit,lit],[lit,dark],[dark,lit],[dark,dark],[court,lit],[lit,court],[court,dark]]) {
    for (let l=5;l<1500;l+=7) {
      const d=along(l,a,b,gap).sort((x,y)=>x-y);
      assert.ok(d.every(v=>v>0 && v<l),`${l}: ${d}`);
      for (let i=1;i<d.length;i++) assert.ok(d[i]-d[i-1]>=(l>350?30:39),`${gap} ${l} ${JSON.stringify([a,b])}: ${d}`);
    }
    // Whoever does not see as far as the other end has the same lamps here.
    const start=l=>along(l,a,b,gap).filter(d=>d<l-SEEN).map(d=>+d.toFixed(3)).sort((x,y)=>x-y);
    for (let l=725;l<1400;l+=25) assert.deepEqual(start(l).filter(d=>d<280),along(3000,a,b,gap).filter(d=>d<280 && d<l-SEEN).sort((x,y)=>x-y));
  }
});
// A made-up town of 2.4 km: streets a block or a long stretch apart, some of them cut short or bent, of any age and any number of homes, some named alike.
function madeTown(seed) {
  let r=seed;
  const rand=()=>(r=r*16807%2147483647)/2147483647,pick=a=>a[Math.floor(rand()*a.length)],roads=[],X=[-1200],Z=[-1200];
  while (X.at(-1)<1200) X.push(X.at(-1)+pick([75,75,90,90,110,130,210,380,900]));
  while (Z.at(-1)<1200) Z.push(Z.at(-1)+pick([70,70,80,95,95,120,160,240,640]));
  const bend=new Map(),at=(i,j)=>{const k=i+','+j;if (!bend.has(k)) bend.set(k,[X[i]+(rand()-.5)*24,Z[j]+(rand()-.5)*24]);return bend.get(k);};
  const road=(name,cells,cls)=>{for (let i=1;i<cells.length;i++) if (rand()>.12) {
    const points=[at(...cells[i-1]),at(...cells[i])],id=`${name}-${i}-${Math.floor(rand()*1e6)}`;
    roads.push({id:String(Math.floor(rand()*1e9)),segment:id,name:rand()<.1?'':name,cls,points:rand()<.5?points:points.toReversed(),joints:[],oneway:0,level:0,streetTags:{}});}};
  X.forEach((_,i)=>road(`N ${i%5} Street`,Z.map((_,j)=>[i,j]),i%6===2?'secondary':'residential'));
  Z.forEach((_,j)=>road(`E ${j%4} Avenue`,X.map((_,i)=>[i,j]),j%7===3?'tertiary':'residential'));
  const homes=[];
  for (let i=0;i<9000;i++) {const x=(rand()-.5)*2400,z=(rand()-.5)*2400;if (rand()<.35+.65*Math.abs(Math.sin(x/400)*Math.cos(z/300))) homes.push({box:[x-6,z-5,x+6,z+5],area:120});}
  return {roads,homes,year:(x,z)=>[1948,1972,1996,null][(Math.floor(x/300)+Math.floor(z/300)*3 & 3)]};
}
test('two tiles that meet have the same lamps on both sides of their border, on the same side of the street',()=>{
  const reach=(box,b,m)=>box[0]<b[2]+m && box[2]>b[0]-m && box[1]<b[3]+m && box[3]>b[1]-m,boxOf=p=>[Math.min(...p.map(q=>q[0])),Math.min(...p.map(q=>q[1])),Math.max(...p.map(q=>q[0])),Math.max(...p.map(q=>q[1]))];
  let lamps=0,between=0;
  for (let seed=1;seed<=8;seed++) {
    const {roads,homes,year}=madeTown(seed*7919);
    // What a tile knows of the town: tile-source.js and vectors.js.
    const seen=new Map(),see=(tx,tz)=>{
      const key=tx+','+tz;
      if (seen.has(key)) return seen.get(key);
      const b=[tx*256,tz*256,tx*256+256,tz*256+256],padded=[b[0]-64,b[1]-64,b[2]+64,b[3]+64];
      const own=roads.filter(q=>reach(boxOf(q.points),padded,420)).map(q=>({...q,box:boxOf(q.points),read:q.points})),built=homes.filter(q=>reach(q.box,padded,240));
      const tile={b,list:sideLamps(buildNetwork(own,null,built,padded,{tile0:[0,0],x:0,z:0},null,[]).edges,year,built)};
      seen.set(key,tile);
      return tile;
    };
    // The borders inside a block of three by three.
    for (let k=0;k<12;k++) {
      const east=k<6,tx=east?k%2-1:k%3-1,tz=east?(k>>1)-1:Math.floor(k/3)-3,one=see(tx,tz),two=east?see(tx+1,tz):see(tx,tz+1),mine=(q,[w,n,e,s])=>q.p.x>=w && q.p.x<e && q.p.z>=n && q.p.z<s;
      const both=q=>[one.b,two.b].every(([w,n,e,s])=>q.p.x>w-40 && q.p.x<e+40 && q.p.z>n-40 && q.p.z<s+40);
      const [A,B]=[one,two].map(({list})=>list.filter(both));
      // Each has its like in the other tile: the same spot (a street of 900 m may itself lie most of a metre apart), side and kind, and the
      // same one of the two tiles to draw it.
      const like=(q,o)=>Math.hypot(q.p.x-o.p.x,q.p.z-o.p.z)<1.5 && q.corner===o.corner && Math.sign(q.p.dx*o.p.dx+q.p.dz*o.p.dz)*q.side===o.side && mine(q,one.b)===mine(o,one.b) && mine(q,two.b)===mine(o,two.b);
      for (const [X,Y] of [[A,B],[B,A]]) for (const q of X) assert.equal(Y.filter(o=>like(q,o)).length,1,`town ${seed}, tile ${tx},${tz}, border ${east?'east':'south'}: ${q.edge.name} at ${q.p.x.toFixed(1)},${q.p.z.toFixed(1)}`);
      lamps+=A.length+B.length;between+=2*A.filter(q=>!q.corner).length;
    }
  }
  assert.ok(lamps>=200 && between>=100 && lamps-between>=40,`only ${lamps} lamps, ${between} between corners`);
});
