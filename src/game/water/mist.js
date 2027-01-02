// The spray of a high fall: a white burst where it strikes, and over that the cloud, a few large soft cards that climb, drift with the
// wind and thin out. Both are smoke of the one pool the effects draw (fx/particles.js), so they cost no draw of their own, are lit as smoke
// is, thin out at the ground and round the eye, and may be turned away where fire and dust need the room.
//   const mist=createMist({world,particles});   mist.update(dt,camera)
import {rng} from '../../core/rng.js';
import {env} from '../../render/environment.js';

const REACH=1300,LOOK=.7,NEIGHBOUR=70;
/** Of each kind: how many there are at most, and how long one hangs (s). */
export const BURST={most:24,life:4.2},CLOUD={most:24,life:17};
const ease=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};

/**
 * How a place at the foot of a fall throws spray: {burst, cloud: {size (m), rise (m/s), alpha}, share of the puffs, strong}. drop, l: metres;
 * full: 0..1; flow: metres of closed water round it. The cloud of a great river stands higher than its fall; that of a narrow one half as high.
 */
export function sprayOf({drop,l,full},away,flow=l*full) {
  const strong=ease(5,40,drop)*Math.min(1,full*1.3),great=ease(10,150,flow),tall=drop*(.5+.9*great);
  return {strong,
    burst:{size:1.6+Math.min(16,drop*.24),rise:.8+Math.min(3.4,Math.sqrt(drop)*.34),alpha:.16+.5*strong},
    cloud:{size:3+Math.min(46,drop*(.36+.3*great)),rise:Math.min(5,tall/13),alpha:(.1+.18*great+.1*ease(15,60,drop))*strong},
    share:strong*Math.min(1,l/12)*(1-ease(REACH*.7,REACH,away))/(1+away/260)};
}

export function createMist({world,particles}) {
  const R=rng(51731),r=(a,b)=>a+R()*(b-a);
  let near=[],sum=0,look=0,fresh=[];
  const kinds=[{...BURST,name:'burst',due:0,given:0},{...CLOUD,name:'cloud',due:0,given:0}]; // given: of those put there at once, how many still hang
  const known=new WeakSet();
  function gather(eye) {
    near=[];sum=0;fresh=[];
    const all=[];
    for (const tile of world.tiles?.values?.() ?? []) if (tile.shown!==false) for (const f of tile.meta?.waterBodies?.spray ?? []) {
      const away=Math.hypot(f.x-eye.x,f.y-eye.y,f.z-eye.z);
      if (away<REACH) all.push({f,away});
    }
    for (const q of all) {
      let flow=0;
      for (const {f} of all) if (Math.abs(f.x-q.f.x)<NEIGHBOUR && Math.abs(f.z-q.f.z)<NEIGHBOUR) flow+=f.l*f.full;
      q.s=sprayOf(q.f,q.away,flow);
      if (q.s.share<=.002) continue;
      near.push(q);sum+=q.s.share;
      if (!known.has(q.f)) {known.add(q.f);fresh.push(q);}
    }
  }
  function puff(name,{f,s},age=0) {
    const k=s[name],size=k.size*r(.7,1.25),pale=r(.93,1),u=r(-.5,.5)*(f.l+size*.5),cloud=name==='cloud',drag=cloud?.06:.5;
    // The burst is thrown out from the fall and sinks back, all along its foot and a little past it. The cloud leaves that small and close, and is
    // thinner the higher and the farther aside it has come: nowhere does it stand by itself.
    const out=cloud?r(0,.35)*size:r(-.1,.35)*size,push=cloud?r(-.1,.5)*k.rise:r(.4,1.5)*k.rise,side=(cloud?r(-.45,.45):r(-.9,.9))*k.rise,vy=k.rise*(cloud?r(.45,1.25):r(.5,1.3));
    const vx=-f.dz*push+f.dx*side,vz=f.dx*push+f.dz*side,slow=Math.exp(-drag*age),gone=(1-slow)/drag,fall=cloud?0:-.55;
    particles.smoke({x:f.x+f.dx*u-f.dz*out+vx*gone,y:f.y+size*(cloud?.1:.2)+vy*gone+fall*age*age/2,z:f.z+f.dz*u+f.dx*out+vz*gone,vx:vx*slow,vy:vy*slow+fall*age,vz:vz*slow,delay:-age,
      size:size*(cloud?.35:.5),sizeEnd:size*(cloud?2.3:1.7),r:.93*pale,g:.96*pale,b:.985*pale,alpha:k.alpha*r(.75,1.15),life:(cloud?CLOUD:BURST).life*r(.75,1.25),fadeIn:cloud?.09:.16,
      drag,lift:fall,wind:cloud?.11:.25,spin:cloud?r(-.025,.025):r(-.12,.12),ease:cloud?1.1:1.6,foot:f.y-.3,weak:true,calm:true}); // (behind it is white water and wet rock: no corner whose shade would show)
  }
  return {
    get sources() {return near.length;},
    update(dt,camera) {
      if ((look-=dt)<0) {look=LOOK;gather(camera.position);}
      // Frozen falls stand still.
      if (!near.length || env.season.ice>.3) {for (const k of kinds) k.due=0;return;}
      for (const k of kinds) {
        const most=Math.min(k.most,sum*(k.name==='cloud'?9:12));
        // Spray stands there already where a fall is near when it is first seen. One far off gathers its own.
        k.given=Math.max(0,k.given-dt*k.most/k.life);
        for (const q of fresh) if (q.away<350) for (let n=Math.floor(most*q.s.share/sum+R());n>0 && k.given<k.most;n--,k.given++) puff(k.name,q,r(0,k.life*.65));
        k.due=Math.min(3,k.due+dt*most/k.life);
        while (k.due>=1) {
          k.due--;
          let pick=R()*sum,i=0;
          while (i<near.length-1 && (pick-=near[i].s.share)>0) i++;
          puff(k.name,near[i]);
        }
      }
      fresh=[];
    },
  };
}
