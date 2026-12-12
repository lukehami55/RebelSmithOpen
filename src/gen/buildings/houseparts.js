// Chimneys, roof vents, downspouts and what stands beside a house.
import {polygon,box} from './mesh.js';
import {FADE} from './shell.js';
import {WALL,FINISH,rgb,scale} from './style.js';
import {edgeBoards,finishHouseTrim,recordDetail} from './house-edges.js';
import {well,fitDoorNumber} from './house-joinery.js';
import {heightAt,topAt} from './roof.js';

export function chimney(sink,{p,place,d,style,random,base,seed,old}) {
  const g=p.district.group;
  const chance=old?.75:{florida:.04,desert:.14,california:.4,texas:.5,south:.4,northeast:.5,northwest:.45,midwest:.34}[g];
  if (p.kind==='mobilehome' || random()>chance) return;
  const m=d.solids[0],[u0,v0,u1,v1]=m.rect,along=m.axis==='u',w=.5+random()*.22,t=.34+random()*.08;
  const brick=old || style.code===WALL.brick || random()<.4;
  const colour=brick?(style.code===WALL.brick?style.wall:rgb(['#7d4a3b','#8a5443','#6f4034'][Math.floor(random()*3)])):style.wall;
  const code=brick?WALL.brick:style.code;
  const outside=!m.hipped && m.type==='gable' && random()<.5;
  const end=random()<.5?0:1;
  // On the ridge, offset a little down the back slope; or against a gable wall.
  let cu,cv;
  const back=d.front;
  if (outside) {
    if (along) {cu=end?u1+t*.8:u0-t*.8;cv=(v0+v1)/2+(v1-v0)*.12*(back===1?-1:1);}
    else {cv=end?v1+t*.8:v0-t*.8;cu=(u0+u1)/2+(u1-u0)*.12*(back===0?-1:1);}
    // Never up the face of the house: the street end keeps its door, garage and windows.
    const side=along?(end?0:2):end?1:3;
    if (side===d.front) return;
    const inner=d.solids.some((s,i)=>i && s.walls && cu>s.rect[0]-t && cu<s.rect[2]+t && cv>s.rect[1]-t && cv<s.rect[3]+t);
    if (inner) return;
  } else {
    const k=.3+random()*.4;
    cu=along?u0+(u1-u0)*k:(u0+u1)/2+.7;cv=along?(v0+v1)/2+.7:v0+(v1-v0)*k;
  }
  const hu=along?t:w,hv=along?w:t;
  // Clear of every roof round it, not only the main one: a dormer or wing over the stack would swallow it.
  let ridge=Math.max(heightAt(m,cu,cv),heightAt(m,(u0+u1)/2,(v0+v1)/2));
  for (const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1],[0,0]]) for (const r of [0,.9]) ridge=Math.max(ridge,topAt(d.solids,cu+a*(hu+r),cv+b*(hv+r)));
  const top=ridge+.75;
  const low=outside?base:topAt(d.solids,cu,cv)-1;
  stack(sink,place,cu,cv,hu,hv,low,top,colour,code,seed);
  if (outside && brick && !m.rot) {
    // Corbel from a wider exterior breast into the shaft below the eaves.
    const shoulder=Math.min(top-.85,m.eave-.2),b=sink.near('bldgTrim',FADE.fine);
    const F=(s,y,o)=>place.at(cu+s,cv+o,y);
    const stretch=along?[.035,.16]:[.16,.035];
    const G=(s,y,o)=>{
      const blend=Math.min(1,Math.max(0,(shoulder+.32-y)/.32));
      return F(s*(hu+stretch[0]*blend),y,o*(hv+stretch[1]*blend));
    };
    box(b,G,-1,1,low,shoulder,-1,1,colour,[FINISH.concrete,FADE.fine],'ud');
    box(b,G,-1,1,shoulder,shoulder+.32,-1,1,colour,[FINISH.concrete,FADE.fine],'ud');
  }
  if (!brick) box2(sink,place,cu,cv,hu+.05,hv+.05,top,top+.08,scale(style.trim,.5),[FINISH.metal,0]);
  else {
    box2(sink,place,cu,cv,hu+.06,hv+.06,top,top+.1,[.36,.34,.31],[FINISH.concrete,0]);
    box2(sink,place,cu,cv,.13,.13,top+.1,top+.36,[.3,.13,.08],[FINISH.concrete,FADE.eave],sink.near('bldgTrim',FADE.eave));
  }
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

export function roofVents(sink,{place,d,random}) {
  const m=d.solids[0],[u0,v0,u1,v1]=m.rect,along=m.axis==='u',rear=d.front;
  const yaw=-place.frame.angle;
  const n=1+Math.floor(random()*2);
  // Plumbing stacks and box vents sit on the slope away from the street.
  const sign=along?(rear===1?-1:rear===3?1:random()<.5?1:-1):(rear===0?-1:rear===2?1:random()<.5?1:-1);
  for (let i=0;i<n+2;i++) {
    const k=.18+random()*.64,off=i<n?.45+random()*.3:.16,half=(along?v1-v0:u1-u0)/2;
    const u=along?u0+(u1-u0)*k:(u0+u1)/2+sign*half*off,v=along?(v0+v1)/2+sign*half*off:v0+(v1-v0)*k;
    const y=heightAt(m,u,v);
    if (topAt(d.solids,u,v)>y+.02) continue;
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

function furnishYard(sink,{place,faces,d,grade,random,tile,anchors,windows=[]}) {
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
    const s=q.s0+.9+random()*Math.max(0,q.s1-q.s0-1.8);
    const clash=anchors.some(a=>a.side===f.side && Math.abs((a.u-l.u)*l.ru+(a.v-l.v)*l.rv-s)<a.w/2+1.2) ||
      windows.some(w=>w.face===f && Math.abs(w.s-s)<w.w/2+.48 && w.y<grade(f,s,.75)+.85);
    const clear=[-.42,0,.42].every(t=>{
      const [x,,z]=wall(s+t,0,.75);
      return !/^(driveway|sidewalk|building|road|water|pool|path|parking)$/.test(tile.surfaceAt?.(x,z));
    });
    if (!clash && clear) {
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
    const sites=[.88,span-.88,span*.5,span*.33,span*.67];
    if (random()<.5) sites.reverse();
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
    const b=sink.near('bldgTrim',FADE.fine),tap=s-.33,y=grade(f,tap,.18)+.54;
    const brass=[.29,.195,.079],metal=[FINISH.bare,FADE.fine];
    box(b,F,tap-.027,tap+.027,y-.022,y+.023,.012,.135,brass,metal,'b');
    box(b,F,tap-.026,tap+.026,y-.065,y-.019,.088,.137,brass,metal,'u');
    box(b,F,tap-.046,tap+.046,y+.024,y+.048,.065,.09,[.20,.055,.035],metal,'d');
    return;
  }
}
