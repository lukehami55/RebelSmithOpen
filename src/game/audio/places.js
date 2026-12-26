import {onTrack} from '../../gen/rails/read-stock.js';
import {pull,useOf} from '../traffic/footfall.js';
import {clamp} from '../core/math.js';
import {panOf} from './contact.js';

const reach=24,shore=[[0,0]];
for (const r of [6,19]) for (let i=0;i<8;i++) shore.push([r*Math.cos(i*Math.PI/4),r*Math.sin(i*Math.PI/4)]);

function closest(point,eye,x,y,z) {
  const d2=(x-eye.x)**2+(y-eye.y)**2+(z-eye.z)**2;
  if (d2<point.d2) {point.x=x;point.y=y;point.z=z;point.d2=d2;}
}

// Sample real water on both sides of the bank, including across tile seams.
// Weight the bearing towards the wet side. In open water the bearings cancel.
function bank(world,eye,water) {
  let x=0,z=0,sum=0,level=0;
  water.coast=false;water.pond=null;
  if (world?.waterAt) for (const [dx,dz] of shore) {
    const w=world.waterAt(eye.x+dx,eye.z+dz);
    if (!w || w.pool || w.ice>=.05 || w.depth<=0) continue;
    const d=Math.sqrt(dx*dx+dz*dz+(eye.y-w.y)**2);
    if (d>=28) continue;
    const k=(1-d/28)*(1+Math.min(.5,Math.abs(w.flowX ?? 0)+Math.abs(w.flowZ ?? 0)));
    if (w.kind==='ocean' || w.kind==='bay') water.coast=true;
    if (k>level && (w.kind==='pond' || w.kind==='lake' || w.kind==='wetland')) water.pond={x:eye.x+dx,y:w.y,z:eye.z+dz};
    level=Math.max(level,k);
    sum+=k;x+=dx*k;z+=dz*k;
  }
  water.level=level;
  water.x=x/(sum || 1);water.z=z/(sum || 1);
}

// Probe a bounded neighbourhood a few times a second. Keep only coordinates,
// so unloaded tiles and replaced building metadata can be collected.
export function createPlaces(world,hour=()=>12) {
  const ground=world?.source ?? world,tiles=[],rail={},motor={},shop={},water={};
  const mix={rail,motor,shop,water};
  let next=0,x=0,y=0,z=0,deck=false;
  function scan(eye) {
    x=eye.x;y=eye.y;z=eye.z;
    shop.d2=reach*reach;
    // Shelter from the weather model is available during rain. In clear
    // weather the highest road over the eye still changes the acoustics.
    const top=ground?.groundAt?.(x,z);
    deck=(top?.surface==='road' || top?.surface==='parking' || top?.onDeck) && top.y>eye.y+.3;
    mix.overhead=deck && top.y-eye.y<14?top.y-eye.y:0;
    bank(world,eye,water);
    for (let dx=-reach;dx<=reach;dx+=reach*2) for (let dz=-reach;dz<=reach;dz+=reach*2) {
      const tile=world?.tileAt?.(x+dx,z+dz);
      if (!tile || tiles.includes(tile)) continue;
      tiles.push(tile);
      for (const f of tile.meta?.buildings?.frontage ?? []) {
        const d=f.door ?? f.doors?.[0];
        if (!d || useOf(f.kind)!=='shop' || (d.x-x)**2+(d.z-z)**2>=shop.d2 || ground?.destroyed?.has('b:'+f.id)) continue;
        const floor=ground?.groundAt?.(d.x,d.z,eye.y)?.y;
        if (Number.isFinite(floor)) closest(shop,eye,d.x,floor+1.5,d.z);
      }
    }
    tiles.length=0;
  }
  function place(p,eye,r) {
    const dx=p.x-eye.x,dz=p.z-eye.z,d=p.d2<r*r?Math.sqrt(dx*dx+dz*dz+(p.y-eye.y)**2):r;
    p.level=Math.max(0,1-d/r)**2;
    p.pan=p.level?panOf(eye,dx,dz,d):0;
  }
  return function update(dt,eye,st) {
    if ((next-=dt)<=0 || (eye.x-x)**2+(eye.y-y)**2+(eye.z-z)**2>36) {scan(eye);next=.2;}
    place(shop,eye,reach);
    if (shop.level) {
      const activity=pull('shop',hour(),false);
      shop.level*=activity>1?activity/2.4:0;
    }
    water.pan=panOf(eye,water.x,water.z,Math.sqrt(water.x**2+water.z**2));
    // The engine moves past first. Wheel noise follows the occupied length
    // around bends, and stops when the crossing is blocked.
    const trip=st.trains?.trip;
    motor.level=rail.level=0;
    if (trip) {
      const fade=clamp(Math.min(trip.head-trip.start,trip.end-trip.head)/25,0,1);
      motor.d2=150**2;
      closest(motor,eye,trip.x,trip.y+1.8,trip.z);
      place(motor,eye,150);
      motor.level*=fade;
      rail.d2=90**2;
      if (trip.speed>0) for (let back=3;back<st.trains.length;back+=7) {
        const p=onTrack(trip.list,trip.head-back);
        closest(rail,eye,p.x,p.y,p.z);
      }
      place(rail,eye,90);
      rail.level*=fade*clamp(trip.speed/10,0,1);
    }
    const shelter=deck?1:clamp(st.shelter ?? 0,0,1);
    mix.cutoff=(st.inCar?1850:18000)*(1-shelter*(st.inCar?.34:.75));
    mix.gain=(st.inCar?.56:1)*(1-.18*shelter);
    mix.rain=clamp(st.rain ?? 0,0,1); // already local to the listener's shelter
    return mix;
  };
}
