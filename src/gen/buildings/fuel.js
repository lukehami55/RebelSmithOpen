// A filling station's forecourt: islands, dispensers, what stands about them, and where a car stops to fill up.
// Islands come from covers.js; each dispenser is a thing of its own, so it can be hit and can burn.
import {box,post,polygon} from './mesh.js';
import {strut} from '../landmarks/shapes.js';
import {FINISH,rgb,scale,mix,luminance} from './style.js';
import {FADE} from './shell.js';
import {lettering} from './signs.js';
import {hashString} from '../../core/rng.js';

const PAINT=[FINISH.paint,0],METAL=[FINISH.metal,0],DARK=[FINISH.dark,0],GLASS=[FINISH.glass,0],SIGN=[FINISH.sign,0],CONCRETE=[FINISH.concrete,0];
const FINE=[FINISH.metal,FADE.fine],FINE_DARK=[FINISH.dark,FADE.fine],FINE_PAINT=[FINISH.paint,FADE.fine];
const GRADES=['#2f6fb5','#3c8d3a','#c43c2d','#e3b524'].map(rgb),YELLOW=rgb('#e4b51c'),SHELL=rgb('#e9e8e3'),STEEL=rgb('#9a9c9e'),HOSE=[.035,.035,.04];
// Dimensions in metres. Car centres stand 1.95 m outside the kerb.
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
      const [x,z]=W(u-.3*q,q*(i.width/2+LANE-.1)),dir=q>0?[c,s]:[-c,-s],stand=W(u,q*(i.width/2+.55));
      out.push({x,z,heading:Math.atan2(dir[0],dir[1]),dir,side:'left',pump:`${id}${k}`,stand,island:id});
    }
  });
  return out;
}

// Steel pipe with a shallow domed crown. Share each ring, including the
// shoulder where paint rolls from the shaft onto the cap.
const round=Array.from({length:9},(_,i)=>[Math.cos(i*2*Math.PI/9),Math.sin(i*2*Math.PI/9)]);
function bollard(T,x,y,z) {
  const base=T.count,n=round.length,tip=base+3*n;
  for (const [c,s] of round) {
    T.vertex(x+c*.085,y-.05,z+s*.085,c,0,s,0,0,YELLOW,PAINT);
    T.vertex(x+c*.085,y+1.05,z+s*.085,c*.98,.199,s*.98,0,0,YELLOW,PAINT);
    T.vertex(x+c*.056,y+1.094,z+s*.056,c*.55,.835,s*.55,0,0,YELLOW,PAINT);
  }
  T.vertex(x,y+1.11,z,0,1,0,0,0,YELLOW,PAINT);
  for (let i=0;i<n;i++) {
    const a=base+i*3,b=base+((i+1)%n)*3;
    T.tri(a,a+1,b+1);T.tri(a,b+1,b);
    T.tri(a+1,a+2,b+2);T.tri(a+1,b+2,b+1);
    T.tri(a+2,tip,b+2);
  }
}

/** Island, dispensers, bollards and the bin of one island. look: {stripe, fascia}. */
export function island(sink,i,tile,look,id,seed,first=1) {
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
    bollard(T,x,top,z);
    sink.colliders.push({type:'cylinder',x,z,r:.1,y0:gy,y1:top+1.1,kind:'post',material:'metal'});
  }
  // Bin, squeegee bucket and towels on one post.
  if (Number.isFinite(i.bin)) {
    const bu=i.bin,[bx,,bz]=F(bu,0,0);
    post(T,bx,bz,top,top+.82,.24,.24,12,rgb('#4b4d50'),PAINT,false);
    post(T,bx,bz,top+.82,top+.92,.25,.2,12,rgb('#3a3c3f'),PAINT);
    box(T,F,bu-.08,bu+.08,top+.92,top+1.25,-.055,.055,STEEL,METAL,'d');
    box(N,F,bu-.16,bu+.16,top+.55,top+.78,.18,.4,rgb('#285281'),FINE_PAINT,'b');
    const slot=(w,h0,h1,v)=>polygon(N,[F(bu-w,top+h0,v),F(bu+w,top+h0,v),F(bu+w,top+h1,v),F(bu-w,top+h1,v)],INNER,null,FINE_DARK);
    polygon(N,[F(bu-.14,top+.784,.38),F(bu+.14,top+.784,.38),F(bu+.14,top+.784,.245),F(bu-.14,top+.784,.245)],INNER,null,FINE_DARK);
    box(N,F,bu-.17,bu+.17,top+1.13,top+1.4,-.1,.1,BEZEL,FINE_PAINT,'');
    slot(.136,1.18,1.23,.105);
    polygon(N,[F(bu-.09,top+1.105,.14),F(bu+.09,top+1.12,.14),F(bu+.08,top+1.205,.11),F(bu-.08,top+1.205,.11)],SHELL,null,FINE_PAINT);
    sink.colliders.push({type:'cylinder',x:bx,z:bz,r:.28,y0:gy,y1:top+1.3,kind:'post',material:'metal'});
  }
  dispensersOf(i).forEach((u,k)=>{
    sink.own(`${id}${k}`,'metal');
    dispenser(sink,F,u,top,band,look,seed+k,first+k,c,s);
    const [x,,z]=F(u,0,0);
    sink.colliders.push({type:'prism',ring:[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>{const p=F(u+a*DISPENSER.along/2,0,b*DISPENSER.across/2);return [p[0],p[2]];}),y0:top,y1:top+DISPENSER.high,kind:'pump',material:'metal',explosive:true,fuel:true,x,z});
  });
  sink.own(id.replace(/:p\d+$/,''),'metal');
}

