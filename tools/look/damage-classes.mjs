// Every class of thing, hit at different places with each weapon, as film strips and a table:
//   node tools/look/damage-classes.mjs --scenes house-corner,tower-tank --out DIR --dist DIR --nobuild [--gpu radeon]
// Scenes find their own subject near a place; nothing is wired to what stands there. Steps of 1/30 s are timed, so each
// scene also reports its longest and 95th-percentile frame of the game's own work.
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {arg,launch,openGame} from './lib.mjs';
import {installDamage} from './damage-page.js';

const out=resolve(arg('out','work/damage-classes'));
await mkdir(out,{recursive:true});
const P={suburb:[41.7508,-88.1535],cary:[35.87,-78.84],az:[33.301,-111.83],boston:[42.33,-71.07],denver:[39.54,-104.89],park:[41.77031,-88.16017],tank:[41.77676,-88.09813],tank2:[41.92474,-88.69427],tank3:[41.89756,-88.76369],florence:[39.0005,-84.6266],
  fargo:[46.8772,-96.7898],target:[41.77135,-88.20316],tulsa:[36.1538925,-95.9536921],iowa:[42.021,-93.453],fuel:[41.74715,-88.16784],rivers:[44.98,-93.254],bridge:[41.8038,-88.0557],bay:[42.38938,-88.18071],nyc:[40.7484,-73.9857],main:[37.9375,-107.8123],
  marietta:[39.4135,-81.4550],kansas:[37.9717,-100.8727],truck:[39.0823,-95.7270],kc:[39.1,-94.5779],yard:[38.7905,-94.9578],trees:[44.9,-91.1],school:[41.7508,-88.1535],silos:[44.9793,-93.2397],silos2:[37.9585,-100.8388],warehouse:[44.91788,-93.41046],railyard:[45.02172,-93.24978]};
