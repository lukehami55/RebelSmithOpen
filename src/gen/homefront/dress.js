// What people put about their own front door: chairs and pots on a porch, a flag, a letter box, awnings, an air conditioner in a window, a
// bicycle on the lawn. Called while the house is built, so all of it stands on the real floor, wall and window, and the tile that builds
// the house builds this too: nothing here has to agree across a seam.
import {polygon} from '../buildings/mesh.js';
import {FADE} from '../buildings/shell.js';
import {FINISH,scale,rgb} from '../buildings/style.js';
import {drawHome} from './odds.js';
import {hang} from '../buildings/claims.js';

// Colour schemes of recreation/palette.js: white, black, natural brown, green, timber, ...
const SEAT=[18,18,8,1,20,20,9,1],POT=[7,7,1,12,8,14,5,0],BLOOM={cool:[5,3,3,0,14],hot:[5,4,12,14,0]},TOY=[0,6,2,3,13],BIKE=[0,5,6,8,2,3,9],BOX=[8,8,8,18,11,10];
const pick=(random,list)=>list[Math.floor(random()*list.length)];
const AWNING=['#2f5d43','#7d2a2a','#8a6a45','#3a4f6b','#5b5f62','#b9ab8e'];

/**
 * o: {sink, p, tile, F(s,y,out) a point of the front wall in the world, s,y the middle of the door's sill, w its width, g the ground
 *  before it (as y), porch {a,b,depth,top,beam (under side of the roof beam, or null),stair} or null, lawn: free yard before the wall, m,
 *  windows [{F,s,y,w,h,floor,hung}], walls [{F,s0,s1,top,ground(s)}], group (style.js biomeGroup)}
 */
