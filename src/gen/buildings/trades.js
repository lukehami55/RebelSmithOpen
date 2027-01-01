import {civicFlag} from './civic-flag.js';
import {falseFront} from './false-front.js';
// Buildings known by their trade: what a place record says goes on inside chooses the front, and the footprint sizes it.
// Car washes, car dealers, repair shops, fire stations, motels and banks with drive-up lanes.
import {ringEdges,wallQuad,flatRoof,copingEdge,rooftopUnits,facadeQuad} from './flat.js';
import {pane,shopPane,OPEN,MUNTIN} from './openings.js';
import {box,post,polygon} from './mesh.js';
import {gradeAlong} from './site.js';
import {WALL,FINISH,rgb,scale,mix,luminance} from './style.js';
import {groundAtFront,mainFront,backWall,plinth} from './retail.js';
import {plain} from '../brands/names.js';
import {ownName,lettering} from './signs.js';
import {putSign} from './shopfront.js';
import {Face,band} from '../brands/fit.js';
import {recipeById} from '../brands/catalogue.js';
import {raised} from '../brands/pieces.js';
import {strut} from '../landmarks/shapes.js';
import {FADE} from './shell.js';
import {wallTop,measuredPitch,emitPitch} from './massroof.js';
import {apron} from './threshold.js';
import {payLanes,vacuums,displayRows,dealerFront,washArch} from './trades-site.js';

const TRADES=[['carwash',/car_wash/],['dealer',/car_dealer|auto_dealer|automotive_dealer|vehicle_dealer|motorcycle_dealer|truck_dealer|used_car/],['autoshop',/auto(motive)?_repair|auto_body|tire|oil_change|brake|transmission|auto_glass|car_repair|smog/],
  ['fire',/fire_station|fire_department/],['motel',/^motel$/],['bank',/^bank$|bank_credit_union|bank_or_credit_union|credit_union/],['storage',/^(self_storage|self_storage_facility|storage_facility|mini_storage)$/]];
/** The trade a building shows outwardly, or ''. */
export function tradeOf(p) {
  const who=p.biz?.anchor ?? (p.biz?.tenants?.length===1?p.biz.tenants[0]:null),place=who?.place,cats=[place?.category ?? '',...(place?.kinds ?? [])],cat=cats.join(' '),kind=p.b.kind ?? '';
  if (/fire_station/.test(kind) || /fire (station|dept|department)|station \d+$/i.test(p.b.name ?? '') && /civic|government|fire/.test(kind+cat)) return p.f.area<3500?'fire':'';
  if (!place || p.brand && !/bank|credit_union/.test(cat)) return '';
  for (const [t,re] of TRADES) if (cats.some(c=>re.test(c))) {
    const A=p.f.area;
    // These are low buildings: a taller one has the trade behind a front of another kind. A low bank looks like one in a row of shops too.
    if (HEIGHTS[t] && t!=='fire' && ((p.massing?.storeys ?? 1)>2 || p.f.height>HEIGHTS[t][1]+2.5)) return '';
    if (t==='carwash' && (A<70 || A>1400)) return '';
    if (t==='dealer' && (A<(p.premises==='dealer'?150:300) || A>9000)) return '';
    if (t==='autoshop' && (A<80 || A>2500)) return '';
    if (t==='motel' && (A<250 || A>5000 || (p.massing?.storeys ?? 1)>3)) return '';
    if (t==='bank' && (A<120 || A>1600)) return '';
    // Rows of low units have a kit of their own (special.js).
    if (t==='storage' && (p.storage || A<(p.premises==='storage'?420:900) || A>14000)) return '';
    return t;
  }
  return '';
}
/** Parts that only say how the roof steps (no passage, nothing raised off the ground, no stand): a known trade says more.
 *  A car wash's passage and the roof over it are its tunnel. */
export function plainParts(p) {
  const place=(p.biz?.anchor ?? (p.biz?.tenants?.length===1?p.biz.tenants[0]:null))?.place,wash=/car_wash/.test([place?.category ?? '',...(place?.kinds ?? [])].join(' '));
  return !(p.b.minHeight>2.2) && !/^(stadium|grandstand)$/.test(p.b.kind ?? '') && (wash || !p.b.passages?.length && !(p.parts?.solids ?? []).some(s=>s.y0>2.2));
}
export const TRADE_KINDS=new Set(['pad','retail','strip','warehouse','civic','office','hotel','mainstreet','bigbox']);

const HEIGHTS={carwash:[5.2,7],dealer:[5.6,8.5],autoshop:[4.6,6.5],fire:[6.2,9],bank:[4.6,7]};
/** Top of the walls of a trade. */
export function tradeTop(p,floor) {
  const seen=wallTop(p,floor,3.2)-floor;
  if (p.trade==='motel') return floor+motelLevels(p,seen)*2.9+.8;
  if (p.trade==='storage') return floor+storeLevels(seen)*3.2+1.1;
  if (p.trade==='dealer' && p.premises==='dealer') return floor+Math.max(4.1,Math.min(8.5,seen));
  const [lo,hi]=HEIGHTS[p.trade] ?? [3.2,30];
  return floor+Math.max(lo,Math.min(hi,seen));
}
const motelLevels=(p,seen)=>Math.max(1,Math.min(2,Math.round((seen-.8)/2.9)));
const storeLevels=seen=>Math.max(1,Math.min(8,Math.round((seen-1.1)/3.2)));
const PAINT=[FINISH.paint,0],METAL=[FINISH.metal,0],CONC=[FINISH.concrete,0];
/** Whether the footprint suits the trade after all: the kit that builds it and the one that asks for its roof must agree. */
export function tradeStands(p,edges,front=mainFront(edges)) {
  if (!front) return false;
  const long=Math.max(...edges.map(e=>e.len));
  if (p.trade==='carwash') return tunnel(p,edges,long) || edges.some(e=>washFace(e,long));
  if (p.trade==='autoshop') return front.len>=7.2;
  if (p.trade==='motel') return edges.some(e=>e.len>=16);
  if (p.trade==='storage') return front.len>=11;
  return p.trade!=='fire' || Boolean(p.station ?? planStation(p));
}
const tunnel=(p,edges,long)=>p.f.area>=300 && long>=22 && edges.some(e=>washDoor(e,long)),washDoor=(e,long)=>e.len<long*.6 && e.len>3.6,washFace=(e,long)=>e.len>Math.max(8,long*.6);
/** Builds one; false when the footprint does not suit the trade after all. */
export function buildTrade(sink,p,tile,ctx) {
  const ring=p.reg.ring,g=gradeAlong(tile,ring),edges=ringEdges(ring,p),floor=groundAtFront(tile,edges,g)+.06,front=mainFront(edges);
  if (!tradeStands(p,edges,front)) return false;
  const make={carwash,dealer,autoshop,fire,motel,bank,storage}[p.trade];
  return make(sink,p,tile,{ring,g,edges,floor,front,ctx});
}
const grader=(tile,e)=>s=>{const [x,z]=e.at(s,.4);return tile.height(x,z);};
const name=p=>p.biz?.anchor?.text || (p.biz?.tenants?.length===1?p.biz.tenants[0].text:'') || ownName(p);
function shell(sink,p,tile,{ring,g,edges,floor},top,{code,colour,coping,parapet=.7}) {
  const roof=p.finish.roof ?? {code:2,colour:[.55,.55,.53]};
  flatRoof(sink,{ring,holes:p.b.holes ?? [],y:top-parapet,parapet,code:roof.code,colour:roof.colour,coping,seed:p.seed,frame:p.reg.frame,inner:scale(colour,.8)});
  rooftopUnits(sink,p,ring,top-parapet,p.random,{per:240,max:6});
  for (const e of edges) plinth(sink,e,tile,g.lo-.6,floor,code,colour,p.seed,top);
  sink.colliders.push({type:'prism',ring:ring.map(q=>q.slice()),y0:g.lo-1,y1:top,kind:'building'});
}
const pal=p=>{const q=p.finish.pal ?? {};return {code:q.code ?? p.finish.code ?? WALL.block,colour:q.wall ?? p.finish.colour ?? [.6,.58,.54],coping:q.coping ?? [.4,.4,.4],accent:q.accent ?? q.upper ?? [.3,.4,.55],frame:q.frame ?? [.08,.08,.08]};};

