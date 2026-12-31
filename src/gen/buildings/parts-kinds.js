// Walls of large buildings cut into masses, by use: schools and civic blocks, malls and big boxes, sheds, terminals.
import {schoolWarning} from './school-warning.js';
import {civicFlag} from './civic-flag.js';
import {isSchool,schoolHall,schoolRows,classrooms,schoolDoors,schoolRack} from './classrooms.js';
import {pane,OPEN} from './openings.js';
import {box,post} from './mesh.js';
import {WALL,FINISH,rgb,mix,scale,luminance} from './style.js';
import {grid,panel,trim} from './parts-emit.js';
import {bigBoxWall,mallWall} from './retail.js';
import {blockAt} from './mall.js';
import {stripFront} from './stripfront.js';
import {loadingBank,trailerDoors} from '../industry/loading.js';
import {ownName} from './signs.js';
import {entranceSteps,nameBoard} from './civic.js';
import {wharfWall} from './waterfront.js';
import {shedScheme,shedWall} from './shedwall.js';
import {archEnd,campusDoor,campusLetters,campusSideDoor,campusWall,drawCampusWall,glassEnd,streetWall,terrace} from './campus-kit.js';

const CLAD={[WALL.brick]:16,[WALL.panel]:32,[WALL.concrete]:48,[WALL.stone]:48};
/** Which dress a building cut into masses wears, or '' for the office towers' own. */
export function useOf(p) {
  if (p.campus?.age) return 'campus';
  if (/transport|terminal|station/.test(p.b.kind) || /\b(airport|terminal|concourse)\b/i.test(p.b.name ?? '')) return 'terminal';
  if (p.kind==='school') return 'school';
  if (p.kind==='civic') return /hospital|clinic|medical/.test(p.b.kind)?'':'school';
  if (p.kind==='bigbox' || p.kind==='retail' || p.kind==='strip') return 'mall';
  if (p.kind==='warehouse') return 'shed';
  return '';
}
/** Finish of the walls of a use: {code, colour, trim, base}. */
export function skinOf(p) {
  const f=p.finish,pal=f.pal ?? {},code=f.code ?? pal.code ?? WALL.block,colour=f.colour ?? pal.wall ?? [.5,.48,.44];
  return {code,colour,trim:f.trim ?? pal.upper ?? mix(colour,[.6,.58,.53],.5),base:pal.base ?? null};
}
/** Storey height and window grid of a use, as facade styles. */
export const lookOf=(use,skin,seed)=>({floorH:use==='terminal'?5:4.1,bay:use==='terminal'?1.7:use==='school' && seed%4<2?5.4:seed%3?4.4:3.4,style:(use==='terminal'?3:use==='school' && seed%4<2?11:seed%3===1?2:1)+(use==='terminal'?0:CLAD[skin.code] ?? 0),colour:use==='terminal'?rgb('#4f5a5e'):skin.colour});

/** Whether a stretch of a centre's wall is a row of shops: its street front, or a long side on its own parking. One hall keeps its one entrance. */
export function shopRow(p,e,role,len,H) {
  if (p.mall || p.wharf || p.brand || H<3.3 || len<6.6 || role==='rear' || role==='other') return false;
  if (role==='side' && !(len>26 && (p.lots?.[e.side] ?? 0)>.15)) return false;
  return p.kind==='strip' || len>12 && (p.biz?.tenants?.length ?? 0)>2;
}

