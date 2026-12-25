import test from 'node:test';
import assert from 'node:assert/strict';
import {BRANDS,CATALOGUE,KITS} from './catalogue.js';
import {assignPlaces,recipeFor,shareBays} from './match.js';
import {departmentOf,sameBusiness,signText,unfit} from './names.js';
import {WALL} from '../buildings/style.js';
import {Sink} from '../buildings/mesh.js';
import {blade,entryShade,gableEntry,stripes} from './pieces.js';

const place=(name,x=0,z=0,o={})=>({id:name+x,name,brand:'',category:'restaurant',kinds:['food_and_drink','restaurant'],confidence:.9,x,z,...o});
const box=(id,kind,w,n,e,s,name='')=>({id,kind,ring:[[w,n],[e,n],[e,s],[w,s]],box:[w,n,e,s],area:(e-w)*(s-n),name});

test('recipes are complete and only use this kit\'s finishes',()=>{
  const ids=new Set();
  for (const r of CATALOGUE) {
    assert.ok(!ids.has(r.id),r.id);
    ids.add(r.id);
    for (const c of [r.ink,r.trim,r.accent,r.panel,r.panel2,r.tint,r.awning,r.wall[1],r.base?.[1],...(r.stripes ?? []),...Object.values(r.fuel ?? {})]) if (c!==undefined) assert.match(c,/^#[\da-f]{6}$/,`${r.id} ${c}`);
    assert.ok(WALL[r.wall[0]]!==undefined && (!r.base || WALL[r.base[0]]!==undefined),r.id);
    assert.ok(r.hotel || r.fit?.length===2,r.id);
    assert.ok(['parapet','mansard','hip'].includes(r.roof),r.id);
  }
  assert.equal(ids.size,BRANDS.length+KITS.length);
});

test('a brand needs its own name, not a word of it',()=>{
  assert.equal(recipeFor(place("Culver\u2019s",0,0,{brand:"Culver's"})).id,'culvers');
  assert.equal(recipeFor(place('Target',0,0,{category:'department_store'})).id,'target');
  assert.equal(recipeFor(place('Shell Knob Dental',0,0,{category:'dentist',kinds:['health_care']})),null);
  assert.equal(recipeFor(place('Safeway Driving School',0,0,{brand:'Safeway Driving School',category:'driving_school',kinds:['education']})),null);
  assert.equal(recipeFor(place('Chase Field',0,0,{category:'stadium',kinds:['sports']})),null);
});

test('every recipe answers to the name on its own sign, small words and all',()=>{
  const kinds={bofa:'bank',att:'mobile_phone_store',usps:'post_office'};
  for (const r of BRANDS) if (r.text) assert.equal(recipeFor(place(r.text,0,0,{brand:r.text}))?.id,r.id,r.text);
  for (const name of ['AT&T','AT&T Store','AT & T','at and t']) assert.equal(recipeFor(place(name,0,0,{category:kinds.att,kinds:[]}))?.id,'att',name);
  assert.equal(recipeFor(place('Bank of America Financial Center',0,0,{category:'bank',kinds:[]}))?.id,'bofa');
  assert.notEqual(recipeFor(place('Attic Thrift',0,0,{category:'thrift_store',kinds:['retail']}))?.id,'att');
  assert.equal(signText(place('Bank of Hawaii',0,0,{brand:'Bank of Hawaii'})),'Bank of Hawaii');
  assert.equal(signText(place('Bank of the Ozarks',0,0,{brand:'Bank of the Ozarks'})),'Bank of the Ozarks');
  assert.equal(signText(place('Chipotle at Main Street',0,0,{brand:'Chipotle'})),'Chipotle');
});

test('standalone restaurant profiles change the silhouette within the same entrance clearance',()=>{
  const e={len:12,F:(s,y,d)=>[s,y,d],at:(s,d)=>[s,d]},pal={accent:[.8,.3,.1],coping:[.1,.1,.12]};
  const build=name=>{
    const r=recipeFor(place(name)),sink=new Sink();
    blade(sink,e,3,.9,0,6,pal.accent,2,r.profile);
    entryShade(sink,e,6,2.85,1.3,pal,r.profile);
    stripes(sink,e,0,e.len,4.6,r.stripes);
    const {meshes}=sink.output();
    assert.ok(sink.counts().all<=32);
    const p=meshes.find(m=>m.castShadow).position;
    let left=0,right=0;
    for (let i=0;i<p.length;i+=3) {
      const [x,y,z]=p.subarray(i,i+3);
      if (x<4) continue;
      assert.ok(y>=2.85 && y<=3.06 && z>=0 && z<=1.3);
      if (x<6) left=Math.max(left,z);
      else right=Math.max(right,z);
    }
    return Math.sign(right-left);
  };
  assert.equal(build("McDonald's"),-1);
  assert.equal(build('Taco Bell'),1);
  assert.equal(build('KFC'),0);
  const r=recipeFor(place('Caribou Coffee')),sink=new Sink();
  const g=gableEntry(sink,e,6,5,{floor:0,ground:0,eave:3.2,rise:1.6,depth:1.7,tint:pal.coping,wall:pal.accent,
    code:WALL.batten,trim:pal.coping,baseCode:WALL.stone,seed:3,profile:r.profile});
  assert.equal(r.profile,'lodge');
  assert.equal(g.colliders.length,2);
  assert.ok(sink.counts().all<=74);
  const wall=sink.output().meshes.find(m=>m.material==='bldgWall');
  // Stone piers must have full-scale mapping on the sides, not constant UVs.
  assert.ok(wall.uv.some((u,i)=>Math.floor(wall.extra.aWall.array[i+1]/256)===WALL.stone && u>.5));
});

test('a chain is known by the name the map gives it, and only in its own line of work',()=>{
  const is=(name,category,id)=>assert.equal(recipeFor(place(name,0,0,{category,kinds:[]}))?.id ?? '',id,name+' '+category);
  is('H&R Block','tax_services','hrblock');is('Bath & Body Works','cosmetic_and_beauty_supplies_store','bathbody');is("Dick's Sporting Goods",'sporting_goods','dicks');
  is('M&T Bank','bank_credit_union','mtbank');is('Citibank','bank_credit_union','citibank');is('The UPS Store','shipping_center','upsstore');is('76','gas_station','union76');
  is('Planet Fitness','gym','planetfitness');is('Public Storage','self_storage_facility','publicstorage');is('Metro by T-Mobile','mobile_phone_store','metropcs');is('T-Mobile','mobile_phone_store','tmobile');
  is('Kum & Go','gas_station','kumgo');is("Love's Travel Stop",'truck_stop','loves');is('Tractor Supply Co.','farm_supply_store','tractorsupply');
  for (const [name,category] of [['Regions Hospital','hospital'],['Pilot Knob Church','church_cathedral'],['Burlington High School','school'],['Enterprise Elementary','elementary_school'],['Midas Touch Salon Studio Spa Suites','spas'],['Huntington Beach Library','library'],['Outback Trailhead','hiking_trail']])
    assert.ok(!recipeFor(place(name,0,0,{category,kinds:[]}))?.match,name);
});

test('new restaurant recipes are limited to appropriate footprint ranges',()=>{
  for (const name of ['Dutch Bros Coffee',"Scooter's Coffee"]) {
    const r=recipeFor(place(name));
    assert.ok(r.food && r.drive && r.fit[0]<60 && r.fit[1]<400);
  }
  for (const name of ["Taco John's",'In-N-Out Burger']) {
    const r=recipeFor(place(name));
    assert.ok(r.food && r.drive && r.fit[0]>60 && r.fit[1]<1000);
  }
});

test('names are lettered as signs carry them',()=>{
  assert.equal(signText(place('Alpine Staffing Inc')),'Alpine Staffing');
  assert.equal(signText(place('Bomberg, Hanson & Associates, LLC')),'Bomberg, Hanson & Associates');
  assert.equal(signText(place('Steve Riebel - State Farm Insurance Agent',0,0,{brand:'State Farm'})),'State Farm');
  assert.equal(signText(place('WALMART #001864')),'WALMART');
  assert.ok(!/\u2019/.test(signText(place('Nong\u2019s Thai Cuisine'))));
});

test('machines, departments and homes put no name on a building',()=>{
  for (const n of ['U.S. Bank ATM','Redbox','Amazon Locker - Ngo','Coinstar Kiosk','UPS Access Point location']) assert.ok(unfit(place(n)),n);
  const anchor=place('Walmart',0,0,{brand:'Walmart',category:'superstore'});
  assert.ok(departmentOf(place('Walmart Pharmacy'),anchor));
  assert.ok(sameBusiness(place('Flooring America'),place('Flooring America Floors of Distinction')));
  const out=assignPlaces([box('home','house',0,0,12,10)],[place('Better Traction',6,5,{category:'business_consulting'})]);
  assert.equal(out.size,0);
});

test('the surest fitting business names a lone building',()=>{
  const out=assignPlaces([box('a','pad',-12,-9,12,9)],[
    place('Flooring America',-3,8,{category:'flooring_store',kinds:['shopping'],confidence:.99}),
    place("Culver's",-2,-10,{brand:"Culver's",category:'burger_restaurant',confidence:.99})]);
  assert.equal(out.get('a').anchor.brand,'culvers');
});

test('a filling station names its canopy and its shop',()=>{
  const out=assignPlaces([box('roof','canopy',-10,-10,10,10),box('shop','pad',18,-8,36,8)],[place('Holiday Stationstores',0,2,{category:'convenience_store',kinds:['shopping'],confidence:.93}),place('Circle K',1,1,{brand:'Circle K',category:'convenience_store',confidence:.8})]);
  assert.equal(out.get('roof').fuel,true);
  assert.equal(out.get('shop').anchor.brand,out.get('roof').anchor.brand);
});

test('independently mapped stations on adjacent lots keep their own canopy brands',()=>{
  const a=box('a','canopy',-10,-9,10,9),b=box('b','canopy',16,-9,36,9);
  const points=[place('Shell',3,0,{category:'gas_station',confidence:.8}),
    place('Mobil',22,1,{brand:'Mobil',category:'gas_station',confidence:.99})];
  for (const order of [points,points.toReversed()]) {
    const out=assignPlaces([a,b],order);
    assert.equal(out.get('a').anchor.brand,'shell');
    assert.equal(out.get('b').anchor.brand,'mobil');
  }
});

test('a named canopy resolves conflicting fuel pins within the same outline',()=>{
  const canopy=box('a','canopy',-9,-8,9,8,'Shell');
  const shop=box('b','retail',-7,12,7,22);
  const pins=[place('Phillips 66',0,5,{confidence:1,category:'gas_station'}),
    place('Shell',0,1,{confidence:.92,category:'gas_station'})];
  const matched=assignPlaces([canopy,shop],pins);
  assert.equal(matched.get('a').anchor.brand,'shell');
  assert.equal(matched.get('b').anchor.brand,'shell');
  assert.equal(assignPlaces([{...canopy,name:''},shop],pins).get('a').anchor.brand,'phillips66');
});

test('dense assignment preserves building ownership and shared-name ties across cell boundaries',()=>{
  const targets=[box('west','pad',-80,-15,-64,15),box('east','pad',-64,-15,-48,15)];
  const pins=[place('Bakery',-70,0),place('Independent Cafe',-60,0),place('Between',-64,0)];
  const sparse=assignPlaces(targets,pins);
  const extra=Array.from({length:120},(_,i)=>box('far'+i,'retail',100*i,90,100*i+20,110));
  const all=assignPlaces([...targets,...extra],[...pins,...extra.map((_,i)=>place('Shop '+i,100*i+10,100))]);
  for (const t of targets) assert.deepEqual(all.get(t.id),sparse.get(t.id));
  assert.equal(all.size,122);
  assert.equal(sameBusiness(place('Broadway Outfitters'),place('Broadway Outfitters Inc')),true);
  assert.equal(sameBusiness(place('Downtown Market'),place('Downtown Marketing')),true);
  assert.equal(sameBusiness(place('Downtown Market'),place('Downtown Salon')),false);
});

test('a slim roof over one row of pumps is one when it stands clear, an awning along a shop is not',()=>{
  const slim=box('roof','canopy',-14,-3,14,3.4),pumps=place('7-Eleven Fuel',4,6,{category:'gas_station'});
  assert.equal(assignPlaces([slim,box('shop','pad',-10,20,10,34)],[pumps]).get('roof')?.fuel,true);
  assert.ok(!assignPlaces([slim,box('shop','pad',-14,4,14,18)],[pumps]).get('roof')?.fuel);
});

test('three different stations well off a canopy leave it unnamed',()=>{
  const roof=box('roof','canopy',-10,-10,10,10);
  const far=(name,x,z)=>place(name,x,z,{category:'gas_station'});
  assert.equal(assignPlaces([roof],[far('Shell',70,0),far('Mobil',-70,0),far('BP',0,70)]).size,0);
  assert.equal(assignPlaces([roof],[far('Shell',70,0)]).get('roof').anchor.brand,'shell');
});

test('a station mapped in the shop keeps the forecourt and leaves unrelated buildings alone',()=>{
  const station=place('Holiday',24,1,{category:'gas_station'}),roof=box('roof','canopy',-10,-10,10,10);
  const list=[roof,box('shop','pad',18,-8,36,8),box('school','school',-26,-10,-11,10)];
  const out=assignPlaces(list,[station]);
  assert.equal(out.get('shop').fuel,true);
  assert.equal(out.get('roof').anchor.brand,out.get('shop').anchor.brand);
  const lone=assignPlaces([roof,list[2],box('clinic','retail',-10,12,10,24,'Medical Center'),box('walk','canopy',-12,11,12,13)],[{...station,x:0}]);
  assert.deepEqual([...lone.keys()],['roof']);
  const named=assignPlaces([roof,box('other','pad',12,-8,25,8),box('shop','pad',-28,-8,-16,8,'Holiday')],
    [{...station,name:'Holiday Stationstores',x:0}]);
  assert.equal(named.get('shop').fuel,true);
  assert.equal(named.has('other'),false);
});

test('tenants keep their order along a strip and share it evenly when their points coincide',()=>{
  const list=['a','b','c','d'].map((text,i)=>({item:{text},s:i*10+3}));
  assert.deepEqual(shareBays(list,4,40).map(q=>q.i),[0,1,2,3]);
  assert.deepEqual(shareBays(list.map(q=>({...q,s:20})),8,64).map(q=>q.i),[1,3,5,7]);
  const tight=shareBays([{item:{text:'a'},s:38},{item:{text:'b'},s:39},{item:{text:'c'},s:1}],4,40);
  assert.equal(new Set(tight.map(q=>q.i)).size,3);
  for (const q of tight) assert.ok(q.i>=0 && q.i<4);
  assert.equal(tight[0].item.text,'c');
});

test('all original chain ids survive alongside the twelve fallback kits',()=>{
  const expected=`culvers mcdonalds innout burgerking wendys arbys sonic dairyqueen jackinthebox whataburger
    fiveguys whitecastle raisingcanes chickfila kfc popeyes tacobell tacojohns chipotle qdoba
    subway jimmyjohns panera pizzahut dominos papamurphys papajohns littlecaesars starbucks caribou
    dutchbros scooters dunkin timhortons applebees perkins ihop dennys olivegarden target
    walmart costco samsclub homedepot lowes menards bestbuy kohls marshalls tjmaxx
    rosss petsmart petco michaels hobbylobby aldi kroger publix safeway albertsons
    cub hyvee wholefoods traderjoes lundsbyerlys meijer heb wegmans foodlion cvs
    walgreens riteaid dollargeneral dollartree familydollar ace gamestop verizon tmobile att
    greatclips batteriesplus holiday circlek kwiktrip caseys speedway seveneleven wawa sheetz
    quiktrip racetrac bucees cumberland shell bp amoco exxon mobil chevron
    texaco marathon citgo sunoco valero phillips66 conoco arco murphy sinclair
    cenex gulf autozone oreilly advanceauto napa jiffylube valvoline discounttire firestone
    wellsfargo chase bofa usbank pnc tdbank usps statefarm hampton holidayinn
    marriott bestwestern laquinta motel6 super8`.split(/\s+/);
  const ids=new Set(BRANDS.map(r=>r.id));
  assert.deepEqual(expected.filter(id=>!ids.has(id)),[]);
  assert.equal(KITS.length,12);
});

test('brand overrides name, then category, then the ordinary unbranded sign',()=>{
  assert.equal(recipeFor(place('Starbucks',0,0,{brand:"Culver's",category:'coffee_shop'})).id,'culvers');
  assert.equal(recipeFor(place("Culver's",0,0,{category:'fast_food'})).id,'culvers');
  for (const r of KITS) {
    const category=r.categories[0],a=place('Blue River LLC',0,0,{category,kinds:[]});
    for (const pin of [a,{amenity:category},{shop:category}]) assert.equal(recipeFor(pin),r);
    const {anchor}=assignPlaces([box('a','pad',-12,-9,12,9)],[a]).get('a');
    assert.equal(anchor.text,'Blue River');
    assert.equal(anchor.brand,r.id);
  }
  const local=place('Blue River LLC',0,0,{category:'florist',kinds:[]});
  assert.equal(recipeFor(local),null);
  assert.equal(assignPlaces([box('a','pad',-12,-9,12,9)],[local]).get('a').anchor.text,'Blue River');
  assert.equal(recipeFor({name:'Bank',category:'atm',kinds:['bank']}),null);
});