/** Tunnel car wash: a long bay with a door in each end wall, a canopy and the name over the way in, pay lanes before it, vacuums round the lot. */
function carwash(sink,p,tile,o) {
  const {edges,floor,front}=o,c=pal(p),top=tradeTop(p,floor),long=edges.reduce((m,e)=>Math.max(m,e.len),0);
  // The tunnel runs along the long axis: its doors are in the short walls.
  const doors=edges.filter(e=>washDoor(e,long));
  if (!tunnel(p,edges,long)) return washBays(sink,p,tile,o,c,top);
  shell(sink,p,tile,o,top,c);
  const accent=HUES[p.seed%HUES.length],T=sink.buf('bldgTrim'),steel=rgb('#aeb3b6'),id=`b:${p.id}`;
  const entry=doors.slice().sort((a,b)=>(b===front)-(a===front) || (p.lots?.[b.side] ?? 0)-(p.lots?.[a.side] ?? 0) || b.len-a.len)[0];
  // One way through: the way out is the short wall facing away from the way in, if there is one.
  const exit=doors.filter(e=>e!==entry && e.nx*entry.nx+e.nz*entry.nz<-.8).sort((a,b)=>b.len-a.len)[0];
  for (const e of edges) {
    const grade=grader(tile,e);
    wallQuad(sink,e,0,e.len,floor,top,c.code,c.colour,p.seed,{top,floor});
    copingEdge(sink,e,top,c.coping);
    if (e===entry || e===exit) {
      const w=Math.min(4.2,e.len-1.4),s=e.len/2,h=Math.min(3.5,top-floor-1.3),y=Math.min(floor,grade(s))+.02,way=e===entry,f=new Face(e);
      pane(sink,e.F,s,y,w,h,OPEN.dock,[.05,.05,.055],p.seed,1.4);
      // Steel jambs and head round the opening, yellow guards at its foot.
      for (const k of [-1,1]) {
        box(T,e.F,s+k*w/2-(k>0?0:.16),s+k*w/2+(k>0?.16:0),y-.1,y+h,0,.14,steel,METAL,'bud');
        const [x,z]=e.at(s+k*(w/2+.35),.25);
        post(T,x,z,y-.1,y+1.1,.13,.13,8,rgb('#e2b628'),PAINT);
        sink.colliders.push({type:'cylinder',x,z,r:.15,y0:y,y1:y+1.1,kind:'post'});
      }
      box(T,e.F,s-w/2-.16,s+w/2+.16,y+h,y+h+.16,0,.14,steel,METAL,'b');
      f.block(s-w/2-.6,s+w/2+.6,floor,y+h+.3);
      // An arch round each door: the way in in bands of colour with the name on a board across it, the way out in the wash's own.
      const r=w/2+1.3,spring=y+h+.3,ao=way?2.72:.04,deep=way?.55:.4;
      washArch(sink,e,{s,y:Math.min(floor,grade(s-r),grade(s+r)),r,spring,o:ao,colours:way?[accent,rgb('#f2c230'),rgb('#e9e7e2'),rgb('#d8432f')]:[accent,scale(accent,.8)],bar:way?.6:.42,deep});
      f.block(s-r-.7,s+r+.7,floor,top);
      if (way) {
        const b0=spring+.3,b1=spring+1.35,hw=Math.sqrt(Math.max(0,r*r-(b1-spring)**2))-.05;
        box(T,e.F,s-hw,s+hw,b0,b1,ao+.05,ao+deep-.05,rgb('#f4f3ef'),PAINT,'');
        putSign(sink,new Face(e),{text:name(p) || 'CAR WASH',brand:''},[{...band(s-hw+.25,s+hw-.25,b0+.08,b1-.08,{o:ao+deep-.04,wall:[.95,.95,.93],margin:.06}),panel:null}],{h:.75,min:.25,seed:p.seed});
      }
      if (way) {
        // A flat canopy over the way in, its edge in the wash's colour, lit beneath.
        const c0=s-w/2-1.1,c1=s+w/2+1.1,cy=y+h+.45;
        box(T,e.F,c0,c1,cy,cy+.22,0,2.5,rgb('#e4e4e2'),METAL,'b');
        box(T,e.F,c0-.04,c1+.04,cy-.12,cy+.5,2.5,2.62,accent,PAINT,'');
        for (const k of [c0-.04,c1-.08]) box(T,e.F,k,k+.12,cy-.12,cy+.5,0,2.5,accent,PAINT,'');
        for (const u of [c0+.8,c1-.8]) box(sink.buf('bldgTrim','all',false),e.F,u-.09,u+.09,cy-.03,cy,.3,2.2,[.95,.94,.9],[FINISH.lamp,0],'bflru');
        f.block(c0-.1,c1+.1,floor,cy+.55);
        payLanes(sink,e,tile,{accent,id});
      }
    } else if (e.len>8) {
      // Daylight along the tunnel, a band of windows below the coping, and the colour as a stripe under it.
      const n=Math.max(1,Math.round((e.len-2)/3.2));
      for (let i=0;i<n;i++) pane(sink,e.F,1+(e.len-2)*(i+.5)/n,top-2.1,(e.len-2)/n-.35,1.1,OPEN.punched,c.frame,p.seed+i&255,.12);
      box(T,e.F,.2,e.len-.2,top-2.55,top-2.3,0,.05,accent,PAINT,'b');
    }
  }
  // Vacuum stalls round the lot, clear of the lanes in and out.
  const ax=entry.nx,az=entry.nz,mid=entry.at(entry.len/2,0),half=entry.len/2+3;
  vacuums(sink,o.ring,tile,{accent,id,keep:(x,z)=>{const u=(x-mid[0])*ax+(z-mid[1])*az,v=-(x-mid[0])*az+(z-mid[1])*ax;return !(Math.abs(v)<half && u>-long-30 && u<30);}});
  return true;
}
/** Self-service wash: a row of open bays between block piers, driven through from side to side, the pump room among them, a deep band of colour over all. */
function washBays(sink,p,tile,o,c,top) {
  const {edges,floor}=o,T=sink.buf('bldgTrim'),accent=mix(HUES[p.seed%HUES.length],[.3,.3,.3],.3),lot=e=>p.lots?.[e.side] ?? 0,long=edges.reduce((m,e)=>Math.max(m,e.len),0);
  const face=edges.filter(e=>washFace(e,long)).sort((a,b)=>lot(b)-lot(a) || (b===o.front)-(a===o.front) || b.len-a.len)[0];
  if (!face) return false;
  const back=edges.filter(e=>e!==face && e.nx*face.nx+e.nz*face.nz<-.9 && e.len>face.len*.6).sort((a,b)=>b.len-a.len)[0];
  shell(sink,p,tile,o,top,c);
  const lo=Math.min(top-1.25,floor+3.35);
  const band0=Math.max(lo+.1,top-1.35),n=Math.max(1,Math.min(8,Math.floor((face.len-.5)/4.9))),room=n>2?n>>1:-1,pier=rgb('#e9e6df');
  for (const e of edges) {
    const grade=grader(tile,e),open=e===face || e===back;
    wallQuad(sink,e,0,e.len,floor,top,c.code,c.colour,p.seed,{top,floor});
    copingEdge(sink,e,top,scale(accent,.8));
    // The band of colour goes round the whole building.
    if (e.len>2) box(T,e.F,-.12,e.len+.12,band0,top-.05,0,open?.5:.12,accent,METAL,'');
    if (!open) continue;
    const cell=e.len/n;
    for (let i=0;i<n;i++) {
      const s=cell*(i+.5),y=Math.min(floor,grade(s))+.02,own=(e===face?i:n-1-i)===room;
      if (own) {
        pane(sink,e.F,s-.7,floor+.02,1,2.15,OPEN.door,scale(accent,.8),p.seed,.1);
        // The change machine beside the pump room's door.
        if (e===face) {box(T,e.F,s+.35,s+1.15,floor+.75,floor+1.85,0,.16,rgb('#d9dcdd'),METAL,'b');box(sink.near('bldgTrim',FADE.fine),e.F,s+.45,s+1.05,floor+1.5,floor+1.75,.16,.175,accent,[FINISH.paint,FADE.fine],'b');}
      } else pane(sink,e.F,s,y,cell-.85,lo-y-.05,OPEN.dock,[.05,.05,.055],p.seed+i&255,1.4);
    }
    // Piers stand proud of the wall, with a painted foot where bumpers find them.
    for (let i=0;i<=n;i++) {
      const s=Math.max(.22,Math.min(e.len-.22,cell*i)),y=Math.min(floor,grade(s))-.1;
      box(T,e.F,s-.22,s+.22,y,band0,0,.22,pier,PAINT,'bud');
      box(T,e.F,s-.24,s+.24,y,y+1,0,.24,scale(accent,.75),PAINT,'bd');
    }
    if (e===face) {
      const f=new Face(e);
      f.block(0,e.len,floor,band0);
      putSign(sink,f,{text:name(p) || 'CAR WASH',brand:''},[{...band(.6,e.len-.6,band0+.06,top-.12,{o:.52,wall:accent,margin:.05}),panel:null}],{h:.75,seed:p.seed});
    }
  }
  const mid=face.at(face.len/2,0);
  vacuums(sink,o.ring,tile,{accent,id:`b:${p.id}`,keep:(x,z)=>{const u=(x-mid[0])*face.nx+(z-mid[1])*face.nz,v=-(x-mid[0])*face.nz+(z-mid[1])*face.nx;return !(Math.abs(v)<face.len/2+1 && Math.abs(u)<26);}});
  return true;
}
const HUES=['#1f5aa6','#c1272d','#2f8f4e','#e8a21a','#5b2a86'].map(rgb);

