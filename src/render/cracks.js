// How asphalt breaks, drawn once: four lanes' worth of cracks, thirty metres long, laid by numbers when a place opens and read by the lane
// sheet (lane-sheet.js), which takes for each stretch of each lane one of the four, this way round or mirrored, and as much of it as the
// street has earned. A crack does not run like a wave of noise: it goes straight for a hand or two, turns, follows the wheels, sends a
// branch over to the next crack or the joint, and there it ends. That is what makes the loops and ladders of an old northern road.
import * as THREE from 'three';
const hash=(x,s)=>{let h=Math.imul(x,374761393)^Math.imul(s,668265263);h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296;};
/** One strip is `wide` metres across, the picture `long` metres along; a texel says how near a crack is, 0 at `reach` metres, 255 on it. */
export const CRACKS={strips:4,wide:4,long:32,n:1024,reach:.13,fine:.07};
/** A stream of numbers of its own for every crack. */
const stream=seed=>{let k=0;return ()=>hash(k++,seed);};

/** The cracks of one strip as lines [[u, v], ...] (metres right of the lane's middle, metres along): {main, links}. */
export function crackLines(strip) {
  const {long}=CRACKS,main=[],links=[],R=stream(101+strip*7),bend=(a,b)=>a+(b-a)*R();
  // Along the wheels: side by side on one strip, on one side only on others.
  const paths=[[-.92,0],[.92,0],[-.85,.95],[-.9,.15]][strip];
  const runner=(home,from,to)=>{
    const line=[];
    let u=home+bend(-.12,.12),v=from,lean=0;
    while (v<to) {
      line.push([u,v]);
      const step=bend(.12,.5);
      // It turns by as much as a third of a right angle, and comes back to where the wheels press.
      lean=.35*lean+bend(-.5,.5)-(u-home)*.5;
      u+=step*Math.sin(lean);v+=step*Math.cos(lean);
    }
    line.push([u,Math.min(v,to+.3)]);
    return line;
  };
  for (const home of paths) {
    let v=bend(.5,3);
    while (v<long-2) {const end=Math.min(long-.8,v+bend(8,21));main.push(runner(home,v,end));v=end+bend(.6,5);}
  }
  // From a running crack across to the joint, to the other wheel, or out and back again a stride or two on.
  const ladder=[8,10,14,20][strip];
  for (let k=0;k<ladder;k++) {
    const host=main[Math.floor(R()*main.length)],at=host[Math.floor(R()*host.length)],side=at[0]>0?1:-1,kind=R();
    const line=[at];
    let [u,v]=at;
    if (kind<.3) {
      // A loop: out by a hand or two, a good way along, and back. Short and round it would look like a worm.
      const out=(R()<.5?-1:1)*bend(.18,.5),run=bend(1.8,5.5),knots=Math.max(4,Math.round(run/.45)),back=host.reduce((b,p)=>Math.abs(p[1]-v-run)<Math.abs(b[1]-v-run)?p:b,at);
      for (let i=1;i<knots;i++) {const t=i/knots,h=Math.min(1,3.2*Math.min(t,1-t));line.push([u+(back[0]-u)*t+out*h+bend(-.07,.07),v+(back[1]-v)*t+bend(-.06,.06)]);}
      line.push(back);
    } else {
      const goal=kind<.75?side*1.95:-side*bend(.7,1.95),drift=bend(-.5,.5);
      for (let i=0;i<30 && Math.abs(goal-u)>.12;i++) {const step=bend(.1,.36)*Math.sign(goal-u);u+=step;v+=drift*Math.abs(step)+bend(-.11,.11);line.push([u,v]);}
    }
    links.push(line);
  }
  // Short ones that belong to nothing yet.
  for (let k=0;k<4;k++) {let u=bend(-1.5,1.5),v=bend(1,long-3);const line=[],turn=bend(-1.2,1.2);for (let i=0;i<5+R()*6;i++) {line.push([u,v]);u+=bend(.05,.3)*Math.sin(turn)+bend(-.08,.08);v+=bend(.1,.3)*Math.cos(turn);}links.push(line);}
  // Broken stone by stone: every straight piece is itself crooked.
  const crook=line=>line.flatMap((p,i)=>{
    const q=line[i+1];
    if (!q) return [p];
    const du=q[0]-p[0],dv=q[1]-p[1],t=.3+.4*R(),off=(R()-.5)*.32;
    return [p,[p[0]+du*t-dv*off,p[1]+dv*t+du*off]];
  });
  return {main:main.map(crook),links:links.map(crook)};
}

