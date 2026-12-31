import test from 'node:test';
import assert from 'node:assert/strict';
import {createKerbside} from './kerbside.js';
import {createPursuit} from './pursuit.js';
import {contact} from './contact.js';
import {SPECS} from '../../game/vehicles/specs.js';

const road=(width=9,length=900)=>({length,lead:100,tail:100,run:length-200,at:s=>({x:0,z:Math.max(0,Math.min(length,s)),dx:0,dz:1,width})});
// Down +z the driver's right is -x here: side = -x.
const {length:LONG,width:WIDE}=SPECS.sedan,car=(side,z,yaw=0)=>({x:-side,y:0,z,yaw,vx:0,vz:0,spec:SPECS.sedan});
const lot=list=>(x,z,r,visit)=>{for (const f of list) if (Math.hypot(f.x-x,f.z-z)<r) visit(f);};

test('what is parked leaves the rest of the road, whichever way it stands',()=>{
  const steer=createKerbside(road(),lot([car(3.6,60),car(-3.4,60),car(4.4,120,Math.PI/2)]));
  assert.equal(steer(24,1.65,12,1.3),1.65,'nothing near');
  assert.ok(Math.abs(steer(50,3,14,1.3)-(3.6-WIDE/2-1.3))<.02);
  assert.ok(Math.abs(steer(50,-3,14,1.3)+(3.4-WIDE/2-1.3))<.02);
  // Nose in, it reaches further out.
  assert.ok(Math.abs(steer(112,3,14,1.3)-(4.4-LONG/2-1.3))<.02);
  // Hardly any way between two: through the middle.
  const tight=createKerbside(road(),lot([car(1.9,60),car(-1.9,60)]));
  assert.ok(Math.abs(tight(58,1.5,6,1.3))<.02);
});

test('with cars parked along both kerbs nobody in the chase runs into one by itself',()=>{
  for (const seed of [.12,.4,.77]) {
    const row=[];
    for (let z=8;z<880;z+=7) row.push(car(3.45,z),car(-3.45,z+3));
    // The van of the opening stands further out than they do.
    row.push(car(2.6,78));
    const near=lot(row);let n=seed*1e4;
    const random=()=>{n=(n*16807+11)%2147483647;return n/2147483647;},hits=[];
    const game=createPursuit({route:road(),lead:100,opening:true,kerb:1.4,random,near,parked:c=>{
      // (Knocked or in a skid is another matter.)
      if (c.wreck || c.recovery>0 || Math.abs(c.kick)>.4 || c.cooldown>0) return null;
      let hit=null;near(c.x,c.z,8,f=>{hit ??= contact(c,f) && f;});
      // A rub of a few centimetres in the thick of it is no crash.
      const h=hit && contact(c,hit);
      if (h && (h.depth>.1 || h.closing>5)) hits.push([seed,c.variant,c.s.toFixed(0),c.side.toFixed(2),h.depth.toFixed(2),h.closing.toFixed(1)].join(' '));
      return null;
    }});
    game.call();
    for (let i=0;i<60*9;i++) game.update(1/60);
    game.go();
    for (let i=0;i<60*40 && !game.result;i++) {
      game.update(1/60);
      near(game.truck.x,game.truck.z,8,f=>{if (Math.abs(game.truck.kick)<.4 && !game.truck.recovery && game.truck.s>112) assert.ok(!contact(game.truck,f),`truck at ${game.truck.s.toFixed(0)} m, ${game.truck.side.toFixed(2)} out`);});
    }
    assert.deepEqual(hits,[]);
  }
});
