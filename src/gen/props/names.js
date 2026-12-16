// What signs say: street names on blades and mast arms, route numbers, and where ramps lead. Only names the
// map gives; nothing here makes one up. Panels and letters go into the buildings kit's own buffers.
import {pointAt} from '../../core/line.js';
import {overlaps} from '../../data/geography.js';
import {box,polygon} from '../buildings/mesh.js';
import {layoutText} from '../buildings/glyphs.js';
import {lettering} from '../buildings/signs.js';
import {FINISH} from '../buildings/style.js';
import {isMinor} from '../roads/network.js';

const SHORT={North:'N',South:'S',East:'E',West:'W',Northeast:'NE',Northwest:'NW',Southeast:'SE',Southwest:'SW',Avenue:'Ave',Street:'St',Boulevard:'Blvd',Road:'Rd',Drive:'Dr',Lane:'Ln',Court:'Ct',Circle:'Cir',Place:'Pl',Parkway:'Pkwy',Trail:'Trl',Terrace:'Ter',Highway:'Hwy',County:'Co'};
export const bladeText=name=>(name ?? '').split(' ').map((w,i)=>i?SHORT[w] ?? w:w).join(' ').slice(0,22);
const WHITE=[.86,.88,.86],BLACK=[.015,.015,.017],GREEN=[.005,.13,.065],GALV=[.42,.44,.45],METAL=[FINISH.metal,0],SHEET=[FINISH.sign,0];

/** Fit the street blade between actual signal heads. The first slot is
 * preferred when it fits the full legend. Never cover a turn head. */
function mastSlot(text,{reach,distances}) {
  const layout=layoutText(text),wanted=Math.max(1.3,layout.width*.275+.38);
  if (!layout.quads.length) return null;
  let start=.24,best=null;
  for (const d of distances.toSorted((a,b)=>a-b)) {
    const width=Math.min(3.25,d-.46-start,wanted);
    if (width>=1.15 && (!best || width>best.width)) best={width,center:start+width/2};
    if (width>=wanted) break;
    start=d+.46;
  }
  if (!best || best.width-.38<layout.width*.075 || best.center+best.width/2>reach) return null;
  return best;
}

/** {kind:'interstate'|'us'|'state'|'county', ref} of a mapped route, or null where the number would be a guess. */
export function shieldOf({network='',ref=''}) {
  if (!/^\d{1,3}[A-Z]?$/.test(ref)) return null;
  if (network==='US:I') return {kind:'interstate',ref};
  if (network==='US:US') return {kind:'us',ref};
  if (/^US:[A-Z]{2}$/.test(network)) return {kind:'state',ref};
  return /^US:[A-Z]{2}:/.test(network) && !/legislative|trail|byway|scenic|toll|bicycle/i.test(network)?{kind:'county',ref}:null;
}
export const shields=routes=>{
  const order={interstate:0,us:1,state:2,county:3},out=new Map();
  for (const r of routes ?? []) {const s=shieldOf(r);if (s) out.set(`${s.kind}${s.ref}`,s);}
  return [...out.values()].sort((a,b)=>order[a.kind]-order[b.kind] || a.ref.localeCompare(b.ref,'en',{numeric:true}));
};
/** Lines of a guide sign from the map's own labels: places and streets first, then numbers. */
export function guideLines(leads) {
  const road=[],ref=[];
  for (const d of leads ?? []) for (const l of d.labels ?? []) {
    const text=String(l.value ?? '').trim();
    if (text.length<2 || text.length>26 || !/^[\x20-\x7e]+$/.test(text)) continue;
    (l.type==='route_ref'?ref:road).push(text);
  }
  return [...new Set([...ref.slice(0,2),...road.slice(0,3).map(bladeText)])].slice(0,3);
}

// Outlines on a unit square, counter-clockwise.
const OUTLINE={
  interstate:[[0,-.5],[.3,-.36],[.46,-.08],[.49,.2],[.42,.46],[-.42,.46],[-.49,.2],[-.46,-.08],[-.3,-.36]],
  us:[[0,-.48],[.28,-.4],[.45,-.2],[.46,.04],[.4,.2],[.44,.46],[-.44,.46],[-.4,.2],[-.46,.04],[-.45,-.2],[-.28,-.4]],
  state:Array.from({length:20},(_,k)=>[Math.cos(k*.31416)*.46,Math.sin(k*.31416)*.46]),
  county:[[0,-.48],[.4,-.18],[.4,.46],[-.4,.46],[-.4,-.18]],
};
const FIELD={interstate:[.005,.04,.2],us:WHITE,state:WHITE,county:[.005,.05,.22]},INK={interstate:WHITE,us:BLACK,state:BLACK,county:[.85,.62,.06]};

