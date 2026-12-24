// What makes one passer-by unlike the next, besides clothes: how they walk, what their hands are doing, where they look, and whom they are with.
import {BODIES,CHILDREN,PEOPLE,dressFor,looksLike,someone} from './wardrobe.js';
import {STRIDE,armRow} from './crowd.js';
import {clamp,damp,hypot2,wrap} from '../core/math.js';

const RUNNERS=['man1','man3','man4','woman1','woman2'];
// Steps a minute by gait: least, and how much more.
const CADENCE={walk:[107,9],brisk:[113,9],stroll:[96,10],amble:[100,10],jog:[164,14]};

/** Body, clothes, gait and what is carried, for someone at p.x, p.z. day: {temp,wet,snow,hour,weekend,setting}; as: {jog,child,with,use}. */
export function appear(p,people,strides,R,day,as={}) {
  const near=new Set(),looks=new Set();
  for (const o of people) if (o!==p && o.dress) {looks.add(looksLike(o.dress));if (hypot2(o.x-p.x,o.z-p.z)<12) near.add(o.type);}
  const free=k=>!near.has(k),other=as.with?.type;
  if (as.child) p.type=CHILDREN[Math.floor(R()*CHILDREN.length)];
  else if (as.jog) p.type=RUNNERS.filter(free)[Math.floor(R()*RUNNERS.filter(free).length)] ?? RUNNERS[p.id%RUNNERS.length];
  // Company is mostly of an age.
  else p.type=someone(R,k=>free(k) && (!other || k!==other && (as.guardian?BODIES[k].age<55:Math.abs(BODIES[k].age-BODIES[other].age)<22)));
  const b=BODIES[p.type];
  for (let i=0;i<8;i++) {p.dress=dressFor(p.type,{...day,jog:as.jog,R});if (!looks.has(looksLike(p.dress))) break;}
  p.scale=.965+R()*.07;p.wide=(b.heavy?.98:.96)+R()*.075;
  p.gait=as.jog?'jog':b.age>62?'stroll':b.heavy && R()<.6?'amble':R()<(day.setting>1 && !day.weekend?.38:.14)?'brisk':R()<.2?'amble':'walk';
  const [least,more]=CADENCE[p.gait];
  p.pace=(strides[p.type]?.[p.gait] ?? STRIDE[p.gait]*(b.child?.75:b.woman?.94:1.03))*p.scale*(least+R()*more)/120;
  p.stance=R()<.55?'rest':'idle';p.word=R()<.5?'talk':'chat';
  // Hands. A phone comes out and goes away again; the rest stays as it is.
  p.busy=[null,null];p.carry=null;p.phone=0;
  if (as.jog) return p;
  const cold=day.temp<9,pockets=!p.dress.wear.some(g=>/dress|skirt|leggings/.test(g));
  if (b.child) {if (as.use==='school') p.pack=true;return p;}
  const take=(thing,side,arm)=>{p.busy[side==='L'?0:1]=arm;(p.carry ??= []).push([thing,side]);};
  if (R()<(day.setting>1?.16:.04)) take('shopping',R()<.5?'L':'R','bag');
  else if (b.woman && R()<.24) take('handbag',R()<.5?'L':'R','bag');
  else if (R()<(day.setting>1?.17:.07) && !p.dress.wear.includes('suit')) {p.pack=true;if (R()<.3) p.busy[0]='strap';}
  if (!p.busy[1] && day.hour<12 && R()<(day.setting>1?.16:.07)) take('cup','R','cup');
  else if (!p.busy[1] && R()<.03) take('call','R','call');
  else if (!p.busy[1] && b.age<60 && R()<.3) {p.phone=2+R()*20;(p.carry ??= []).push(['phone','R']);}
  if (pockets && R()<(cold?.62:.16)) {if (!p.busy[0]) p.busy[0]='pocket';if (!p.busy[1] && !p.phone && R()<.7) p.busy[1]='pocket';}
  p.fold=!p.busy[0] && !p.busy[1] && !p.phone && R()<.3;
  return p;
}
/** Who walks along with somebody just made: [] or up to three more, as appear()'s `as`. */
export function company(p,R,day) {
  if (p.gait==='jog') return [];
  const k=R(),kids=day.hour>8 && day.hour<20 && (day.weekend || day.hour>14.5)?.14:.05;
  if (k<kids && BODIES[p.type].age<56) return [{child:true},...(R()<.45?[{with:p,guardian:true}]:[]),...(R()<.3?[{child:true}]:[])];
  if (k<kids+(day.setting>1?.27:.3)) return [{with:p},...(R()<.16?[{with:p}]:[])];
  return [];
}

