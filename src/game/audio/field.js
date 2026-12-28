import {roadSound,screening} from './roadside.js';
import {env} from '../../render/environment.js';
import {smoothstep} from '../core/math.js';
import {panOf} from './contact.js';
import {facades,reflections} from './reflections.js';
import {bellTower,neighbourhood} from './neighbours.js';
import {soundField} from './recordings.js';

// The same local daylight, zero-based calendar and climate as the renderer.
// Avoid exporting the mainland song mix to islands, or high summer to snow.
export function seasonSounds({season,place,uLeaf,uNight,uSnow},hour,water) {
  const {month,tempC}=season,{lat,lon}=place,night=uNight.value,leaf=uLeaf.value;
  const mainland=lat>=24 && lat<=50 && lon>=-125 && lon<-66;
  const summer=tempC>=15 && month>=4 && month<=8 && uSnow.value<.05;
  const singing=mainland && tempC>=6 && month>=2 && month<=8 && night<.75;
  const dawn=singing && hour<9?smoothstep(9,6.5,hour)*(1-night):0;
  const eastern=mainland && lon>=-99 && lat<=46;
  const cicadas=eastern && summer && (month===6 || month===7) && tempC>=21 && hour>=10 && night<.3;
  const gull=water.coast && lon<-116 && lat>=32 && lat<48;
  return {mainland,leaf,night,singing,dawn,gull,cicadas,crickets:mainland && summer && night>.2};
}

// Use the solid trunks near the ear. Retain only a few positions, never
// references to streamed tiles. Weight the breeze toward the thicker cover.
export function grove(world,eye,hour=12) {
  const trees=[];
  let cover=0,x=0,z=0,yard=null,play=null,hoop=null;
  const near=world.colliders?.(eye.x,eye.z,36,true) ?? [];
  for (const c of near) {
    if (c.box && (!play && c.id?.startsWith('r:playground:') || !hoop && c.kind==='sport.hoop')) {
      const p={x:(c.box[0]+c.box[2])/2,y:c.y0+1,z:(c.box[1]+c.box[3])/2};
      const d=Math.hypot(p.x-eye.x,p.y-eye.y,p.z-eye.z);
      if (d>12 && d<36) {
        if (c.kind==='sport.hoop') hoop=p;
        else play=p;
      }
    }
    // Only a fence belonging to a house. A dock rail or a ball field
    // uses the same collider kind but should never put a dog there.
    if (!yard && c.kind==='fence' && c.id?.startsWith('f:yard:') && c.box) {
      const u=(c.box[0]+c.box[2])/2,v=(c.box[1]+c.box[3])/2,d=Math.hypot(u-eye.x,v-eye.z);
      if (d>14 && d<36 && Math.abs(eye.y-c.y0)<6) yard={x:u,y:c.y0+1,z:v};
    }
    if (c.kind!=='tree') continue;
    const dx=c.x-eye.x,dz=c.z-eye.z,d=Math.hypot(dx,dz);
    if (d>=36 || Math.abs(c.y1-eye.y)>24) continue;
    const w=1-d/36;
    cover+=w;x+=dx*w;z+=dz*w;
    if (d>6 && trees.length<16) trees.push({x:c.x,y:c.y1,z:c.z});
  }
  const road=roadSound(world,eye,hour);
  road.block=screening(near,eye,road.x,road.z);
  const tower=bellTower(world.tileAt?.(eye.x,eye.z),eye,(world.source ?? world).destroyed);
  return {faces:facades(near,eye),road,yard,play,hoop,tower,trees,cover:Math.min(1,cover/5),x,z};
}