const BEZEL=rgb('#252a30'),INNER=rgb('#101419'),LCD=rgb('#aed4cc'),LIT=[FINISH.lamp,FADE.fine],PANEL=[FINISH.dark,FADE.trim];
// A single blend hose per face. Precompute one continuous swept tube in pump coordinates.
// Share four vertices at each bend, with radial normals instead of square, butt-jointed rods.
const loop=[
  [.665,2.005,.036],[.77,.51,.11],[.747,.377,.13],
  [.667,.305,.145],[.565,.302,.155],[.483,.377,.162],
  [.457,.495,.165],[.46,.95,.165]
];
const rings=loop.map(([x,y,z],i)=>{
  const a=loop[Math.max(0,i-1)],b=loop[Math.min(loop.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);
  return [[dy/l,-dx/l,0],[0,0,1],[-dy/l,dx/l,0],[0,0,-1]].map(([r,s,t])=>[x+.021*r,y+.021*s,z+.021*t,r,s,t]);
});
function hose(N,G,c,s) {
  for (let i=0;i<rings.length;i++) {
    const base=N.count;
    for (const [x,y,z,r,h,t] of rings[i]) {
      const p=G(x,y,z);
      N.vertex(p[0],p[1],p[2],c*r-s*t,h,s*r+c*t,0,0,INNER,FINE_DARK);
    }
    if (i) for (let j=0;j<4;j++) {
      const a=base+j,b=base+(j+1)%4;
      N.tri(a-4,a,b);N.tri(a-4,b,b-4);
    }
  }
}

// Extrude a convex side profile in (outward, height), counter-clockwise on the left end.
function casing(b,F,x0,x1,section,colour,finish,stripe) {
  const left=section.map(([v,h])=>F(x0,h,v)),right=section.map(([v,h])=>F(x1,h,v));
  for (let i=0;i<section.length;i++) {
    const j=(i+1)%section.length;
    polygon(b,[left[i],right[i],right[j],left[j]],stripe && (i===2 || i===4)?stripe:colour,null,finish);
  }
  polygon(b,left,colour,null,finish);polygon(b,right.reverse(),colour,null,finish);
}

/** A folded cap bridges two uprights. Leave daylight between the meter and the header. */
function dispenser(sink,F,u,y,band,look,seed,number,c,s) {
  const T=sink.buf('bldgTrim'),N=sink.near('bldgTrim',FADE.fine),D=sink.near('bldgTrim',FADE.trim);
  const a=DISPENSER.along/2,d=DISPENSER.across/2,H=DISPENSER.high,side=a+.09;
  const body=seed%3?SHELL:rgb('#d9d7d0'),trim=look?.fascia ?? band,ink=luminance(trim)>.36?INNER:SHELL;
  box(T,F,u-a,u+a,y,y+.89,-d,d,body,PAINT,'ud');
  box(T,F,u-a,u+a,y+.89,y+1.71,-d,d,BEZEL,DARK,'d');
  for (const q of [-1,1]) box(T,F,u+q*.55-.055,u+q*.55+.055,y+1.71,y+1.99,-.14,.14,STEEL,METAL,'ud');
  casing(T,F,u-side,u+side,[[-.33,y+1.99],[.33,y+1.99],[.33,y+H-.045],[.285,y+H],[-.285,y+H],[-.33,y+H-.045]],trim,SIGN,band);
  for (const q of [-1,1]) {
    lettering(sink,(x,h,w)=>F(u+q*(side+w),h,-q*x),0,y+2.025,.15,String(number),ink,.4,.003,.1);
    // Thin markings use only the visible face. Keep the panel, socket and door on the
    // longer trim fade and the entire hose assembly together on the close fade.
    const G=(x,h,w)=>F(u+q*x,y+h,q*(d+w));
    const mark=(x0,x1,h0,h1,w,col,finish=FINE_PAINT)=>polygon(N,[G(x0,h0,w),G(x1,h0,w),G(x1,h1,w),G(x0,h1,w)],col,null,finish);
    // A folded lip, service lock and joint delineate the access door.
    mark(-.59,.59,.838,.856,.011,STEEL,FINE);
    mark(.474,.518,.753,.799,.012,STEEL,FINE);
    mark(.489,.503,.761,.789,.015,INNER,FINE_DARK);
    polygon(D,[G(-.59,.1,.006),G(.59,.1,.006),G(.59,.85,.006),G(-.59,.85,.006)],trim,null,[FINISH.paint,FADE.trim]);
    box(D,G,-.57,.33,.96,1.65,0,.036,INNER,PANEL,'b');
    box(D,G,.38,.54,1.025,1.39,0,.065,INNER,PANEL,'b');
    mark(-a,a,0,.1,.006,BEZEL,FINE_DARK);
    mark(-.59,.59,.64,.73,.016,band);
    mark(-.59,.59,.595,.626,.016,look?.second ?? body);
    for (let i=0;i<3;i++) mark(-.5,-.24,.19+i*.034,.205+i*.034,.017,BEZEL);
    // Backlit meter, glass display with two rows of soft keys and a card reader.
    mark(-.51,-.09,1.49,1.605,.042,LCD,LIT);
    // Idle meter, with dark segments over the illuminated backing.
    for (const x of [-.31,-.228,-.165]) {
      mark(x,x+.045,1.513,1.582,.046,INNER,FINE_DARK);
      mark(x+.009,x+.036,1.523,1.572,.05,LCD,LIT);
    }
    mark(-.252,-.239,1.513,1.526,.046,INNER,FINE_DARK);
    mark(-.456,-.142,1.23,1.44,.042,STEEL,[FINISH.glass,FADE.fine]);
    for (const x of [-.52,-.123]) for (let j=0;j<2;j++) mark(x,x+.041,1.266+j*.1,1.304+j*.1,.043,STEEL,FINE);
    mark(-.012,.27,1.207,1.61,.042,STEEL,FINE);
    mark(.04,.216,1.526,1.553,.047,INNER);
    for (let i=0;i<3;i++) for (let j=0;j<3;j++) mark(.06+.052*i,.095+.052*i,1.26+.055*j,1.296+.055*j,.047,BEZEL);
    // The keys share a recessed metal rail with individual colour tabs.
    mark(-.474,.234,.995,1.119,.039,STEEL,FINE);
    for (let k=0;k<3;k++) {
      const x=-.46+k*.26;
      mark(x,x+.16,1.012,1.107,.043,YELLOW);
      mark(x,x+.16,1.125,1.16,.043,GRADES[k]);
    }
    // Boot, forward-leaning grip, trigger guard and swivel at the hose end.
    casing(N,G,.409,.511,[[.05,1.22],[.157,1.137],[.233,1.16],[.217,1.229],[.05,1.315]],band,FINE_PAINT);
    strut(N,G(.46,1.2,.194),G(.46,.975,.165),.034,BEZEL,FINE_DARK);
    strut(N,G(.46,1.228,.086),G(.46,1.023,.097),.012,STEEL,FINE);
    strut(N,G(.46,1.023,.097),G(.46,1.009,.164),.012,STEEL,FINE);
    box(N,G,.428,.492,.925,.993,.133,.197,STEEL,FINE,'ud');
    hose(N,G,q*c,q*s);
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
    const sA=wall.len*t,[x,z]=wall.at(sA,.6),yaw=Math.atan2(wall.nx,wall.nz),need=[.6,1.1,.6][k];
    if (sA<need+.15 || wall.len-sA<need+.15 || !free(x,z,need,{x,z,ux:wall.rx,uz:wall.rz,hu:need,hv:.5})) continue;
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
