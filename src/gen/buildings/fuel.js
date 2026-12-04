// A filling station's forecourt: islands, dispensers, what stands about them, and where a car stops to fill up.
// Islands come from covers.js; each dispenser is a thing of its own, so it can be hit and can burn.
import {box,post,polygon} from './mesh.js';
import {strut} from '../landmarks/shapes.js';
import {FINISH,rgb,scale,mix} from './style.js';
import {FADE} from './shell.js';
import {lettering} from './signs.js';
import {hashString} from '../../core/rng.js';

const PAINT=[FINISH.paint,0],METAL=[FINISH.metal,0],DARK=[FINISH.dark,0],GLASS=[FINISH.glass,0],SIGN=[FINISH.sign,0],CONCRETE=[FINISH.concrete,0];
const FINE=[FINISH.metal,FADE.fine],FINE_DARK=[FINISH.dark,FADE.fine],FINE_PAINT=[FINISH.paint,FADE.fine];
const GRADES=['#2f6fb5','#3c8d3a','#c43c2d','#e3b524'].map(rgb),YELLOW=rgb('#e4b51c'),SHELL=rgb('#e9e8e3'),STEEL=rgb('#9a9c9e'),HOSE=[.035,.035,.04];
// Dispenser: 1.25 m along the island, .52 across, 2.25 high with its valance; cars stand 1.95 m out from the island's middle.
export const DISPENSER={along:1.25,across:.52,high:2.25},LANE=2.05;

/** Where each dispenser of an island stands, along it: [u]. Two in a row on a long island. */
export function dispensersOf(i) {
  return i.pumps ?? (i.length>8.5?[-i.length*.27,i.length*.27]:[i.length*.14]);
}
/**
 * Where a car stops to fill up: one each side of every dispenser, nose on along the island.
 * -> [{x,z,heading,dir:[dx,dz],side:'left'|'right',pump,stand:[x,z]}]: heading = atan2(dx,dz); the pump is on the car's `side`.
 */
export function fuelSpots(i,id) {
  const c=Math.cos(i.angle),s=Math.sin(i.angle),out=[],W=(u,v)=>[i.x+c*u-s*v,i.z+s*u+c*v];
  dispensersOf(i).forEach((u,k)=>{
    for (const q of [-1,1]) {
      // A car on the +v side facing +u has the island on its right.
      const [x,z]=W(u-.3,q*(i.width/2+LANE-.1)),dir=q>0?[c,s]:[-c,-s],stand=W(u,q*(i.width/2+.55));
      out.push({x,z,heading:Math.atan2(dir[0],dir[1]),dir,side:'left',pump:`${id}${k}`,stand,island:id});
    }
  });
  return out;
}

