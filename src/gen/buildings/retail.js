// Strip centres, big boxes, pads, main-street blocks.
import {ringEdges,wallQuad,facadeQuad,courtyards,flatRoof,copingEdge,rooftopUnits,roofBox} from './flat.js';
import {pane,OPEN} from './openings.js';
import {box,polygon} from './mesh.js';
import {gradeAlong} from './site.js';
import {signName,lettering} from './signs.js';
import {FADE} from './shell.js';
import {WALL,FINISH,rgb,scale,mix,brickColour,accentColour,luminance} from './style.js';
import {area as ringArea} from './poly.js';
import {emitPitch,measuredPitch,raisedDecks,wallTop} from './massroof.js';

export function buildRetail(sink,p,tile) {
  const {random,reg,seed,kind}=p,ring=reg.ring,g=gradeAlong(tile,ring),edges=ringEdges(ring,p);
  const floor=groundAtFront(tile,edges,g)+.06,pitch=kind==='mainstreet'?null:measuredPitch(p,floor),top=pitch?floor+pitch.eave:wallTop(p,floor,3.6),parapet=kind==='bigbox'?1:.75,roofY=top-parapet;
  const base=g.lo-.6,{pal,roof}=p.finish,holes=p.b.holes ?? [];
  if (pitch) emitPitch(sink,p,floor,pitch,{style:p.style,code:pal.code,colour:pal.wall,seed});
  else {
    flatRoof(sink,{ring,holes,y:roofY,parapet,code:roof.code,colour:roof.colour,coping:pal.coping,seed,frame:reg.frame,inner:scale(pal.wall,.8)});
    courtyards(sink,holes,{y0:base,top:roofY,code:pal.code,colour:pal.wall,seed});
    const avoid=raisedDecks(sink,p,{y0:roofY,code:pal.code,colour:pal.wall,roof});
    rooftopUnits(sink,p,ring,roofY,random,{per:kind==='bigbox'?420:150,max:kind==='bigbox'?26:14,avoid});
  }
  for (const e of edges) {
    const grade=s=>{const [x,z]=e.at(s,.4);return tile.height(x,z);};
    const front=e.role==='front' && e.len>4.2,visibleSide=e.role==='side' && e.len>4 && (kind==='pad' || kind==='retail') && (p.lots?.[e.side] ?? 0)>.1;
    if (!pitch && (!(front || visibleSide) || kind==='mainstreet' || kind==='bigbox')) copingEdge(sink,e,top,pal.coping);
    plinth(sink,e,tile,base,floor,kind==='bigbox'?WALL.block:pal.base?.code ?? pal.code,pal.base?.colour ?? pal.wall,seed,top);
    if (kind==='mainstreet' && (e.role==='front')) mainStreetFront(sink,p,e,{floor,top,roofY,pal,random,seed});
    else if (kind==='bigbox') bigBoxWall(sink,p,e,{floor,top,pal,random,seed,grade,main:mainFront(edges)===e});
    else if (front || visibleSide) shopWall(sink,p,e,{floor,top,roofY,pal,random,seed,kind,primary:front,pitch});
    else backWall(sink,p,e,{floor,top,pal,random,seed,grade,kind});
  }
  sink.colliders.push({type:'prism',ring:ring.map(q=>q.slice()),y0:g.lo-1,y1:top,kind:'building'});
  return {floor,top};
}
/** Concrete to just above grade, then the wall's own finish up to the floor. */
export function plinth(sink,e,tile,base,floor,code,colour,seed,top) {
  let hi=-Infinity;
  for (let i=0;i<=4;i++) {const [x,z]=e.at(e.len*i/4,.3);hi=Math.max(hi,tile.height(x,z));}
  const y=Math.max(base+.05,Math.min(floor,hi+.22));
  wallQuad(sink,e,0,e.len,base,y,WALL.concrete,rgb('#8f8b84'),seed,{top,floor});
  if (floor>y) wallQuad(sink,e,0,e.len,y,floor,code,colour,seed,{top,floor});
}
export const mainFront=edges=>edges.filter(e=>e.role==='front').sort((a,b)=>b.len-a.len)[0];
export function groundAtFront(tile,edges,g) {
  const f=mainFront(edges);
  if (!f) return g.mean;
  let m=-Infinity;
  for (let i=0;i<5;i++) {const [x,z]=f.at(f.len*(i+.5)/5,.8);m=Math.max(m,tile.height(x,z));}
  return Math.max(Math.min(m,g.hi),g.hi-1.1);
}