/** Showroom: glass to the fascia along the lot, an entry of glass in a brushed frame, the name on the fascia; service doors on the side; stock in rows out front. */
function dealer(sink,p,tile,o) {
  const {edges,floor,front}=o,c=pal(p),top=tradeTop(p,floor),silver=rgb('#d3d6d8'),dark=rgb('#2d3134'),accent=mix(c.accent,[.85,.85,.86],.1);
  shell(sink,p,tile,o,top,{...c,code:WALL.panel,colour:silver,coping:rgb('#8e9295')});
  // Glass where the building looks over pavement (the lot, the street); the way in on the side most of it lies before.
  const paved=e=>{let n=0,k=0;for (let s=1;s<e.len;s+=Math.max(2,e.len/8)) for (const o of [4,9,15]) {k++;if (/parking|road|hard|driveway/.test(tile.surfaceAt?.(...e.at(s,o)) ?? '')) n++;}return k?n/k:0;};
  const open=new Map(edges.map(e=>[e,paved(e)])),entry=edges.filter(e=>e.len>8).sort((a,b)=>open.get(b)+(b===front?.15:0)-open.get(a)-(a===front?.15:0))[0] ?? front;
  const service=edges.filter(e=>e!==entry && e.len>9).sort((a,b)=>(a.role==='side'?0:1)-(b.role==='side'?0:1) || open.get(a)-open.get(b) || b.len-a.len).find(e=>open.get(e)>.2),T=sink.buf('bldgTrim'),id=`b:${p.id}`;
  for (const e of edges) {
    const grade=grader(tile,e);
    if (e===entry || e!==service && e.len>6 && (open.get(e)>.45 || e===front)) {
      wallQuad(sink,e,0,e.len,floor,floor+.3,WALL.concrete,rgb('#8f8b84'),p.seed,{top,floor});
      facadeQuad(sink,e,0,e.len,floor+.3,top-1.25,{floorH:top-1.55-floor,bay:3,style:3,colour:rgb('#56656b'),seed:p.seed});
      wallQuad(sink,e,0,e.len,top-1.25,top,WALL.panel,silver,p.seed,{top,floor});
      box(T,e.F,0,e.len,top-1.3,top-1.18,0,.08,dark,METAL,'b');
      copingEdge(sink,e,top,rgb('#8e9295'));
      // The glass in tall panes, a dark frame at each.
      const n=Math.max(1,Math.round(e.len/3));
      for (let i=0;i<=n;i++) box(T,e.F,e.len*i/n-.05,e.len*i/n+.05,floor+.3,top-1.3,0,.08,dark,METAL,'bu');
      if (e===entry) {
        // A sales office has a door in the glass and a name on the fascia.
        if (p.premises==='dealer') {
          const s=e.len/2;
          pane(sink,e.F,s,floor+.02,Math.min(2.1,e.len*.4),2.48,OPEN.entrance,dark,p.seed,.1);
          putSign(sink,new Face(e),{text:name(p),brand:''},[band(.35,e.len-.35,top-1.15,top-.1,{wall:silver,panel:null,s})],{h:.58,seed:p.seed});
          continue;
        }
        const w=Math.min(8,Math.max(4.5,e.len*.22)),s=Math.max(w/2+1,Math.min(e.len-w/2-1,e.len*(p.seed%2?.35:.65))),f=new Face(e),up=top+2.4;
        const G=(t,yy,q=0)=>e.F(t,yy,q+.5);
        // The entry stands proud of the glass and above the roof: a brushed frame, glass inside it to the head.
        raised(sink,e,s-w/2,s+w/2,{y0:floor-.4,top,up,d:.55,code:WALL.panel,colour:silver,coping:rgb('#9a9ea1'),seed:p.seed,open:{s,w:w-1.1,y:up-1.15}});
        facadeQuad(sink,{...e,F:G},s-w/2+.55,s+w/2-.55,floor+2.67,up-1.15,{floorH:up-1.15-floor-2.67,bay:1.5,style:3,colour:rgb('#4f5d63'),seed:p.seed});
        pane(sink,G,s,floor+.02,Math.min(3.2,w-1.4),2.65,OPEN.entrance,dark,p.seed,.1);
        box(T,e.F,s-w/2+.5,s+w/2-.5,up-1.2,up-1.1,.45,.58,accent,PAINT,'b');
        sink.colliders.push({type:'prism',ring:[e.at(s-w/2,0),e.at(s+w/2,0),e.at(s+w/2,.6),e.at(s-w/2,.6)],y0:floor,y1:up,kind:'building'});
        f.block(s-w/2-.2,s+w/2+.2,floor,up+.1);
        // The name on the head of the portal, over the glass, and again along the fascia.
        if (name(p)) putSign(sink,new Face(e),{text:name(p),brand:''},[band(s-w/2+.35,s+w/2-.35,up-1.05,up-.32,{o:.56,wall:silver,panel:null,margin:.08})],{h:.72,seed:p.seed});
        putSign(sink,f,{text:name(p),brand:''},[band(.5,s-w/2-.5,top-1.15,top-.1,{wall:silver,panel:null}),band(s+w/2+.5,e.len-.5,top-1.15,top-.1,{wall:silver,panel:null})],{h:.8,seed:p.seed});
        displayRows(sink,e,tile,{id});
        dealerFront(sink,e,tile,{id,s,w});
      } else if (e.len>12 && name(p)) {
        const f=new Face(e);
        putSign(sink,f,{text:name(p),brand:''},[band(.5,e.len-.5,top-1.15,top-.1,{wall:silver,panel:null,s:e.len/2})],{h:.8,seed:p.seed});
      }
    } else if (e===service && p.f.area>=300) {
      wallQuad(sink,e,0,e.len,floor,top,WALL.panel,silver,p.seed,{top,floor});
      copingEdge(sink,e,top,rgb('#8e9295'));
      const n=Math.max(1,Math.min(8,Math.floor((e.len-3)/4.4)));
      for (let i=0;i<n;i++) {const s=2+4.4*(i+.5);pane(sink,e.F,s,Math.min(floor,grade(s))+.03,3.4,Math.min(4,top-floor-1.3),OPEN.garageLite,[.7,.71,.72],p.seed+i&255,.15);}
      // The service drive: a canopy over the first doors.
      const c1=Math.min(e.len-1,2+4.4*Math.min(n,2)),cy=floor+Math.min(4.5,top-floor-.9);
      box(T,e.F,1.5,c1,cy,cy+.4,0,4,silver,METAL,'b');
      box(T,e.F,1.46,c1+.04,cy-.1,cy+.55,4,4.1,accent,PAINT,'');
      for (let i=0;i<Math.min(n,2);i++) {
        const at=2+4.4*(i+.5);
        box(sink.buf('bldgTrim','all',false),e.F,at-1.4,at+1.4,cy-.025,cy,1.75,1.95,[.95,.94,.9],[FINISH.lamp,0],'bflru');
      }
      sink.colliders.push({type:'prism',ring:[e.at(1.5,0),e.at(c1,0),e.at(c1,4.1),e.at(1.5,4.1)],y0:cy-.1,y1:cy+.55,kind:'canopy',material:'metal'});
      const f=new Face(e);
      f.block(0,e.len,floor,cy+.6);
      putSign(sink,f,{text:'SERVICE',brand:''},[band(1,e.len-1,cy+.65,top-.3,{wall:silver,panel:null,s:2+n*2.2})],{h:.55,seed:p.seed});
    } else backWall(sink,p,e,{floor,top,pal:{...c,wall:silver,code:WALL.panel},random:p.random,seed:p.seed,grade,kind:'retail'});
  }
  return true;
}