/** The layout of a stretch of a campus building's wall, the same near and far. */
export function campusSpan(p,{e,s0,s1,y0,y1,floor,ground,crown,doors,q},{role,body,main,s=null}) {
  // Each of the gabled ways into a hall of suites is drawn with its wall, not the main one alone.
  const on=d=>d.s>s0 && d.s<s1,d=doors?.find(d=>d.main && on(d)) ?? (p.campus.use==='hall' && p.campus.age==='new'?doors?.find(d=>d.grand && on(d)):null);
  // The gym of a school in a town stands higher than its classrooms: walls, and daylight under the roof.
  const hall=p.campus.town && s && p.kind!=='office' && schoolHall(p,s,body,role,s1-s0);
  return campusWall(hall?{...p.campus,use:'rec',quiet:null}:p.campus,{len:s1-s0,y0:y0-floor,y1:y1-floor,body,role,ground,crown,main,side:q?.side ?? null,gabled:Boolean(q?.caps),pitched:q?.roofed,arched:q?.arched,door:d?d.s-s0:null,ways:doors?.filter(q=>q!==d && on(q)).map(q=>q.s-s0),long:p.f.len,open:streetWall(p,e),bay:ground && crown && d?.main && Math.abs(s1-s0-p.campus.bay?.wide)<1.5 && p.campus.bay.deep,glassAt:glassEnd(p.campus,e,s0,s1)});
}
/** One span. v as the walls of parts.js; o: {p,s,use,skin,role,sub,body,main,floor,tile} */
export function kindWall(sink,v,o) {
  const {e,s0,s1,y0,y1,seed,floor}=v,{p,s,use,skin,role,sub,body}=o,len=s1-s0,H=y1-y0,wall={code:skin.code,colour:skin.colour},plain=(a,b,w=wall)=>panel(sink,e,s0,s1,a,a,b,b,w,{floor,seed});
  const coping=()=>{if (v.crown) trim(sink,e,s0-.02,s1+.02,y1-.28,y1+.03,0,.06,scale(skin.trim,.8),{skip:'bd',finish:FINISH.metal});};
  if (use==='campus') {
    const layout=campusSpan(p,v,o),d=v.doors?.find(d=>d.main && d.s>s0 && d.s<s1),f=layout.forward,out=s=>f && s-s0>f.a && s-s0<f.b?f.o:0;
    drawCampusWall(sink,e,s0,floor,layout,seed);
    const arch=v.q?.arched && v.q.caps?archEnd(p.campus,v.q.caps,y1-floor):null;
    if (arch) drawCampusWall(sink,e,0,floor,arch,seed);
    const named=(arch && campusLetters(sink,e,0,floor,arch.letters,p))+campusLetters(sink,e,s0,floor,layout.letters,p)>0;
    if (d) campusDoor(sink,e,d,{p,named,span:[s0,s1],letters:Boolean(layout.letters),arch:f?.arch,floor,tile:o.tile,look:p.campus,top:H,o:out(d.s),steps:(q,at,half,y)=>entranceSteps(sink,q,at,half,y,o.tile)});
    for (const m of v.doors ?? []) if (!m.main && m.s>s0+1.8 && m.s<s1-1.8 && v.ground && !(d && Math.abs(m.s-d.s)<8)) (m.grand && (s1-s0>10 || out(m.s))?campusDoor:campusSideDoor)(sink,e,m.grand && (s1-s0>10 || out(m.s))?{s:m.s}:m.s,{p,span:[s0,s1],floor,tile:o.tile,look:p.campus,top:H,o:out(m.s),steps:(q,at,half,y)=>entranceSteps(sink,q,at,half,y,o.tile)});
    if (d && isSchool(p)) {
      const [x,z]=e.at(d.s);
      schoolWarning(sink,o.tile,{x,z,dirX:e.nx,dirZ:e.nz});civicFlag(sink,p,o.tile,e,d.s,H,3.2);schoolRack(sink,p,e,{s:d.s,hw:4,depth:3.2},o.tile);
    }
    if (v.ground) terrace(sink,e,s0,layout.lounge,{p,tile:o.tile,ways:v.doors ?? []});
    return;
  }
  if (use==='shed') {
    if (!v.ground || p.wharf || p.storage || H<4 || len<3) plain(y0,y1);
    else shedWall(sink,e,s0,s1,{y0,y1,code:skin.code,seed,scheme:shedScheme(p,skin),high:!o.main && !/water/.test(o.tile.surfaceAt?.(...e.at((s0+s1)/2,2)) ?? '')});
    coping();
    if (v.ground && !o.main && p.wharf && wharfWall(sink,p,sub,o.tile,{floor:y0,top:y1,seed,...skin,shell:true})) return;
    if (v.ground && len>7 && !o.main) {
      const measured=trailerDoors(sub,o.tile.industryPlan?.parts ?? []);
      if (measured.length || len>14 && (role==='rear' || role==='side' && (p.lots?.[sub.side] ?? 0)>.2))
        loadingBank(sink,p,sub,o.tile,{floor:y0,top:y1,pal:p.finish.pal ?? {wall:skin.colour},random:p.random,seed,grade:t=>v.grade(t+s0),share:.5,measured});
    }
    return;
  }
  if (use==='mall') {
    if (o.shops) {stripFront(sink,p,o.shops,o.fronts,{floor:y0,top:y1,pal:p.finish.pal,seed,form:'steps',grade:t=>v.grade(t+s0),under:o.under,open:o.open});return;}
    if (o.mall && v.ground && H>3.4 && len>6) {mallWall(sink,p,sub,{floor:y0,top:y1,pal:p.finish.pal,random:p.random,seed,massed:true,grade:t=>v.grade(t+s0)},o.mall);return;}
    if (v.ground && H>3.4 && len>6) {bigBoxWall(sink,p,sub,{floor:y0,top:y1,pal:p.finish.pal,random:p.random,seed,grade:t=>v.grade(t+s0),main:o.main || role!=='rear' && len>26 && (p.lots?.[sub.side] ?? 0)>.15});return;}
    const block=p.mall && blockAt(p,...sub.at(len/2,-1));
    if (block) {plain(y0,y1,{code:block.pal.code,colour:v.ground?block.pal.wall:block.pal.upper});coping();return;}
    plain(y0,y1,v.ground?wall:{code:skin.code,colour:p.finish.pal?.upper ?? skin.colour});coping();return;
  }
  const hall=use==='school' && schoolHall(p,s,body,role,len),cap=v.crown?Math.min(.75,H*.2):0,look=lookOf(use,skin,seed);
  if (H<2.2 || len<1.6) {plain(y0,y1);coping();return;}
  if (hall) {
    plain(y0,y1);coping();
    // Daylight high in the walls of a gym or an auditorium.
    if (len>9 && H>3 && s.y1-y0>0) {const n=Math.max(1,Math.round(len/6.5));for (let i=0;i<n;i++) if ((i+seed)%2===0) pane(sink,e.F,s0+len*(i+.5)/n,y1-2.5,Math.min(4.2,len/n-1),1.3,OPEN.punched,[.1,.1,.1],seed+i&255,.14);}
    if (v.ground) trim(sink,e,s0,s1,y0+3.1,y0+3.3,0,.05,skin.trim,{skip:'bd'});
    return;
  }
  const levels=isSchool(p)?schoolRows(H):Math.max(1,Math.round((H-cap)/look.floorH)),fh=(H-cap)/levels;
  if (isSchool(p) && fh>=2.7 && len>=4 && !(levels>1 && look.style%16===11)) {
    plain(y0,y1-cap);
    classrooms(sink,e,s0,s1,y0,levels,fh,p);
  } else if (use==='terminal' && role!=='front' && v.ground) {
    plain(y0,y0+fh);
    if (levels>1) grid(sink,e,s0,s1,y0+fh,y1-cap,{floorH:fh,bay:look.bay,style:look.style,colour:look.colour,seed});
  } else grid(sink,e,s0,s1,y0,y1-cap,{floorH:fh,bay:look.bay,style:look.style,colour:look.colour,seed});
  if (cap) plain(y1-cap,y1,use==='terminal'?{code:WALL.panel,colour:rgb('#8e9294')}:wall);
  coping();
  if (v.ground && use==='school' && len>2) trim(sink,e,s0,s1,y0+.55,y0+.72,0,.05,skin.trim,{skip:'bd'});
}