// Tenant bays: piers, glazing, sign band, canopy.
function shopWall(sink,p,e,{floor,top,pal,random,seed,kind,primary,pitch}) {
  const H=top-floor,single=kind==='pad' || e.len<9,unit=single?e.len:kind==='strip'?7+random()*3.5:9+random()*5;
  const n=Math.max(1,Math.round(e.len/unit)),w=e.len/n,head=floor+Math.min(H-1.5,H>5.4?3.1:2.75);
  const b=sink.near('bldgTrim',FADE.trim),x=[FINISH.metal,FADE.trim];
  const mid=Math.floor(n/2);
  const names=new Set();
  for (let i=0;i<n;i++) {
    const s0=w*i,s1=w*(i+1),pier=single?.9:.55,raised=!pitch && primary && n>2 && (i===mid || i%4===1) && kind==='strip';
    const colour=raised?pal.upper:i%3===1 && kind==='strip'?mix(pal.wall,pal.upper,.5):pal.wall;
    const up=raised?top+.9:top;
    // Piers and lintel zone.
    const bandTo=pal.base?floor+.95:floor;
    if (pal.base) wallQuad(sink,e,s0,s1,floor,bandTo,pal.base.code,pal.base.colour,seed,{top:up,floor});
    wallQuad(sink,e,s0,s1,bandTo,up,pal.code,colour,seed,{top:up,floor});
    if (!raised && !pitch) copingEdge(sink,{F:(s,y,o)=>e.F(s0+s,y,o),len:w},top,pal.coping);
    if (raised) {
      // Returns and back of the raised panel.
      const B=sink.buf('bldgWall'),ex=[.5,pal.code*256+seed];
      polygon(B,[e.F(s1,top,-.5),e.F(s0,top,-.5),e.F(s0,up,-.5),e.F(s1,up,-.5)],colour,(_,k)=>[k%3?1:0,k<2?0:1],ex);
      polygon(B,[e.F(s0,top,-.5),e.F(s0,top,0),e.F(s0,up,0),e.F(s0,up,-.5)],colour,(_,k)=>[k%3?1:0,k<2?0:1],ex);
      polygon(B,[e.F(s1,top,0),e.F(s1,top,-.5),e.F(s1,up,-.5),e.F(s1,up,0)],colour,(_,k)=>[k%3?1:0,k<2?0:1],ex);
      polygon(sink.buf('bldgTrim'),[e.F(s0,up,0),e.F(s1,up,0),e.F(s1,up,-.5),e.F(s0,up,-.5)],pal.coping,null,[FINISH.metal,0]);
      box(b,e.F,s0-.03,s1+.03,up-.22,up+.02,0,.06,pal.coping,x,'b');
    }
    // Glazing with one entrance.
    const gw=w-2*pier,doorW=Math.min(1.9,gw*.4),left=random()<.5,ds=left?s0+pier+doorW/2+.1:s1-pier-doorW/2-.1;
    const g0=left?s0+pier+doorW+.2:s0+pier,g1=left?s1-pier:s1-pier-doorW-.2;
    const sill=random()<.35?.55:.04;
    if (primary || i%2===0) pane(sink,e.F,ds,floor+.02,doorW,head-floor-.02,OPEN.entrance,pal.frame,seed+i*3&255,.16);
    if (g1-g0>.6) {
      pane(sink,e.F,(g0+g1)/2,floor+sill,g1-g0,head-floor-sill,OPEN.store,pal.frame,seed+i*7&255,.16);
    }
    // Sign and canopy.
    const awned=random()<.45 && up-head>1.75,signY=head+(awned?.95:.28);
    if (primary || random()<.4) {
      let name=signName(random,kind==='pad'?'food':'shop',single?p.b.name:'');
      for (let k=0;k<4 && names.has(name);k++) name=signName(random,'shop');
      names.add(name);
      const tone=luminance(colour)>.3?(random()<.5?[.03,.03,.035]:accentColour(random)):[.85,.84,.8];
      lettering(sink,e.F,(s0+s1)/2,signY+.1,Math.min(.62,(up-signY)*.4),name,tone,gw*.86,.07);
    }
    if (awned) awning(sink,e,s0+pier-.15,s1-pier+.15,head+.05,kind==='pad'?pal.accent:accentColour(random));
    else box(sink.buf('bldgTrim'),e.F,s0+pier-.2,s1-pier+.2,head+.02,head+.2,0,1.25,pal.coping,[FINISH.metal,0],'b');
    // Pilaster relief.
    if (!single) box(sink.buf('bldgTrim','all',false),e.F,s0-.28,s0+.28,floor,up-.25,0,.12,mix(colour,pal.upper,.4),[FINISH.concrete,0],'bd');
    const [lx,lz]=e.at(s0+.3,.12);
    if (i) sink.instance('bldgWallPack',lx,head+.5,lz,Math.atan2(e.nx,e.nz));
  }
}
function awning(sink,e,s0,s1,y,colour) {
  const b=sink.buf('bldgTrim'),x=[FINISH.dark,0],d=1.05,h=.75;
  polygon(b,[e.F(s0,y,d),e.F(s1,y,d),e.F(s1,y+h,.03),e.F(s0,y+h,.03)],colour,null,x);
  polygon(b,[e.F(s0,y-.2,d),e.F(s1,y-.2,d),e.F(s1,y,d),e.F(s0,y,d)],scale(colour,.9),null,x);
  polygon(b,[e.F(s0,y,d),e.F(s0,y+h,.03),e.F(s0,y,.03)],scale(colour,.8),null,x);
  polygon(b,[e.F(s1,y,.03),e.F(s1,y+h,.03),e.F(s1,y,d)],scale(colour,.8),null,x);
  polygon(b,[e.F(s1,y,d),e.F(s0,y,d),e.F(s0,y+h,.02),e.F(s1,y+h,.02)],scale(colour,.5),null,x);
}