/** Repair shop: an office door and window at one end, then a row of service doors, a sign band over all. */
function autoshop(sink,p,tile,o) {
  const {edges,floor,front}=o,c=pal(p),top=tradeTop(p,floor),n=Math.floor((front.len-3)/4.2);
  if (n<1) return false;
  shell(sink,p,tile,o,top,c);
  for (const e of edges) {
    const grade=grader(tile,e);
    if (e!==front) {backWall(sink,p,e,{floor,top,pal:{...c,wall:c.colour},random:p.random,seed:p.seed,grade,kind:'retail'});if (e.role!=='rear') copingEdge(sink,e,top,c.coping);continue;}
    wallQuad(sink,e,0,e.len,floor,top,c.code,c.colour,p.seed,{top,floor});
    copingEdge(sink,e,top,c.coping);
    const doors=Math.min(n,8),office=e.len-doors*4.2,left=p.seed%2===0,o0=left?0:e.len-office,b0=left?office:0,f=new Face(e),dh=Math.min(3.6,top-floor-1.1);
    pane(sink,e.F,o0+.99,floor+.02,1,2.15,OPEN.doorLite,c.frame,p.seed,.12);
    const lite=Math.min(2.6,office-2.2);
    if (office>3) shopPane(sink,e.F,floor,p.seed)(o0+1.83+lite/2,floor+.8,lite,1.4,OPEN.store,c.frame,p.seed,.12);
    for (let i=0;i<doors;i++) {const s=b0+4.2*(i+.5);pane(sink,e.F,s,Math.min(floor,grade(s))+.03,3.2,dh,(i%3===2?OPEN.garage:OPEN.garageLite)+32*2,[.82,.82,.8],p.seed+i&255,.14);}
    f.block(0,e.len,floor,floor+dh+.12);
    putSign(sink,f,{text:name(p),brand:''},[band(.3,e.len-.3,floor+dh+.15,top-.2,{wall:c.colour,s:e.len/2})],{h:.65,seed:p.seed});
  }
  return true;
}