/** A route marker on a face frame F(s,y,o), centred at (s,y), `size` metres across. */
export function drawShield(sink,F,s,y,size,{kind,ref}) {
  const b=sink.buf('bldgTrim','all',false),shape=(k,o,colour)=>polygon(b,OUTLINE[kind].map(([u,v])=>F(s+u*size*k,y+v*size*k,o)),colour,null,SHEET);
  // Dark square behind the black-and-white markers; a white rim round the coloured ones.
  const h=size*.53;
  if (kind==='us' || kind==='state') polygon(b,[F(s-h,y-h,0),F(s+h,y-h,0),F(s+h,y+h,0),F(s-h,y+h,0)],BLACK,null,SHEET);
  else shape(1.07,0,kind==='county'?INK.county:WHITE);
  shape(1,.006,FIELD[kind]);
  if (kind==='interstate') polygon(b,[[.49,.2],[.42,.46],[-.42,.46],[-.49,.2]].map(([u,v])=>F(s+u*size,y+v*size,.011)),[.32,.01,.015],null,SHEET);
  const t=layoutText(ref,.02),cap=Math.min(size*.4,size*.68/t.width);
  lettering(sink,F,s,y-cap*(kind==='interstate'?.62:.5),cap,ref,INK[kind],size,.016,.04);
}