export function backWall(sink,p,e,{floor,top,pal,random,seed,grade,kind}) {
  const band=pal.base && e.role!=='rear'?floor+.95:floor;
  if (band>floor) wallQuad(sink,e,0,e.len,floor,band,pal.base.code,pal.base.colour,seed,{top,floor});
  wallQuad(sink,e,0,e.len,band,top,e.role==='rear' && pal.code===WALL.eifs?WALL.block:pal.code,pal.wall,seed,{top,floor});
  if (e.role!=='rear' || e.len<5) return;
  const n=Math.max(1,Math.round(e.len/(kind==='pad'?12:9)));
  for (let i=0;i<n;i++) {
    const s=e.len*(i+.4+random()*.2)/n,y=Math.max(floor-.2,Math.min(floor+.02,grade(s)+.02));
    pane(sink,e.F,s,y,.98,2.12,OPEN.service,scale(pal.wall,.55),seed,.05);
    const [x,z]=e.at(s,.02);
    sink.instance('bldgWallPack',x,y+2.65,z,Math.atan2(e.nx,e.nz));
    if (random()<.4) {const [mx,mz]=e.at(Math.min(e.len-.4,s+1.5),.01);sink.instance('bldgMeter',mx,y+1.4,mz,Math.atan2(e.nx,e.nz));}
  }
  // Scuppers and leaders.
  const b=sink.near('bldgTrim',FADE.fine),m=Math.max(1,Math.round(e.len/11));
  for (let i=0;i<m;i++) {
    const s=e.len*(i+.5)/m;
    box(b,e.F,s-.06,s+.06,floor+.1,top-1.15,0,.12,scale(pal.wall,.8),[FINISH.metal,FADE.fine],'bud');
    box(b,e.F,s-.17,s+.17,top-1.15,top-.8,0,.2,scale(pal.wall,.8),[FINISH.metal,FADE.fine],'b');
  }
}