/** RGBA bytes: r cracks along the wheels, g what links them, b the fine net of a road that is done for (0 at CRACKS.fine), a how ragged a lip is. */
export function* layCracks() {
  const {n,strips,wide,long,reach,fine}=CRACKS,out=new Uint8Array(n*n*4),X=n/(strips*wide),Y=n/long;
  const stamp=(lines,strip,band)=>{
    for (const line of lines) for (let i=1;i<line.length;i++) {
      const [au,av]=line[i-1],[bu,bv]=line[i],du=bu-au,dv=bv-av,l2=du*du+dv*dv || 1e-9,left=strip*wide,mid=left+wide/2;
      const x0=Math.max(left*X,Math.floor((mid+Math.min(au,bu)-reach)*X)),x1=Math.min((left+wide)*X-1,Math.ceil((mid+Math.max(au,bu)+reach)*X));
      for (let y=Math.floor((Math.min(av,bv)-reach)*Y);y<=Math.ceil((Math.max(av,bv)+reach)*Y);y++) for (let x=x0;x<=x1;x++) {
        const u=(x+.5)/X-mid-au,v=(y+.5)/Y-av,t=Math.max(0,Math.min(1,(u*du+v*dv)/l2)),d=Math.hypot(u-du*t,v-dv*t);
        if (d>=reach) continue;
        const o=((y+n)%n*n+x)*4+band,near=Math.round(255*(1-d/reach));
        if (near>out[o]) out[o]=near;
      }
    }
  };
  for (let s=0;s<strips;s++) {const {main,links}=crackLines(s);yield;stamp(main,s,0);yield;stamp(links,s,1);yield;}
  // The fine net: slabs a hand or two wide, each round its own point.
  const cell=.4,cu=strips*wide/cell,cv=long/cell;
  for (let y=0;y<n;y++) {
    if (!(y&3)) yield;
    const v=(y+.5)/Y/cell,j=Math.floor(v);
    for (let x=0;x<n;x++) {
      const u=(x+.5)/X/cell,i=Math.floor(u);
      let a=9,b=9,ax=0,ay=0,bx=0,by=0;
      for (let q=-1;q<=1;q++) for (let p=-1;p<=1;p++) {
        const k=((i+p+cu)%cu)*977+((j+q+cv)%cv),px=i+p+.08+.84*hash(k,41)-u,py=j+q+.08+.84*hash(k,42)-v,d=px*px+py*py;
        if (d<a) {b=a;bx=ax;by=ay;a=d;ax=px;ay=py;} else if (d<b) {b=d;bx=px;by=py;}
      }
      const w=Math.hypot(bx-ax,by-ay),o=(y*n+x)*4,edge=w>0?(b-a)/2/w*cell:1;
      out[o+2]=Math.max(0,Math.round(255*(1-edge/fine)));
      out[o+3]=Math.round(255*(.5*hash(((x>>2)&255)+((y>>1)&511)*331,43)+.5*hash(((x>>4)&63)+((y>>3)&127)*331,44)));
    }
  }
  return out;
}
/** The same, a few milliseconds at a time while the world's first tiles are on their way. */
export async function crackTexture(anisotropy=8,share=6) {
  const work=layCracks(),{n}=CRACKS;
  let step=work.next();
  while (!step.done) {
    for (const until=performance.now()+share;!step.done && performance.now()<until;) step=work.next();
    if (!step.done) await new Promise(next=>setTimeout(next));
  }
  const t=new THREE.DataTexture(step.value,n,n,THREE.RGBAFormat);
  Object.assign(t,{wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:true,anisotropy,colorSpace:THREE.NoColorSpace,needsUpdate:true});
  t.onUpdate=()=>{t.image.data=null;t.onUpdate=null;}; // the card has it now
  return t;
}