export function roadNames(tile,sink,put) {
  const ground=(x,z)=>tile.height(x,z);
  /** A face frame: s to the reader's right, o toward the reader, who stands along (fx,fz). */
  const frame=(x,z,fx,fz,base)=>(s,y,o=0)=>[x+fz*s+fx*o,base+y,z-fx*s+fz*o];
  function panel(F,w,h,y0,colour,back=GALV) {
    const b=sink.buf('bldgTrim');
    box(b,F,-w/2,w/2,y0,y0+h,-.05,0,back,METAL,'f');
    polygon(sink.buf('bldgTrim','all',false),[F(-w/2,y0,.001),F(w/2,y0,.001),F(w/2,y0+h,.001),F(-w/2,y0+h,.001)],colour,null,SHEET);
  }
  const posts=(F,at,top)=>{for (const s of at) box(sink.buf('bldgTrim'),F,s-.045,s+.045,-.4,top,-.14,-.05,GALV,METAL,'d');};
  return {
    /** The upper blade runs along the sign's x axis and names the crossing street, the lower along z. */
    blades(spot,yaw,across,along) {
      const y=ground(...spot),c=Math.cos(yaw),s=Math.sin(yaw);
      for (const [text,h,nx,nz] of [[across,2.9,s,c],[across,2.9,-s,-c],[along,2.7,c,-s],[along,2.7,-c,s]])
        lettering(sink,(u,v,o=0)=>[spot[0]+nz*u+nx*o,y+v,spot[1]-nx*u+nz*o],0,h-.06,.12,bladeText(text).toUpperCase(),WHITE,.86,.0165,.045);
    },
    /** The name of the street ahead, on the plate that hangs from a signal's arm. */
    mast(plan,arm,corner,yaw,site,span=null) {
      const name=plan.arms.filter(a=>a.edge.name && a.edge.name!==arm.edge.name && Math.abs(a.dir[0]*arm.dir[0]+a.dir[1]*arm.dir[1])<.75).map(a=>a.edge.name)[0];
      if (!name) return;
      const text=bladeText(name),slot=mastSlot(text,site);
      if (!slot) return;
      const {center,width}=slot,fx=Math.sin(yaw),fz=Math.cos(yaw),F=frame(corner[0]-fz*center,corner[1]+fx*center,fx,fz,ground(...corner));
      // All hardware fits in the arm's existing vertical clearance.
      const b=sink.buf('bldgTrim','all',false),w=width/2;
      box(b,F,-w,w,5.08,5.59,-.034,.014,GALV,METAL,'f');
      polygon(b,[F(-w,5.08,.014),F(w,5.08,.014),F(w,5.59,.014),F(-w,5.59,.014)],WHITE,null,SHEET);
      polygon(b,[F(-w+.025,5.105,.019),F(w-.025,5.105,.019),F(w-.025,5.565,.019),F(-w+.025,5.565,.019)],GREEN,null,SHEET);
      for (const s of [-w*.62,w*.62]) {
        // Keep the legend level. The two hangers reach the cable independently.
        const t=(center-s)/site.reach,top=span?span.elevation(center-s)-ground(...corner):
          t<.13?5.73+.214*t/.13:5.94+.05*t;
        box(b,F,s-.034,s+.034,5.59,top,-.025,.011,GALV,METAL,'ud');
      }
      lettering(sink,F,0,5.18,.275,text,[.98,1,.98],width-.38,.032,.075);
    },
    /** Keep-right panel on a confirmed raised divider. Use the existing
     * metal buffer, with the arrow pointing right as seen from the lane. */
    keepRight(spot,yaw) {
      if (!put.reserve('sign.route',spot)) return;
      const [x,z]=spot,g=ground(x,z),F=frame(x,z,Math.sin(yaw),Math.cos(yaw),g);
      sink.own(`b:sign-divider-${Math.round(x*4)},${Math.round(z*4)}`,'metal');
      posts(F,[0],1.96);
      panel(F,.61,.78,1.3,WHITE);
      const ink=points=>polygon(sink.buf('bldgTrim','all',false),points.map(([s,y])=>F(s,1.3+y,.008)),BLACK,null,SHEET);
      ink([[-.23,.065],[-.12,.065],[-.12,.37],[-.23,.37]]);
      ink([[-.16,.62],[-.06,.62],[-.06,.72],[-.16,.72]]);
      ink([[-.16,.62],[.045,.415],[.145,.415],[-.06,.62]]);
      ink([[.045,.245],[.145,.245],[.145,.415],[.045,.415]]);
      ink([[-.055,.285],[.095,.075],[.245,.285]]);
      put.pole(...spot,.075,2.08,'post',g);
      sink.own('');
    },
    /** Route markers past junctions, and guide signs where ramps leave. */
    routes(edges) {
      for (const edge of edges) {
        if (edge.link) {
          // The panel belongs to the approach tile, even if the ramp starts
          // across its boundary or immediately climbs onto a structure.
          if (edge.leads?.length && overlaps(edge.box,tile.bounds,135)) guide(edge);
        } else if (!edge.bridge && overlaps(edge.box,tile.bounds,20)) markers(edge);
      }
    },
  };
  function markers(edge) {
    if (isMinor(edge) || edge.link || edge.rank<5 || edge.length<150) return;
    const list=shields(edge.routes).slice(0,edge.freeway?1:2);
    if (!list.length) return;
    for (const side of edge.oneway?[1]:[1,-1]) {
      const d=side>0?edge.trimA+(edge.freeway?90:42):edge.length-edge.trimB-(edge.freeway?90:42),p=pointAt(edge.points,d),rx=-p.dz*side,rz=p.dx*side;
      const size=edge.freeway?.9:.61,step=size*1.16,spot=put.settle('sign.route',p.x+rx*(edge.half+(edge.freeway?2.2:1)),p.z+rz*(edge.half+(edge.freeway?2.2:1)),rx,rz,{max:3.5,road:edge.freeway?1.2:.5});
      if (!spot || !put.clear(spot[0],spot[1],3)) continue;
      const own=put.reserve('sign.route',spot);
      if (!own) continue;
      sink.own(`b:sign-route-${Math.round(spot[0]*4)},${Math.round(spot[1]*4)}`,'metal');
      const F=frame(spot[0],spot[1],-p.dx*side,-p.dz*side,ground(...spot)),low=2.2;
      posts(F,[0],low+step*list.length);
      list.forEach((s,i)=>{
        const y=low+step*(list.length-1-i)+size/2,h=size*.5;
        box(sink.buf('bldgTrim'),F,-h,h,y-h,y+h,-.05,-.012,GALV,METAL,'');
        drawShield(sink,F,0,y,size,s);
      });
      sink.colliders.push({type:'cylinder',kind:'post',x:spot[0]+p.dx*side*.1,z:spot[1]+p.dz*side*.1,r:.07,y0:ground(...spot)-.4,y1:ground(...spot)+low+step*list.length});
      sink.own('');
    }
  }
  function guide(link) {
    const lines=guideLines(link.leads),node=link.a;
    // Only where the ramp leaves another road; its later pieces say nothing more.
    const incoming=node.edges.filter(q=>!q.out && !q.edge.link && !isMinor(q.edge) && q.edge.oneway);
    if (!lines.length || incoming.length!==1) return;
    const from=incoming[0].edge;
    if (from.bridge || from.passage || from.roundabout || !(from.freeway || from.rank>=5)) return;
    const compact=!from.freeway || from.length<60;
    // A frontage road must actually continue past the split. Measure the
    // ramp's side against that continuation, including left exits.
    const end=pointAt(from.points,from.length);
    const through=node.edges.filter(q=>q.out && !q.edge.link && !isMinor(q.edge))
      .map(q=>pointAt(q.edge.points,Math.min(20,q.edge.length)))
      .filter(q=>q.dx*end.dx+q.dz*end.dz>.8);
    if (!from.freeway && through.length!==1) return;
    const ramp=pointAt(link.points,Math.min(20,link.length)),ahead=through.length===1?through[0]:end;
    const cross=ahead.dx*ramp.dz-ahead.dz*ramp.dx;
    if (!from.freeway && Math.abs(cross)<.07) return;
    const side=cross<-.04?-1:1,back=Math.min(from.length-(from.trimA ?? 0)-8,compact?55:110);
    if (back<Math.max(23,(from.trimB ?? 0)+8)) return;
    const p=pointAt(from.points,from.length-back),rx=-p.dz*side,rz=p.dx*side;
    if (compact) lines.splice(2);
    const cap=compact?.245:.34,wide=Math.max(...lines.map(t=>layoutText(t).width))*cap+.7,w=Math.max(2.6,Math.min(compact?4.2:6.4,wide)),h=lines.length*cap*1.75+.95;
    for (const out of compact?[1.25,2.25,3.5]:[2.6,3.6,4.8,6.2]) {
      const x=p.x+rx*(from.half+out+w/2),z=p.z+rz*(from.half+out+w/2),shape={x,z,ux:rx,uz:rz,hu:w/2+.1,hv:.25};
      if (!put.space.known(x,z) || put.space.blocker('sign',shape,{road:1,soft:.25,y1:2.3+h})) continue;
      if (Math.abs(ground(x+rx*w*.3,z+rz*w*.3)-ground(x-rx*w*.3,z-rz*w*.3))>.45) continue;
      put.space.claim('sign',shape,{id:'guide',y1:2.3+h});
      if (!put.own(x,z)) return;
      const g=ground(x,z),F=frame(x,z,-p.dx,-p.dz,g),y0=2.3;
      sink.own(`b:sign-guide-${Math.round(x*4)},${Math.round(z*4)}`,'metal');
      posts(F,[-w*.3,w*.3],y0+h);
      panel(F,w,h,y0,WHITE);
      polygon(sink.buf('bldgTrim','all',false),[F(-w/2+.05,y0+.05,.006),F(w/2-.05,y0+.05,.006),F(w/2-.05,y0+h-.05,.006),F(-w/2+.05,y0+h-.05,.006)],GREEN,null,SHEET);
      lines.forEach((t,i)=>lettering(sink,F,0,y0+h-.28-cap-i*cap*1.75,cap,t,WHITE,w-.4,.014,.08));
      // "EXIT" and the way it goes.
      if (from.freeway) lettering(sink,F,-.35*side,y0+.2,.26,'EXIT',WHITE,2,.014,.08);
      const a=sink.buf('bldgTrim','all',false),ax=w/2-.6;
      const arrow=points=>polygon(a,(side<0?points.reverse():points).map(([u,v])=>F((ax+u)*side,y0+v,.014)),WHITE,null,SHEET);
      arrow([[-.2,.16],[-.1,.1],[.14,.36],[.04,.44]]);
      arrow([[.28,.6],[-.1,.52],[.22,.2]]);
      for (const s of [-w*.3,w*.3]) {const q=F(s,0,-.1);sink.colliders.push({type:'cylinder',kind:'post',x:q[0],z:q[2],r:.08,y0:g-.4,y1:g+y0+h});}
      sink.own('');
      return;
    }
  }
}