function bigBoxWall(sink,p,e,{floor,top,pal,random,seed,grade,main}) {
  const code=pal.code===WALL.brick?WALL.block:WALL.tilt,H=top-floor,low=floor+Math.min(1.2,H*.15),hi=top-Math.min(1.6,H*.18);
  wallQuad(sink,e,0,e.len,floor,low,pal.base?.code ?? code,pal.base?.colour ?? scale(pal.wall,.72),seed,{top,floor});
  wallQuad(sink,e,0,e.len,low,hi,code,pal.wall,seed,{top,floor});
  wallQuad(sink,e,0,e.len,hi,top,code,pal.upper,seed,{top,floor});
  const n=Math.max(1,Math.round(e.len/9.2)),b=sink.buf('bldgTrim','all',false),x=[FINISH.concrete,0];
  if (e.role!=='rear') for (let i=0;i<=n;i++) box(b,e.F,e.len*i/n-.4,e.len*i/n+.4,floor,hi-.1,0,.16,mix(pal.wall,pal.upper,.5),x,'bd');
  box(b,e.F,0,e.len,hi-.1,hi+.1,0,.2,pal.upper,x,'bd');
  if (main && e.len>14) {
    // Entrance portal standing proud of the box.
    const w=Math.min(e.len*.36,20),s=e.len*(.3+.4*random()),c=Math.max(w/2+1,Math.min(e.len-w/2-1,s)),d=1.6,up=top+1.3,B=sink.buf('bldgWall');
    const G=e.F,a=c-w/2,z=c+w/2,head=floor+3.6,gap=Math.min(w*.62,9);
    const quad=(pts,u)=>polygon(B,pts,pal.accent,(_,i)=>u[i],[1,WALL.eifs*256+seed]);
    const uv=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
    const fl=floor-.4;
    quad([G(a,fl,d),G(c-gap/2,fl,d),G(c-gap/2,head,d),G(a,head,d)],uv(a,fl,c-gap/2,head));
    quad([G(c+gap/2,fl,d),G(z,fl,d),G(z,head,d),G(c+gap/2,head,d)],uv(c+gap/2,fl,z,head));
    quad([G(a,head,d),G(z,head,d),G(z,up,d),G(a,up,d)],uv(a,head,z,up));
    quad([G(a,fl,0),G(a,fl,d),G(a,up,d),G(a,up,0)],uv(0,fl,d,up));
    quad([G(z,fl,d),G(z,fl,0),G(z,up,0),G(z,up,d)],uv(0,fl,d,up));
    quad([G(z,top-.5,-.5),G(a,top-.5,-.5),G(a,up,-.5),G(z,up,-.5)],uv(0,top,w,up));
    quad([G(a,top-.5,-.5),G(a,top-.5,0),G(a,up,0),G(a,up,-.5)],uv(0,top,.5,up));
    quad([G(z,top-.5,0),G(z,top-.5,-.5),G(z,up,-.5),G(z,up,0)],uv(0,top,.5,up));
    polygon(sink.buf('bldgTrim'),[G(a,up,d),G(z,up,d),G(z,up,-.5),G(a,up,-.5)],pal.coping,null,[FINISH.metal,0]);
    // Soffit and inner cheeks of the recess.
    polygon(sink.buf('bldgTrim'),[G(c-gap/2,head,0),G(c+gap/2,head,0),G(c+gap/2,head,d),G(c-gap/2,head,d)],pal.upper,null,[FINISH.paint,0]);
    quad([G(c-gap/2,fl,d),G(c-gap/2,fl,0),G(c-gap/2,head,0),G(c-gap/2,head,d)],uv(0,fl,d,head));
    quad([G(c+gap/2,fl,0),G(c+gap/2,fl,d),G(c+gap/2,head,d),G(c+gap/2,head,0)],uv(0,fl,d,head));
    pane(sink,G,c,floor+.02,Math.min(4.2,gap*.5),3,OPEN.entrance,pal.frame,seed,.1);
    for (const k of [-1,1]) pane(sink,G,c+k*(gap*.25+Math.min(4.2,gap*.5)/2+.05)-k*.0,floor+.02,Math.max(.8,gap/2-Math.min(4.2,gap*.5)/2-.3),3,OPEN.store,pal.frame,seed+9&255,.1);
    lettering(sink,G,c,head+(up-head)*.28,(up-head)*.36,signName(random,'big',p.b.name),[.88,.87,.83],w*.84,d+.07);
    sink.colliders.push({type:'prism',ring:[[a,0],[c-gap/2,0],[c-gap/2,d],[a,d]].map(([q,o])=>e.at(q,o)),y0:floor-1,y1:up,kind:'building'},
      {type:'prism',ring:[[c+gap/2,0],[z,0],[z,d],[c+gap/2,d]].map(([q,o])=>e.at(q,o)),y0:floor-1,y1:up,kind:'building'});
  } else if (e.role==='rear' && e.len>12) docks(sink,p,e,{floor,top,pal,random,seed,grade,share:.45});
}