/** Fire station: tall apparatus doors in brick, a flag, the station's name. */
const bayCount=span=>Math.max(1,Math.min(5,Math.floor((span-3.1)/5.1)));
// Raw map names still carry station numbers and "Volunteer", fields
// which can disappear from the short tenant label used in a strip mall.
export function stationName(p) {
  const who=p.biz?.anchor ?? (p.biz?.tenants?.length===1?p.biz.tenants[0]:null);
  const building=plain(p.b.name),place=plain(who?.place?.name || who?.text);
  if (!building) return place;
  if (!/\b(?:volunteer|vol\.?|vfd)\b/i.test(place) || /\d/.test(building)) return building;
  const stem=s=>s.toLowerCase().replace(/\b(?:volunteer|vol\.?|vfd|fire|station|department|dept|company|co)\b|[^a-z0-9]/g,'');
  return stem(place)===stem(building)?place:building;
}

/** The public door and the bays must share a single clear wall. A return
 * on the corner may be nearer the road but is too short for the engines. */
export function planStation(p,sides,edges=ringEdges(p.reg.ring,p)) {
  const [u0,v0,u1,v1]=p.reg.box,target=bayCount(Math.min(u1-u0,v1-v0));
  let front=null,best=-1;
  for (const e of edges) {
    if (e.len<7.8 || e.facing<.86) continue;
    const side=sides?.[e.side],street=side?.street;
    if (side && side.party>side.len*.35 || e.side!==p.front && !(street?.weight>.7 && street.d<48)) continue;
    // A jog or wing can split the street wall. Prefer a clear run for
    // the bays that fit across the narrow dimension of the hall, then
    // the planned street. Extra length beyond that adds no capacity.
    const score=2*Math.min(target,bayCount(e.len))+(e.side===p.front?1:0)+e.len/(1+e.len);
    if (score>best) {front=e;best=score;}
  }
  if (!front) return null;
  const e=front,span=e.len,room=span-3.1;
  const count=bayCount(span),step=Math.min(5.5,room/count);
  const left=p.seed%2===0,width=count*step,start=left?span-width-.35:.35;
  const office=left?start/2:(start+width+span)/2,[x,z]=e.at(office);
  const [cx,cz]=e.at(start+width/2);
  const apron={x:cx,z:cz,dirX:e.nx,dirZ:e.nz,width:width-.45};
  return {edge:e.i,side:e.side,...e.part,count,step,start,office,apron,door:{x,z,dirX:e.nx,dirZ:e.nz}};
}

/** The bottom of the roof. Only the clearance
 * needed under a door limits the wall height on a surveyed station. */
export function stationShell(p,floor) {
  // A hall with a mapped gable but no pitch is a shallow long span.
  // Do not raise the ridge above a mapped height to fit a house pitch.
  const width=Math.min(p.reg.box[2]-p.reg.box[0],p.reg.box[3]-p.reg.box[1]);
  const slope=p.b.height?Math.min(.22,Math.max(0,p.b.height-4.05)*2/width):.22;
  const pitch=measuredPitch({...p,trade:'',district:{pitch:slope}},floor,{least:4.05,over:.32});
  const top=pitch?floor+pitch.eave:p.obs?.good || p.b.height?wallTop(p,floor,4.05):tradeTop(p,floor);
  const mapped=p.b.facadeColor || p.b.facadeMaterial;
  const code=mapped?p.finish.pal?.code ?? p.finish.code ?? WALL.brick:WALL.brick;
  const colour=mapped?p.finish.pal?.wall ?? p.finish.colour ?? p.style.wall:rgb('#884f40');
  return {pitch,top,code,colour};
}

function fire(sink,p,tile,o) {
  const station=p.station ?? planStation(p);
  if (!station) return false;
  const {edges,floor,g,ring}=o,{edge}=station;
  const {pitch,top,code,colour}=stationShell(p,floor),trim=rgb('#d8d2c4'),frame=rgb('#423f3c');
  if (pitch) {
    emitPitch(sink,p,floor,pitch,{style:p.style,code,colour,seed:p.seed});
    for (const e of edges) plinth(sink,e,tile,g.lo-.6,floor,code,colour,p.seed,top);
    sink.colliders.push({type:'prism',ring:ring.map(q=>q.slice()),y0:g.lo-1,y1:top,kind:'building'});
  } else shell(sink,p,tile,o,top,{code,colour,coping:trim});
  for (const e of edges) {
    wallQuad(sink,e,0,e.len,floor,top,code,colour,p.seed,{top,floor});
    if (!pitch) copingEdge(sink,e,top,trim,{h:.18,o:.06});
    if (e.i!==edge) {
      // Keep the apparatus room clear. Group the watch room windows.
      if (e.len>7) {
        const n=Math.min(3,Math.floor((e.len-3)/2.4));
        for (let i=0;i<n;i++) pane(sink,e.F,e.len/2+(i-(n-1)/2)*2.35,floor+1.05,2.05,1.42,OPEN.pair,frame,p.seed+i&255,.14);
      }
      continue;
    }
    const screen=falseFront(sink,p,e,floor,pitch,colour);
    stationFront(sink,p,tile,e,floor,top,colour,station,screen);
  }
  return true;
}