/** Island, dispensers, bollards and the bin of one island. look: {stripe, fascia}. */
export function island(sink,i,tile,look,id,seed) {
  const c=Math.cos(i.angle),s=Math.sin(i.angle),gy=tile.height(i.x,i.z),T=sink.buf('bldgTrim'),N=sink.near('bldgTrim',FADE.fine),F=(u,y,v)=>[i.x+c*u-s*v,y,i.z+s*u+c*v];
  const L=i.length/2,W=i.width/2,top=gy+.18,band=look?.stripe ?? rgb('#c43c2d');
  // The island: a kerbed slab with rounded ends, painted where cars come close.
  const ring=[];
  for (let k=0;k<=6;k++) {const a=-Math.PI/2+k/6*Math.PI;ring.push([L-W+Math.cos(a)*W,Math.sin(a)*W]);}
  for (let k=0;k<=6;k++) {const a=Math.PI/2+k/6*Math.PI;ring.push([-L+W+Math.cos(a)*W,Math.sin(a)*W]);}
  polygon(T,ring.map(([u,v])=>F(u,top,v)).reverse(),rgb('#b5b1a8'),null,CONCRETE);
  ring.forEach(([u,v],k)=>{const [p,q]=ring[(k+1)%ring.length];polygon(T,[F(p,gy-.2,q),F(u,gy-.2,v),F(u,top,v),F(p,top,q)],k%7<2?YELLOW:rgb('#a9a59c'),null,CONCRETE);});
  sink.colliders.push({type:'prism',ring:ring.map(([u,v])=>{const p=F(u,0,v);return [p[0],p[2]];}),y0:gy-.3,y1:top,kind:'curb'});
  // Steel bollards at each end, filled and painted.
  for (const e of [-1,1]) for (const v of i.width>1?[-W*.45,W*.45]:[0]) {
    const [x,,z]=F(e*(L-.32),0,v);
    post(T,x,z,top-.05,top+1.05,.085,.085,10,YELLOW,PAINT);
    post(T,x,z,top+1.05,top+1.11,.085,.03,10,YELLOW,PAINT);
    sink.colliders.push({type:'cylinder',x,z,r:.1,y0:gy,y1:top+1.1,kind:'post',material:'metal'});
  }
  // Bin, squeegee bucket and towels on one post.
  const bu=(dispensersOf(i).at(-1)>0?1:-1)*(L-1.1),[bx,,bz]=F(bu,0,0);
  post(T,bx,bz,top,top+.82,.24,.24,12,rgb('#4b4d50'),PAINT);
  post(T,bx,bz,top+.82,top+.92,.25,.2,12,rgb('#3a3c3f'),PAINT);
  box(T,F,bu-.11,bu+.11,top+.92,top+1.25,-.06,.06,STEEL,METAL,'');
  box(N,F,bu-.16,bu+.16,top+.55,top+.78,.24,.4,rgb('#2d5fa5'),FINE_PAINT,'');
  box(N,F,bu-.13,bu+.13,top+1.25,top+1.5,-.12,.12,SHELL,FINE_PAINT,'');
  sink.colliders.push({type:'cylinder',x:bx,z:bz,r:.28,y0:gy,y1:top+1.3,kind:'post',material:'metal'});
  dispensersOf(i).forEach((u,k)=>{
    sink.own(`${id}${k}`,'metal');
    dispenser(sink,F,u,top,band,look,seed+k);
    const [x,,z]=F(u,0,0);
    sink.colliders.push({type:'prism',ring:[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>{const p=F(u+a*DISPENSER.along/2,0,b*DISPENSER.across/2);return [p[0],p[2]];}),y0:top,y1:top+DISPENSER.high,kind:'pump',material:'metal',explosive:true,fuel:true,x,z});
  });
  sink.own(id.replace(/:p\d+$/,''),'metal');
}

