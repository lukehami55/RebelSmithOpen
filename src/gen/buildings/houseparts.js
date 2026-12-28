// Chimneys, roof vents, downspouts and what stands beside a house.
import {polygon,box} from './mesh.js';
import {FADE} from './shell.js';
import {WALL,FINISH,rgb,scale} from './style.js';
import {edgeBoards,finishHouseTrim,recordDetail} from './house-edges.js';
import {well,fitDoorNumber} from './house-joinery.js';
import {heightAt,topAt} from './roof.js';
import {rng} from '../../core/rng.js';
import {inside} from './poly.js';
import {serviceWall} from './walkpast.js';

/**
 * Where the chimney stands, by the type of house (types.js) or by the habits of the region: through the ridge, against an end wall, or on the
 * front. -> {u,v,hu,hv,side (the wall it leans on, or null), w,t, look, anchor (keeps windows clear)}, or null
 */
export function planChimney(p,d,faces,clear,taken=[]) {
  if (p.kind==='mobilehome') return null;
  const random=rng((p.f.seed^0x4c1e)>>>0),g=p.district.group,old=p.era==='old',look=p.look?.win?p.look.chimney:null;
  let at=look?.at ?? 'none',w=look?.w ?? .3+random()*.2;
  if (!look) at=random()<(old?.75:{florida:.04,desert:.14,california:.4,texas:.5,south:.4,northeast:.5,northwest:.45,midwest:.34}[g])?(random()<.5?'end':'ridge'):'none';
  else if (random()>({florida:.2,desert:.5,california:.8,texas:.8}[g] ?? 1)) at='none';
  if (at==='none') return null;
  const m=d.solids[0],t=.36;
  if (at!=='ridge') {
    const sides=at==='front'?[d.front]:random()<.5?[(d.front+1)%4,(d.front+3)%4]:[(d.front+3)%4,(d.front+1)%4];
    for (const side of sides) {
      const list=faces.filter(f=>f.side===side && !d.solids[f.solid].dormer && !d.solids[f.solid].rot && d.solids[f.solid].eave>2.3).flatMap(f=>f.spans.filter(q=>q.ground).map(q=>({f,q,len:q.s1-q.s0}))).filter(q=>q.len>w*2+1.4 && (at!=='front' || Math.abs(q.q.t0-q.q.t1)<.05)).sort((a,b)=>b.len-a.len).slice(0,3);
      for (const {f,q,len} of list) {
        const l=f.line,mid=(q.s0+q.s1)/2,door=d.door && (d.door.u-l.u)*l.ru+(d.door.v-l.v)*l.rv,off=k=>door==null?k:Math.abs(q.s0+len*k-door);
        // On the front it stands beside the door, and leaves the rest of the wall to the windows.
        const tries=at==='front'?[.2,.3,.4,.5,.6,.7,.8].sort((a,b)=>off(a)-off(b)):[.5+(random()<.5?-.1:.1),.35,.65];
        for (const k of tries) {
          const s=at==='front'?q.s0+len*k:mid+len*(k-.5),u=l.u+l.ru*s,v=l.v+l.rv*s;
          if (s-w<q.s0+.3 || s+w>q.s1-.3 || taken.some(a=>a.side===side && Math.abs((a.u-l.u)*l.nu+(a.v-l.v)*l.nv)<.12 && Math.abs((a.u-u)*l.ru+(a.v-v)*l.rv)<a.w/2+w+(at==='front'?1:.45)) || clear(f,s)<1.7) continue;
          const o=t*.8;
          return {u:u+l.nu*o,v:v+l.nv*o,hu:l.ru?w:t,hv:l.ru?t:w,side,line:l,s,w,t,clad:look?.clad,anchor:{side,u,v,w:w*2+(look?.clad || at==='front'?.3:.9),top:99}};
        }
      }
    }
    if (at==='front' || look?.clad) return null;
  }
  const [u0,v0,u1,v1]=m.span,along=m.axis==='u',k=.36+random()*.28,back=[-1,-1,1,1][d.front];
  const u=along?u0+(u1-u0)*k:(u0+u1)/2+(d.front%2?.55:.55*back),v=along?(v0+v1)/2+(d.front%2?.55*back:.55):v0+(v1-v0)*k,c=Math.min(.46,w);
  return {u,v,hu:along?c:.32,hv:along?.32:c,side:null,w:c,t:.32};
}
export function chimney(sink,{flue,place,d,style,base,seed,year=1975}) {
  const {u:cu,v:cv,hu,hv,side}=flue,m=d.solids[0],[u0,v0,u1,v1]=m.span,brick=flue.clad!=='wall' && style.code!==WALL.stucco,own=style.code===WALL.brick || style.code===WALL.stone;
  // Old stacks that let the rain in were coated over, and are still so.
  const parged=brick && side===null && year<1945 && seed%7<2;
  const colour=parged?rgb(['#b9b3a6','#d8d4c9'][seed%2]):brick?(own?style.wall:style.wainscot?.code===WALL.brick || style.wainscot?.code===WALL.stone?style.wainscot.colour:rgb(['#7d4a3b','#8a5443','#6f4034','#86594a'][seed%4])):style.wall;
  const code=parged?WALL.stucco:brick?(own?style.code:style.wainscot?.code===WALL.stone?WALL.stone:WALL.brick):style.code;
  // Clear of every roof round it, not only the main one: a dormer or wing over the stack would swallow it.
  // Against a wall it clears the roof within three metres of it, as the fire code asks.
  let ridge=side!==null?-Infinity:Math.max(heightAt(m,Math.max(u0,Math.min(u1,cu)),Math.max(v0,Math.min(v1,cv))),heightAt(m,(u0+u1)/2,(v0+v1)/2));
  for (const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1],[0,0]]) for (const r of side===null?[0,.9]:[0,.9,1.8,2.6]) ridge=Math.max(ridge,topAt(d.solids,cu+a*(hu+r),cv+b*(hv+r)));
  const top=ridge+(brick?.8:.5),low=side===null?topAt(d.solids,cu,cv)-1:base;
  if (side!==null && brick) {
    // A wide breast by the hearth, drawn in over the sloping shoulders of the smoke chamber.
    const F=place.face(flue.line),wall=sink.buf('bldgWall'),shoulder=Math.min(top-1.6,Math.max(1.9,m.eave*.55)),W=flue.w*1.5,w=flue.w*.82,rise=(W-w)*1.15,o=flue.t*1.8,s=flue.s;
    const quad=(pts,uv)=>polygon(wall,pts,colour,(_,i)=>uv[i],(_,i)=>[Math.max(0,top-uv[i][1]),code*256+seed]),line=[[-W,low],[-W,shoulder],[-w,shoulder+rise],[-w,top]];
    for (let i=1;i<4;i++) {
      const [a,y0]=line[i-1],[b,y1]=line[i];
      if (i!==2 || W>w) quad([F(s+a,y0,o),F(s-a,y0,o),F(s-b,y1,o),F(s+b,y1,o)],[[a,y0],[-a,y0],[-b,y1],[b,y1]]);
      quad([F(s+a,y0,-.1),F(s+a,y0,o),F(s+b,y1,o),F(s+b,y1,-.1)],[[0,y0],[o,y0],[o,y1],[0,y1]]);
      quad([F(s-a,y0,o),F(s-a,y0,-.1),F(s-b,y1,-.1),F(s-b,y1,o)],[[0,y0],[o,y0],[o,y1],[0,y1]]);
    }
    quad([F(s+w,m.eave-.4,-.1),F(s-w,m.eave-.4,-.1),F(s-w,top,-.1),F(s+w,top,-.1)],[[0,m.eave],[w*2,m.eave],[w*2,top],[0,top]]);
  } else stack(sink,place,cu,cv,hu,hv,low,top,colour,code,seed);
  const k=side!==null && brick?.82:1,cu2=side===null || !brick?cu:cu+flue.line.nu*(flue.t*.9-.05-flue.t*.8),cv2=side===null || !brick?cv:cv+flue.line.nv*(flue.t*.9-.05-flue.t*.8),au=side===null || !brick?hu:flue.line.ru?flue.w*k:(flue.t*1.8+.1)/2,av=side===null || !brick?hv:flue.line.ru?(flue.t*1.8+.1)/2:flue.w*k;
  if (!brick) box2(sink,place,cu,cv,hu+.05,hv+.05,top,top+.08,scale(style.trim,.5),[FINISH.metal,0]);
  else {
    const t=sink.near('bldgTrim',FADE.eave),E=[FINISH.concrete,FADE.eave],steel=[FINISH.metal,FADE.eave],long=au>av,room=Math.max(au,av)-.17;
    box2(sink,place,cu2,cv2,au+.06,av+.06,top,top+.1,[.36,.34,.31],[FINISH.concrete,0]);
    // Two courses stepping out below the cap.
    if (!parged && code===WALL.brick) for (const [k,y] of [[.03,.29],[.055,.15]]) box2(sink,place,cu2,cv2,au+k,av+k,top-y,top-y+.14,scale(colour,.95),[FINISH.brick,FADE.eave],t);
    // One clay flue for each fire: the old houses had a stove to a floor. Newer ones wear a steel hood against rain and squirrels.
    const n=year<1935 && room>.16?2+(seed>>3)%2:room>.3 && seed%5<2?2:1,hood=year>1935 && seed%9<5;
    for (let i=0;i<n;i++) {
      const s=n===1?0:room*(i/(n-1)*2-1)*(n===3?1:.75),u=cu2+(long?s:0),v=cv2+(long?0:s),r=n===3?.095:.125,h=year<1935?.34+.09*((seed>>i)&3):.24;
      box2(sink,place,u,v,r,r,top+.1,top+.1+h,[.3,.13,.08],E,t);
      if (hood) {box2(sink,place,u,v,r+.015,r+.015,top+.1+h,top+.24+h,[.05,.05,.05],steel,t);box2(sink,place,u,v,r+.09,r+.09,top+.24+h,top+.28+h,[.34,.35,.35],steel,t);}
    }
  }
}
/** A house without a chimney still has its furnace: a steel pipe with a cap, near the ridge on the side away from the street. */
export function furnaceVent(sink,{place,d,seed,roof=[]}) {
  const m=d.solids[0],[u0,v0,u1,v1]=m.span,along=m.axis==='u',k=.3+.4*((seed*13&255)/255),away=d.front===1 || d.front===2?-1:1,b=sink.near('bldgTrim',FADE.trim),x=[FINISH.metal,FADE.trim];
  const u=along?u0+(u1-u0)*k:(u0+u1)/2+away*.7,v=along?(v0+v1)/2+away*.7:v0+(v1-v0)*k,y=topAt(d.solids,u,v);
  if (!Number.isFinite(y)) return;
  roof.push([u,v,.13,.13]);
  box2(sink,place,u,v,.075,.075,y-.15,y+.62,[.42,.43,.43],x,b);box2(sink,place,u,v,.13,.13,y+.62,y+.72,[.36,.37,.37],x,b);
}
export function stack(sink,place,cu,cv,hu,hv,y0,y1,colour,code,seed) {
  const b=sink.buf('bldgWall');
  const sides=[[[cu+hu,cv+hv],[cu+hu,cv-hv]],[[cu-hu,cv+hv],[cu+hu,cv+hv]],[[cu-hu,cv-hv],[cu-hu,cv+hv]],[[cu+hu,cv-hv],[cu-hu,cv-hv]]];
  for (const [l,r] of sides) {
    const w=Math.hypot(l[0]-r[0],l[1]-r[1]);
    polygon(b,[place.at(l[0],l[1],y0),place.at(r[0],r[1],y0),place.at(r[0],r[1],y1),place.at(l[0],l[1],y1)],colour,
      (_,i)=>[i===0 || i===3?0:w,i<2?y0:y1],(_,i)=>[i<2?y1-y0:0,code*256+seed]);
  }
}
export function box2(sink,place,cu,cv,hu,hv,y0,y1,colour,extra,buf=sink.buf('bldgTrim')) {
  const F=(s,y,o)=>place.at(cu+s,cv+o,y);
  // s=+u, o=+v: right-handed as seen from +v.
  box(buf,F,-hu,hu,y0,y1,-hv,hv,colour,extra,'d');
}

