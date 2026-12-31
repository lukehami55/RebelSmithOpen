// How asphalt breaks, drawn once: four lanes' worth of cracks, thirty metres long, laid by numbers when a place opens and read by the lane
// sheet (lane-sheet.js), which takes for each stretch of each lane one of the four, this way round or mirrored, and as much of it as the
// street has earned. A crack does not run like a wave of noise: it follows the wheels, jagged stone by stone, in two or three threads that part and
// meet, sends a branch over to the next crack or the joint, and there it ends.
import * as THREE from 'three';
const hash=(x,s)=>{let h=Math.imul(x,374761393)^Math.imul(s,668265263);h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296;};
/** One strip is `wide` metres across, the picture `long` metres along; a texel says how near a crack is, 0 at `reach` metres, 255 on it. */
export const CRACKS={strips:4,wide:4,long:32,n:1024,reach:.13,fine:.07};
/** A stream of numbers of its own for every crack. */
const stream=seed=>{let k=0;return ()=>hash(k++,seed);};

/** The cracks of one strip as lines [[u, v], ...] (metres right of the lane's middle, metres along): {main, links, seam}. */
export function crackLines(strip) {
  const {long}=CRACKS,main=[],links=[],R=stream(101+strip*7),bend=(a,b)=>a+(b-a)*R();
  // In photographs a crack is dead straight by the metre and crooked by the inch: it goes round one stone after the other, turns sharply every
  // hand's breadth or less and comes back to its course. Drawn the other way round, smooth and swinging, it is a worm.
  const jag=(guide,swing=.045)=>{
    const line=[guide[0]];
    let off=0,side=R()<.5?1:-1;
    for (let i=1;i<guide.length;i++) {
      const [au,av]=guide[i-1],[bu,bv]=guide[i],l=Math.hypot(bu-au,bv-av) || 1e-6,du=(bu-au)/l,dv=(bv-av)/l;
      for (let d=0;d<l;) {
        const step=.035+.13*R()*R();
        if (R()<.72) side=-side;
        off+=side*step*(.2+.85*R()*R());
        if (Math.abs(off)>swing) {off=Math.sign(off)*swing*(.5+.5*R());side=-Math.sign(off);}
        d=Math.min(l,d+step);
        line.push([au+du*d-dv*off,av+dv*d+du*off]);
      }
    }
    return line;
  };
  // Along the wheels: side by side on one strip, on one side only on others.
  const paths=[[-.92,0],[.92,0],[-.85,.95],[-1.15,-.72,.25,.95]][strip];
  for (const home of paths) {
    let v=bend(.5,3);
    while (v<long-2) {
      const end=Math.min(long-.8,v+bend(8,21)),guide=[];
      let u=home+bend(-.12,.12);
      for (let at=v;at<end;at+=bend(1.2,3)) {guide.push([u,at]);u+=bend(-.09,.09)-(u-home)*.3;}
      guide.push([u,end]);
      if (guide.length>1) {
        const line=jag(guide);main.push(line);
        // It is seldom one thread: a second and a third leave it, run a hand beside it and come back, and cross over. That makes the dark band.
        for (let at=v+bend(0,2);at<end-1;at+=bend(.8,4.5)) {
          const to=Math.min(end,at+bend(.5,3.2)),k=line.findIndex(p=>p[1]>=at),q=line.findIndex(p=>p[1]>=to);
          if (k<0 || q<=k+2) continue;
          const out=(R()<.5?-1:1)*(.03+.12*R()*R()),a=line[k],b=line[q];
          main.push([a,...jag([[a[0]+out*.8,a[1]+.12],[(a[0]+b[0])/2+out,(a[1]+b[1])/2],[b[0]+out*.8,b[1]-.12]],.04),...(R()<.65?[b]:[])]);
        }
      }
      v=end+bend(.6,5);
    }
  }
  // From a running crack across to the joint or to the other wheel, nearly square to it, and from one of these to the next: a street breaks into blocks.
  const ladder=[9,11,15,20][strip];
  for (let k=0;k<ladder;k++) {
    const host=main[Math.floor(R()*main.length)],[u,v]=host[Math.floor(R()*host.length)],side=u>0?1:-1,goal=R()<.55?side*1.95:-side*bend(.7,1.95),slope=bend(-.16,.16),n=Math.max(2,Math.round(Math.abs(goal-u)/.6)),guide=[];
    for (let i=0;i<=n;i++) guide.push([u+(goal-u)*i/n,v+slope*Math.abs(goal-u)*i/n+(i?bend(-.05,.05):0)]);
    const line=jag(guide,.05);
    links.push(line);
    if (R()<.4) {const [x,z]=guide[Math.max(1,Math.floor(R()*n))],far=bend(.6,2.4)*(R()<.5?-1:1);links.push(jag([[x,z],[x+bend(-.08,.08),z+far*.5],[x+bend(-.15,.15),z+far]],.045));}
  }
  // Short ones that belong to nothing yet.
  for (let k=0;k<5;k++) {const u=bend(-1.5,1.5),v=bend(1,long-3),turn=bend(-1.3,1.3),far=bend(.4,1.6);links.push(jag([[u,v],[u+far*Math.sin(turn),v+far*Math.cos(turn)]],.05));}
  // The one that runs through: it ends where it began, so that it can go on for ever.
  const spine=[[0,0]];
  for (let v=bend(1,2);v<long-1;v+=bend(1,2.4)) spine.push([bend(-.022,.022),v]);
  spine.push([0,long]);
  const seam=[jag(spine,.035)];
  for (let v=bend(.3,2);v<long-3;v+=bend(1.1,4)) {
    const out=(R()<.5?-1:1)*bend(.03,.085),far=bend(.5,2.4),near=y=>seam[0].reduce((b,p)=>Math.abs(p[1]-y)<Math.abs(b[1]-y)?p:b)[0];
    seam.push(jag([[near(v),v],[out*.8,v+.14],[out,v+far/2],[out*.8,v+far-.14],R()<.7?[near(v+far),v+far]:[out,v+far]],.02));
  }
  return {main,links,seam};
}

/** RGBA bytes: r cracks along the wheels, g what links them, b the fine net of a road that is done for (0 at CRACKS.fine), a one that runs through from
 *  end to end along the middle of the strip: for the joint between two lanes, and laid across for what the cold pulls apart. */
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
  for (let s=0;s<strips;s++) {const {main,links,seam}=crackLines(s);yield;stamp(main,s,0);yield;stamp(links,s,1);yield;stamp(seam,s,3);yield;}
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
