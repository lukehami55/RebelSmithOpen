import {Vector3} from 'three';
import {el} from '../../ui/dom.js';
import {GUNS,offers} from './arsenal.js';
import {REVIVE_SECONDS,POWERS} from './survival.js';
import {SITES,closestSite,linked,distance,USE_RANGE} from './operation.js';
import './hud.css';

const write=(node,s)=>{if (node.textContent!==s) node.textContent=s;};

export function createZombieHud(container,camera) {
  const round=el('b'),left=el('span'),points=el('strong'),kills=el('span'),tip=el('small');
  const badge=el('section',{className:'z-score'},round,el('div',{},el('b',{textContent:'Round'}),left),
    el('footer',{},points,kills));
  const vitals=()=>el('div',{className:'z-vitals'},el('b'),el('div',{},el('i')),el('strong'));
  const self=vitals(),mate=vitals(),team=el('section',{className:'z-team'},mate,self,tip);
  const damage=el('div',{className:'z-damage'}),gain=el('strong',{className:'z-gain'});
  let lastPoints=0,lastKills=0,lastHp=100,lastRound=1,award=0,until=0;
  function stats(node,p,name) {
    write(node.firstChild,name);
    node.children[1].firstChild.style.width=100*p.hp/p.max+'%';
    write(node.lastChild,p.hp?String(Math.ceil(p.hp)):'Down');
    node.classList.toggle('critical',p.hp<36);
  }
  const message=el('b'),detail=el('span'),banner=el('div',{className:'z-banner'},message,detail);
  const partner=el('span',{className:'z-target'}),last=el('span',{className:'z-target last'});
  const rows=Array.from({length:6},(_,i)=>el('div',{},el('kbd',{textContent:i+1}),el('span',{},el('b'),el('small')),el('strong')));
  const title=el('h2');
  const store=el('section',{className:'z-shop'},title,...rows,el('small',{textContent:'1–6 to buy or equip  ·  B to close  ·  Waves continue'}));
  const pickup=el('span',{className:'z-target z-pickup'});
  const powers=POWERS.map(power=>{
    const node=el('div',{},el('b',{textContent:power.name}),el('strong'),el('i'));
    node.style.color='#'+power.color.toString(16).padStart(6,'0');
    return node;
  });
  const boosts=el('aside',{className:'z-boosts'},...powers);
  const objective=el('span',{className:'z-target'}),armor=el('small',{className:'z-armor'});
  team.prepend(armor);
  const heading=el('b'),task=el('span'),meter=el('i'),prompt=el('div',{className:'z-interact'});
  const mission=el('section',{className:'z-mission'},heading,task,meter);
  const root=el('div',{className:'zombies'},damage,badge,team,gain,banner,store,partner,last,pickup,boosts,mission,objective,prompt);
  container.classList.add('survival');
  container.append(root);
  const v=new Vector3();
  function mark(node,point,label,height=2.15) {
    node.hidden=!point;
    if (!point) return;
    v.set(point.x,point.y+height,point.z).project(camera);
    if (v.z>1) {v.x=v.x>0?-1:1;v.y=0;}
    node.style.left=Math.min(91,Math.max(9,50+50*v.x))+'%';
    const edge=Math.abs(v.x)>.49;
    node.style.top=Math.min(edge?73:88,Math.max(edge && v.x<0?31:12,50-50*v.y))+'%';
    write(node,label);
  }
  return {
    update(session,pose,shop,selection,pad,empty,mapped) {
      root.hidden=!!mapped;
      const {player:p,state,slot,remote}=session,other=state.players[1-slot];
      const {enemies,delay,over}=state;
      powers.forEach((node,i)=>{
        const seconds=state.powers[i];
        node.hidden=!seconds || over;
        if (!node.hidden) {
          write(node.children[1],Math.ceil(seconds)+'s');
          node.lastChild.style.transform='scaleX('+seconds/POWERS[i].seconds+')';
        }
      });
      let nearest=null,range=16;
      for(const drop of state.drops) {
        const dist=Math.hypot(pose.x-drop.x,pose.z-drop.z,pose.y-drop.y);
        if(dist<range) {nearest=drop;range=dist;}
      }
      if (nearest && !over && !shop && p.hp) {
        const power=POWERS[nearest.kind];
        pickup.style.color='#'+power.color.toString(16).padStart(6,'0');
        mark(pickup,nearest,power.name+'  ·  '+Math.round(range)+' m',.98);
      } else pickup.hidden=true;
      const d=remote?Math.hypot(pose.x-remote.x,pose.y-remote.y,pose.z-remote.z):0;
      write(round,String(state.round).padStart(2,'0'));
      const heavy=enemies.some(e=>e.brute && e.fall===null);
      write(left,delay?'Stand by':state.left+' remaining'+(heavy?'  /  Brute':''));
      write(points,p.points+' PTS');
      write(kills,p.kills+(p.kills===1?' kill':' kills'));
      stats(self,p,other?'P'+(slot+1):'HP');
      mate.hidden=!other;
      if (other) stats(mate,other,'P'+(2-slot));
      const now=performance.now();
      if (state.round<lastRound || p.kills<lastKills) until=0;
      if (p.points>lastPoints) {
        award=(now<until?award:0)+p.points-lastPoints;
        until=now+800;
        write(gain,'+'+award+(p.kills>lastKills?'  /  Kill':''));
      }
      gain.hidden=now>until || shop;
      if (p.hp+p.armor<lastHp) {
        damage.animate([{opacity:1},{opacity:0}],{duration:800});
      }
      damage.style.transform='rotate('+(pose.yaw-(p.hurtYaw || 0))+'rad)';
      lastPoints=p.points;lastKills=p.kills;lastHp=p.hp+p.armor;lastRound=state.round;
      root.classList.toggle('hurt',p.hp<=35);
      write(tip,GUNS[p.gun].name+'  /  Lv '+p.levels[p.gun]+'    ·    '+(pad?'View':'B')+' Shop');
      partner.classList.toggle('critical',!!other && !other.hp);
      mark(partner,d>.7 && !over && remote,'P'+(2-slot)+' · '+Math.round(d)+' m'+(other && !other.hp?'  +':''),other && !other.hp?.76:2.08);
      mark(last,!over && state.left===1 && enemies.find(e=>e.fall===null),'Last zombie');
      let text='',sub='';
      const help=pad?'Y':'E';
      const op=state.operation,idx=op?closestSite(op,pose):-1;
      armor.hidden=!p.armor && !(op && linked(op));
      write(armor,[p.armor && '▰  '+p.armor+' armor',op && linked(op) && 'Radar  55 m'].filter(Boolean).join('   /   '));
      mission.hidden=idx<0 || shop || over || session.frozen();
      prompt.hidden=objective.hidden=true;
      if (!mission.hidden) {
        const site=op.sites[idx],spec=SITES[idx],meters=distance(site,pose);
        const active=op.hold[idx]>=spec.hold,inside=meters<=spec.radius && Math.abs(site.y-pose.y)<2.5;
        const ready=inside && meters<=USE_RANGE && !pose.air;
        const remaining=Math.ceil(spec.duration-(idx===2?op.flight:op.relay));
        const status=idx===0?(inside?'Defend relay':'Return to relay')+'  ·  '+remaining+'s':
          remaining?'Rescue inbound  ·  '+remaining+'s':'Rally inside the zone';
        const color=idx===2?'#89ffd1':'#ffd084';
        objective.style.color=mission.style.color=color;
        write(heading,spec.code+'   /   '+spec.name+'   ·   '+Math.round(meters)+' m');
        write(task,active?status:idx===2?'Call rescue or keep fighting':spec.reward+'   ·   +'+(idx?350:500));
        meter.style.transform='scaleX('+(active?(idx===2?op.flight:op.relay)/spec.duration:op.hold[idx]/spec.hold)+')';
        if (ready && !active && p.hp && !(other && !other.hp && d<3)) {
          prompt.hidden=false;
          write(prompt,'Hold '+help+'    /    '+spec.action+'    '+Math.floor(100*op.hold[idx]/spec.hold)+'%');
        } else if (meters>6 && p.hp && (!active || !inside)) {
          mark(objective,site,spec.code+'   '+Math.round(meters)+' m',idx===0?5:3);
          if (!partner.hidden && Math.abs(parseFloat(partner.style.left)-parseFloat(objective.style.left))<10 &&
              Math.abs(parseFloat(partner.style.top)-parseFloat(objective.style.top))<6)
            objective.style.top=Math.max(11,parseFloat(objective.style.top)-6)+'%';
        }
      }
      if (session.waiting()) text=other?'Waiting for teammate':'Preparing round';
      else if (session.frozen()) text='Teammate paused';
      else if (over) {
        text=(op?.won?'Extracted':'Overrun')+'  /  Round '+state.round;
        sub=state.players.map((q,i)=>'P'+(i+1)+' · '+q.kills+' kills').join('   /   ')+'    —    '+(slot?'Waiting for host':help+' to retry')+'  ·  Pause to leave';
      } else if (!p.hp) {
        text=p.revive?'Reviving '+Math.floor(p.revive/REVIVE_SECONDS*100)+'%':'You’re down';
        sub='A teammate can revive you. You also return next round.';
      } else if (other && !other.hp) {
        text=d<3?'Hold '+help+' to revive  ·  '+Math.floor(other.revive/REVIVE_SECONDS*100)+'%':'Teammate down  ·  '+Math.round(d)+' m';
      } else if (delay) {
        text='Round '+state.round+' in '+Math.ceil(delay);
        sub=state.round===1?(op?'Secure A and B to unlock extraction.':'Walk over supply cases for squad bonuses.'):state.round===3?'Brutes resist stagger. Keep moving.':'Health and ammo restored';
      } else if (empty) text='Out of ammo  ·  Resupply in the shop';
      store.hidden=!shop;
      banner.classList.toggle('extracted',!!op?.won);
      banner.classList.toggle('countdown',!!delay && !session.frozen() && !over);
      banner.hidden=!text || shop;
      write(message,text);write(detail,sub);
      // A nearby teammate can project directly over the countdown. Suppress
      // only colliding labels, keeping edge markers and revive prompts intact.
      if (delay && !banner.hidden && !session.frozen()) {
        const compact=window.innerWidth<=650 || window.innerHeight<=510;
        for (const marker of [partner,pickup,last,objective]) {
          if (marker.hidden) continue;
          const x=parseFloat(marker.style.left),y=parseFloat(marker.style.top);
          if (Math.abs(x-50)<(compact?39:25) && y<(compact?35:24)) marker.hidden=true;
        }
      }
      if (shop) {
        write(title,'Supply shop  /  '+p.points+' pts');
        write(store.lastChild,pad?'Stick to select  ·  Y to buy  ·  View to close  ·  Waves continue':'1–6 to buy or equip  ·  B to close  ·  Waves continue');
        offers(p).forEach(({name,detail,price},i)=>{
          const row=rows[i];
          row.classList.toggle('selected',i===selection);
          row.classList.toggle('dim',typeof price==='number' && price>p.points);
          write(row.children[1].firstChild,name);
          write(row.children[1].lastChild,detail);
          write(row.lastChild,String(price));
        });
      }
    },
    dispose() {container.classList.remove('survival');root.remove();},
  };
}
