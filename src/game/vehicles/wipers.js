// The wipers of the player's car: two blades that lie along the foot of the glass and, in rain or snow, sweep it. Where they lie is found
// on the glass itself, a pose at a time and only once it rains; a dry car carries them as still trim in the batch they always were in.
import {bar,pod} from './parts.js';
import {Shell} from './shell.js';

const POSES=17,REST=[[.56,-.05],[.02,-.55]],BLADE=[.09,.65]; // hinge x and the far end at rest; the blade's own ends along the arm
/** A stroke there and back takes `2*STROKE` s; in light rain they rest between. */
const STROKE=.62;

export function createWipers(glass,{rubber,black}) {
  const P=glass.attributes.position,I=glass.index,cells=new Map(),SIDE=.04;
  const tris=[];
  for (let t=0;t<I.count;t+=3) {
    const v=[0,1,2].map(k=>{const i=I.getX(t+k);return [P.getX(i),P.getY(i),P.getZ(i)];}),[a,b,c]=v,d=(b[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(b[2]-a[2]);
    if (Math.abs(d)<1e-10) continue;
    const n=tris.push([a,b,c,d])-1,xs=v.map(p=>p[0]),zs=v.map(p=>p[2]);
    for (let i=Math.floor(Math.min(...xs)/SIDE);i<=Math.floor(Math.max(...xs)/SIDE);i++) for (let j=Math.floor(Math.min(...zs)/SIDE);j<=Math.floor(Math.max(...zs)/SIDE);j++) {
      const key=i*1000+j;
      if (!cells.has(key)) cells.set(key,[]);
      cells.get(key).push(n);
    }
  }
  const height=(x,z)=>{ // of the glass over a point
    let best=null;
    for (const n of cells.get(Math.floor(x/SIDE)*1000+Math.floor(z/SIDE)) ?? []) {
      const [a,b,c,d]=tris[n],u=((x-a[0])*(c[2]-a[2])-(c[0]-a[0])*(z-a[2]))/d,v=((b[0]-a[0])*(z-a[2])-(x-a[0])*(b[2]-a[2]))/d;
      if (u<-1e-4 || v<-1e-4 || u+v>1.0002) continue;
      const y=a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]);
      if (best===null || y>best) best=y;
    }
    return best;
  };
  const foot=x=>{for (let z=1.62;z>1;z-=.01) if (height(x,z)!==null) return z;return null;};
  const on=(x,z,lift)=>{
    let y=height(x,z);
    for (let k=1;y===null && k<12;k++) y=height(x*(1-.01*k),z-.01*k);
    if (y===null) return null;
    const dx=((height(x+.03,z) ?? y)-(height(x-.03,z) ?? y))/.06,dz=((height(x,z+.02) ?? y)-(height(x,z-.03) ?? y))/.05,l=Math.hypot(1,dx,dz),n=[-dx/l,1/l,-dz/l];
    return [x+n[0]*lift,y+n[1]*lift,z+n[2]*lift,...n];
  };
  // How each turns: about its hinge, in the plane of the glass there (steep glass is foreshortened from above by `flat`).
  const arms=REST.map(([hx,end],i)=>{
    const z0=foot(hx),z1=foot(end);
    if (z0===null || z1===null) return null;
    const hz=z0-.03,far=[end-hx,z1-(i?.075:.05)-hz],slope=((height(hx,hz) ?? 0)-(height(hx,hz-.2) ?? 0))/.2,flat=1/Math.hypot(1,slope);
    const start=Math.atan2(-far[1]/flat,-far[0]); // 0: across the car; a quarter turn: straight up the glass
    // As far as the glass goes, and not past upright.
    let sweep=0;
    while (sweep<1.62-start && [.3,.65].every(r=>height(hx-Math.cos(start+sweep+.03)*r,hz-Math.sin(start+sweep+.03)*r*flat)!==null)) sweep+=.03;
    return {hx,hz,start,sweep,flat};
  }).filter(a=>a && a.sweep>.5);
  /** Both blades at t: 0 at rest, 1 at the far end of the stroke. */
  function draw(S,t) {
    for (const {hx,hz,start,sweep,flat} of arms) {
      const a=start+sweep*t,at=(r,lift)=>on(hx-Math.cos(a)*r,hz-Math.sin(a)*r*flat,lift),blade=[];
      for (let k=0;k<=6;k++) blade.push(at(BLADE[0]+(BLADE[1]-BLADE[0])*k/6,.008));
      const hinge=at(0,.012);
      bar(S,blade,.012,.012,rubber);
      bar(S,[hinge,at(.2,.021),at(.37,.019)],.014,.008,black);
      pod(S,[hinge[0],hinge[1]+.002,hinge[2]],[.018,.012,.018],black,{n:8,rows:4});
    }
    return S;
  }
  const poses=[],HOLD=6; // seconds between strokes in the lightest rain
  let u=0,rest=0,count=0,parked=true;
  return {arms,draw,
    /** Seen by the glass: where in its stroke (0..2: there and back; above: at rest), and how long the whole round is, both in strokes; how fast
     *  new drops cover what was wiped; how wet the glass is that no blade reaches: it dries in half a minute. */
    state:{at:0,round:2,on:0,wet:0},
    /** The trim they are first in: `count` corners from its start are theirs. */
    bind(shell) {count=shell.count;},
    /** fall: how hard it comes down on the glass, 0..1. geometry: the batch. driven: somebody is at the wheel. */
    update(dt,fall,geometry,driven=true) {
      const raining=fall>.03,going=raining && driven;
      const s=this.state;
      s.on=raining?Math.min(1,s.on+dt*2):Math.max(0,s.on-dt/2);s.wet=raining?Math.min(1,s.wet+dt*(.15+fall)):Math.max(0,s.wet-dt/30);
      // Left in the rain, the glass is covered over.
      if (raining && !driven && parked) {s.at+=dt/STROKE;s.round=1e4;}
      if (!going && parked) return;
      if (poses.length<POSES) {poses.push(draw(new Shell(),poses.length/(POSES-1)));return;} // one a frame
      // Drizzle: a stroke now and then. A downpour: without rest, and quicker.
      const pause=Math.max(0,HOLD*(1-fall/.55));
      if (u>=2) {
        rest+=dt;
        if (going && rest>=pause) u=rest=0;
        else parked=!going;
      }
      if (u<2) {parked=false;u=Math.min(2,u+dt/STROKE*(fall>.8?1.25:1));}
      this.state.at=u+rest/STROKE;this.state.round=2+pause/STROKE;
      // Slow at both ends, as a crank drives it.
      const t=(1-Math.cos(Math.PI*u))/2,f=t*(POSES-1),i=Math.min(POSES-2,Math.floor(f)),k=f-i;
      if (this.t===t) return;
      this.t=t;
      for (const [name,key] of [['position','p'],['normal','n']]) {
        const attr=geometry.attributes[name],a=poses[i][key],b=poses[i+1][key];
        for (let j=0;j<count*3;j++) attr.array[j]=a[j]+(b[j]-a[j])*k;
        attr.clearUpdateRanges();attr.addUpdateRange(0,count*3);attr.needsUpdate=true;
      }
    }};
}
