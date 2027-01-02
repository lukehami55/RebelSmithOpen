// Fixed damage scenarios as strips of frames, the same on any build:
//   node tools/look/damage-strip.mjs --scenes playground,house,tower,street,nightfire --out DIR --dist DIR --nobuild [--gpu radeon] [--quality high]
// Scenes find their own subject near a place: nothing is hard-wired to what stands there.
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {arg,launch,openGame} from './lib.mjs';
import {installDamage} from './damage-page.js';

const out=resolve(arg('out','work/damage'));
await mkdir(out,{recursive:true});
const PLACES={playground:[41.77031,-88.16017],house:[41.7508,-88.1535],house2:[35.8700,-78.8400],house3:[33.3010,-111.8300],brick:[42.3300,-71.0700],tower:[39.5400,-104.8900],topple:[41.8786,-87.6359],street:[36.1538925,-95.9536921],nightfire:[41.7508,-88.1535],
  trees:[41.77031,-88.16017],park2:[41.73584,-88.10561],fuel:[41.74715,-88.16784],bridge:[41.8038,-88.0557],shops:[41.77135,-88.20316],fences:[41.7027,-88.2590],dock:[42.38938,-88.18071],poles:[36.1538925,-95.9536921],cars:[39.5400,-104.8900]};
// what: the class of thing in the middle of the picture; fire: [seconds, from (u,v,h), weapon]; times: frames.
const SCENES={
  playground:{what:'play.deck',eye:[13,6.5,11],hour:19.6,acts:[[0,'rocket'],[1.2,'rocket',[2,1]],[2.4,'rocket',[-3,-2]]],times:[0,.25,.7,1.6,3,6,14,30]},
  house:{what:'house',eye:[19,13,18],hour:17.5,acts:[[0,'strike']],times:[-.1,.2,.6,1.2,2,3.5,7,20]},
  house2:{what:'house',eye:[18,10,19],hour:15,acts:[[0,'rocket'],[.8,'rocket',[4,2]],[1.6,'strike']],times:[.3,1,1.5,2,2.6,4,8,25]},
  house3:{what:'house',eye:[20,11,18],hour:12,acts:[[0,'strike']],times:[.2,.6,1.2,2,3.5,7,20,45]},
  brick:{what:'building',eye:[30,10,28],hour:14,acts:[[0,'strike'],[1.5,'strike',[3,3]]],times:[-.1,.4,1.2,2,2.8,4,7,20]},
  tower:{what:'tall',eye:[62,26,60],hour:14,acts:[[0,'strike'],[1.5,'strike',[6,4]],[3,'strike',[-6,-4]]],times:[-.1,.4,2,3.5,4.5,6,9,20]},
  // Struck once, and then all of it comes down as the game brings a tower down; the times count from there.
  topple:{what:'tall',eye:[74,38,68],hour:14,acts:[],fell:true,times:[0,.6,1.2,2,3,4.5,7,12]},
  street:{what:'lamp',eye:[9,3,9],hour:13,acts:[[0,'car']],times:[-.1,.2,.5,.9,1.5,2.5,5,12]},
  poles:{what:'pole.utility',eye:[14,5,16],hour:13,acts:[[0,'car']],times:[-.1,.2,.6,1,1.6,2.5,5,12]},
  fences:{what:'fence',eye:[8,3,8],hour:13,acts:[[0,'car'],[1,'shots',[3,0]],[2,'rocket',[-6,0]]],times:[-.1,.3,.8,1.4,2.2,3,6,14]},
  dock:{what:'dock',eye:[16,5,14],hour:13,acts:[[0,'rocket'],[1.5,'rocket',[4,2]]],times:[-.1,.3,.9,1.6,2.2,3.5,7,16]},
  trees:{what:'tree',eye:[17,5,17],hour:16,acts:[[0,'ignite']],times:[2,6,12,20,30,45,70,110]},
  park2:{what:'play.deck',eye:[12,5,12],hour:15,acts:[[0,'rocket'],[1,'shots',[1,1]],[2,'strike']],times:[-.1,.4,1.4,2.4,3.2,5,10,25]},
  nightfire:{what:'house',eye:[18,9,18],hour:22.5,acts:[[0,'ignite']],times:[3,8,16,26,40,60,90,140]},
  fuel:{what:'canopy',eye:[24,6,24],hour:20.2,acts:[[0,'rocket'],[2,'rocket',[4,4]]],times:[-.1,.3,.9,1.8,2.6,4,9,30]},
  shops:{what:'sign',eye:[13,4,13],hour:13,acts:[[0,'rocket'],[1.5,'rocket',[1,1]]],times:[-.1,.3,.8,1.4,2,3.2,6,12]},
  bridge:{what:'pier',eye:[34,12,30],hour:14,acts:[[0,'strike'],[1.2,'strike',[2,2]],[2.4,'strike',[-2,0]],[3.6,'rocket']],times:[-.1,.5,1.5,2.8,4,5.5,8,20]},
  cars:{what:'car',eye:[12,4,12],hour:18.8,acts:[[0,'rocket'],[1,'rocket',[2,2]]],times:[.2,.8,1.6,3,6,14,28,50]},
};
const spots=arg('spots','')?JSON.parse(await readFile(arg('spots'),'utf8')):{};
const picked=arg('scenes','playground,house').split(','),quality=arg('quality','balanced'),radius=arg('radius','384');
const session=await launch({gpu:arg('gpu','nvidia'),width:Number(arg('width','1100')),height:Number(arg('height','620'))}),report={};
let page=null,logs=null,at='';
for (const name of picked) {
  const s=SCENES[name],place=arg('at','')?arg('at').split(',').map(Number):PLACES[name];
  if (page) await page.close();
  ({page,logs}=await openGame(session,place,{query:`quality=${quality}&radius=${radius}`}));
  await page.evaluate(`(${installDamage.toString()})()`);
  const spot=await page.evaluate(({what,eye,hour,keep,fell})=>{
    const D=window.damage,r=window.rebel,list=[],centre=c=>c.type==='cylinder'?[c.x,c.z]:c.ring.reduce((s,[x,z])=>[s[0]+x/c.ring.length,s[1]+z/c.ring.length],[0,0]);
    r.game.setPaused(true);r.setHour(hour);
    for (let k=0;k<400 && r.game.world.solids.pending;k++) r.game.world.solids.update(0,0,true);
    for (const t of r.world.tiles.values()) {
      for (const b of t.meta.buildings?.structures ?? []) {
        const area=(b.box[3]-b.box[0])*(b.box[5]-b.box[2]);
        if (what==='house' && b.material==='wood' && area>130 && area<420 || what==='building' && b.material==='brick' && area<900 && b.height>6 || what==='tall' && b.height>18 && area<3000 || what==='canopy' && b.kind==='canopy') list.push({x:b.centre[0],y:b.base+Math.min(4,b.height*.45),z:b.centre[2],h:b.height,grow:Math.max(1,Math.sqrt(area)/16)});
      }
      if (!/^(house|building|tall|canopy)$/.test(what)) for (const c of t.colliders) if ((c.kind===what || c.instance?.kind===what || what==='lamp' && /^lamp/.test(c.kind) || what==='sign' && /^sign/.test(c.kind))) {const [x,z]=centre(c);if (what==='tree' && c.r<.16) continue;list.push({x,y:D.ground(x,z)+Math.min(1.4,(c.y1-c.y0)*.5),z,h:c.y1-c.y0,grow:1});}
      if (what==='car') for (const p of t.instances) if (p.kind==='car.parked') for (let k=0;k<p.count;k++) list.push({x:p.data[k*12],y:p.data[k*12+1]+.8,z:p.data[k*12+2],h:1.5,grow:1});
    }
    const H=r.home ?? {x:0,z:0};
    list.sort((a,b)=>Math.hypot(a.x-H.x,a.z-H.z)-Math.hypot(b.x-H.x,b.z-H.z));
    if (keep) return keep;
    // What is to come down has to be seen down to its foot, and above it: the nearest of which that is so.
    if (fell) for (const e of list) e.grow=1;
    let q=null,best=null;
    for (q of fell?list.filter(e=>e.h>32):list.slice(0,1)) {
    best=null;
    // The clearest of the corners to stand at.
    for (const [sx,sz] of [[1,1],[-1,1],[1,-1],[-1,-1],[1.4,0],[-1.4,0],[0,1.4],[0,-1.4]]) {
      const e=[q.x+sx*eye[0]*q.grow,0,q.z+sz*eye[2]*q.grow];
      e[1]=Math.max(D.ground(e[0],e[2]),D.ground(q.x,q.z))+eye[1]*q.grow;
      const l=Math.hypot(q.x-e[0],q.y-e[1],q.z-e[2]),h=r.game.world.raycast(e[0],e[1],e[2],(q.x-e[0])/l,(q.y-e[1])/l,(q.z-e[2])/l,l,{ground:true}),score=(h && h.t<l-6*q.grow?h.t/l:1)*10-[.15,.3,.45,.6,.75].reduce((s,u)=>s+r.game.world.solids.crowns(e[0]+(q.x-e[0])*u,e[2]+(q.z-e[2])*u,1.5,[]).filter(t=>(t.h ?? 8)+1>0).length,0);
      if (fell) {const m=[q.x-e[0],q.y+q.h*.8-e[1],q.z-e[2]],d=Math.hypot(...m),top=r.game.world.raycast(...e,m[0]/d,m[1]/d,m[2]/d,d,{ground:true});if (score<9.9 || top && top.t<d-26) continue;}
      if (!best || score>best.score) best={score,e};
    }
    if (best) break;
    }
    if (!best) return null;
    Object.assign(q,{eye:best.e,near:[q.x+(best.e[0]-q.x)*.48,0,q.z+(best.e[2]-q.z)*.48]});q.near[1]=D.ground(q.near[0],q.near[2])+2.6;
    return q;
  },{...s,keep:spots[name]?.spot ?? null});
  if (!spot) {console.log(name,'nothing here');if (s.fell) process.exitCode=1;continue;}
  const frames=[];
  await page.evaluate(({spot})=>{window.damage.sim(.2);window.damage.view(spot.eye,[spot.x,spot.y+.5,spot.z]);},{spot});
  let t=0;
  const acts=[...s.acts];
  if (s.fell) {
    const told=await page.evaluate(({spot})=>{
      const D=window.damage,r=window.rebel,g=r.game;let b=null;
      for (const t of r.world.tiles.values()) for (const q of t.meta.buildings?.structures ?? []) if (Math.hypot(q.centre[0]-spot.x,q.centre[2]-spot.z)<1 && q.height>18) b=q;
      const own=r.world.colliders(spot.x,spot.z,30).filter(c=>c.id===b?.id && !c.gone);
      D.rocket([spot.eye[0],spot.eye[1],spot.eye[2]],[spot.x,b.base+12,spot.z],true);D.sim(.4);
      // The same dice on every build from here.
      let a=7;Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
      const c=own.find(c=>!c.gone);if (c) g.destruct.collapse(c,'strike');
      let n=0;while (n<120 && own.some(c=>!c.gone)) {D.sim(1/30);n++;}
      return {height:b?.height,parts:own.length,gone:own.filter(c=>c.gone).length,after:n};
    },{spot});
    console.log(name,JSON.stringify(told));if (!told.parts || told.gone<told.parts) process.exitCode=1;
    spot.y+=told.height*.25;
  }
  const step=async to=>{
    while (acts.length && acts[0][0]<=to) {
      const [when,kind,off=[0,0]]=acts.shift();
      if (when>t) await page.evaluate(d=>window.damage.sim(d),when-t);
      t=Math.max(t,when);
      await page.evaluate(({spot,kind,off})=>{
        const D=window.damage,e=spot.eye,b=[spot.x+off[0],spot.y,spot.z+off[1]],a=[e[0]+off[0],e[1]+2,e[2]+off[1]];
        if (kind==='rocket' || kind==='strike') D.rocket(kind==='strike'?[b[0]+6,b[1]+60,b[2]+4]:a,b,kind==='strike');
        else if (kind==='shots') D.shots(a,b,40);
        else if (kind==='ignite') {
          const g=window.rebel.game;
          const l=Math.hypot(b[0]-e[0],b[1]-e[1],b[2]-e[2]),h=g.world.raycast(e[0],e[1],e[2],(b[0]-e[0])/l,(b[1]-e[1])/l,(b[2]-e[2])/l,l,{ground:false,sheer:false}),p=h && Math.hypot(h.x-b[0],h.z-b[2])<14?[h.x,D.ground(h.x,h.z)+.8,h.z]:b;
          if (g.destruct.ignite) g.destruct.ignite(p[0],p[1],p[2],{heat:3,reach:4,force:true}); else D.rocket(a,b);
        } else if (kind==='car') {
          const l=Math.hypot(b[0]-e[0],b[2]-e[2]),dx=(b[0]-e[0])/l,dz=(b[2]-e[2])/l,g=window.rebel.game;
          for (const c of window.rebel.world.colliders(b[0],b[2],1.1)) if (!c.gone && c.kind!=='car') g.world.damage({weapon:'car',collider:c,x:b[0],y:b[1],z:b[2],nx:-dx,ny:0,nz:-dz,dx,dz,speed:17,mass:1500});
        }
      },{spot,kind,off});
    }
    if (to>t) await page.evaluate(d=>window.damage.sim(d),to-t);
    t=Math.max(t,to);
  };
  for (const time of s.times) {
    await step(time);
    await page.evaluate(({spot})=>window.damage.view(spot.eye,[spot.x,spot.y+.5,spot.z]),{spot});
    const file=`${out}/${name}-${String(frames.length).padStart(2,'0')}.png`;
    await page.screenshot({path:file});
    frames.push(file);
  }
  await page.evaluate(({spot})=>window.damage.view(spot.near,[spot.x,spot.y-1.2,spot.z]),{spot});
  await page.screenshot({path:`${out}/${name}-near.png`});
  const end=await page.evaluate(({spot})=>({floating:window.damage.floating(spot.x,spot.z,18).slice(0,20),state:window.rebel.game.destruct.state(),particles:window.rebel.game.effects.particles.live,calls:window.rebel.renderer.info.render.calls,tris:window.rebel.renderer.info.render.triangles}),{spot});
  report[name]={spot,end,logs:[...logs].slice(0,8)};
  console.log(name,JSON.stringify(end).slice(0,700),[...logs].slice(0,4));
  execFileSync('python',['-c',`
from PIL import Image,ImageDraw
import sys
f=sys.argv[2:-1];t=sys.argv[-1].split(',')
im=[Image.open(p).convert('RGB') for p in f]
w=760;h=int(im[0].height*w/im[0].width);c=2
o=Image.new('RGB',(w*c,h*((len(im)+c-1)//c)))
d=ImageDraw.Draw(o)
for i,p in enumerate(im):
  o.paste(p.resize((w,h),Image.LANCZOS),((i%c)*w,(i//c)*h));d.text(((i%c)*w+8,(i//c)*h+6),t[i]+' s',fill=(255,255,0))
o.save(sys.argv[1],quality=88)`,`${out}/${name}.jpg`,...frames,s.times.join(',')]);
}
await writeFile(out+'/report.json',JSON.stringify(report,null,1));
await session.close();
process.exit(process.exitCode ?? 0);