const at={x:0,z:0};
/** Keep beside whoever is being walked with, or behind where the walk is narrow. False once they have parted. */
export function accompany(p,dt,world,people) {
  const l=p.lead;
  if (!l || !people.includes(l) || l.state!=='walk' || hypot2(l.x-p.x,l.z-p.z)>9) {p.lead=null;return false;}
  p.path=l.path;p.s=l.s;p.dir=l.dir;p.joint=l.joint;p.crossing=l.crossing;p.waiting=l.waiting;p.curb=l.curb;p.watch=l.watch;
  const s=Math.sin(l.yaw),c=Math.cos(l.yaw),gap=p.beside*(BODIES[p.type].child?.56:.68);
  if (!(p.roomAt>p.t)) {
    p.roomAt=p.t+.4;
    const g=world.groundAt(l.x+c*gap*1.25,l.z-s*gap*1.25,l.y+1);
    p.abreast=Boolean(g) && (g.surface!=='road' || l.onRoad) && Math.abs(g.y-l.y)<.3 && Math.abs(gap)<1.2;
  }
  // From beside to behind and back over a few steps, not in one.
  p.gapX=damp(p.gapX ?? gap,p.abreast?gap:Math.sign(gap)*.12,1.6,dt);p.gapZ=damp(p.gapZ ?? 0,p.abreast?-.02*(p.id%5):-.95,1.6,dt);
  at.x=l.x+c*p.gapX+s*p.gapZ;at.z=l.z-s*p.gapX+c*p.gapZ;
  const dx=at.x-p.x,dz=at.z-p.z,d=hypot2(dx,dz),ahead=dx*s+dz*c;
  p.speed=damp(p.speed,l.speed<.15 && d<.3?0:clamp(l.speed+ahead*1.4,0,l.pace+.9),6,dt);
  if (p.speed>.05) {const step=Math.min(d,(p.speed+.25)*dt);if (d>.004) {p.x+=dx/d*step;p.z+=dz/d*step;}}
  const turn=clamp(wrap(l.yaw-p.yaw),-3*dt,3*dt);
  p.yaw=wrap(p.yaw+turn+(d>.5 && p.speed>.4?clamp(wrap(Math.atan2(dx,dz)-p.yaw),-1,1)*dt*2:0));
  return true;
}

const calm=new Set(['walk','visit','pump','board','bus','parkWalk']);
/** Each frame, for those near enough to see it: eyes first, then the head, then (elsewhere) the body; and the arms taking up or dropping what they do. */
export function behave(p,dt,{walker=null,face=null,friend=null}={}) {
  const g=p.gaze ??= [0,0,0],arms=p.arms ??= [-1,-1],hold=p.hold ??= [0,0],easy=calm.has(p.state) && !p.down;
  let yaw=0,pitch=0;
  const still=p.gaitSpeed<.3,seed=p.id*1.7;
  // The phone: some seconds looking at it, some seconds not.
  if (p.phone && (p.phone-=dt)<=0) {p.reading=!p.reading;p.phone=p.reading?5+(p.id*7)%14:8+(p.id*5)%25;}
  const reading=p.phone && p.reading && easy && !p.onRoad && !p.curb && p.clip!=='sit';
  if (friend) {yaw=wrap(Math.atan2(friend.x-p.x,friend.z-p.z)-p.yaw);pitch=clamp((p.dress && friend.type?BODIES[p.type].child?-.35:BODIES[friend.type].child?.3:0:0),-.4,.4);if (Math.sin(p.t*.7+seed)>(still?.62:-.1)) yaw*=.15;}
  else if (p.curb && p.watch!=null) yaw=wrap(p.watch-p.yaw);
  else if (p.curb) yaw=Math.sin(p.t*1.5+seed)>0?.95:-.95;
  // The body faces the smoke already (people.js): the head goes up a little and stays on it.
  else if (p.state==='watch') pitch=-.14;
  else if (reading) {pitch=.46;yaw=-.1;}
  else if (p.state==='flee') yaw=Math.sin(p.t*1.1+seed)>.72?(p.id%2?1.15:-1.15):0;
  else if (face!=null && Math.abs(wrap(face-p.yaw))>.12) yaw=wrap(face-p.yaw)*1.3;
  else {
    // Idle eyes: somewhere ahead, now and then to one side or down at the ground.
    const k=Math.floor(p.t*(still?.42:.3)+seed),h=Math.sin(k*12.9898+p.id*78.233)*43758.5453,r=h-Math.floor(h);
    yaw=r<.45?0:(r-.72)*(still?2.2:1.3);pitch=r<.2 && !still?.2:r>.93?-.12:.03;
    const dx=walker?walker.x-p.x:9,dz=walker?walker.z-p.z:9,d=hypot2(dx,dz),to=wrap(Math.atan2(dx,dz)-p.yaw);
    if (d<3.6 && d>.4 && Math.abs(to)<1.2 && Math.sin(p.t*.9+seed)>.1) {yaw=to;pitch=0;}
  }
  if (p.down) yaw=pitch=0;
  yaw=clamp(yaw,-1.25,1.25);
  g[2]=damp(g[2],clamp(yaw-g[0],-.42,.42),18,dt);g[0]=damp(g[0],yaw,reading?3:4.6,dt);g[1]=damp(g[1],pitch,4,dt);
  for (let i=0;i<2;i++) {
    let want=easy && p.clip!=='sit' && !(p.talking && i===1)?p.busy?.[i]:null;
    if (i===1 && reading && !p.busy[1]) want='phone';
    if (!want && easy && p.fold && still && p.t%60>18 && !p.talking && p.clip!=='sit') want=i?'foldOver':'foldUnder';
    if (want && want!==p['arm'+i]) {if (hold[i]<.03) p['arm'+i]=want;else want=null;}
    hold[i]=clamp(hold[i]+(want?dt*2.6:-dt*(easy?2.4:6)),0,1);
    const k=hold[i];
    arms[i]=armRow(p['arm'+i],i?'R':'L',k*k*(3-2*k));
  }
}