/** roof: what stands on the roof already, [u,v,half along u,half along v]; each vent takes its place too, a step along the slope from where it was wanted if need be. */
export function roofVents(sink,{place,d,random,roof=[]}) {
  const m=d.solids[0],[u0,v0,u1,v1]=m.span,along=m.axis==='u',rear=d.front;
  const yaw=-place.frame.angle;
  const n=1+Math.floor(random()*2);
  // Plumbing stacks and box vents sit on the slope away from the street.
  const sign=along?(rear===1?-1:rear===3?1:random()<.5?1:-1):(rear===0?-1:rear===2?1:random()<.5?1:-1);
  for (let i=0;i<n+2;i++) {
    const k=.18+random()*.64,off=i<n?.45+random()*.3:.16,half=(along?v1-v0:u1-u0)/2;
    const r=i<n?.12:.26,length=along?u1-u0:v1-v0,spot=t=>along?[u0+t,(v0+v1)/2+sign*half*off]:[(u0+u1)/2+sign*half*off,v0+t];
    // On the open slope: under no dormer or wing, and in nothing that stands there.
    const open=t=>{const [u,v]=spot(t);return t>.4 && t<length-.4 && !roof.some(q=>Math.abs(q[0]-u)<q[2]+r+.12 && Math.abs(q[1]-v)<q[3]+r+.12) && [[0,0],[r,r],[-r,r],[r,-r],[-r,-r]].every(([a,b])=>topAt(d.solids,u+a,v+b)<=heightAt(m,u+a,v+b)+.02);};
    const t=[0,.7,-.7,1.4,-1.4].map(s=>length*k+s).find(open);
    if (t===undefined) continue;
    const [u,v]=spot(t),y=heightAt(m,u,v);
    roof.push([u,v,r,r]);
    const [x,wy,z]=place.at(u,v,y);
    if (i<n) sink.instance('bldgPipe',x,wy,z,0,1,.8+random()*.5,1);
    else sink.instance('bldgBoxVent',x,wy-.02,z,yaw,1,1,1,0,[.05,.05,.05]);
  }
}

