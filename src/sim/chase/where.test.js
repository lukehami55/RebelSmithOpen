import test from 'node:test';
import assert from 'node:assert/strict';
import {townAmong,townIn} from './where.js';

test('the loading screen names the town, never a door, a street or two numbers',()=>{
  assert.deepEqual(townIn('12 West Main Street, Telluride, CO'),{town:'Telluride',state:'CO'});
  assert.deepEqual(townIn('Naperville, IL'),{town:'Naperville',state:'IL'});
  for (const name of ['37.93750, -107.81230','12 West Main Street, CO','County Road 9, IA','Old Mill Road, VT','',null]) assert.equal(townIn(name),null,String(name));
});
test('without a name for the pin it is the town of those about it',()=>{
  const at=(t,s)=>({t,s});
  assert.deepEqual(townAmong([at('',''),at('Mountain Village','CO'),at('TELLURIDE','CO'),at('TELLURIDE','CO')]),{town:'Telluride',state:'CO'});
  assert.deepEqual(townAmong([at("COEUR D'ALENE",'ID')]),{town:"Coeur D'alene",state:'ID'});
  assert.equal(townAmong([]),null);
});
