// Strip centres, big boxes, pads, main-street blocks.
import {ringEdges,wallQuad,facadeQuad,courtyards,flatRoof,copingEdge,rooftopUnits,roofBox} from './flat.js';
import {pane,OPEN} from './openings.js';
import {box,polygon} from './mesh.js';
import {gradeAlong} from './site.js';
import {lettering,ownName} from './signs.js';
import {FADE} from './shell.js';
import {WALL,FINISH,rgb,scale,mix} from './style.js';
import {area as ringArea} from './poly.js';
import {emitPitch,measuredPitch,raisedDecks,wallTop} from './massroof.js';
import {shopWall,soleFront,driveWindow,tenantSign,tenantsOn} from './shopfront.js';
import {recipeById} from '../brands/catalogue.js';
import {mansard,sign,stripes,readable,hex} from '../brands/pieces.js';
import {placeSiteSign} from '../brands/site-sign.js';

export function buildRetail(sink,p,tile,ctx) {
  const {random,reg,seed,kind}=p,ring=reg.ring,g=gradeAlong(tile,ring),edges=ringEdges(ring,p),r=p.brand?recipeById(p.brand):null;
  const floor=groundAtFront(tile,edges,g)+.06,form=r?p.finish.form:'',skirt=form==='mansard';
  const measured=kind==='mainstreet' || skirt?null:measuredPitch(p,floor),pitch=form==='parapet' && p.obs?.flat!==false?null:measured,full=wallTop(p,floor,3.6);
  // A skirt stands on the walls: what the survey calls the eave, or about three metres.
  const high=p.obs?.good?p.obs.ground+Math.max(p.obs.ridge,p.obs.p95 ?? 0)-floor:Math.max(5,full-floor),eave=Math.max(2.7,Math.min(3.5,p.obs?.good && p.obs.eave>2.4?p.obs.ground+p.obs.eave-floor+.15:3));
  const top=skirt?floor+eave:pitch?floor+pitch.eave:full,parapet=kind==='bigbox'?1:.75,roofY=top-parapet;
  const base=g.lo-.6,{pal,roof}=p.finish,holes=p.b.holes ?? [],tint=p.finish.tint ?? pal.coping;
  let deck=roofY;
  if (skirt) {
    const y1=floor+Math.max(eave+1.5,Math.min(eave+3.2,high-.1)),short=Math.min(reg.box[2]-reg.box[0],reg.box[3]-reg.box[1]);
    deck=y1-.8;
    mansard(sink,{ring,holes,y0:top,y1,roofY:deck,over:.6,inset:Math.min(short*.2,(y1-top)*.75),tint,trim:rgb('#e6e2d8'),deck:roof.colour,seed,frame:reg.frame});
    rooftopUnits(sink,p,ring,deck,random,{per:110,max:8,avoid:[]});
  } else if (pitch) emitPitch(sink,p,floor,pitch,{style:p.finish.tint?{...p.style,roof:tint,roofCode:2}:p.style,code:pal.code,colour:pal.wall,seed});
  else {
    flatRoof(sink,{ring,holes,y:roofY,parapet,code:roof.code,colour:roof.colour,coping:pal.coping,seed,frame:reg.frame,inner:scale(pal.wall,.8)});
    courtyards(sink,holes,{y0:base,top:roofY,code:pal.code,colour:pal.wall,seed});
    const avoid=raisedDecks(sink,p,{y0:roofY,code:pal.code,colour:pal.wall,roof});
    rooftopUnits(sink,p,ring,roofY,random,{per:kind==='bigbox'?420:150,max:kind==='bigbox'?26:14,avoid});
  }
  const main=mainFront(edges),sole=kind==='pad' || kind==='retail' && p.biz?.anchor && p.biz.tenants.length<2,drive=p.driveThrough?edges.filter(e=>e.side===p.driveThrough.side && e.len>3.5).sort((m,n)=>n.len-m.len)[0]:null;
  for (const e of edges) {
    const grade=s=>{const [x,z]=e.at(s,.4);return tile.height(x,z);},o={floor,top,roofY,pal,random,seed,kind,pitch,grade,form,high};
    const front=e.role==='front' && e.len>4.2,visibleSide=e.role==='side' && e.len>4 && (kind==='pad' || kind==='retail') && (p.lots?.[e.side] ?? 0)>.1;
    const shop=front || visibleSide;
    if (!pitch && !skirt && !shop && kind!=='mainstreet' && kind!=='bigbox') copingEdge(sink,e,top,pal.coping);
    plinth(sink,e,tile,base,floor,kind==='bigbox'?WALL.block:pal.base?.code ?? pal.code,pal.base?.colour ?? pal.wall,seed,top);
    if (kind==='mainstreet' && e.role==='front') mainStreetFront(sink,p,e,edges,o);
    else if (kind==='bigbox') bigBoxWall(sink,p,e,{...o,main:main===e,edges});
    else if (shop && r?.bays && front) serviceBays(sink,p,e,{...o,r});
    else if (shop && sole) soleFront(sink,p,e,{...o,primary:front && e===main,ground:Math.min(floor,grade(e.len/2))});
    else if (shop) shopWall(sink,p,e,edges,{...o,primary:front});
    else backWall(sink,p,e,o);
    if (e===drive) driveWindow(sink,p,e,{...o,tile});
  }
  sink.colliders.push({type:'prism',ring:ring.map(q=>q.slice()),y0:g.lo-1,y1:skirt?deck+.8:top,kind:'building'});
  if (kind!=='mainstreet') placeSiteSign(sink,p,tile,ctx);
  return {floor,top};
}
/** Oil and tyre shops: a row of service doors and an office. */
function serviceBays(sink,p,e,{floor,top,pal,seed,random,r,grade}) {
  const band=pal.base?floor+.9:floor,n=Math.max(1,Math.min(r.bays,Math.floor((e.len-3.2)/4.2))),office=Math.max(2.6,e.len-n*4.2),left=random()<.5;
  if (pal.base) wallQuad(sink,e,0,e.len,floor,band,pal.base.code,pal.base.colour,seed,{top,floor});
  wallQuad(sink,e,0,e.len,band,top,pal.code,pal.wall,seed,{top,floor});
  copingEdge(sink,e,top,pal.coping);
  const o0=left?0:e.len-office,b0=left?office:0;
  pane(sink,e.F,o0+office/2,floor+.02,Math.min(office-.8,3),2.55,OPEN.entrance,pal.frame,seed,.16);
  for (let i=0;i<n;i++) pane(sink,e.F,b0+4.2*(i+.5),Math.min(floor,grade(b0+4.2*(i+.5)))+.03,3.2,Math.min(3.1,top-floor-1.2),OPEN.garageLite+32*4,[.62,.62,.6],seed+i&255,.14);
  if (r.stripes) stripes(sink,e,0,e.len,top-.2,r.stripes,.2);
  sign(sink,e.F,o0+office/2,top-1.15,.6,r.text,{ink:r.ink,panel:r.panel ?? null,maxW:Math.max(office+1,e.len*.5),o:.07});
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

export function awning(sink,e,s0,s1,y,colour) {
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
  const r=p.brand?recipeById(p.brand):null,code=r?pal.code:pal.code===WALL.brick?WALL.block:WALL.tilt,H=top-floor,low=floor+Math.min(1.2,H*.15),hi=top-Math.min(1.6,H*.18);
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
    const name=r?.text || ownName(p),size=Math.min(2.2,(up-head)*.4);
    if (r) sign(sink,G,c,head+(up-head)*.3,size,name,{ink:r.ink,panel:r.panel ?? null,maxW:w*.86,o:d+.07});
    else if (name) sign(sink,G,c,head+(up-head)*.3,size*.9,name,{ink:readable(pal.accent,seed),maxW:w*.84,o:d+.07});
    if (r?.stripes) {stripes(sink,e,0,a,hi+.02,r.stripes,.32);stripes(sink,e,z,e.len,hi+.02,r.stripes,.32);}
    // A bank, a coffee shop or a pharmacy within carries its own small name beside the doors.
    (p.biz?.tenants ?? []).filter(t=>t!==p.biz.anchor).slice(0,2).forEach((t,k)=>{
      const at=k?a-Math.min(8,a*.5):z+Math.min(8,(e.len-z)*.5);
      if (at>3 && at<e.len-3) tenantSign(sink,e,t,{s:at,y:floor+(hi-floor)*.62,h:.75,maxW:7,wall:pal.wall,o:.2});
    });
    sink.colliders.push({type:'prism',ring:[[a,0],[c-gap/2,0],[c-gap/2,d],[a,d]].map(([q,o])=>e.at(q,o)),y0:floor-1,y1:up,kind:'building'},
      {type:'prism',ring:[[c+gap/2,0],[z,0],[z,d],[c+gap/2,d]].map(([q,o])=>e.at(q,o)),y0:floor-1,y1:up,kind:'building'});
  } else if (e.role==='front' && e.len>12 && r?.stripes) stripes(sink,e,0,e.len,hi+.02,r.stripes,.32);
  else if (e.role==='rear' && e.len>12) docks(sink,p,e,{floor,top,pal,random,seed,grade,share:.45});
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
function mainStreetFront(sink,p,e,edges,{floor,top,pal,random,seed}) {
  const upper=p.massing.storeys-1,head=floor+3.5,{brick,code,colour}=p.finish.front;
  const shown=p.biz?.tenants.length ?? 0,n=Math.max(1,Math.min(Math.max(1,Math.floor(e.len/4.5)),Math.max(shown,Math.round(e.len/7.5)))),w=e.len/n,held=new Map(tenantsOn(p,e,edges,n).map(q=>[q.i,q.item]));
  for (let i=0;i<n;i++) {
    const s0=w*i,s1=w*(i+1),pier=.4,t=held.get(i),br=t?.brand?recipeById(t.brand):null;
    wallQuad(sink,e,s0,s1,floor,head,code,colour,seed,{top,floor});
    const dw=Math.min(1.5,w*.3),ds=(s0+s1)/2;
    if (e.len>3) {
      pane(sink,e.F,ds,floor+.02,dw,head-floor-.5,OPEN.entrance,pal.frame,seed+i&255,.3);
      for (const k of [-1,1]) {
        const gw=(w-2*pier-dw)/2-.06;
        if (gw>.4) pane(sink,e.F,ds+k*(dw/2+.06+gw/2),floor+.45,gw,head-floor-.93,OPEN.store,pal.frame,seed+i*5&255,.2);
      }
    }
    box(sink.buf('bldgTrim'),e.F,s0+pier*.6,s1-pier*.6,head-.48,head+.22,0,.12,br?.panel?hex(br.panel):mix(pal.accent,[.05,.05,.05],.4),[FINISH.paint,0],'b');
    const name=t?br?.text || t.text:n===1?ownName(p):'';
    if (name) lettering(sink,e.F,(s0+s1)/2,head-.3,.36,name,br?.panel?hex(br.ink):[.8,.77,.68],w*.8,.14);
    if (random()<.5) awning(sink,e,s0+pier,s1-pier,head-.75,br?.awning?hex(br.awning):pal.accent);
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