// The shell may suppress gutters or clip an eave against a higher wing. Test the
// actual downward-facing metal at the outlet inside this house's existing part range.
function gutterBottom(b) {
  const part=b.parts.at(-1),tri=[];
  if (!part || part.id!==b.sink.owner) return tri;
  for (let k=part.start;k<part.start+part.count;k+=3) {
    const a=b.i[k],i=a*3;
    if (b.x[a*2]!==FINISH.metal || Math.abs(b.n[i+1])<32500) continue;
    const j=b.i[k+1]*3,l=b.i[k+2]*3;
    tri.push([b.p[i],b.p[i+2],b.p[j],b.p[j+2],b.p[l],b.p[l+2],b.p[i+1]]);
  }
  return tri;
}
function outletHeight(tri,x,y,z) {
  for (const [ax,az,bx,bz,cx,cz,h] of tri) {
    if (Math.abs(h-y)>.11) continue;
    const ab=(bx-ax)*(z-az)-(bz-az)*(x-ax),bc=(cx-bx)*(z-bz)-(cz-bz)*(x-bx),ca=(ax-cx)*(z-cz)-(az-cz)*(x-cx);
    if (Math.min(ab,bc,ca)>=-.0001 || Math.max(ab,bc,ca)<=.0001) return h;
  }
  return null;
}
/** Downspouts at the ends of eave walls. */
export function downspouts(sink,{place,faces,d,style,grade,random,anchors=[],windows=[]}) {
  edgeBoards(sink,place,faces,d,style);
  const b=sink.near('bldgTrim',FADE.fine),x=[FINISH.metal,FADE.fine],c=style.metalGutter;
  const bottoms=gutterBottom(b);
  let n=0;
  for (const face of faces) {
    const s=d.solids[face.solid];
    if (s.over[face.local]<.1) continue;
    for (const q of face.spans) {
      if (!q.ground || Math.abs(q.t0-q.t1)>.05 || q.s1-q.s0<2.2 || n>=6) continue;
      const F=place.face(face.line),end=random()<.5,over=s.over[face.local];
      const left=q.s0+.22,right=q.s1-.22;
      const at=(end?[right,left]:[left,right]).find(t=>
        !windows.some(w=>w.face===face && Math.abs(w.s-t)<w.w/2+.15) &&
        !anchors.some(a=>a.side===face.side && Math.abs((a.u-face.line.u)*face.line.ru+(a.v-face.line.v)*face.line.rv-t)<a.w/2+.13));
      if (at==null) continue;
      const l=face.line,u=l.u+l.ru*at+l.nu*(over+.055),v=l.v+l.rv*at+l.nv*(over+.055);
      const estimate=heightAt(s,u,v)-.135,g=grade(face,at,.36);
      // Preserve the model's random stream, including the nominal six-spout limit.
      if (q.t0-.2-grade(face,at,.2)<1.5) continue;
      n++;
      const [wx,wy,wz]=F(at,estimate,over+.045),contact=outletHeight(bottoms,wx,wy,wz);
      if (contact===null) continue;
      const top=contact-place.floorY,index=b.indices,vertex=b.count;
      // The hanger bridges the fascia face and locks over the rolled lip.
      const tab=(s,o,h)=>F(at+s,top+h,over+o);
      polygon(b,[tab(-.016,.116,.118),tab(.016,.116,.118),tab(.016,.008,.119),tab(-.016,.008,.119)],c,null,x);
      polygon(b,[tab(-.016,.121,.090),tab(.016,.121,.090),tab(.016,.116,.118),tab(-.016,.116,.118)],c,null,x);
      // A continuous folded rectangular tube; horizontal cross sections meet at each bend.
      const stations=[[over+.045,top+.004],[over+.045,top-.12],[.031,top-.19-over*.56],
        [.031,g+.25],[.34,g+.09]];
      let prev=null;
      for (const [o,y] of stations) {
        const ring=[F(at-.04,y,o+.031),F(at+.04,y,o+.031),F(at+.04,y,o-.031),F(at-.04,y,o-.031)];
        if (prev) for (let i=0;i<4;i++) {
          if (i===2 && o===.031 && y===g+.25) continue; // against the siding
          polygon(b,[ring[i],ring[(i+1)%4],prev[(i+1)%4],prev[i]],c,null,x);
        }
        prev=ring;
      }
      const base=grade(face,at,.51);
      box(b,F,at-.13,at+.13,Math.min(g,base)-.13,base+.027,.19,.76,[.32,.31,.285],[FINISH.concrete,FADE.fine],'d');
      if (n>2 && face.side!==d.front) recordDetail(sink,b,index,vertex,F,at,g);
    }
  }
}