export function createField({ctx,bus,world,hour=()=>12,set,clips}) {
  const voices=soundField(ctx,bus,set),room=reflections(ctx,bus,set);
  const neighbours=neighbourhood(ctx,clips,voices);
  let scan=0,tick=0,here,wait=2.4,last='',sx=0,sz=0;
  let bark=38+Math.random()*112;
  const mix={breeze:1,town:1,chirps:true};
  function update(dt,eye,st,m) {
    scan-=dt;wait-=dt;
    if (here?.yard && st.green>0 && hour()>=8 && hour()<21) bark-=dt;
    if ((tick-=dt)>0) return;
    tick=.1;
    const h=hour();
    if (scan<=0 || (sx-eye.x)**2+(sz-eye.z)**2>144) {
      here=grove(world,eye,h);sx=eye.x;sz=eye.z;scan=.55;
      room.update(here.faces,m.overhead);
      mix.send=room.send;
    }
    const a=seasonSounds(env,h,m.water),{trees,cover,x,z,road}=here;
    const pan=panOf(eye,x,z,Math.hypot(x,z)),alt=st.mode==='fly'?smoothstep(8,60,st.altitude):0;
    const calm=1-smoothstep(4,20,st.mode==='drive'?st.speed:0)*.8;
    const quiet=1-.44*env.uSnow.value-.18*env.uFlakes.value;
    const life=st.green>0?quiet*calm*(1-alt)*(1-smoothstep(.05,.55,m.rain)):0;
    const wind=quiet*calm*(1-.8*alt)*cover;
    // Local precipitation already includes the shelter of a deck or awning.
    mix.roof=st.inCar && m.rain>.01 && voices.bed('roof',clips.get('roof'),.56*m.rain,0);
    const background=life*(.18+.82*cover)*(1-.75*st.town);
    if (background>.01 && a.crickets) voices.bed('crickets',clips.get('crickets'),.063*background*a.night,.48*pan);
    if (background>.01 && a.cicadas && cover>.08) voices.bed('cicadas',clips.get('cicadas'),.042*background,.55*pan);
    if (background>.01 && a.dawn && cover>.1) voices.bed('dawn',clips.get('dawn'),.069*background*a.dawn,.34*pan);
    const bearing=panOf(eye,road.x,road.z,Math.hypot(road.x,road.z));
    const rush=road.level*calm*quiet*(1-.58*road.block)*(1-.65*alt);
    const traffic=rush>.008 && voices.bed('traffic',clips.get('traffic'),.31*rush,bearing*.78,5500-4400*road.block);
    // Keep some diffuse low end between mapped corridors. In open country
    // the old continuous city rumble used to mask almost everything else.
    mix.town=quiet*(traffic?.25:.36+.54*st.town)*(1-.42*a.night);
    const daylight=life>.45 && a.night<.75 && a.mainland;
    const open=!trees.length && st.town<.2 && a.singing && !m.water.level && /^(ground|grass|gravel|dirt)$/.test(st.surface);
    let ready=false;
    if (daylight) {
      const kinds=a.gull?['gull']:open?['killdeer']:trees.length?
        (a.singing?['robin','flicker','crow']:['crow']):[];
      let choice,n=0;
      for (const kind of kinds) {
        if (!clips.get(kind)) continue;
        ready=true;
        if (wait<=0 && kind!==last) {n++;if (Math.random()<1/n) choice=kind;}
      }
      if (wait<=0 && ready) {
        if (choice) {
          const point=choice==='gull'?{x:eye.x+m.water.x,y:eye.y+6,z:eye.z+m.water.z}:
            open?{x:eye.x+25,y:eye.y,z:eye.z-22}:trees[Math.floor(Math.random()*trees.length)];
          const d=Math.hypot(point.x-eye.x,point.y-eye.y,point.z-eye.z);
          voices.call(clips.get(choice),point,choice==='crow'?.086:.128,d);
        }
        last=choice;
        wait=(a.singing?8+Math.random()*19:32+Math.random()*70)*(1-.36*a.dawn);
      }
    }
    if (here.yard && life>.55 && h>=8 && h<21 && bark<=0) {
      const dog=clips.get('dog'),p=here.yard;
      if (dog) {
        voices.call(dog,p,.079,Math.hypot(p.x-eye.x,p.y-eye.y,p.z-eye.z));
        bark=115+Math.random()*210;
      }
    }
    mix.chirps=daylight && a.singing && !ready && trees.length>0;
    let breeze=false;
    if (wind>.01) {
      const name=a.leaf>.42?'leaves':'bare';
      breeze=voices.bed(name,clips.get(name),wind*(.086+.045*a.leaf),pan*.62);
    }
    mix.breeze=quiet*(breeze?1-.8*cover:1)*(1-.58*st.town);
    mix.door=clips.get('door');
    neighbours(eye,here,h,env,st,m.water,life);
    voices.update(eye,life);
  }
  return {update,mix};
}