export function dressFront(o) {
  const {sink,p,tile,F,s,y,w,g,porch,windows=[],walls=[],group}=o,has=drawHome({seed:p.f?.seed ?? p.seed,year:p.built?.year,group}),{random}=has;
  const O=F(s,y,0),N=F(s,y,1),out=Math.atan2(N[0]-O[0],N[2]-O[2]);
  let count=0;
  const put=(kind,at,turn=0,variant=0,k=1,face=out)=>{count++;sink.instance('home.'+kind,at[0],at[1],at[2],face+turn,k,k,k,variant);return at;};
  const heading=f=>{const a=f(0,0,0),b=f(0,0,1);return Math.atan2(b[0]-a[0],b[2]-a[2]);};
  const seat=pick(random,SEAT),bloom=pick(random,group==='desert' || group==='florida'?BLOOM.hot:BLOOM.cool);
  if (porch) onPorch();else atStoop();
  if (has.letters && !(porch && porch.arch)) {
    const tone=pick(random,BOX),at=hang(sink,'letters',F,[[s-w/2-.42,y+1.35],[s+w/2+.42,y+1.2],[s-w/2-.36,y+1.35],[s-w/2-.42,y+1.2]],t=>walls.some(q=>q.F===F && t>q.s0-.1 && t<q.s1+.1));
    if (at) put('letters',F(...at,.02),0,tone);
  }
  if (has.flag) flag();
  if (has.wreath) put('wreath',F(s,y+1.5,.055),0,bloom);
  if (has.awning) awnings();
  if (has.aircon) {
    // Bedrooms first, and never the picture window.
    const list=windows.filter(q=>q.hung && q.w<1.25 && q.h>1 && !(porch && q.floor===0)).sort((a,b)=>b.floor-a.floor),n=list.length>3 && random()<.4?2:1;
    for (let k=0;k<n && list.length;k++) {const q=list.splice(Math.floor(random()*Math.min(3,list.length)),1)[0];put('aircon',q.F(q.s,q.y+.02,.01),0,0,1,heading(q.F));}
  }
  if (has.dish) {
    const q=pick(random,walls.filter(q=>q.top-q.ground(q.s1)>2.6));
    if (q) {const y=q.top-.62,left=random()<.5,turn=(random()-.5)*.9,at=hang(sink,'dish',q.F,left?[[q.s0+.35,y],[q.s1-.35,y]]:[[q.s1-.35,y],[q.s0+.35,y]]);if (at) put('dish',q.F(...at,.01),turn,0,1,heading(q.F));}
  }
  if (has.hose) {
    const q=walls.filter(q=>q.s1-q.s0>1.6).at(-1),at=q && [q.s1-.5,q.s0+.5].find(t=>!windows.some(v=>v.F===q.F && Math.abs(v.s-t)<v.w/2+.3 && v.y<q.ground(t)+1.1) && (q.F!==F || Math.abs(t-s)>w/2+.8 && !(porch && t>porch.a-.3 && t<porch.b+.3)));
    if (at!==undefined) {const tone=pick(random,[9,9,4,8]);if (hang(sink,'hose',q.F,[[at,q.ground(at)+.86]])) put('hose',q.F(at,q.ground(at)+.86,.01),0,tone,1,heading(q.F));}
  }
  onLawn();
  return count;

  function onPorch() {
    const {a,b,depth,top,beam,stair=s}=porch;
    // Free floor either side of the way from the steps to the door.
    const free=[[a+.32,Math.min(s,stair)-w/2-.28],[Math.max(s,stair)+w/2+.28,b-.32]].filter(([m,n])=>n-m>.55).sort((m,n)=>n[1]-n[0]-(m[1]-m[0]));
    const [wide]=free,room=wide?wide[1]-wide[0]:0;
    let sat=false;
    if (beam && has.swing && room>1.9 && depth>1.45 && beam-top>2.15) {
      // Hung crosswise at the end of the porch, or along the wall where that is long enough.
      const k=(beam-top)/2.4,at=(wide[0]+wide[1])/2;
      put('swing',F(at,top,.5),0,pick(random,[18,18,20,1]),k);sat=true;
    } else if (depth>1.25 && room>.7 && has.chairs) {
      const n=room>1.75?2:1,mid=(wide[0]+wide[1])/2;
      for (let k=0;k<n;k++) put('rocker',F(n===1?mid:mid+(k?1:-1)*Math.min(.62,room/2-.32),top,.6),n===1?(mid<s?.3:-.3):(k?-.2:.2)+(random()-.5)*.16,seat);
      if (n===2 && room>2.1 && random()<.5) put('pot',F(mid,top,.32),random()*6,pick(random,POT),.7);
      sat=true;
    }
    if (has.pots) {
      // Beside the steps, and one in a corner.
      const spots=[[stair-1.02,depth-.27],[stair+1.02,depth-.27]].filter(([t])=>t>a+.24 && t<b-.24);
      if (!sat && wide) spots.push([(wide[0]+wide[1])/2,.36]);
      const some=random()<.6?spots:spots.slice(0,1),kind=pick(random,POT);
      for (const [t,q] of some) put('pot',F(t,top,q),random()*6,bloom===kind?kind:random()<.6?kind:bloom,.85+.4*random());
    }
    if (beam && has.basket && beam-top>2.05) {
      const n=b-a>4.2?3:2,off=(b-a)/n;
      for (let k=0;k<n;k++) {const t=a+off*(k+.5);if (Math.abs(t-stair)>.62) put('basket',F(t,beam-.02,depth-.16),random()*6,bloom);}
    }
  }
  function atStoop() {
    if (!has.pots) return;
    const drop=y-g,half=Math.max(.85,w/2+.3);
    // A landing wide enough holds them; else they stand on the ground beside it.
    for (const k of random()<.65?[-1,1]:[1]) {const t=s+k*(drop>.1?half+.28:w/2+.42);if (tile.surfaceAt && /^(road|driveway|sidewalk|building)$/.test(at(F(t,0,.42)))) continue;put('pot',F(t,o.grade?.(t,.42) ?? g,.42),random()*6,random()<.5?pick(random,POT):bloom,.95+.45*random());}
  }
  function at([x,,z]) {return tile.surfaceAt?.(x,z) ?? 'ground';}
  function flag() {
    // On a porch post where there is one, else on the wall between the door and the next window.
    if (porch?.beam && !porch.arch) {const k=random()<.5?1:-1;put('flag',F(k>0?porch.b-.14:porch.a+.14,porch.top+1.62,porch.depth-.02),0);return;}
    const spots=[s+w/2+.62,s-w/2-.62,s+w/2+1,s-w/2-1].filter(t=>walls.some(q=>q.F===F && t>q.s0+.2 && t<q.s1-.2) && !windows.some(v=>v.F===F && v.floor===0 && Math.abs(v.s-t)<v.w/2+.16));
    const at=hang(sink,'flag',F,spots.map(t=>[t,Math.max(y,g)+1.72]));
    if (at) put('flag',F(...at,.015),0);
  }
  /** Sheet metal or canvas over the windows: one colour for the house, striped as often as not. */
  function awnings() {
    const colour=rgb(pick(random,AWNING)),pale=[.62,.6,.55],striped=random()<.6,b=sink.near('bldgTrim',FADE.eave),x=[FINISH.paint,FADE.eave],floor=random()<.35?1:0;
    const list=windows.filter(q=>q.h>.95 && q.floor<=floor && !(porch && q.floor===0));
    for (const q of list) {
      const half=q.w/2+.14,head=q.y+q.h+.13,drop=Math.min(.62,q.h*.42),far=.58,n=Math.max(3,Math.round(half*2/.19));
      if (q.top!==undefined && head+.06>q.top) continue;
      for (let i=0;i<n;i++) {
        const l=q.s-half+half*2*i/n,r=q.s-half+half*2*(i+1)/n,c=striped && i%2?pale:colour;
        const quad=[q.F(l,head-drop,far),q.F(r,head-drop,far),q.F(r,head,.02),q.F(l,head,.02)],lip=[q.F(l,head-drop-.09,far),q.F(r,head-drop-.09,far),q.F(r,head-drop,far),q.F(l,head-drop,far)];
        polygon(b,quad,c,null,x);polygon(b,quad.slice().reverse(),scale(c,.55),null,x);polygon(b,lip,c,null,x);polygon(b,lip.slice().reverse(),scale(c,.55),null,x);
      }
      for (const k of [-1,1]) {const e=q.s+k*half,tri=[q.F(e,head-drop,far),q.F(e,head,.02),q.F(e,head-drop,.02)];polygon(b,k>0?tri:tri.slice().reverse(),scale(colour,.9),null,x);polygon(b,k>0?tri.slice().reverse():tri,scale(colour,.55),null,x);}
    }
  }
  function onLawn() {
    if (!tile.surfaceAt || !tile.bounds) return;
    const [W,NN,E,S]=tile.bounds,clear=(t,q,r)=>[[0,0],[r,0],[-r,0],[0,r],[0,-r]].every(([a,b])=>{const [x,,z]=F(t+a,0,q+b);return x>W+.5 && x<E-.5 && z>NN+.5 && z<S-.5 && tile.surfaceAt(x,z)==='ground';});
    const stand=(kind,r,spots,o2)=>{
      for (const [t,q] of spots) {
        if (q>o.lawn-1 || !clear(t,q,r)) continue;
        const [x,,z]=F(t,0,q),yy=tile.height(x,z);
        put(kind,[x,yy,z],o2.turn,o2.variant);
        const c=Math.max(.12,o2.solid);
        sink.colliders.push({type:'prism',kind:'home.'+kind,id:`h:${p.id}:${kind}`,material:kind==='trike'?'plastic':'metal',ring:[[-c,-c],[c,-c],[c,c],[-c,c]].map(([a,b])=>[x+a,z+b]),y0:yy-.2,y1:yy+o2.h});
        return;
      }
    };
    const k=random()<.5?1:-1,reach=porch?.depth ?? 1.1;
    if (has.lamp) stand('lamp',.3,[[s+k*1.35,reach+2.9],[s-k*1.35,reach+2.9],[s+k*1.6,reach+4.4],[s-k*1.6,reach+4.4]],{turn:0,variant:8,solid:.12,h:2.2});
    if (has.bike) stand('bike',.7,[[s+k*2.3,reach+1.7],[s-k*2.3,reach+1.7],[s+k*3.2,reach+2.6]],{turn:random()*6.28,variant:pick(random,BIKE),solid:.3,h:.95});
    if (has.trike) stand('trike',.5,[[s-k*1.9,reach+2.4],[s+k*1.9,reach+2.4],[s-k*2.8,reach+3.6]],{turn:random()*6.28,variant:pick(random,TOY),solid:.25,h:.55});
  }
}