/** Condenser, meter and hose-bib side: the quiet side or the rear. */
export function yardUnits(sink,options) {
  furnishYard(sink,options);
  finishHouseTrim(sink);
}

function furnishYard(sink,{p=null,place,faces,d,grade,random,tile,anchors,windows=[]}) {
  fitDoorNumber(sink);
  for (const a of anchors) {
    if (a.top!==-.3 || a.w>1.1) continue;
    const f=faces.find(f=>f.side===a.side && Math.abs((a.u-f.line.u)*f.line.nu+(a.v-f.line.v)*f.line.nv)<.02 &&
      f.spans.some(q=>{const t=(a.u-f.line.u)*f.line.ru+(a.v-f.line.v)*f.line.rv;return q.ground && t>q.s0 && t<q.s1;}));
    if (!f) continue;
    const s=(a.u-f.line.u)*f.line.ru+(a.v-f.line.v)*f.line.rv;
    const g=grade(f,s,.5);
    if (g< -2.1 || g> -1.25) continue;
    well(sink,place.face(f.line),s,a.w,(t,o)=>grade(f,t,o));
  }
  const sides=faces.filter(f=>f.side!==d.front && f.spans.some(q=>q.ground && q.s1-q.s0>2.5));
  if (!sides.length) return;
  // Out of sight of the street: the rear, or the back half of a side.
  const [fu,fv]=[[1,0],[0,1],[-1,0],[0,-1]][d.front],mid=d.solids[0].rect,back=(fu*(mid[0]+mid[2])+fv*(mid[1]+mid[3]))/2;
  const depth=f=>{const q=f.spans.find(v=>v.ground && v.s1-v.s0>2.5),s=(q.s0+q.s1)/2;return (f.line.u+f.line.ru*s)*fu+(f.line.v+f.line.rv*s)*fv-back+random()*3;};
  const f=sides.map(f=>[depth(f),f]).sort((a,b)=>a[0]-b[0])[0][1],q=f.spans.find(v=>v.ground && v.s1-v.s0>2.5),l=f.line;
  const wall=place.face(l);
  let condenser=null;
  if (tile.region.biome!=='northwest' || random()<.4) {
    const built=sink.colliders.slice(-80).filter(c=>c.ring && /^(deck|stairs|porch|post)$/.test(c.kind)),wanted=q.s0+.9+random()*Math.max(0,q.s1-q.s0-1.8);
    const taken=s=>anchors.some(a=>a.side===f.side && Math.abs((a.u-l.u)*l.ru+(a.v-l.v)*l.rv-s)<a.w/2+1.2) ||
      windows.some(w=>w.face===f && Math.abs(w.s-s)<w.w/2+.48 && w.y<grade(f,s,.75)+.85) ||
      // Not in the way out of a door, on a deck or on steps.
      sink.claims?.way(wall,s-.5,s+.5,1.25,grade(f,s,.75)+.9) || built.some(c=>[[-.45,.3],[.45,.3],[0,.75],[-.45,1.2],[.45,1.2]].some(([a,o])=>{const [x,,z]=wall(s+a,0,o);return inside(x,z,c.ring);}));
    const clear=s=>[-.42,0,.42].every(t=>{
      const [x,,z]=wall(s+t,0,.75);
      return !/^(driveway|sidewalk|building|road|water|pool|path|parking)$/.test(tile.surfaceAt?.(x,z));
    });
    const s=[wanted,q.s0+.9,q.s1-.9,(q.s0+q.s1)/2].find(s=>!taken(s) && clear(s));
    if (s!==undefined) {
      const g=grade(f,s,.75),[x,z]=place.frame.world(l.u+l.ru*s+l.nu*.75,l.v+l.rv*s+l.nv*.75);
      const [dx,dz]=place.frame.dir(l.nu,l.nv);
      condenser={x,z};
      sink.instance('bldgCondenser',x,place.floorY+g-.02,z,Math.atan2(dx,dz),1,1,1,0,[1,1,1]);
      sink.colliders.push({type:'cylinder',x,z,r:.42,y0:place.floorY+g-.2,y1:place.floorY+g+.85,kind:'unit'});
    }
  }
  // Use the blank side of a garage wing first. A service riser must
  // miss every sash above it as well as doors and the hose connection.
  const side=(d.front+2)%4;
  const rank=f=>Number(f.side===side)*2+Number(f.solid!==d.garage?.solid);
  for (const f of sides.sort((a,b)=>rank(a)-rank(b))) for (const q of f.spans) {
    if (!q.ground || q.s1-q.s0<2.5) continue;
    const l=f.line,F=place.face(l),span=q.s1-q.s0;
    const sites=[.88,span-.88,span*.5,span*.33,span*.67],streetward=l.ru*fu+l.rv*fv;
    // The reader and the wire come from the street: that end of the side wall first.
    if (random()<.5) sites.reverse();
    if (p && Math.abs(streetward)>.5) sites.sort((a,b)=>(b-a)*streetward);
    const s=sites.map(k=>q.s0+k).find(t=>{
      if (windows.some(w=>w.face===f && Math.abs(w.s-t)<w.w/2+.48)) return false;
      if (anchors.some(a=>a.side===f.side && Math.abs((a.u-l.u)*l.ru+(a.v-l.v)*l.rv-t)<a.w/2+.55)) return false;
      const [x,,z]=F(t,0,.38),g=grade(f,t,.2);
      if (Math.min(q.t0,q.t1)<g+2.47 || /^(water|building|pool|road)$/.test(tile.surfaceAt?.(x,z))) return false;
      return !condenser || Math.hypot(condenser.x-x,condenser.z-z)>=.84;
    });
    if (s==null) continue;
    const g=grade(f,s,.2),[x,,z]=F(s,0,.01),[dx,dz]=place.frame.dir(l.nu,l.nv);
    sink.instance('bldgMeter',x,place.floorY+g+1.35,z,Math.atan2(dx,dz));
    if (p) serviceWall(sink,{p,F,s,g,top:q.t0+(q.t1-q.t0)*(s-q.s0)/Math.max(.01,span),yaw:Math.atan2(dx,dz),grade:t=>grade(f,t,.2),
      free:(t,half,y0,y1)=>t-half>q.s0+.1 && t+half<q.s1-.1 && !windows.some(w=>w.face===f && Math.abs(w.s-t)<w.w/2+half+.1 && w.y<y1+.1 && w.y+w.h>y0-.1) &&
        !anchors.some(a=>a.side===f.side && Math.abs((a.u-l.u)*l.nu+(a.v-l.v)*l.nv)<.12 && Math.abs((a.u-l.u)*l.ru+(a.v-l.v)*l.rv-t)<a.w/2+half+.1)});
    const b=sink.near('bldgTrim',FADE.fine),tap=s-.33,y=grade(f,tap,.18)+.54;
    const brass=[.29,.195,.079],metal=[FINISH.bare,FADE.fine];
    box(b,F,tap-.027,tap+.027,y-.022,y+.023,.012,.135,brass,metal,'b');
    box(b,F,tap-.026,tap+.026,y-.065,y-.019,.088,.137,brass,metal,'u');
    box(b,F,tap-.046,tap+.046,y+.024,y+.048,.065,.09,[.20,.055,.035],metal,'d');
    return;
  }
}