/** The way in: glass doors under a canopy on posts, at the ground in front of them. d: {s,y,w,h} in floor heights. */
export function portal(sink,e,d,{p,floor,tile,skin,top,wide=5.4,deep=3.4}) {
  const [gx,gz]=e.at(d.s,1.6),y=Math.min(floor+.02,Math.max(tile.height(gx,gz)+.04,floor-9)),h=3.05,w=Math.min(wide,e.len-1),T=sink.buf('bldgTrim'),metal=[FINISH.metal,0],c=scale(skin.trim,.75);
  if (top-y<3.3) return;
  const school=isSchool(p) && w>=4.8;
  if (school) schoolDoors(sink,e,d.s,y,w*.72,h,seedOf(d.s));
  else pane(sink,e.F,d.s,y,w*.52,h,OPEN.entrance,[.05,.05,.05],seedOf(d.s),.3);
  for (const k of [-1,1]) pane(sink,e.F,d.s+k*w*(school?.44:.39),y,w*(school?.14:.24),h,p.kind==='school' || p.kind==='civic'?OPEN.lobby:OPEN.store,[.05,.05,.05],seedOf(d.s+k),.3);
  const clear=[...Array(5).keys()].every(i=>!/road|water|building/.test(tile.surfaceAt?.(...e.at(d.s+(i/4-.5)*w*1.3,deep)) ?? '')),reach=clear?deep:1.6;
  box(T,e.F,d.s-w*.66,d.s+w*.66,y+h+.15,y+h+.62,0,reach,c,metal,'b');
  if (clear) for (const k of [-1,1]) {
    const [x,z]=e.at(d.s+k*w*.6,reach-.35),g=tile.height(x,z);
    post(T,x,z,g-.2,y+h+.2,.17,.17,10,c,metal,false);
    sink.colliders.push({type:'cylinder',x,z,r:.2,y0:g-.2,y1:y+h,kind:'post'});
  }
  if (school) {
    const [x,z]=e.at(d.s);
    schoolWarning(sink,tile,{x,z,dirX:e.nx,dirZ:e.nz});
  }
  if (clear && school) {
    civicFlag(sink,p,tile,e,d.s,top-floor,reach);
    schoolRack(sink,p,e,{s:d.s,hw:w*.66,depth:reach},tile);
  }
  const name=ownName(p);
  // On the edge of the canopy: windows run over the wall behind.
  if (name) nameBoard(sink,e,{s:d.s,w:w*1.32,y:y+h+.6,o:reach},name,c,.5);
}
const seedOf=v=>Math.abs(Math.round(v*31))&255;
