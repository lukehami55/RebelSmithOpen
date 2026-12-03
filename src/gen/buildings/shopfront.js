// Street walls of shops: one bay per tenant, each with the sign its record supports and nothing where none does.
import {wallQuad,copingEdge} from './flat.js';
import {pane,OPEN} from './openings.js';
import {box,polygon} from './mesh.js';
import {lettering} from './signs.js';
import {FADE} from './shell.js';
import {FINISH,rgb,scale,mix,luminance} from './style.js';
import {shareBays} from '../brands/match.js';
import {recipeById} from '../brands/catalogue.js';
import {sign,raised,stripes,blade,gableEntry,readable,hex} from '../brands/pieces.js';
import {hashString} from '../../core/rng.js';
import {awning} from './retail.js';

/** Tenants along one wall: [{tenant, i}] for n bays. */
export function tenantsOn(p,e,edges,n) {
  const all=p.biz?.tenants ?? [];
  if (!all.length) return [];
  const walls=edges.filter(q=>(q.role==='front' || q.role==='side' && (p.lots?.[q.side] ?? 0)>.3) && q.len>4.2),mine=[];
  for (const t of all) {
    let best=null,least=Infinity;
    for (const q of walls) {
      const s=(t.x-q.b[0])*q.rx+(t.z-q.b[1])*q.rz,o=(t.x-q.b[0])*q.nx+(t.z-q.b[1])*q.nz,d=Math.abs(o)+Math.max(0,-s,s-q.len)*2+(q.role==='front'?0:3);
      if (d<least) {least=d;best=q;}
    }
    if (best===e) mine.push({item:t,s:(t.x-e.b[0])*e.rx+(t.z-e.b[1])*e.rz});
  }
  return shareBays(mine,n,e.len);
}

const glazing=(sink,e,pal,seed,{s0,s1,floor,head,pier,doorLeft,sill,primary,i})=>{
  const w=s1-s0,gw=w-2*pier,doorW=Math.min(1.9,gw*.4),ds=doorLeft?s0+pier+doorW/2+.1:s1-pier-doorW/2-.1;
  const g0=doorLeft?s0+pier+doorW+.2:s0+pier,g1=doorLeft?s1-pier:s1-pier-doorW-.2;
  if (primary || i%2===0) pane(sink,e.F,ds,floor+.02,doorW,head-floor-.02,OPEN.entrance,pal.frame,seed+i*3&255,.16);
  if (g1-g0>.6) pane(sink,e.F,(g0+g1)/2,floor+sill,g1-g0,head-floor-sill,OPEN.store,pal.frame,seed+i*7&255,.16);
};

/** Letters and cabinet of one tenant over its bay. */
export function tenantSign(sink,e,t,{s,y,h,maxW,wall,o=.07}) {
  const r=t.brand?recipeById(t.brand):null,k=hashString(t.text);
  if (r) return sign(sink,e.F,s,y,h,r.text || t.text,{ink:r.ink,panel:r.panel && luminance(hex(r.panel))>0?r.panel:contrast(r.ink,wall)?null:r.panel2 ?? '#2a2a2c',maxW,o});
  // Ordinary tenants: raised letters on the wall, or a lit cabinet.
  if (k%5<2) return sign(sink,e.F,s,y,h*.82,t.text,{ink:['#1d1d1f','#7a2026','#1f3f7a','#1f5a3c'][k%4],panel:'#e9e6de',maxW,o});
  return sign(sink,e.F,s,y,h,t.text,{ink:readable(wall,k),maxW,o});
}
const contrast=(ink,wall)=>Math.abs(Math.sqrt(luminance(hex(ink)))-Math.sqrt(luminance(wall)))>.22;