/** Fit the same apparatus doors to a whole wall or an exposed section of a wing. */
export function stationFront(sink,p,tile,e,floor,top,colour,station,screen=null) {
  const {start,step,count,office}=station,trim=rgb('#d8d2c4'),frame=rgb('#423f3c');
  const T=sink.buf('bldgTrim'),shutter=rgb('#d4d3cc'),steel=rgb('#686763');
  const grade=grader(tile,e),f=new Face(e),end=start+step*count;
  const drive=tile.drivePlan?.drives.find(d=>d.kind==='fire' && d.id===p.id);
  if (drive) {
    civicFlag(sink,p,tile,e,office,top-floor);
    // Only mark a mapped parking prohibition. Lay the lettering across
    // the concrete on the station side, well clear of the pavement.
    if (drive.keepClear && drive.at?.run>6 && drive.width>=8) {
      const d=drive.at.run-2.5;
      const paint=(s,h)=>{
        const [x,z]=e.at(s,d-h);
        return [x,tile.height(x,z)+.035,z];
      };
      lettering(sink,paint,(start+end)/2,0,.77,'KEEP CLEAR',rgb('#f5f0df'),7);
    }
  }
  const head=Math.min(floor+4.35,top-.87),width=Math.min(4.15,step-.78);
  for (let i=0;i<count;i++) {
    const s=start+step*(i+.5),y=Math.max(floor-.45,Math.min(head-3,grade(s)+.025));
    const l=s-width/2,r=s+width/2;
    pane(sink,e.F,s,y,width,head-y,OPEN.garageLite+2*MUNTIN,shutter,p.seed,.24);
    if (!drive) apron(sink,e.F,s,y,width,'dock');
    for (const a of [l-.13,r]) box(T,e.F,a,a+.13,y-.12,head,0,.105,steel,METAL,'bud');
  }
  const inset=(step-width)/2-.19;
  box(T,e.F,start+inset,end-inset,head,head+.15,0,.16,trim,CONC,'b');
  f.block(start,end,floor,head+.17);
  pane(sink,e.F,office,floor+.02,1.22,2.28,OPEN.doorLite,frame,p.seed,.16);
  const hw=Math.min(1.12,office-.15,e.len-office-.15);
  box(T,e.F,office-hw,office+hw,floor+2.45,floor+2.61,0,.83,steel,METAL,'b');
  f.block(office-hw,office+hw,floor,floor+2.65);
  const field={wall:colour,panel:null,margin:.06};
  const label=stationName(p);
  const regions=screen?[band(.55,e.len-.55,screen.bottom,screen.top,{...field,o:screen.o})]:
    [band(start,end,head+.18,top-.22,field),
    band(office<start?.25:end,office<start?start:e.len-.25,floor+2.7,top-.22,field)];
  const write=text=>putSign(sink,f,{text,brand:''},regions,{h:.56,seed:p.seed});
  if (label && !write(label) && /\bdepartment\b/i.test(label)) write(label.replace(/\bdepartment\b/i,'Dept.'));
}

// A landing, then a continuous flight. The sloping soffit and the two
// cheeks join the tread noses, replacing disconnected floating blocks.
function motelFlight(T,F,s0,dir,deck,run,y,floor,colour,rail) {
  const landing=.8,count=15,rise=(y-floor)/count,step=(run-landing)/(count-1);
  const slope=t=>y-(t-landing)*rise/step,outer=deck+1.3;
  const G=(t,h,z)=>F(s0+dir*t,h,dir>0?z:deck+outer-z);
  const underside=scale(colour,.64),tread=scale(colour,.87);
  for (let i=0;i<count;i++) {
    const a=i?landing+(i-1)*step:0,b=landing+i*step,top=y-i*rise;
    const lo=top-.21,hi=i?lo+rise:lo;
    const l=G(a,top,deck),r=G(b,top,deck),p=G(a,top,outer),q=G(b,top,outer);
    polygon(T,[p,q,r,l],tread,null,CONC);
    polygon(T,[r,q,G(b,top-rise,outer),G(b,top-rise,deck)],colour,null,CONC);
    polygon(T,[G(a,hi,outer),G(b,lo,outer),q,p],colour,null,CONC);
    polygon(T,[G(b,lo,deck),G(a,hi,deck),l,r],colour,null,CONC);
  }
  box(T,G,0,landing,y-.21,y,deck,outer,underside,CONC,'bfru');
  polygon(T,[G(landing,y-.21,deck),G(run,floor+rise-.21,deck),G(run,floor+rise-.21,outer),G(landing,y-.21,outer)],underside,null,CONC);
  const at=dir>0?outer-.06:deck+.06;
  const H=(t,h,z)=>G(t,h+(t<=landing?y:slope(t)),z);
  for (const t of [.04,landing,landing+7*step,run-.04]) {
    const base=t<=landing?y:slope(t);
    box(T,G,t-.025,t+.025,base-.15,base+.93,at-.025,at+.025,rail,PAINT,'ud');
  }
  box(T,H,0,landing,.93,.99,at-.035,at+.035,rail,PAINT,'r');
  box(T,H,landing,run,.93,.99,at-.035,at+.035,rail,PAINT,'l');
}

