import {withinUsCoverage} from '../data/geography.js';

const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const makeCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),n=>alphabet[n%32]).join('');
export const validCode=code=>/^[A-HJ-NP-Z2-9]{6}$/.test(code);
// The fourth snapshot format adds host-placed evacuation vehicles and cover.
// Match only clients that understand the same state and enemy types.
const prefix='rebelsmith-open-v4-';
export const validPosition=p=>p && [p.x,p.y,p.z,p.yaw].every(n=>Number.isFinite(n) && Math.abs(n)<1e6);

// Signaling only finds the other player. The address and gameplay go over their data channel.
export function connectRoom(Peer,{host,code,place,onStatus,onStart,onClose}) {
  const peer=new Peer(host?prefix+code:undefined);
  let link=null,closed=false,started=false,playing=false,timer,heartbeat,last=Date.now();
  const room={
    code,host,spawn:null,receive:null,
    send(data,replaceable=false) {
      if (link?.open && !(replaceable && link.dataChannel?.bufferedAmount>32768)) link.send(data);
    },
    close() {
      if (closed) return;
      closed=true;
      clearTimeout(timer);clearInterval(heartbeat);
      peer.destroy();
    },
  };
  function fail(message) {
    if (closed) return;
    room.close();
    onClose(message);
  }
  function timeout() {
    clearTimeout(timer);
    timer=setTimeout(()=>fail('Could not connect. Check the code and try again.'),25000);
  }
  function start(next) {
    started=true;clearTimeout(timer);
    let checked=last=Date.now();
    heartbeat=setInterval(()=>{
      const now=Date.now();
      // After a long main-thread stall, allow queued data-channel events
      // to run before declaring a disconnect. World loading can take longer
      // than a match heartbeat on a cold shader cache.
      if (now-checked<10000 && now-last>(playing?45000:150000)) fail('Lost connection to the other player.');
      else room.send({type:'ping'},true);
      checked=now;
    },3000);
    onStart(next,room);
  }
  function accept(connection) {
    if (closed || link || (!host && connection.peer!==prefix+code)) {
      connection.on('open',()=>{connection.send({type:'full'});setTimeout(()=>connection.close(),500);});
      connection.on('error',()=>{});
      return;
    }
    link=connection;
    timeout();
    link.on('close',()=>fail('The other player left the room.'));
    link.on('error',()=>fail('The connection to the other player failed.'));
    link.on('open',()=>{
      if (host) {
        const {lat,lon,name}=place;
        room.send({type:'welcome',lat,lon,name});
        start(place);
      }
    });
    link.on('data',data=>{
      if (!data || closed) return;
      last=Date.now();
      if (data.type==='frame') playing=true;
      if (!started && !host) {
        if (data.type==='full') return fail('That room already has two players.');
        if (data.type!=='welcome' || !withinUsCoverage(data.lat,data.lon) || typeof data.name!=='string') return;
        start({lat:data.lat,lon:data.lon,name:data.name.slice(0,200)});
      } else if (started) {
        if (!host && !room.spawn && data.type==='spawn' && validPosition(data)) {
          const {x,y,z,yaw}=data;
          room.spawn={x,y,z,yaw};
        } else room.receive?.(data);
      }
    });
  }
  timeout();
  peer.on('open',()=>{
    if (closed) return;
    if (host) {clearTimeout(timer);onStatus('Waiting for player two');}
    else accept(peer.connect(prefix+code,{serialization:'json',reliable:true}));
  });
  peer.on('connection',connection=>{
    if (host) accept(connection);
    else connection.close();
  });
  peer.on('error',error=>{
    if (started && link?.open) return;
    fail(error.type==='peer-unavailable'?'Room not found. Check the code with your host.':
      error.type==='unavailable-id'?'Code in use. Create another room.':'Room service unavailable. Try again shortly.');
  });
  peer.on('disconnected',()=>{if (!started) fail('Room service disconnected. Try again.');});
  return room;
}