/** One multi-product dispenser: cabinet, screens and readers each side, grade buttons, nozzles in their boots, hoses. */
function dispenser(sink,F,u,y,band,look,seed) {
  const T=sink.buf('bldgTrim'),N=sink.near('bldgTrim',FADE.fine),D=sink.near('bldgDetail',FADE.trim),a=DISPENSER.along/2,d=DISPENSER.across/2,H=DISPENSER.high;
  const body=seed%3?SHELL:rgb('#d9d7d0'),trim=look?.fascia && Math.max(...look.fascia)<.85?look.fascia:band;
  box(T,F,u-a-.04,u+a+.04,y,y+.12,-d-.04,d+.04,rgb('#5b5d60'),PAINT,'d');
  // Hydraulic cabinet, electronics head, and the lit valance across the top.
  box(T,F,u-a,u+a,y+.12,y+1.02,-d,d,scale(body,.92),PAINT,'d');
  box(T,F,u-a+.04,u+a-.04,y+1.02,y+1.86,-d+.04,d-.04,body,PAINT,'');
  box(T,F,u-a-.02,u+a+.02,y+1.86,y+H,-d-.02,d+.02,trim,SIGN,'');
  box(T,F,u-a-.03,u+a+.03,y+H,y+H+.04,-d-.03,d+.03,scale(trim,.6),METAL,'d');
  for (const q of [-1,1]) {
    const o=q*d,G=(s,h,w)=>F(u+q*s,h,q*(d+w)),face=(s0,s1,h0,h1,w0,w1,c,x)=>box(N,G,s0,s1,y+h0,y+h1,w0,w1,c,x,'b');
    // Screen, keypad, card slot; grade buttons under them.
    face(-.48,-.04,1.38,1.68,-.04,.012,[.03,.035,.04],GLASS);
    face(-.48,-.04,1.37,1.69,-.04,.006,[.14,.14,.15],FINE);
    face(.06,.34,1.38,1.66,-.04,.035,[.12,.12,.13],FINE_DARK);
    face(.12,.28,1.58,1.62,-.04,.045,[.02,.02,.02],FINE_DARK);
    GRADES.slice(0,3+seed%2).forEach((g,k)=>face(-.46+k*.15,-.35+k*.15,1.2,1.3,-.04,.03,g,FINE_PAINT));
    // Grade panel stripe and the brand's band on the lower door.
    face(-.6,.6,.62,.7,-.04,.008,band,FINE_PAINT);
    // Nozzles in their boots on the end posts, hoses hanging from the head in a loop.
    const n=seed%2?2:3;
    for (let k=0;k<n;k++) {
      const s=.42+k*.07,top=y+1.8,boot=y+1.02;
      box(N,G,s-.03,s+.03,boot-.12,boot+.08,-.02,.07,[.06,.06,.065],FINE_DARK,'b');
      box(N,G,s-.025,s+.025,boot+.02,boot+.26,.05,.13,GRADES[k],FINE_PAINT,'');
      box(N,G,s-.02,s+.02,boot+.06,boot+.1,.12,.24,STEEL,FINE,'');
      const from=G(s-.25,top,.04),low=G(s-.2,y+.35-k*.04,.16+k*.03),mid=G(s-.08,y+.55,.2),to=G(s,boot+.24,.12);
      strut(D,from,low,.017,HOSE,FINE_DARK);strut(D,low,mid,.017,HOSE,FINE_DARK);strut(D,mid,to,.017,HOSE,FINE_DARK);
    }
    void o;
  }
  // Pump number over the valance on each end.
  for (const q of [-1,1]) {
    const G=(s,h,w)=>F(u+q*(a+.03+w),h,-q*s);
    lettering(sink,G,0,y+H-.3,.16,String(seed%8+1),[.97,.96,.93],.3,.002,.1);
  }
}