// find: what (see the page), at: where on it as fractions of its box seen from the eye (u across -1..1, h up 0..1). acts: [second, weapon, u, h, along]. eye: metres out and up, as a share of size.
const rock=(t,u=0,h=.5)=>[t,'rocket',u,h];
export const SCENES={
  'house-wall':{place:'suburb',find:{house:1},acts:[rock(0,0,.35)]},
  'house-corner':{place:'suburb',find:{house:1},acts:[0,1,2,3,4,5,6,7].map(k=>rock(k*.7,.95,.3)),nth:1},
  'house-roof':{place:'cary',find:{house:1},acts:[rock(0,0,.92),rock(1,.1,.9),rock(2,-.1,.9)],high:1},
  'house-same':{place:'cary',find:{house:1},acts:Array.from({length:10},(_,k)=>rock(k*.6,-.3,.3)),nth:1},
  'house-strike':{place:'az',find:{house:1},acts:[[0,'strike',.2,.6]]},
  'house-car':{place:'az',find:{house:1},acts:[[0,'drive',.3,0,19]],nth:2},
  'house-fire':{place:'cary',find:{house:1},acts:[[0,'ignite',0,.2]],times:[4,12,25,40,60,90,130,170],nth:2},
  'shed':{place:'suburb',find:{struct:'shed|garage'},acts:[rock(0,0,.4),rock(1.5,.3,.5)]},
  'bigbox-wall':{place:'target',find:{struct:'.',area:[4000,40000]},acts:[rock(0,.1,.4),rock(1,.12,.4),rock(2,.1,.5),rock(3,.15,.3)]},
  'bigbox-corner':{place:'target',find:{struct:'.',area:[4000,40000]},acts:[[0,'strike',.97,.6],[1.5,'strike',.95,.6],[3,'strike',.97,.4]]},
  'highrise-mid':{place:'denver',find:{struct:'.',tall:[24,90]},acts:[rock(0,0,.5),rock(1,.1,.5),[2.4,'strike',.2,.5]]},
  'highrise-corner':{place:'kc',find:{struct:'.',tall:[24,120]},acts:[0,1,2,3].map(k=>[k*1.2,'strike',.95,.12])},
  'highrise-foot':{place:'denver',find:{struct:'.',tall:[24,90]},acts:[0,1,2,3,4].map(k=>[k*1.2,'strike',0,.08]),nth:1},
  'glass':{place:'kc',find:{struct:'.',tall:[30,160],matter:'glass'},acts:[rock(0,0,.5),rock(.8,.3,.45),[2,'strike',-.3,.6]]},
  'brick-row':{place:'marietta',find:{struct:'.',matter:'brick',area:[120,1500],tall:[6,20]},acts:[rock(0,.4,.4),rock(1,.4,.6),rock(2,.5,.3),[3.4,'strike',.6,.4]]},
  'brick-house':{place:'boston',find:{struct:'.',matter:'brick',area:[90,600],tall:[6,20]},acts:[rock(0,0,.5),rock(.9,.1,.4),rock(1.8,0,.3)]},
  'silo':{place:'silos',find:{struct:'silo|storage_tank'},acts:[rock(0,0,.6),rock(1,.1,.5),rock(2,0,.2),rock(3,0,.2),rock(4,0,.2)]},
  'tower-tank':{place:'tank',find:{struct:'water_tower'},acts:[rock(0,.35,.8),rock(1.2,.4,.82),rock(2.4,.45,.8)],high:1},
  'tower-leg':{place:'tank2',find:{kind:'post',tall:[12]},acts:[0,1,2,3,4,5].map(k=>rock(k*.8,0,.2)),times:[-.1,.5,1.6,3,4.4,6,9,16]},
  'tower-down':{place:'tank',find:{struct:'water_tower'},acts:[0,1,2,3,4].map(k=>[k*1.3,'strike',.2,.7])},
  'tower-fall':{place:'tank2',find:{struct:'water_tower'},acts:[0,1,2].map(k=>[k*1.2,'strike',.2,.15]),times:[2.5,3.5,4.2,4.8,5.4,6.2,8,14],high:1},
  'tower-stem':{place:'tank3',find:{struct:'water_tower'},acts:[0,1,2,3,4,5,6,7,8,9].map(k=>rock(k*.6,0,.15))},
  'fence':{place:'suburb',find:{kind:'fence'},acts:[[0,'drive',0,0,14],rock(2,.2,.4)],times:[-.1,.3,.8,1.5,2.2,3,5,9]},
  'sign':{place:'target',find:{kind:'sign'},acts:[rock(0,0,.7)]},
  'pole':{place:'tulsa',find:{kind:'pole'},acts:[[0,'drive',0,0,17]]},
  'lamp':{place:'target',find:{kind:'lamp'},acts:[rock(0,0,.3)]},
  'tree':{place:'suburb',find:{kind:'tree'},acts:[rock(0,0,.2),rock(1,0,.2)]},
  'playground':{place:'park',find:{kind:'play\\.'},acts:[rock(0,0,.5),rock(1.2,.5,.4)]},
  'bleachers':{place:'school',find:{kind:'sport\.bleach|bleach'},acts:[rock(0,0,.5),rock(1,.5,.5),[2.5,'drive',0,0,16]]},
  'grainbin':{place:'silos2',find:{struct:'silo|storage_tank'},acts:[rock(0,0,.3),rock(1,.2,.3),rock(2,-.2,.3)]},
  'semi':{place:'warehouse',find:{inst:'dryVan|reefer'},acts:[rock(0,.55,.75),rock(1.2,.5,.55),[2.6,'drive',.2,0,20]],times:[-.1,.3,1,1.6,2.9,4,8,16]},
  'boat-dock':{place:'bay',find:{kind:'boat'},acts:[rock(0,0,.5),rock(1.4,.3,.5)],times:[-.1,.2,.8,1.5,2,4,8,16]},
  'pump':{place:'fuel',find:{kind:'pump'},acts:[rock(0,0,.5)]},
  'canopy':{place:'fuel',find:{struct:'canopy'},acts:[[0,'drive',.9,0,22],rock(2,.3,.9),rock(3,-.5,.9),rock(4,-.9,.2),rock(5,-.9,.2)]},
  'bridge':{place:'bridge',find:{kind:'pier|deck'},acts:[[0,'strike',0,.9],[1.5,'strike',.1,.9],rock(3,0,.4)]},
  'boat':{place:'bay',find:{boat:1},acts:[rock(0,0,.5),rock(1.4,0,.5)],times:[-.1,.2,.8,1.5,2,4,8,16]},
  'car':{place:'denver',find:{car:'sedan'},acts:[[0,'shots',.4,.4],rock(1.5,.8,.4)],times:[-.1,.5,1.4,1.7,2.4,4,10,40],near:1},
  'suv':{place:'target',find:{car:'suv'},acts:[rock(0,-.8,.5),rock(3,0,.5)],times:[-.1,.2,.8,2,3.2,5,12,40],near:1},
  'truck':{place:'target',find:{car:'truck'},acts:[rock(0,-.6,.9)],times:[-.1,.2,.5,1,2,4,10,40],near:1},
  'trailer':{place:'warehouse',find:{inst:'dryVan|reefer'},acts:[rock(0,0,.6),rock(1,.5,.5)]},
  'boxcar':{place:'railyard',find:{inst:'boxcar|tankCar|hopper|locomotive'},acts:[rock(0,0,.6),rock(1,.2,.4)]},
  'bus':{place:'school',find:{inst:'[bB]us$|rv$'},acts:[rock(0,0,.6),rock(1.2,.2,.5)]},
  'person':{place:'kc',find:{person:1},acts:[rock(0,0,.6)],times:[-.1,.1,.4,1,2,3]},
  'treefire':{place:'suburb',find:{kind:'tree'},acts:[[0,'ignite',0,.1]],times:[3,10,20,35,55,80,110,150]},
  'rubble-drive':{place:'suburb',find:{house:1},acts:[[0,'strike',0,.5],[.8,'strike',.3,.5]],times:[-.1,2,8,14],nth:3,ride:['car','walk']},
  'roof-walk':{place:'suburb',find:{house:1},acts:[rock(0,0,.9)],times:[-.1,1,3,6],nth:4,high:1,ride:['roof']},
  'push':{place:'park',find:{kind:'play\.|bench|picnic|table'},acts:[rock(0,0,.4),rock(.8,.4,.4)],times:[-.1,.5,2,6],nth:1,push:1},
  'rubble-tall':{place:'denver',find:{struct:'.',tall:[20,60]},acts:[0,1,2,3,4,5].map(k=>[k*1.2,'strike',(k%3-1)*.6,.1]),ride:['car','walk']},
};
const picked=arg('scenes','all')==='all'?Object.keys(SCENES):arg('scenes').split(',').flatMap(n=>SCENES[n]?[n]:Object.keys(SCENES).filter(k=>k.startsWith(n))),hour=Number(arg('hour','14.5'));
picked.sort((a,b)=>SCENES[a].place<SCENES[b].place?-1:SCENES[a].place>SCENES[b].place?1:0);
const session=await launch({gpu:arg('gpu','nvidia'),width:960,height:540}),report={};
let page=null,logs=null,at='';
for (const name of picked) {
  const s=SCENES[name];
  if (at!==s.place || page?.worn>=6) {
    if (page) await page.close();
    ({page,logs}=await openGame(session,P[s.place],{query:`quality=${arg('quality','balanced')}&radius=${arg('radius','320')}`}));
    await page.evaluate(`(${installDamage.toString()})()`);
    await page.waitForFunction(()=>{const H=window.rebel.home ?? {x:0,z:0};return [-1,0].every(i=>[-1,0].every(j=>window.rebel.world.tileAt(H.x+i*256+128,H.z+j*256+128)));},null,{timeout:200000,polling:500}).catch(()=>{});
    at=s.place;page.worn=0;
    await page.evaluate(h=>{const r=window.rebel;r.game.setPaused(true);r.setHour(h);for (let k=0;k<600 && r.game.world.solids.pending;k++) r.game.world.solids.update(0,0,true);r.game.destruct.warm();},hour);
    await page.waitForTimeout(2500);
    await page.evaluate(()=>{window.damage.glWatch();window.damage.programs=window.rebel.renderer.info.programs.length;});
    await page.waitForTimeout(2500);
  }
  page.worn++;
  try {
    const spot=await page.evaluate(([find,nth,high])=>window.damage.subject(find,nth ?? 0,high),[s.find,s.nth,s.high]);
    if (!spot) {console.log(name,'nothing here');report[name]={missing:true};continue;}
    const times=s.times ?? [-.1,.25,.8,1.6,2.6,4.2,7,14],frames=[],acts=s.acts.map(a=>[...a]),notes=[];
    let t=-.2;
    const look=near=>page.evaluate(([spot,near])=>window.damage.look(spot,near),[spot,near ?? 0]);
    await page.evaluate(()=>{window.damage.times.length=0;window.damage.sim(.1);});
    for (const time of times) {
      while (acts.length && acts[0][0]<=time) {
        const a=acts.shift();
        if (a[0]>t+.001) await page.evaluate(d=>window.damage.sim(d),a[0]-t);
        t=Math.max(t,a[0]);
        notes.push(await page.evaluate(([spot,a])=>window.damage.act(spot,a),[spot,a]));
      }
      if (time>t) await page.evaluate(d=>window.damage.sim(d),time-t);
      t=Math.max(t,time);
      await look();
      const file=`${out}/${name}-${frames.length}.png`;
      await page.screenshot({path:file});
      frames.push(file);
    }
    await look(1);
    await page.screenshot({path:`${out}/${name}-near.png`});frames.push(`${out}/${name}-near.png`);
    if (s.push) notes.push({push:await page.evaluate(spot=>window.damage.pushTest(spot.x,spot.z),spot)});
    if (s.ride) for (const kind of s.ride) { // over what fell
      const rides=[],was=await page.evaluate(()=>window.rebel.game.destruct.bodies.list.map(o=>[o.id,o.p.x,o.p.z]));
      for (let k=0;k<4;k++) {
        rides.push(...await page.evaluate(([spot,kind,k])=>window.damage.ride(spot,kind,1.5,k===0),[spot,kind,k]));
        await page.evaluate(kind=>window.damage.follow(kind),kind);
        const file=`${out}/${name}-${kind}${k}.png`;await page.screenshot({path:file});frames.push(file);
      }
      await page.evaluate(()=>window.damage.sim(6));
      const moved=await page.evaluate(was=>{const B=window.rebel.game.destruct.bodies,at=new Map(B.list.map(o=>[o.id,o]));let n=0;for (const [id,x,z] of was) {const o=at.get(id);if (o && Math.hypot(o.p.x-x,o.p.z-z)>.08) n++;}return {loose:was.length,moved:n,awake:B.awake};},was);
      notes.push({[kind]:rides.slice(0,4),pushed:moved});
    }
    const end=await page.evaluate(spot=>{const D=window.damage,q=D.times.slice().sort((a,b)=>a-b),P=window.rebel.renderer.info.programs,made=P.slice(D.programs ?? P.length).map(p=>(p.name || '?')+':'+String(p.cacheKey).slice(0,60)).concat((D.linked ?? []).splice(0).map(w=>'by '+w));D.programs=P.length;return {spot,made,slow:window.rebel.game.destruct.slow?.splice(0),nan:D.nan(),floating:D.floating(spot.x,spot.z,spot.size*.8+8).filter(f=>!spot.hung?.includes(f.what+f.x+f.z)).slice(0,12),worst:+q.at(-1).toFixed(1),p95:+q[Math.floor(q.length*.95)].toFixed(1),median:+q[q.length>>1].toFixed(1),state:window.rebel.game.destruct.state()};},spot);
    report[name]={...end,notes,logs:[...logs].slice(0,6)};
    console.log(name,JSON.stringify({what:spot.what,made:end.made,slow:end.slow,hits:notes,floating:end.floating.length,worst:end.worst,p95:end.p95,median:end.median}),[...logs].filter(l=>/error/.test(l)).slice(0,2));
    execFileSync('python',['-c',`
from PIL import Image,ImageDraw
import sys,os
f=sys.argv[2:-1];t=sys.argv[-1].split(',')+['near']+['ride']*16
im=[Image.open(p).convert('RGB') for p in f]
w=640;h=int(im[0].height*w/im[0].width);c=3
o=Image.new('RGB',(w*c,h*((len(im)+c-1)//c)))
d=ImageDraw.Draw(o)
for i,p in enumerate(im):
  o.paste(p.resize((w,h),Image.LANCZOS),((i%c)*w,(i//c)*h));d.text(((i%c)*w+8,(i//c)*h+6),t[i],fill=(255,255,0))
o.save(sys.argv[1],quality=86)
for p in f: os.remove(p)`,`${out}/${name}.jpg`,...frames,times.map(v=>v+' s').join(',')]);
  } catch (error) {console.log(name,'failed',String(error).slice(0,400));report[name]={error:String(error).slice(0,400)};at='';}
}
await writeFile(`${out}/report${arg('tag','')}.json`,JSON.stringify(report,null,1));
await session.close();
process.exit(0);
