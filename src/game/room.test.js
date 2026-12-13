import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {connectRoom} from './room.js';

test('a loading stall gives queued frames time to arrive, a silent match still disconnects',t=>{
  let peer,now=0,ping,reason;
  t.mock.method(Date,'now',()=>now);
  t.mock.method(globalThis,'setInterval',fn=>{ping=fn;return 1;});
  t.mock.method(globalThis,'clearInterval',()=>{});
  class Peer extends EventEmitter {
    constructor(){super();peer=this;}
    destroy(){this.removeAllListeners();}
  }
  const connection=Object.assign(new EventEmitter(),{open:true,send(){}});
  const room=connectRoom(Peer,{host:true,code:'ABCDEF',place:{name:'Test'},onStart(){},onClose:msg=>reason=msg});
  t.after(()=>room.close());
  peer.emit('connection',connection);
  connection.emit('open');
  for(now=3000;now<=72000;now+=3000) ping();
  assert.equal(reason,undefined);
  connection.emit('data',{type:'frame'});
  now+=50000;ping();
  assert.equal(reason,undefined);
  connection.emit('data',{type:'frame'});
  for(let i=0;i<15;i++) {now+=3000;ping();}
  assert.equal(reason,undefined);
  now+=3000;ping();
  assert.match(reason,/Lost connection/);
});
