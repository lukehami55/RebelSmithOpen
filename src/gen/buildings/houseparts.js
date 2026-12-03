// Chimneys, roof vents, downspouts and what stands beside a house.
import {polygon,box} from './mesh.js';
import {FADE} from './shell.js';
import {WALL,FINISH,rgb,scale} from './style.js';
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
  const hu=along?t:w,hv=along?w:t,ridge=Math.max(heightAt(m,cu,cv),heightAt(m,(u0+u1)/2,(v0+v1)/2)),top=ridge+.75;
  const low=outside?base:topAt(d.solids,cu,cv)-1;
  stack(sink,place,cu,cv,hu,hv,low,top,colour,code,seed);
  if (!brick) box2(sink,place,cu,cv,hu+.05,hv+.05,top,top+.08,scale(style.trim,.5),[FINISH.metal,0]);
  else {
    box2(sink,place,cu,cv,hu+.06,hv+.06,top,top+.1,[.36,.34,.31],[FINISH.concrete,0]);
    box2(sink,place,cu,cv,.13,.13,top+.1,top+.36,[.3,.13,.08],[FINISH.concrete,0]);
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
  const F=(s,y,o)=>place.at(cu+s,cv-hv*0+o,y);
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

/** Downspouts at the ends of eave walls. */
export function downspouts(sink,{place,faces,d,style,grade,random}) {
  const b=sink.near('bldgTrim',FADE.fine),x=[FINISH.metal,FADE.fine],c=style.metalGutter;
  let n=0;
  for (const face of faces) {
    const s=d.solids[face.solid];
    if (s.over[face.local]<.1) continue;
    for (const q of face.spans) {
      if (!q.ground || Math.abs(q.t0-q.t1)>.05 || q.s1-q.s0<2.2 || n>=6) continue;
      const F=place.face(face.line),end=random()<.5,at=end?q.s1-.22:q.s0+.22,top=q.t0-.2,g=grade(face,at,.2),over=s.over[face.local];
      if (top-g<1.5) continue;
      n++;
      box(b,F,at-.04,at+.04,g+.08,top-.25,.02,.085,c,x,'bud');
      // Offset elbow from gutter back to the wall, and the kick at the bottom.
      const oy=top-.02-over*.42;
      slant(b,F,at,.04,[over+.02,oy+.12],[.02,top-.25-over*.15],c,x);
      slant(b,F,at,.04,[.32,g+.04],[.02,g+.18],c,x);
    }
  }
}
function slant(b,F,s,w,[o0,y0],[o1,y1],c,x) {
  const t=.065;
  polygon(b,[F(s-w,y0-t,o0),F(s+w,y0-t,o0),F(s+w,y0,o0),F(s-w,y0,o0)],c,null,x);
  polygon(b,[F(s-w,y0,o0),F(s+w,y0,o0),F(s+w,y1,o1+.065),F(s-w,y1,o1+.065)],c,null,x);
  polygon(b,[F(s+w,y0-t,o0),F(s-w,y0-t,o0),F(s-w,y1-t,o1),F(s+w,y1-t,o1)],c,null,x);
  polygon(b,[F(s+w,y0-t,o0),F(s+w,y1-t,o1),F(s+w,y1,o1+.065),F(s+w,y0,o0)],c,null,x);
  polygon(b,[F(s-w,y1-t,o1),F(s-w,y0-t,o0),F(s-w,y0,o0),F(s-w,y1,o1+.065)],c,null,x);
}

/** Condenser, meter and hose-bib side: the quiet side or the rear. */
export function yardUnits(sink,{place,faces,d,grade,random,tile,anchors}) {
  const sides=faces.filter(f=>f.side!==d.front && f.spans.some(q=>q.ground && q.s1-q.s0>2.5));
  if (!sides.length) return;
  // Out of sight of the street: the rear, or the back half of a side.
  const [fu,fv]=[[1,0],[0,1],[-1,0],[0,-1]][d.front],mid=d.solids[0].rect,back=(fu*(mid[0]+mid[2])+fv*(mid[1]+mid[3]))/2;
  const depth=f=>{const q=f.spans.find(v=>v.ground && v.s1-v.s0>2.5),s=(q.s0+q.s1)/2;return (f.line.u+f.line.ru*s)*fu+(f.line.v+f.line.rv*s)*fv-back+random()*3;};
  const f=sides.map(f=>[depth(f),f]).sort((a,b)=>a[0]-b[0])[0][1],q=f.spans.find(v=>v.ground && v.s1-v.s0>2.5),l=f.line;
  const yaw=s=>{const [dx,dz]=place.frame.dir(l.nu,l.nv);return Math.atan2(dx,dz);};
  if (tile.region.biome!=='northwest' || random()<.4) {
    const s=q.s0+.9+random()*Math.max(0,q.s1-q.s0-1.8);
    const clash=anchors.some(a=>a.side===f.side && Math.abs((a.u-l.u)*l.ru+(a.v-l.v)*l.rv-s)<a.w/2+1.2);
    if (!clash) {
      const g=grade(f,s,.75),[x,z]=place.frame.world(l.u+l.ru*s+l.nu*.75,l.v+l.rv*s+l.nv*.75);
      sink.instance('bldgCondenser',x,place.floorY+g-.02,z,yaw(),1,1,1,0,[1,1,1]);
      sink.colliders.push({type:'cylinder',x,z,r:.42,y0:place.floorY+g-.2,y1:place.floorY+g+.85,kind:'unit'});
    }
  }
  const s=q.s1-.75,g=grade(f,s,.2),[x,z]=place.frame.world(l.u+l.ru*s+l.nu*.01,l.v+l.rv*s+l.nv*.01);
  if (!anchors.some(a=>a.side===f.side && Math.abs((a.u-l.u)*l.ru+(a.v-l.v)*l.rv-s)<a.w/2+.4)) sink.instance('bldgMeter',x,place.floorY+g+1.35,z,yaw());
}