/** A row of bays: piers, glazing, sign band, canopy. */
export function shopWall(sink,p,e,edges,{floor,top,pal,random,seed,kind,primary,pitch}) {
  const H=top-floor,single=e.len<9,unit=kind==='strip'?7+random()*3.5:8+random()*4,shown=p.biz?.tenants?.length ?? 0;
  const front=edges.filter(q=>q.role==='front' && q.len>4.2).reduce((s,q)=>s+q.len,0);
  let n=single?1:Math.max(1,Math.round(e.len/unit));
  // Records show more shops than the usual width gives: units get narrower, down to 5 m.
  if (primary && shown>1) n=Math.max(n,Math.min(Math.floor(e.len/5),Math.ceil(shown*e.len/Math.max(1,front))));
  const w=e.len/n,head=floor+Math.min(H-1.5,H>5.4?3.1:2.75),mid=Math.floor(n/2),held=new Map(tenantsOn(p,e,edges,n).map(q=>[q.i,q.item]));
  const b=sink.near('bldgTrim',FADE.trim),x=[FINISH.metal,FADE.trim];
  for (let i=0;i<n;i++) {
    const s0=w*i,s1=w*(i+1),pier=single?.9:.55,t=held.get(i) ?? null,raisedBay=!pitch && primary && n>2 && (i===mid || i%4===1) && kind==='strip';
    const colour=raisedBay?pal.upper:i%3===1 && kind==='strip'?mix(pal.wall,pal.upper,.5):pal.wall,up=raisedBay?top+.9:top;
    const bandTo=pal.base?floor+.95:floor;
    if (pal.base) wallQuad(sink,e,s0,s1,floor,bandTo,pal.base.code,pal.base.colour,seed,{top:up,floor});
    wallQuad(sink,e,s0,s1,bandTo,up,pal.code,colour,seed,{top:up,floor});
    if (!raisedBay && !pitch) copingEdge(sink,{F:(s,y,o)=>e.F(s0+s,y,o),len:w},top,pal.coping);
    if (raisedBay) {
      const B=sink.buf('bldgWall'),ex=[.5,pal.code*256+seed],uv=(_,k)=>[k%3?1:0,k<2?0:1];
      polygon(B,[e.F(s1,top,-.5),e.F(s0,top,-.5),e.F(s0,up,-.5),e.F(s1,up,-.5)],colour,uv,ex);
      polygon(B,[e.F(s0,top,-.5),e.F(s0,top,0),e.F(s0,up,0),e.F(s0,up,-.5)],colour,uv,ex);
      polygon(B,[e.F(s1,top,0),e.F(s1,top,-.5),e.F(s1,up,-.5),e.F(s1,up,0)],colour,uv,ex);
      polygon(sink.buf('bldgTrim'),[e.F(s0,up,0),e.F(s1,up,0),e.F(s1,up,-.5),e.F(s0,up,-.5)],pal.coping,null,[FINISH.metal,0]);
      box(b,e.F,s0-.03,s1+.03,up-.22,up+.02,0,.06,pal.coping,x,'b');
    }
    const r=t?.brand?recipeById(t.brand):null,awned=r?Boolean(r.awning):random()<.4 && up-head>1.75,signY=head+(awned?.95:.28);
    glazing(sink,e,pal,seed,{s0,s1,floor,head,pier,doorLeft:random()<.5,sill:random()<.35?.55:.04,primary,i});
    if (t) tenantSign(sink,e,t,{s:(s0+s1)/2,y:signY+.12,h:Math.min(.62,(up-signY)*.42),maxW:w*.9,wall:colour});
    else if (primary && up-signY>.9) box(sink.buf('bldgTrim','all',false),e.F,s0+w*.18,s1-w*.18,signY+.1,signY+Math.min(.7,(up-signY)*.5),0,.05,mix(colour,pal.upper,.6),[FINISH.paint,0],'b');
    if (awned) awning(sink,e,s0+pier-.15,s1-pier+.15,head+.05,r?.awning?hex(r.awning):pal.accent);
    else box(sink.buf('bldgTrim'),e.F,s0+pier-.2,s1-pier+.2,head+.02,head+.2,0,1.25,pal.coping,[FINISH.metal,0],'b');
    if (!single) box(sink.buf('bldgTrim','all',false),e.F,s0-.28,s0+.28,floor,up-.25,0,.12,mix(colour,pal.upper,.4),[FINISH.concrete,0],'bd');
    const [lx,lz]=e.at(s0+.3,.12);
    if (i) sink.instance('bldgWallPack',lx,head+.5,lz,Math.atan2(e.nx,e.nz));
  }
  if (p.number && primary && e.len>5) lettering(sink,e.F,1.1,head+.35,.32,p.number,readable(pal.wall,0),2,.07);
}