/** Motel: rooms off an open walk, a gallery and stair at each end where it has two floors. */
function motel(sink,p,tile,o) {
  // The rooms look out of a long side, whichever wall the street sees: the one over the lot.
  const long=o.edges.filter(e=>e.len>=16).sort((a,b)=>b.len*(1+(p.lots?.[b.side] ?? 0)+(b===o.front?.25:0))-a.len*(1+(p.lots?.[a.side] ?? 0)+(a===o.front?.25:0)))[0];
  if (!long) return false;
  const {edges,floor}=o,front=o.front.len<16 || o.front.len<long.len*.6?long:o.front,c=pal(p),top=tradeTop(p,floor),fh=2.9,levels=Math.round((top-floor-.8)/fh),room=3.9;
  shell(sink,p,tile,o,top,{...c,parapet:.6});
  const T=sink.buf('bldgTrim'),N=sink.near('bldgTrim',FADE.trim),deck=1.9,rail=rgb('#e3e0d8'),doors=mix(c.accent,[.35,.25,.2],.3);
  for (const e of edges) {
    const grade=grader(tile,e);
    wallQuad(sink,e,0,e.len,floor,top,c.code,c.colour,p.seed,{top,floor});
    copingEdge(sink,e,top,c.coping);
    if (e!==front && !(e.len>16 && (p.lots?.[e.side] ?? 0)>.3)) continue;
    const n=Math.floor((e.len-1)/room),a=(e.len-n*room)/2;
    for (let k=0;k<levels;k++) for (let i=0;i<n;i++) {
      const s=a+room*(i+.5),y=floor+k*fh;
      sink.claims.storey=k;
      pane(sink,e.F,s-.9,y+.02,.95,2.1,OPEN.door,doors,p.seed+i&255,.08);
      pane(sink,e.F,s+.6,y+.9,1.5,1.15,OPEN.slider,c.frame,p.seed+i*3&255,.1);
      sink.claims.storey=0;
      if (!k && i%2===0) sink.instance('bldgWallPack',...(([x,z])=>[x,y+2.35,z])(e.at(s+1.7,.05)),Math.atan2(e.nx,e.nz));
    }
    if (levels>1) {
      // The gallery: deck on posts, a rail, stairs at both ends.
      const y=floor+fh;
      box(T,e.F,.2,e.len-.2,y-.25,y,0,deck,scale(c.colour,.9),CONC,'b');
      for (let i=0;i<=n;i++) {
        const s=Math.min(e.len-.35,a+room*i),[x,z]=e.at(s,deck-.15),gy=tile.height(x,z);
        box(T,e.F,s-.1,s+.1,gy-.2,top-.6,deck-.25,deck-.05,rail,PAINT,'ud');
        sink.colliders.push({type:'cylinder',x,z,r:.14,y0:gy,y1:top,kind:'post'});
      }
      box(T,e.F,.2,e.len-.2,top-.6,top-.45,0,deck+.1,c.coping,METAL,'');
      // Leave each landing open. The baluster cutout is only available
      // on the near material, with the handrail defining the far silhouette.
      box(T,e.F,1,e.len-1,y+.95,y+1.02,deck-.08,deck-.02,rail,PAINT,'');
      box(N,e.F,1,e.len-1,y,y+.95,deck-.06,deck-.04,rail,[FINISH.balusters,FADE.trim],'lrud');
      for (const end of [0,1]) {
        const s0=end?e.len-.2:.2,dir=end?-1:1,run=4.2;
        motelFlight(T,e.F,s0,dir,deck,run,y,floor,c.colour,rail);
        const sx=s0+dir*run/2,[x,z]=e.at(sx,deck+.7);
        sink.colliders.push({type:'prism',ring:[[s0,deck+.1],[s0+dir*run,deck+.1],[s0+dir*run,deck+1.3],[s0,deck+1.3]].map(([s,q])=>e.at(s,q)),y0:floor-.2,y1:floor+fh,kind:'steps',x,z});
      }
      sink.colliders.push({type:'prism',ring:[[.2,0],[e.len-.2,0],[e.len-.2,deck],[.2,deck]].map(([s,q])=>e.at(s,q)),y0:y-.25,y1:y,kind:'deck'});
    } else box(T,e.F,0,e.len,floor+2.6,floor+2.8,0,1.6,c.coping,METAL,'b');
    if (e===front) {
      const f=new Face(e);
      f.block(0,e.len,floor,levels>1?top-.4:floor+2.85);
      putSign(sink,f,{text:name(p),brand:''},[band(.5,e.len-.5,levels>1?top-.45:floor+2.9,top-.15,{wall:c.colour,s:e.len*.5})],{h:.55,seed:p.seed});
    }
    void grade;
  }
  return true;
}

/** Bank: the branch's own front, and a roof over drive-up lanes on its side with a tube station in each. */
function bank(sink,p,tile,o) {
  const {edges,floor,front}=o,c=pal(p),top=tradeTop(p,floor);
  const side=edges.filter(e=>e.role==='side' && e.len>6).sort((a,b)=>(p.lots?.[a.side] ?? 0)-(p.lots?.[b.side] ?? 0))[0];
  shell(sink,p,tile,o,top,c);
  for (const e of edges) {
    const grade=grader(tile,e);
    if (e===front) {
      wallQuad(sink,e,0,e.len,floor,top,c.code,c.colour,p.seed,{top,floor});
      copingEdge(sink,e,top,c.coping);
      const f=new Face(e),s=e.len/2;
      const display=shopPane(sink,e.F,floor,p.seed);
      display(s,floor+.02,1.9,2.4,OPEN.entrance,c.frame,p.seed,.2);
      for (const k of [-1,1]) if (e.len>9) display(s+k*Math.min(4,e.len*.28),floor+.7,Math.min(2.8,e.len*.18),1.9,OPEN.store,c.frame,p.seed,.14);
      f.block(0,e.len,floor,floor+2.7);
      putSign(sink,f,{text:name(p),brand:p.biz?.anchor?.brand ?? ''},[band(.4,e.len-.4,floor+2.75,top-.25,{wall:c.colour})],{h:.7,seed:p.seed});
      continue;
    }
    backWall(sink,p,e,{floor,top,pal:{...c,wall:c.colour},random:p.random,seed:p.seed,grade,kind:'pad'});
    if (e.role!=='rear') copingEdge(sink,e,top,c.coping);
    if (e!==side) continue;
    // Drive-up: two to four lanes of 3.4 m beside the wall, a roof on posts, a kiosk between lanes.
    const lanes=Math.max(2,Math.min(4,Math.floor(e.len/3.4))),span=lanes*3.4,s0=(e.len-Math.min(e.len,10))/2,s1=e.len-s0,y=floor+4.3,T=sink.buf('bldgTrim');
    let open=true;
    for (const d of [2,span-1]) for (const s of [s0+1,s1-1]) if (/building|road|water/.test(tile.surfaceAt?.(...e.at(s,d)) ?? '')) open=false;
    if (!open) continue;
    box(T,e.F,s0,s1,y,y+.6,0,span+.3,c.coping,METAL,'b');
    for (let k=1;k<=lanes;k++) {
      const d=k*3.4-.15;
      box(T,e.F,s0+1.7,s1-1.7,y-.02,y,d-1.61,d-1.4,[.85,.8,.7],[FINISH.lamp,0],'bflru');
      for (const s of [s0+.4,s1-.4]) {const [x,z]=e.at(s,d),gy=tile.height(x,z);box(T,e.F,s-.2,s+.2,gy-.2,y,d-.2,d+.2,c.colour,CONC,'ud');sink.colliders.push({type:'cylinder',x,z,r:.25,y0:gy,y1:y,kind:'post'});}
      if (k<lanes) {
        const [x,z]=e.at((s0+s1)/2,d),gy=tile.height(x,z),G=(s,h,q)=>e.F((s0+s1)/2+s,h,d+q);
        box(T,G,-1.2,1.2,gy,gy+.16,-.35,.35,[.7,.69,.66],CONC,'d');
        box(T,G,-.25,.25,gy+.16,gy+1.55,-.22,.22,rgb('#3a4b5c'),PAINT,'d');
        // A glazed intercom on both sides with a metal pass drawer below.
        box(T,G,-.18,.18,gy+1.1,gy+1.42,-.23,.23,[.05,.05,.06],[FINISH.glass,0],'lrud');
        box(T,G,-.16,.16,gy+.9,gy+.98,-.32,.32,[.38,.39,.4],METAL,'');
        strut(sink.near('bldgTrim',FADE.fine),G(0,gy+1.55,0),G(0,y,0),.06,[.6,.6,.6],[FINISH.metal,FADE.fine]);
        sink.colliders.push({type:'cylinder',x,z,r:.4,y0:gy,y1:gy+1.6,kind:'post'});
      }
    }
  }
  void luminance;
  return true;
}

