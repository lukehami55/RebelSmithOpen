import {Vector3} from 'three';
import {el} from '../../ui/dom.js';
import {GUNS,offers} from './arsenal.js';
import {REVIVE_SECONDS} from './survival.js';
import './hud.css';

const write=(node,s)=>{if (node.textContent!==s) node.textContent=s;};

export function createZombieHud(container,camera) {
  const round=el('b'),left=el('span'),health=el('i'),points=el('strong'),mate=el('small'),tip=el('small');
  const badge=el('section',{className:'z-score'},el('div',{},round,left),el('div',{className:'z-health'},health),points,mate,tip);
  const message=el('b'),detail=el('span'),banner=el('div',{className:'z-banner'},message,detail);
  const partner=el('span',{className:'z-target'}),last=el('span',{className:'z-target last'});
  const rows=Array.from({length:6},(_,i)=>el('div',{},el('kbd',{textContent:i+1}),el('span'),el('strong')));
  const title=el('h2');
  const store=el('section',{className:'z-shop'},title,...rows,el('small',{textContent:'1–6 to buy or equip  ·  B to close  ·  Waves continue'}));
  const root=el('div',{className:'zombies'},badge,banner,store,partner,last);
  container.classList.add('survival');
  container.append(root);
  const v=new Vector3();
  function mark(node,point,label) {
    node.hidden=!point;
    if (!point) return;
    v.set(point.x,point.y+2.15,point.z).project(camera);
    if (v.z>1) {v.x=v.x>0?-1:1;v.y=0;}
    node.style.left=Math.min(91,Math.max(9,50+50*v.x))+'%';
    node.style.top=Math.min(88,Math.max(12,50-50*v.y))+'%';
    write(node,label);
  }
  return {
    update(session,pose,shop,selection,pad,empty) {
      const {player:p,state,slot,remote}=session,other=state.players[1-slot];
      const {enemies,delay,over}=state;
      const d=remote?Math.hypot(pose.x-remote.x,pose.y-remote.y,pose.z-remote.z):0;
      write(round,'Round '+String(state.round).padStart(2,'0'));
      write(left,delay?'Preparing':state.left+' left');
      write(points,Math.ceil(p.hp)+' HP  ·  '+p.points+' pts  ·  '+p.kills+' kills');
      health.style.width=100*p.hp/p.max+'%';
      root.classList.toggle('hurt',p.hp<=35);
      write(tip,GUNS[p.gun].name+'  /  Lv '+p.levels[p.gun]+'    ·    '+(pad?'View':'B')+' Shop');
      write(mate,other?'P'+(2-slot)+'  ·  '+(other.hp?Math.ceil(other.hp)+' HP':'Down')+'  ·  '+other.points+' pts':'');
      mark(partner,d>.7 && !over && remote,'P'+(2-slot)+' · '+Math.round(d)+' m'+(other && !other.hp?'  +':''));
      mark(last,!over && state.left===1 && enemies.find(e=>e.fall===null),'Last zombie');
      let text='',sub='';
      const help=pad?'Y':'E';
      if (session.waiting()) text=other?'Waiting for teammate':'Preparing round';
      else if (session.frozen()) text='Teammate paused';
      else if (over) {
        text='Overrun  /  Round '+state.round;
        sub=state.players.map((q,i)=>'P'+(i+1)+' · '+q.kills+' kills').join('   /   ')+'    —    '+(slot?'Waiting for host':help+' to retry')+'  ·  Pause to leave';
      } else if (!p.hp) {
        text=p.revive?'Reviving '+Math.floor(p.revive/REVIVE_SECONDS*100)+'%':'You’re down';
        sub='A teammate can revive you. You also return next round.';
      } else if (other && !other.hp) {
        text=d<3?'Hold '+help+' to revive  ·  '+Math.floor(other.revive/REVIVE_SECONDS*100)+'%':'Teammate down  ·  '+Math.round(d)+' m';
      } else if (delay) {
        text='Round '+state.round+' in '+Math.ceil(delay);
        sub=state.round===1?(other?'Stay together. Survive the wave.':'Survive the wave. Earn points for upgrades.'):'Health and ammo restored';
      } else if (empty) text='Out of ammo  ·  Resupply in the shop';
      store.hidden=!shop;
      banner.hidden=!text || shop;
      write(message,text);write(detail,sub);
      if (shop) {
        write(title,'Supply shop  /  '+p.points+' pts');
        write(store.lastChild,pad?'Stick to select  ·  Y to buy  ·  View to close  ·  Waves continue':'1–6 to buy or equip  ·  B to close  ·  Waves continue');
        offers(p).forEach(({name,detail,price},i)=>{
          const row=rows[i];
          row.classList.toggle('selected',i===selection);
          row.classList.toggle('dim',typeof price==='number' && price>p.points);
          write(row.children[1],name+' · '+detail);
          write(row.lastChild,String(price));
        });
      }
    },
    dispose() {container.classList.remove('survival');root.remove();},
  };
}
