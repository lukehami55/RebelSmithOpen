// The spray a high fall stands in at its foot. It is smoke of the one pool the effects draw (fx/particles.js), so it costs no draw of its
// own, and every puff may be turned away where fire and dust need the room.
//   const mist=createMist({world,particles});   mist.update(dt,camera)
import {rng} from '../../core/rng.js';
import {env} from '../../render/environment.js';

const REACH=620,LIVE=44,LIFE=8.5,LOOK=.7;
const ease=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};

/** How a place at the foot of a fall throws spray: {size, rise, alpha, share of the puffs}. drop, l: metres; full: 0..1. */
export function sprayOf({drop,l,full},away) {
  const strong=ease(6,45,drop)*full;
  // Few and large: over each other they hide the lowest fifth or tenth of a high fall.
  return {size:2.4+Math.min(19,drop*.32),rise:.6+Math.min(3,drop*.05),alpha:.07+.27*strong,
    // Far off fewer, larger ones do: none at the end of their reach.
    share:strong*Math.min(1,l/12)*(1-ease(REACH*.6,REACH,away))/(1+away/160)};
}

export function createMist({world,particles}) {
  const R=rng(51731),r=(a,b)=>a+R()*(b-a);
  let near=[],sum=0,look=0,due=0,fresh=[],given=0; // given: of those put there at once, how many still hang
  const known=new WeakSet();
  function gather(eye) {
    near=[];sum=0;fresh=[];
    for (const tile of world.tiles?.values?.() ?? []) for (const f of tile.meta?.waterBodies?.spray ?? []) {
      const away=Math.hypot(f.x-eye.x,f.y-eye.y,f.z-eye.z);
      if (away>REACH) continue;
      const s=sprayOf(f,away);
      if (s.share<=.002) continue;
      const q={f,s,away};
      near.push(q);sum+=s.share;
      if (!known.has(f)) {known.add(f);fresh.push(q);}
    }
  }
  function puff({f,s},age=0) {
    const u=r(-.5,.5)*f.l,out=r(-.1,.5)*s.size,size=s.size*r(.7,1.25),pale=r(.9,1),vx=-f.dz*s.rise*.5+r(-.3,.3),vy=s.rise*r(.6,1.2),vz=f.dx*s.rise*.5+r(-.3,.3),gone=(1-Math.exp(-.28*age))/.28;
    particles.smoke({x:f.x+f.dx*u-f.dz*out+vx*gone,y:f.y+size*.22+vy*gone,z:f.z+f.dz*u+f.dx*out+vz*gone,vx:vx*(1-.28*gone),vy:vy*(1-.28*gone),vz:vz*(1-.28*gone),delay:-age,
      size:size*.55,sizeEnd:size*1.7,r:.9*pale,g:.94*pale,b:.97*pale,alpha:s.alpha*r(.7,1.15),life:LIFE*r(.7,1.3),fadeIn:.28,drag:.28,wind:.5,spin:r(-.07,.07),ease:1.4,foot:f.y-.3,weak:true});
  }
  return {
    get sources() {return near.length;},
    update(dt,camera) {
      if ((look-=dt)<0) {look=LOOK;gather(camera.position);}
      // Frozen falls stand still.
      if (!near.length || env.season.ice>.3) {due=0;return;}
      // Spray stands there already when a fall comes in sight.
      const most=Math.min(LIVE,sum*9);
      given=Math.max(0,given-dt*LIVE/LIFE);
      for (const q of fresh) for (let n=Math.floor(most*q.s.share/sum+R());n>0 && given<LIVE;n--,given++) puff(q,r(0,LIFE*.65));
      fresh=[];
      due=Math.min(4,due+dt*most/LIFE);
      while (due>=1) {
        due--;
        let pick=R()*sum,k=0;
        while (k<near.length-1 && (pick-=near[k].s.share)>0) k++;
        puff(near[k]);
      }
    },
  };
}