/** Rented storage under one roof: a glass corner with rolling doors on show at every floor, ribbed walls over a masonry foot, false doors in the owner's colour, loading bays. */
function storage(sink,p,tile,o) {
  const {edges,floor,front}=o,k=p.seed,top=tradeTop(p,floor),levels=storeLevels(top-floor),brand=recipeById(p.biz?.anchor?.brand ?? ''),accent=brand?.panel?rgb(brand.panel):mix(HUES[k%HUES.length],[.28,.28,.28],.25);
  if (front.len<11) return false;
  const c=pal(p),brick=c.code===WALL.brick,skinCode=brick?WALL.brick:WALL.metal,skin=brick?c.colour:[rgb('#d3cab8'),rgb('#c9ccca'),rgb('#b8a892')][k%3],foot=brick?scale(c.colour,.72):k%2?rgb('#8a5a48'):rgb('#9a9186'),footCode=brick || k%2?WALL.brick:WALL.block,T=sink.buf('bldgTrim'),fh=(top-floor-1.1)/levels,D=.9;
  shell(sink,p,tile,o,top,{...c,code:skinCode,colour:skin,coping:scale(accent,.7)});
  const w=Math.min(9,Math.max(6,front.len*.24)),left=(p.lots?.[front.side] ?? 0)>.1?k%2===0:!(k%2),t0=left?.3:front.len-w-.3,t1=t0+w,up=top+1.5;
  for (const e of edges) {
    const grade=grader(tile,e),lo=floor+Math.min(3.1,(top-floor)*.42);
    wallQuad(sink,e,0,e.len,floor,lo,footCode,foot,p.seed,{top,floor});
    wallQuad(sink,e,0,e.len,lo,top,skinCode,skin,p.seed,{top,floor});
    copingEdge(sink,e,top,scale(accent,.7));
    if (e.len>4) box(sink.buf('bldgTrim','all',false),e.F,0,e.len,lo-.06,lo+.14,0,.06,scale(accent,.8),PAINT,'bd');
    if (e.role==='rear' || e.len<9) continue;
    // Shutters set in the upper floors as if every unit opened to the street: the sign all of these buildings give.
    const a=e===front && left?t1+1:1,b=e===front && !left?t0-1:e.len-1,n=Math.max(0,Math.floor((b-a)/4.6));
    for (let i=0;i<n;i++) for (let l=1;l<levels;l++) if (n<5 || (i+(k&3))%2===0) pane(sink,e.F,a+(b-a)*(i+.5)/n,floor+l*fh+.45,2.7,Math.min(2.2,fh-.8),OPEN.garage,accent,p.seed+i&255,.1);
    // At the ground the doors are real.
    const bays=Math.min(e===front?2:Math.floor(n*.7),8);
    for (let i=0;i<bays;i++) {
      const s=a+(b-a)*(i+.5)/Math.max(1,n),y=Math.min(floor,grade(s))+.03;
      if (!/building|water/.test(tile.surfaceAt?.(...e.at(s,1.5)) ?? '')) pane(sink,e.F,s,y,2.9,Math.min(2.6,lo-y-.25),OPEN.garage,accent,p.seed+i*3&255,.12);
    }
  }
  // The corner: glass from floor to floor with shutters standing behind it, a lid in the owner's colour, the office door at its foot.
  const e=front,F=(s,y,q=0)=>e.F(s,y,q+D),dark=rgb('#2b2f33');
  for (const [s,turn] of [[t0,1],[t1,-1]]) facadeQuad(sink,{F:(q,y)=>e.F(s,y,turn>0?q:D-q)},0,D,floor-.3,up-1.1,{floorH:fh,bay:1.4,style:3,colour:rgb('#55636a'),seed:p.seed});
  const clear=!/building|road/.test(tile.surfaceAt?.(...e.at((t0+t1)/2,D+1)) ?? '');
  if (!clear) return true;
  for (let l=0;l<levels;l++) {
    const y=floor+l*fh,hi=l===levels-1?up-1.1:y+fh;
    if (l) for (let i=0;i<2;i++) {
      const s=t0+w*(i+.5)/2;
      box(T,F,s-1.35,s+1.35,y+.35,y+Math.min(2.6,fh-.45),-.3,-.12,accent,PAINT,'b');
      for (let r=1;r<6;r++) box(sink.near('bldgTrim',FADE.fine),F,s-1.33,s+1.33,y+.35+r*.36,y+.39+r*.36,-.12,-.1,scale(accent,.7),[FINISH.paint,FADE.fine],'b');
    }
    box(T,F,t0,t1,y+(l?-.12:-.3),y+(l?.16:.12),-.3,.03,dark,METAL,'b');
    // The glass in panes between dark bars; the shutters are read against it.
    for (let i=0;i<=4;i++) {const s=t0+w*i/4;box(T,F,s-.05,s+.05,y,hi,-.04,.05,dark,METAL,'bud');}
    if (!l) {
      pane(sink,F,(t0+t1)/2,floor+.02,1.9,2.35,OPEN.entrance,dark,p.seed,.1);
      for (const q of [-1,1]) shopPane(sink,F,floor,p.seed)((t0+t1)/2+q*w*.33,floor+.15,w*.25,2.3,OPEN.store,dark,p.seed+q&255,.1);
      wallQuad(sink,{...e,F},t0,t1,floor+2.4,floor+fh,WALL.panel,scale(accent,.9),p.seed,{top:up,floor});
    } else facadeQuad(sink,{...e,F:(s,yy,q=0)=>F(s,yy,q-.32)},t0,t1,y,hi,{floorH:hi-y,bay:w/4,style:3,colour:rgb('#6c7a80'),seed:p.seed});
  }
  box(T,e.F,t0-.25,t1+.25,up-1.1,up,-.5,D+.25,accent,PAINT,'');
  sink.colliders.push({type:'prism',ring:[e.at(t0,0),e.at(t1,0),e.at(t1,D),e.at(t0,D)],y0:floor-.3,y1:up,kind:'building'});
  const f=new Face(e),text={text:name(p) || 'SELF STORAGE',brand:''};
  putSign(sink,new Face(e),text,[{...band(t0,t1,up-1.02,up-.08,{o:D+.27,wall:accent,margin:.08}),panel:null}],{h:.7,seed:p.seed});
  f.block(t0-.4,t1+.4,floor,up);f.block(0,e.len,floor,top-1.15);
  putSign(sink,f,text,[band(.5,e.len-.5,top-1.1,top-.12,{wall:skin,panel:null})],{h:.75,seed:p.seed});
  return true;
}