/** A bank of dock doors with seals, and man doors. */
export function docks(sink,p,e,{floor,top,pal,random,seed,grade,share=.5}) {
  const n=Math.max(1,Math.min(14,Math.floor(e.len*share/4.2))),start=(e.len-n*4.2)*(random()<.5?.15:.85);
  for (let i=0;i<n;i++) {
    const s=start+4.2*(i+.5),g=grade(s),sill=Math.max(floor,g+1.1)>floor+.6?g+1.15:floor;
    if (sill+3.1>top-.5) continue;
    pane(sink,e.F,s,sill,2.7,3,OPEN.dock,[.62,.62,.6],seed+i&255,.12);
    const [x,z]=e.at(s);
    sink.instance('bldgDockGear',x,sill,z,Math.atan2(e.nx,e.nz),1,1,1);
  }
  const s=start+n*4.2+1.4;
  if (s<e.len-.8) pane(sink,e.F,s,floor+.02,1,2.12,OPEN.service,scale(pal.wall,.5),seed,.05);
}

// Two- and three-storey brick commercial fronts on the sidewalk.
function mainStreetFront(sink,p,e,{floor,top,pal,random,seed}) {
  const upper=p.massing.storeys-1,head=floor+3.5,{brick,code,colour}=p.finish.front;
  const n=Math.max(1,Math.round(e.len/7.5)),w=e.len/n;
  for (let i=0;i<n;i++) {
    const s0=w*i,s1=w*(i+1),pier=.4;
    wallQuad(sink,e,s0,s1,floor,head,code,colour,seed,{top,floor});
    const dw=Math.min(1.5,w*.3),ds=(s0+s1)/2;
    if (e.len>3) {
      pane(sink,e.F,ds,floor+.02,dw,head-floor-.5,OPEN.entrance,pal.frame,seed+i&255,.3);
      for (const k of [-1,1]) {
        const gw=(w-2*pier-dw)/2-.06;
        if (gw>.4) pane(sink,e.F,ds+k*(dw/2+.06+gw/2),floor+.45,gw,head-floor-.93,OPEN.store,pal.frame,seed+i*5&255,.2);
      }
    }
    box(sink.buf('bldgTrim'),e.F,s0+pier*.6,s1-pier*.6,head-.48,head+.22,0,.12,mix(pal.accent,[.05,.05,.05],.4),[FINISH.paint,0],'b');
    lettering(sink,e.F,(s0+s1)/2,head-.3,.36,signName(random,'shop',n===1?p.b.name:''),[.8,.77,.68],w*.8,.14);
    if (random()<.5) awning(sink,e,s0+pier,s1-pier,head-.75,accentColour(random));
  }
  if (upper>0 && top-head>2.4) facadeQuad(sink,e,0,e.len,head,top-.9,{floorH:(top-.9-head)/upper,bay:2.4,style:0+(brick?16:0),colour,seed});
  else wallQuad(sink,e,0,e.len,head,top-.9,code,colour,seed,{top,floor});
  wallQuad(sink,e,0,e.len,top-.9,top,code,colour,seed,{top,floor});
  const b=sink.buf('bldgTrim','all',false),x=[FINISH.paint,0],c=mix(colour,[.6,.56,.5],.45);
  box(b,e.F,-.05,e.len+.05,top-.5,top+.02,0,.28,c,x,'b');
  box(b,e.F,0,e.len,top-.62,top-.5,0,.15,c,x,'b');
  const m=Math.round(e.len/.55);
  const fine=sink.near('bldgTrim',FADE.fine);
  for (let i=0;i<m;i++) box(fine,e.F,(i+.5)*e.len/m-.07,(i+.5)*e.len/m+.07,top-.72,top-.5,0,.22,c,[FINISH.paint,FADE.fine],'bu');
}
export {ringArea,roofBox};
