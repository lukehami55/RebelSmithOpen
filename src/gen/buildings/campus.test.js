import test from 'node:test';
import assert from 'node:assert/strict';
import {campusAge,campusStoreys,campusUse,useOfName} from './campus.js';
import {campusRows,campusWall} from './campus-kit.js';
import {WALL} from './style.js';

const f=(o={})=>({area:1500,len:50,wid:20,fill:.95,height:0,levels:3,zone:{campus:true},...o});

test('the words of a name say what a building is for',()=>{
  const say={hall:['Maple Residence Hall','Southeast Suites'],library:['Parks Library'],lab:['Black Engineering','Plant Science Building','Physics Hall'],
    union:['Memorial Union','University Student Center','North Dining Hall'],arts:['Oscar Larson Performing Arts Center','Weeks Auditorium'],rec:['State Gymnasium','Wellness Center'],
    plant:['Power Plant','North Chilled Water Plant','Heating Plant'],glass:['Agronomy Greenhouse'],main:['Old Main','Administration Building','City Hall'],class:['Wagner Hall','College of Design'],bell:['Campanile']};
  for (const [use,names] of Object.entries(say)) for (const n of names) assert.equal(useOfName(n),use,n);
});

test('buildings that other kits know are left to them',()=>{
  const none=[['Roosevelt High School','school'],['Lincoln Elementary School',''],['St. Paul Chapel',''],['East Parking Deck','parking'],['Dykhouse Stadium',''],['Delta Tau Delta',''],
    ['Alpha Gamma Rho',''],['Mercy Hospital','hospital'],['Hampton Inn','hotel'],['Campus Garage','']];
  for (const [name,kind] of none) assert.equal(campusUse(f(),{name,kind}),null,name);
  // The same names off a campus: an office is an office, a school a school.
  for (const [name,kind] of [['Baldwin Building','office'],['Opus Center','office'],['Central High School','school'],['','school'],['Science Museum Shops','retail'],['Clinic Building','medical']])
    assert.equal(campusUse(f({zone:{campus:false}}),{name,kind}),null,name || kind);
  assert.equal(campusUse(f({zone:{campus:false}}),{name:'Olmsted County Courthouse',kind:'courthouse'}).use,'main');
});

test('a tag alone tells a hall of residence, and a bare outline on a campus holds classes',()=>{
  assert.equal(campusUse(f(),{name:'Abbott Hall',kind:'dormitory'}).use,'hall');
  assert.equal(campusUse(f(),{name:'',kind:'university'}).use,'class');
  assert.equal(campusUse(f({area:200}),{name:'',kind:'university'}),null);
});

test('years are read from what each time built',()=>{
  assert.equal(campusAge(f({year:1908}),{name:'x'},'class').age,'old');
  assert.equal(campusAge(f({levels:9,len:60,wid:15}),{name:'Young Hall'},'hall').age,'mid');
  assert.equal(campusAge(f({wid:18}),{name:'Solberg Hall'},'class',{obs:{good:true,flat:false,pitch:34}}).age,'old');
  assert.equal(campusAge(f({area:7000,wid:60,levels:4}),{name:'Science and Innovation Center'},'lab').age,'new');
});

test('storeys are ones people could stand in',()=>{
  assert.equal(campusStoreys('class','mid',13,3).n,3);
  assert.equal(campusStoreys('hall','mid',0,8).n,8);
  assert.equal(campusStoreys('class','mid',12.9,9).n,3);
  assert.equal(campusStoreys('rec','new',12,1).n,1);
});

const looks=[];
for (const use of ['hall','class','library','lab','union','main','arts','museum','rec','plant']) for (const age of ['old','mid','new']) for (const scheme of [.1,.5,.9]) for (const style of [1,2,4,11,12,13])
  looks.push({use,age,scheme,floors:use==='hall' && age==='mid'?8:3,fh:4,win:{style,bay:3.6},wall:{code:WALL.brick,colour:[.4,.2,.15]},stone:[.6,.58,.5],metal:[.5,.5,.5],glass:[.2,.3,.3],seed:Math.round(scheme*200),corner:null});

test('the pieces of a wall cover it once: no hole, nothing twice, whatever its use, age and size',()=>{
  for (const look of looks) for (const len of [1.4,6,17,38,90]) for (const [y0,y1,ground] of [[0,13,true],[0,4.6,true],[4.6,13,false],[13,18.2,false]]) for (const main of [true,false]) {
    const w=campusWall(look,{len,y0,y1,body:13,role:main?'front':'side',ground,crown:true,main,door:main && ground?len/2:null,long:90,glassAt:main?0:null});
    let sum=0;
    for (const q of w.fields.filter(q=>q.o===0)) {
      assert.ok(q.a>=-1e-6 && q.b<=len+1e-6 && q.lo>=y0-1e-6 && q.hi<=y1+1e-6,`${look.use} ${look.age} ${len}`);
      sum+=(q.b-q.a)*(q.hi-q.lo);
    }
    assert.ok(Math.abs(sum-len*(y1-y0))<.12*Math.max(1,len*.1),`${look.use} ${look.age} s${look.scheme} style${look.win.style} ${len}x${y0}-${y1} main${main}: ${sum.toFixed(2)} of ${(len*(y1-y0)).toFixed(2)}`);
    for (const q of w.fields) assert.ok(q.a<q.b && q.lo<q.hi && [q.a,q.b,q.lo,q.hi,...q.colour].every(Number.isFinite));
  }
});

test('floors line up over masses of different heights',()=>{
  const look=looks.find(l=>l.use==='class' && l.age==='mid'),R=campusRows(look,13);
  for (const y1 of [9,13,21]) for (const q of campusWall(look,{len:28,y0:0,y1,body:13,role:'front',ground:true,crown:true,main:false,door:null,long:60,glassAt:null}).fields)
    if (q.style!=null && q.o===0) assert.ok(Math.abs(q.lo/R.fh-Math.round(q.lo/R.fh))<1e-6);
});
