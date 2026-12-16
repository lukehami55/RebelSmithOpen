import {Vector3} from 'three';
import {el} from '../../ui/dom.js';
import {offers} from './arsenal.js';
import {createCounter} from './counter.js';
import {stencil,stamp,skull,siteArt,perkArt,powerArt,shopArt} from './insignia.js';
import {REVIVE_SECONDS,POWERS,redShift} from './survival.js';
import {SITES,closestSite,linked,distance,USE_RANGE} from './operation.js';
import './hud.css';
import {ALL,PRICE,STATIONS,TUNE_TIME,nearRadio} from './radio.js';
import {brushMask,paintTally} from './tally.js';
import {traumaLayer} from './trauma.js';

const write=(node,s)=>{if (node.textContent!==s) node.textContent=s;};
const scoreFormat=new Intl.NumberFormat('en-US');

export function createZombieHud(container,camera,units) {
  // Nearby objectives need finer precision than the road navigation labels.
  const rangeText=m=>units()==='imperial'?Math.round(m/.3048)+' ft':Math.round(m)+' m';
  const ink=kind=>el('i',{className:'z-ink',innerHTML:kind?stencil(kind):''});
  const marker=cls=>el('span',{className:'z-target '+cls},ink(),el('b'));
  const round=el('b'),left=el('span'),tip=el('small'),counter=createCounter(el);
  const tally=el('canvas');
  const badge=el('section',{className:'z-score'},tally,el('div',{},round,el('div',{className:'z-left'},ink('skull'),left)));
  const vitals=()=>el('div',{className:'z-vitals'},el('span'),el('b'),el('strong'),
    el('div',{},el('i')),el('em'),el('small',{},el('i',{innerHTML:skull}),el('b')));
  const self=vitals(),mate=vitals(),team=el('section',{className:'z-team'},mate,self,tip);
  const damage=el('div',{className:'z-damage'}),gain=el('strong',{className:'z-gain'},el('i',{innerHTML:skull}),el('span'));
  const finish=el('div',{className:'z-finish'},...Array.from({length:4},()=>el('i')));
  let lastPoints=0,lastKills=0,lastHp=100,lastRound=1,award=0,until=0;
  function stats(node,p,id) {
    const [icon,name,points,bar,hp,kills]=node.children;
    if (!icon.firstChild) {
      icon.append(el('i',{className:'z-face'}));
      node.classList.toggle('medic',!!id);
      write(name,'P'+(id+1));
    }
    write(points,scoreFormat.format(p.points));
    bar.firstChild.style.width=100*p.hp/p.max+'%';
    write(hp,p.hp?String(Math.ceil(p.hp)):'Down');
    write(kills.lastChild,String(p.kills));
    node.classList.toggle('critical',p.hp<36);
  }
  const message=el('b'),detail=el('span'),kicker=el('small'),clock=el('strong');
  const results=el('div',{className:'z-results'},...[0,1].map(()=>el('div',{},el('i',{className:'z-face'}),el('b'),el('span'),el('strong'))));
  const banner=el('div',{className:'z-banner'},kicker,el('div',{className:'z-headline'},message,clock),detail,results);
  const partner=marker('partner'),last=marker('last');
  const rows=Array.from({length:6},(_,i)=>el('div',{},el('kbd',{textContent:i+1}),ink(shopArt[i]),el('span',{},el('b'),el('small')),el('strong')));
  const title=el('h2'),wallet=el('strong');
  const store=el('section',{className:'z-shop'},el('header',{},ink('depot'),title,wallet),...rows,el('small',{textContent:'1–6 to buy or equip  ·  B to close  ·  Waves continue'}));
  const pickup=marker('z-pickup');
  const powers=POWERS.map((power,i)=>{
    const node=el('div',{},ink(powerArt[i]),el('b',{textContent:power.name}),el('strong'),el('i'));
    node.style.color='#'+power.color.toString(16).padStart(6,'0');
    return node;
  });
  const boosts=el('aside',{className:'z-boosts'},...powers);
  const objective=marker('objective'),plate=el('span'),radar=el('b',{},ink('radar'),'55 m');
  const plating=el('b',{},ink('armor'),plate),armor=el('small',{className:'z-armor'},plating,radar);
  team.prepend(armor);
  const seals=STATIONS.map(({name,color},i)=>{
    const seal=el('b',{title:name,'aria-label':name},ink(perkArt[i]));
    seal.style.color=color;
    return seal;
  });
  const perks=el('aside',{className:'z-perks'},...seals);
  team.prepend(perks);
  let owned=0,notice=0,drawn=0;
  const reward=el('aside',{className:'z-reward'},ink(),el('b'),el('span'));
  const heading=el('b'),task=el('span'),meter=el('i'),prompt=el('div',{className:'z-interact'});
  const waypoint=ink(),mission=el('section',{className:'z-mission'},waypoint,el('div',{},heading,task),meter);
  const bind=el('kbd'),action=el('b'),progress=el('i');
  prompt.append(bind,action,progress);
  function interact(key,label,ratio=0) {
    prompt.hidden=false;bind.hidden=!key;write(bind,key);write(action,label);
    progress.style.transform='scaleX('+ratio+')';
  }
  const trauma=traumaLayer();
  const root=el('div',{className:'zombies'},trauma.layer,damage,badge,team,gain,banner,store,partner,last,pickup,boosts,mission,objective,prompt);
  container.classList.add('survival');
  root.style.setProperty('--smear',brushMask());
  container.append(root);
  root.append(reward,counter.root,finish);
  const v=new Vector3();
  const markers=[partner,last,objective,pickup];
  // Reserve the map and street caption at the right edge. Stack markers
  // below higher priority labels without triggering a DOM layout read.
  function separateMarkers() {
    const gap=Math.max(5,3100/window.innerHeight);
    for(let i=0;i<markers.length;i++) {
      const node=markers[i];
      if (node.hidden) continue;
      const x=parseFloat(node.style.left),y=parseFloat(node.style.top);
      const top=x<27?31:x>74?Math.min(55,23000/window.innerHeight+7):12;
      const bottom=x>74 || x<27?76:86;
      const free=t=>t>=top && t<=bottom && markers.every((m,j)=>j>=i || m.hidden ||
        Math.abs(x-parseFloat(m.style.left))>Math.max(12,10500/window.innerWidth) ||
        Math.abs(t-parseFloat(m.style.top))>=gap-.01);
      const base=Math.max(top,Math.min(y,bottom));
      let t=base;
      for(let n=1;n<=8 && !free(t);n++) t=base+(n%2?1:-1)*Math.ceil(n/2)*gap;
      if (free(t)) node.style.top=t+'%';
      else node.hidden=true;
    }
  }
  function mark(node,point,label,height=2.15,kind='skull') {
    node.hidden=!point;
    if (!point) return;
    v.set(point.x,point.y+height,point.z).project(camera);
    if (v.z>1) {v.x=v.x>0?-1:1;v.y=0;}
    node.style.left=Math.min(91,Math.max(9,50+50*v.x))+'%';
    const edge=Math.abs(v.x)>.49;
    node.style.top=Math.min(edge?73:88,Math.max(edge && v.x<0?31:12,50-50*v.y))+'%';
    stamp(node.firstChild,kind);write(node.lastChild,label);
  }
  return {
    update(session,pose,shop,selection,pad,weapon,mapped) {
      root.hidden=!!mapped;
      const {player:p,state,slot,remote}=session,other=state.players[1-slot];
      const {enemies,delay,over}=state;
      const empty=!weapon.ammo && !weapon.reserve;
      counter.update(weapon,p,pad,shop || over || !p.hp);
      powers.forEach((node,i)=>{
        const seconds=state.powers[i];
        node.hidden=!seconds || over || shop;
        if (!node.hidden) {
          write(node.children[2],Math.ceil(seconds)+'s');
          node.classList.toggle('fading',seconds<4);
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
        mark(pickup,nearest,power.name+'  ·  '+rangeText(range),.98,powerArt[nearest.kind]);
      } else pickup.hidden=true;
      const d=remote?Math.hypot(pose.x-remote.x,pose.y-remote.y,pose.z-remote.z):0;
      const cleared=delay>5 && state.round>1 && !over;
      const shown=cleared?state.round-1:state.round;
      if (shown!==drawn) {paintTally(tally,shown);drawn=shown;}
      write(round,(redShift(shown)?'Red Shift  ':'Round ')+shown);
      const heavy=enemies.some(e=>e.brute && e.fall===null);
      badge.classList.toggle('warn',heavy || redShift(shown));
      write(left,delay?(cleared?'Cleared':'Stand by'):state.left+' left'+(heavy?'   ·   Brute':''));
      stats(self,p,slot);
      mate.hidden=!other;
      if (other) stats(mate,other,1-slot);
      const now=performance.now();
      if (owned!==p.perks) {
        const fresh=STATIONS.find(s=>s.bit&p.perks&~owned);
        owned=p.perks;
        if (fresh) {
          reward.style.color=fresh.color;
          stamp(reward.firstChild,perkArt[STATIONS.indexOf(fresh)]);
          write(reward.children[1],fresh.name);
          write(reward.lastChild,fresh.effect);
          notice=now+3600;
        } else notice=0;
      }
      perks.hidden=!owned;
      seals.forEach((node,i)=>node.hidden=!(owned&STATIONS[i].bit));
      reward.hidden=now>notice || shop || over || !p.hp || !!p.tuning || session.frozen();
      if (state.round<lastRound || p.kills<lastKills) until=0;
      const killed=p.kills>lastKills;
      if (killed && !shop && !over) {
        finish.getAnimations().forEach(a=>a.cancel());
        finish.animate([{opacity:1,scale:1.25},{opacity:1,scale:.9,offset:.3},{opacity:0,scale:1}],{duration:340});
      }
      if (p.points>lastPoints || killed) {
        award=(now<until?award:0)+Math.max(0,p.points-lastPoints);
        gain.firstChild.hidden=!killed;
        until=now+690;
        write(gain.lastChild,(award>0?'+'+award:'')+(p.kills-lastKills>1?'  /  '+(p.kills-lastKills)+' kills':''));
        gain.getAnimations().forEach(a=>a.cancel());
        gain.animate([{translate:'0 .35em',opacity:1},{opacity:1,offset:.65},{translate:'0 -.65em',opacity:0}],{duration:690});
      }
      gain.hidden=now>until || shop;
      const hit=p.hp+p.armor<lastHp;
      trauma.update(p,pose.yaw,now,hit,shop || over || !p.hp);
      if (hit) {
        damage.animate([{opacity:1},{opacity:0}],{duration:800});
      }
      damage.style.transform='rotate('+(pose.yaw-(p.hurtYaw || 0))+'rad)';
      lastPoints=p.points;lastKills=p.kills;lastHp=p.hp+p.armor;lastRound=state.round;
      write(tip,(pad?'VIEW':'B')+'    SUPPLY SHOP');
      partner.classList.toggle('critical',!!other && !other.hp);
      mark(partner,d>.7 && !over && remote,'P'+(2-slot)+' · '+rangeText(d),other && !other.hp?.76:2.08,other && !other.hp?'plus':'ally');
      mark(last,!over && state.left===1 && enemies.find(e=>e.fall===null),'Last zombie');
      let text='',sub='';
      const help=pad?'Y':'E';
      const op=state.operation,idx=op?closestSite(op,pose):-1;
      armor.hidden=!p.armor && !(op && linked(op));
      plating.hidden=!p.armor;radar.hidden=!op || !linked(op);write(plate,p.armor+'');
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
        stamp(waypoint,siteArt[idx]);
        write(heading,spec.name+'    '+rangeText(meters));
        write(task,active?status:idx===2?'Call for extraction':spec.reward+'   ·   +'+(idx?350:500));
        meter.style.transform='scaleX('+(active?(idx===2?op.flight:op.relay)/spec.duration:op.hold[idx]/spec.hold)+')';
        if (ready && !active && p.hp && !(other && !other.hp && d<3)) {
          interact(help,'Hold to '+spec.action.toLowerCase(),op.hold[idx]/spec.hold);
        } else if (meters>6 && p.hp && (!active || !inside)) {
          mark(objective,site,rangeText(meters),idx===0?5:3,siteArt[idx]);
        }
      }
      const radio=nearRadio(op,pose) && !over && !shop && !session.frozen() && p.hp &&
        !(other && !other.hp && d<3);
      if (radio && reward.hidden && owned!==ALL) {
        if(p.points<PRICE) interact('','Dead Air   ·   Need '+(PRICE-p.points)+' more points');
        else interact(help,p.tuning?'Tuning Dead Air':p.latched?'Release to tune again':'Hold for a perk   ·   '+PRICE+' pts',p.tuning/TUNE_TIME);
      } else if (op && linked(op) && !owned && !mission.hidden && !pose.air && p.hp &&
                 distance(pose,op.sites[0])<=SITES[0].radius && !radio && !(other && !other.hp)) {
        interact('','Return to the radio for a perk');
      }
      if (session.waiting()) text=other?'Waiting for teammate':'Preparing round';
      else if (session.frozen()) text='Teammate paused';
      else if (over) {
        text=op?.won?'Extracted':'Overrun';
        sub=(slot?'Waiting for host':help+'   Retry')+'       ·       Pause to leave';
        [...results.children].forEach((line,i)=>{
          const q=state.players[i];line.hidden=!q;
          if(!q) return;
          write(line.children[1],'P'+(i+1));
          write(line.children[2],q.kills+(q.kills===1?' kill':' kills'));
          write(line.children[3],scoreFormat.format(q.points)+' pts');
        });
      } else if (!p.hp) {
        text=p.revive?'Reviving '+Math.floor(p.revive/REVIVE_SECONDS*100)+'%':'You’re down';
        sub='A teammate can revive you. You also return next round.';
      } else if (other && !other.hp) {
        text=d<3?'Hold '+help+' to revive  ·  '+Math.floor(other.revive/REVIVE_SECONDS*100)+'%':'Teammate down  ·  '+rangeText(d);
      } else if (delay) {
        text='Round '+shown+(cleared?' cleared':'');
        sub=state.round===1?(op?'Secure the relay and depot for extraction.':'Walk over supply cases for squad bonuses.'):state.round===3?'Brutes resist stagger. Keep moving.':'Health and ammo restored';
        if (cleared && redShift(shown)) sub='Full armor and +500 points each';
        else if (!cleared && redShift(shown)) {
          text='Red Shift';
          sub='Runner packs incoming. Survive for full armor.';
        }
      } else if (empty) text='Out of ammo  ·  Resupply in the shop';
      store.hidden=!shop;
      const ending=over && !session.frozen(),intro=!!delay && !session.frozen() && !over && p.hp>0 && (!other || other.hp>0);
      results.hidden=!ending;
      write(kicker,ending?'Round '+state.round+(op?.won?'   ·   Squad bonus +1,000':'   ·   No survivors'):
        intro?(cleared || state.round===1?'Last Light':'Next wave'):'');
      clock.hidden=!intro || cleared;
      if(!clock.hidden) write(clock,'Starts in '+Math.ceil(delay)+'s');
      banner.classList.toggle('ending',ending);
      banner.classList.toggle('extracted',!!op?.won);
      banner.classList.toggle('cleared',cleared);
      banner.classList.toggle('countdown',intro);
      team.hidden=badge.hidden=ending;
      if(ending || shop) partner.hidden=last.hidden=objective.hidden=pickup.hidden=true;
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
      separateMarkers();
      // Keep the route visible on the map, but clear floating labels from
      // an approaching face. Check in screen space after label stacking.
      if(!objective.hidden) {
        const x=parseFloat(objective.style.left)/50-1,y=1-parseFloat(objective.style.top)/50;
        for(const e of enemies) {
          if(e.fall!==null || distance(e,pose)>7) continue;
          const depth=-v.set(e.x,e.y+(e.brute?1.82:1.5),e.z).applyMatrix4(camera.matrixWorldInverse).z;
          if(depth<.05) continue;
          v.applyMatrix4(camera.projectionMatrix);
          const scale=(e.brute?.6:.43)/depth;
          if(Math.abs(v.x-x)<scale*camera.projectionMatrix.elements[0]+80/window.innerWidth &&
             Math.abs(v.y-y)<scale*camera.projectionMatrix.elements[5]+25/window.innerHeight) {
            objective.hidden=true;break;
          }
        }
      }
      if (shop) {
        write(title,'Supply shop');write(wallet,scoreFormat.format(p.points)+' pts');
        write(store.lastChild,pad?'Stick to select  ·  Y to buy  ·  View to close  ·  Waves continue':'1–6 to buy or equip  ·  B to close  ·  Waves continue');
        offers(p).forEach(({name,detail,price},i)=>{
          const row=rows[i];
          row.classList.toggle('selected',i===selection);
          row.classList.toggle('dim',typeof price==='number' && price>p.points);
          write(row.children[2].firstChild,name);
          write(row.children[2].lastChild,detail);
          write(row.lastChild,typeof price==='number'?scoreFormat.format(price):price);
        });
      }
    },
    dispose() {container.classList.remove('survival');root.remove();},
  };
}