/** Vent pipes of the buried tanks, their fill caps, air and water, and a propane cage by the shop. spots(x,z,r)->bool says where may stand. */
export function forecourtExtras(sink,{cover,tile,store,free,seed}) {
  const T=sink.buf('bldgTrim'),N=sink.near('bldgTrim',FADE.fine),out=[];
  const [w,n,e,s]=tile.bounds,own=(x,z)=>x>=w && x<e && z>=n && z<s;
  // Vents stand to the back of the lot: as far from the street as the forecourt reaches.
  const c=cover.frame,o=cover.o;
  const try_=(list,r,make)=>{for (const [u,v] of list) {const [x,z]=c.world(u,v);if (free(x,z,r)) {if (own(x,z)) make(x,z);return [x,z];}}return null;};
  const ring=[];
  for (let k=0;k<20;k++) {const a=k/20*Math.PI*2+seed;ring.push([Math.cos(a)*(o.w/2+5.5),Math.sin(a)*(o.d/2+5.5)]);}
  out.push(try_(ring,.6,(x,z)=>{
    const g=tile.height(x,z);
    box(T,(a,y,b)=>[x+a,y,z+b],-.45,.45,g-.1,g+.15,-.2,.2,rgb('#a9a59c'),CONCRETE,'d');
    for (const k of [-1,0,1]) {
      post(T,x+k*.3,z,g,g+3.9,.04,.04,8,STEEL,METAL,false);
      post(T,x+k*.3,z,g+3.9,g+4.05,.09,.07,8,[.08,.08,.09],METAL);
    }
    box(T,(a,y,b)=>[x+a,y,z+b],-.4,.4,g+2.4,g+2.45,-.03,.03,STEEL,METAL,'');
    sink.colliders.push({type:'cylinder',x,z,r:.45,y0:g,y1:g+4.05,kind:'post',material:'metal'});
  }));
  // Fill caps in a row off the end of the canopy.
  const caps=GRADES.concat([rgb('#8a5a2b'),[.9,.9,.88]]).slice(0,3+seed%3),[cx,cz]=c.world(0,o.d/2+2.4);
  if (free(cx,cz,.8) && own(cx,cz)) caps.forEach((g,k)=>{
    const [x,z]=c.world((k-(caps.length-1)/2)*.9,o.d/2+2.4),y=tile.height(x,z);
    post(N,x,z,y-.02,y+.025,.3,.3,14,[.16,.16,.17],[FINISH.metal,FADE.fine]);
    post(N,x,z,y+.025,y+.03,.2,.2,14,g,FINE_PAINT);
  });
  if (!store) return out;
  // Air and water machine, a propane cage and an ice chest along the shop's front.
  const {e:wall,floor}=store,spots=[];
  for (let t=.12;t<.9;t+=.08) spots.push(t);
  let k=0;
  for (const t of spots) {
    if (k>2) break;
    const sA=wall.len*t,[x,z]=wall.at(sA,.9),yaw=Math.atan2(wall.nx,wall.nz),need=[.6,1.1,.6][k];
    if (!free(x,z,need)) continue;
    const g=Math.min(floor,tile.height(x,z)),G=(a,y,b)=>wall.F(sA+a,y,b);
    if (own(x,z)) {
      if (k===0) {
        box(T,G,-.35,.35,g,g+1.55,.25,.75,rgb('#b3262c'),PAINT,'d');
        box(T,G,-.25,.25,g+1.1,g+1.35,.74,.76,[.05,.05,.06],GLASS,'b');
        lettering(sink,G,0,g+.85,.13,'AIR',[.95,.94,.9],.6,.765,.08);
        strut(N,G(.3,g+.8,.76),G(.6,g+.15,1.1),.02,HOSE,FINE_DARK);
      } else if (k===1) {
        const blue=rgb('#2a5ca8');
        box(T,G,-1,1,g,g+.08,.1,1.1,rgb('#9a9a96'),METAL,'d');
        for (const a of [-1,1]) for (const b of [.12,1.08]) box(T,G,a*.98-.03,a*.98+.03,g,g+1.75,b-.03,b+.03,blue,PAINT,'d');
        box(T,G,-1,1,g+1.72,g+1.8,.1,1.1,blue,PAINT,'');
        box(D(sink),G,-.97,.97,g+.1,g+1.72,1.06,1.08,scale(blue,.8),[FINISH.balusters,FADE.trim],'');
        for (let i=0;i<6;i++) post(N,...(([px,,pz])=>[px,pz])(G(-.7+(i%3)*.7,0,.38+Math.floor(i/3)*.4)),g+.08,g+.62,.15,.15,10,i%4?[.88,.88,.86]:[.5,.55,.6],FINE_PAINT);
        lettering(sink,G,0,g+1.82,.16,'PROPANE',[.95,.95,.92],1.8,1.12,.08);
      } else {
        box(T,G,-.6,.6,g,g+1.3,.15,.95,[.93,.93,.91],PAINT,'d');
        lettering(sink,G,0,g+.9,.2,'ICE',[.18,.36,.68],1,.96,.08);
      }
      sink.colliders.push({type:'prism',ring:[[-need,0],[need,0],[need,1.1],[-need,1.1]].map(([a,b])=>wall.at(sA+a,b)),y0:g,y1:g+1.8,kind:'post',material:'metal'});
    }
    out.push([x,z,yaw]);
    k++;
  }
  return out;
}
const D=sink=>sink.near('bldgTrim',FADE.trim);

/** What gas costs here, plausibly: a regular price and the steps to mid, premium and diesel. Prices are not read from anywhere. */
export function prices(region,seed) {
  const {lat=40,lon=-95}=region ?? {};
  let base=3.05;
  if (lon<-114 && lat<42.2) base=4.55;
  else if (lon<-116) base=4.05;
  else if (lon<-104) base=3.35;
  else if (lon>-82 && lat>39.5) base=3.25;
  else if (lat<34 && lon>-100 && lon<-85 || lon>-104 && lon<-89 && lat<37.5) base=2.75;
  const r=(hashString(String(seed))%31-15)/100,f=v=>(Math.round(v*10)/10-.01).toFixed(2);
  return [['Regular',f(base+r)],['Plus',f(base+r+.5)],['Premium',f(base+r+.9)],['Diesel',f(base+r+.55)]];
}
export {mix};