/** The customers' side of a building with one business: an entrance piece, long glazing, its name. */
export function soleFront(sink,p,e,{floor,top,pal,random,seed,primary,pitch,ground,form,high}) {
  const r=p.brand?recipeById(p.brand):null,H=top-floor,t=p.biz?.anchor ?? null,name=r?.text || t?.text || '';
  const skirt=form==='mansard',head=floor+Math.min(skirt?H-.35:H-1.45,2.85),bandTo=pal.base?Math.min(floor+.9,head):floor;
  if (pal.base) wallQuad(sink,e,0,e.len,floor,bandTo,pal.base.code,pal.base.colour,seed,{top,floor});
  wallQuad(sink,e,0,e.len,bandTo,top,pal.code,pal.wall,seed,{top,floor});
  if (!pitch && !skirt) copingEdge(sink,e,top,pal.coping);
  const entry=primary && !skirt || primary && r?.entry==='gable'?r?.entry ?? (H>4.4?'tower':'plain'):'plain';
  const w=Math.min(e.len*.42,entry==='gable'?6.2:5.6,Math.max(3.4,e.len*.3)),s=e.len<9?e.len/2:e.len*(.34+.32*random()),c=Math.max(w/2+.4,Math.min(e.len-w/2-.4,s)),text=skirt?Math.min(1,(floor+high-top)*.4):Math.min(.85,H*.16);
  let signAt=null;
  if (primary && e.len>5) {
    if (entry==='tower' || entry==='portal') {
      const up=top+Math.min(1.5,H*.28);
      raised(sink,e,c-w/2,c+w/2,{y0:ground-.4,top,up,d:.55,code:pal.code,colour:pal.accent,coping:pal.coping,seed,open:{s:c,w:Math.min(3,w*.7),y:head}});
      signAt={s:c,y:head+(up-head)*.32,h:Math.min(text*1.1,(up-head)*.36),maxW:w*.9,o:.6,wall:pal.accent};
    } else if (entry==='gable') {
      const rise=Math.min(2.2,w*.3),g=gableEntry(sink,e,c,w,{floor,eave:skirt?floor+Math.min(3.1,H):Math.min(top-.2,floor+3.2),rise,depth:1.7,tint:p.finish.tint ?? pal.coping,wall:pal.upper,code:pal.code,trim:rgb('#e6e2d8'),seed,ground,base:pal.base?.colour,baseCode:pal.base?.code,back:skirt?2.2:1.4});
      sink.colliders.push(...g.colliders);
      signAt={s:c,y:(skirt?floor+Math.min(3.1,H):Math.min(top-.2,floor+3.2))+rise*.1,h:Math.min(.8,rise*.36),maxW:w*.66,o:1.73,wall:pal.upper};
    } else if (entry==='blade') {
      blade(sink,e,Math.max(.8,c-w/2-.4),.9,floor,top+1.1,pal.accent,seed);
      const at=Math.max(.8,c-w/2-.4)+.75,room=Math.max(2,Math.min(e.len-at-.4,6.5));
      signAt={s:at+room/2,y:head+.5,h:Math.min(text,(top-head)*.45),maxW:room,o:.07,wall:pal.wall};
    } else signAt={s:e.len/2,y:skirt?top+.12:head+(top-head)*.35,h:skirt?text:Math.min(text,(top-head)*.5),maxW:e.len*.7,o:skirt?.62:.07,wall:pal.wall};
    pane(sink,e.F,c,floor+.02,Math.min(2,w*.5),head-floor-.05,OPEN.entrance,pal.frame,seed+3&255,.2);
    if (entry!=='tower' && entry!=='portal' && entry!=='gable') box(sink.buf('bldgTrim'),e.F,c-1.8,c+1.8,head+.02,head+.2,0,1.3,pal.coping,[FINISH.metal,0],'b');
  } else if (name) signAt={s:e.len/2,y:skirt?top+.12:head+(top-head)*.36,h:skirt?text*.85:Math.min(text*.85,(top-head)*.5),maxW:e.len*.55,o:skirt?.62:.07,wall:pal.wall};
  // Dining-room glazing either side of the door; a working end stays solid.
  const gap=primary && e.len>5?[c-w/2-.35,c+w/2+.35]:[e.len*.5,e.len*.5],sill=.75,runs=[[.7,gap[0]],[gap[1],e.len-.7]];
  for (const [k,[a,b]] of runs.entries()) {
    const len=b-a;
    if (len<1.6 || !primary && k===1 && e.len>16) continue;
    const m=Math.max(1,Math.round(len/2.6)),ww=len/m;
    for (let i=0;i<m;i++) {
      pane(sink,e.F,a+ww*(i+.5),floor+sill,ww-.45,head-floor-sill-.05,OPEN.store,pal.frame,(seed+i*11+k*29)&255,.14);
      if (r?.awning && !skirt) awning(sink,e,a+ww*i+.1,a+ww*(i+1)-.1,head+.02,hex(r.awning));
    }
  }
  if (r?.stripes && !skirt) stripes(sink,e,0,e.len,top-.28,r.stripes,.2);
  if (signAt && name) {
    const panel=r?r.panel ?? (contrast(r.ink,signAt.wall)?null:r.panel2 ?? '#2a2a2c'):null;
    if (r) sign(sink,e.F,signAt.s,signAt.y,signAt.h,name,{ink:r.ink,panel:skirt && entry!=='gable'?r.panel ?? r.panel2 ?? '#2a2a2c':panel,maxW:signAt.maxW,o:signAt.o});
    else if (t) tenantSign(sink,e,t,signAt);
    else sign(sink,e.F,signAt.s,signAt.y,signAt.h,name,{ink:readable(signAt.wall,seed),maxW:signAt.maxW,o:signAt.o});
  }
  if (p.number && primary) lettering(sink,e.F,.36,floor+1.75,.2,p.number,readable(pal.wall,0),.62,.05);
}

/** Pick-up window, its shelf and roof, and a menu board round the corner. */
export function driveWindow(sink,p,e,{floor,top,pal,tile,seed}) {
  const s=e.len*.36,y=floor+.95,T=sink.buf('bldgTrim');
  pane(sink,e.F,s,y,1.7,1.35,OPEN.punched,pal.frame,seed+5&255,.1);
  box(T,e.F,s-1,s+1,y-.08,y,0,.35,scale(pal.coping,.8),[FINISH.metal,0],'b');
  box(T,e.F,s-1.7,s+1.7,Math.min(top-.6,floor+3),Math.min(top-.42,floor+3.18),0,1.5,pal.coping,[FINISH.metal,0],'b');
  const [x,z]=e.at(Math.min(e.len-.5,s+e.len*.45),3.9);
  if (tile.surfaceAt?.(x,z)==='building') return;
}
