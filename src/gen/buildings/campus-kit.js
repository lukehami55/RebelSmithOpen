// Walls, ways in and roof fittings of university and other large public buildings (campus.js says which and of what age).
// One pure layout per stretch of wall, campusWall(), is drawn by the near and the far shell alike.
import {rng,hashPoint,hashString,pick,weighted} from '../../core/rng.js';
import {ROOFS,WALLS,rgb,nearest} from './palette.js';
import {ROOF,WALL,FINISH,tileTone,mix,scale,mappedWall} from './style.js';
import {polygon,box,post} from './mesh.js';
import {pane,OPEN} from './openings.js';
import {grid,panel,trim} from './parts-emit.js';
import {pediment} from './sanctuary.js';
import {chapterDoor,chapterLook,chapterTrim,drawShutters} from './chapter.js';
import {lettering,against} from './signs.js';
import {plain} from '../brands/names.js';
import {inside,edgeDistance,orientedBox} from './poly.js';
import {storey} from './campus.js';
import {kindSaid,wallOdds} from './wall-stock.js';

const CLAD={[WALL.brick]:16,[WALL.panel]:32,[WALL.concrete]:48,[WALL.stone]:48};
// Facade grids by name (shaders/facade.js).
const PAIR=1,RIBBON=2,CURTAIN=3,PIERS=4,LOFT=5,PANELLED=11,SASH=12,STRIP=13,TWIN=14,SLOTS=15;
const PRECAST=['#d6cfc0','#c9c1b0','#bdb5a6','#cdc8bd'].map(rgb),METALS=['#8e9294','#5a5f64','#a9aca9','#6b5d50','#777b7c'].map(rgb),DARK=rgb('#3a3d40'),PALE=rgb('#d9d5ca');
const OPENHALL=/^(rec|arts|plant|museum)$/,CLAY=['#6b3b30','#754537','#5f372e','#804f3e','#6f443a','#875c4a'].map(rgb),SILVER=['#7f8b91','#96a0a1','#6b767b','#a9b0ae','#59646a'].map(rgb);

/** One university buys one brick for a hundred years: the family of its walls, by its region and its ground, 2.4 km at a time. */
export function stockOf(p) {
  const {lat=40,lon=-90}=p.f.region ?? {},ground=p.f.zone?.campus,random=rng(typeof ground==='string'?hashString(ground):hashPoint(Math.floor(p.f.fix[0]/2400),Math.floor(p.f.fix[1]/2400),61)),odds=wallOdds(lat,lon);
  // Where nothing on the ground is mapped a campus takes what leads round about: a throw for all halls together would be wrong for all of them at once.
  // On a real one five halls in six are of the same. But what leads round about is the campus' own kind four times in five only where it leads by a third,
  // and one time in three where it leads by a tenth: the closer the second comes, the more halls choose their own, for a mixed campus is less wrong than one all of the wrong stone.
  // The two bricks count as one there: a campus torn between red and tan is still one of brick (78 halls in a hundred of the right one of brick, stone and plaster, 77 else).
  const kind=odds.indexOf(Math.max(...odds)),[a,b]=(kind<2?[odds[0]+odds[1],odds[2],odds[3]]:[...odds]).sort((a,b)=>b-a);
  return {odds,agree:Math.min(1,(a-b)/.35)*.85,kind,shade:random(),stone:pick(random,PRECAST)};
}
export const wallFrom=(i,k)=>i===0?{code:WALL.brick,colour:WALLS.brick[Math.floor(k*WALLS.brick.length)]}:i===1?{code:WALL.brick,colour:WALLS.brickTan[Math.floor(k*WALLS.brickTan.length)]}:
  i===2?{code:WALL.stone,colour:WALLS.ashlar[Math.floor(k*WALLS.ashlar.length)]}:{code:WALL.stucco,colour:WALLS.stuccoLight[Math.floor(k*WALLS.stuccoLight.length)]};

const SHOWN=/\b(cent(er|re)|complex|commons|union|institute)\b/i;
const SHEETS=['#b9bcb8','#a7a9a6','#cfccc2','#8f979c','#d8d7d1'].map(rgb),floors1=c=>c.n<=2;
/** The dress of one building, settled once in the plan. c: {use, age, on, n (storeys), h}. */
export function campusLook(p,c) {
  const random=rng((p.f.seed^0x6ca9)>>>0),stock=stockOf(p),said=mappedWall(p.b),{use,age,told}=c;
  // Where brick leads, those that choose their own are of the other brick more often than of stone or plaster: on 108 tagged campuses 77 halls in a hundred come out right so, 76 else.
  const same=c.on && random()<(told!=null?.9:stock.agree),k=random();
  let wall=wallFrom(same?told ?? stock.kind:weighted(random,stock.odds.map((w,i)=>[i,stock.kind<2 && i>1?w/2:w])),same?Math.min(.999,Math.max(0,stock.shade+(k-.5)*.3)):k);
  // Before the war the grand ones were of stone; city halls and courthouses more often than not.
  const grand=age==='old' && use==='main' && random()<(told!=null?0:c.on?.3:.6);
  if (grand) wall=wallFrom(2,k);
  if (age==='mid' && !c.on && random()<.4) wall={code:WALL.concrete,colour:pick(random,PRECAST)};
  // In a town a building keeps the wall its own kit gave it, from the map and the photo.
  if (c.town && p.finish?.colour && p.finish.code!=null) wall={code:p.finish.code===WALL.eifs?WALL.stucco:p.finish.code,colour:p.finish.colour};
  if (p.district?.adobe) wall={code:WALL.stucco,colour:pick(random,WALLS.adobe)};
  if (said?.clad || said?.colour) {
    const kind=said.clad?null:kindSaid(p.b),code=WALL[said.clad] ?? (kind===null?wall.code:wallFrom(kind,0).code),list=code===WALL.brick?[...WALLS.brick,...WALLS.brickTan]:code===WALL.stone?WALLS.ashlar:code===WALL.concrete?PRECAST:WALLS.commercial;
    wall={code,colour:said.colour?nearest(list,said.colour):code===wall.code?wall.colour:pick(random,list)};
  }
  // Halls to play a whole field under one roof are sheds: ribbed metal over a wall of masonry as high as a ball is thrown.
  // Which halls of today open up in glass: those named a centre, commons, union or institute, and none under a pitched roof. Tall ones are of glass
  // all over, low ones have one tall piece of it; the others have windows in a wall (photos of dated halls: tools/housing/halls/README.md).
  const pitched=p.obs?.good?!p.obs.flat && p.obs.pitch>8:/gabled|hipped|gambrel|mansard/.test(p.b.roofShape ?? '');
  const open=age==='new' && !c.greek && !pitched && /^(union|library|class|main|lab|rec|arts|museum)$/.test(use) && SHOWN.test(p.b.name ?? '');
  const glazed=open && !said?.clad && !OPENHALL.test(use) && c.h>=19;
  if (glazed) wall={code:WALL.panel,colour:pick(random,SILVER)};
  const span=use==='rec' && age!=='old' && p.f.area>4200 && floors1(c) && !said?.clad,foot=span?wall:null;
  if (span) wall={code:WALL.panel,colour:pick(random,SHEETS)};
  // A new hall on a campus of brick keeps to it: what it was to be built of goes to its foot and its top floors.
  const own=told ?? stock.kind,other=age==='new' && c.on && own<2 && !glazed && !span && !said?.clad && !said?.colour && wall.code!==WALL.brick?wall:null;
  if (other) wall=wallFrom(own,Math.min(.999,Math.max(0,stock.shade+(k-.5)*.3)));
  // An older one that drew something else there is of the brick too, four times in five: one hall of cream among red ones is what a player sees first, and the grand ones of stone are settled above.
  else if (c.on && own<2 && age!=='new' && (told!=null || stock.agree>.45) && !grand && !glazed && !span && !said?.clad && !said?.colour && wall.code!==WALL.brick && p.f.seed%5) wall=wallFrom(own,Math.min(.999,Math.max(0,stock.shade+(k-.5)*.3)));
  const stone=other?mix(other.colour,[.72,.69,.62],.3):wall.code===WALL.stone?mix(wall.colour,[.72,.69,.62],.3):mix(stock.stone,PRECAST[Math.floor(random()*4)],.4);
  const metal=pick(random,METALS),scheme=random(),floors=c.n;
  const fh=c.fh ?? (OPENHALL.test(use)?5.2:storey(use,age,c.h));
  let win;
  if (c.greek) {
    const chapter=chapterLook(p,{letters:c.letters ?? [],pitched:Boolean(p.obs?.good?!p.obs.flat:p.b.roofShape)},random);
    return {...c,fh:c.fh ?? 2.95,floors,win:{style:SASH,bay:2.35},wall:said?.clad || said?.colour?wall:chapter.wall,foot:null,stone:[.62,.6,.56],metal,glass:WALLS.glass[0],scheme,seed:p.f.seed&255,corner:null,chapter};
  }
  if (use==='plant') win={style:LOFT,bay:5};
  else if (use==='hall') win=age==='old'?{style:SASH,bay:scheme<.6?2.3:3.4}:age==='mid'?{style:scheme<.72?SLOTS:PAIR,bay:scheme<.72?3.3:3.6}:scheme<.74?{style:TWIN,bay:3.7}:{style:SASH,bay:3.1};
  // Libraries of those years kept the sun off their books: low and dark behind bands of concrete, slits in a wall of stone; tall bays of glass for few.
  else if (use==='library' && age==='mid') {
    win=scheme<(c.n<4?.5:.2)?{style:RIBBON,bay:3.2}:scheme<.84?{style:SLOTS,bay:2.6}:{style:PIERS,bay:2.4};
    if (win.style===SLOTS && !said?.clad && random()<.6) wall={code:WALL.stone,colour:mix(stone,PALE,.3)};
  }
  else if (age==='old') win={style:SASH,bay:scheme<.7?2.15:4.25};
  else if (age==='mid') win=use==='main' && scheme<.5?{style:PIERS,bay:2.6}:scheme<.16?{style:RIBBON,bay:3.2}:scheme<.8?{style:PANELLED,bay:5.4}:{style:STRIP,bay:3.3};
  else win=scheme<.42?{style:PAIR,bay:4.3}:scheme<.74?{style:SASH,bay:4.6}:{style:RIBBON,bay:3.4};
  // One in four halls of residence of this century stands under a thin roof that runs out all round.
  // Low ones are put together of a few big pieces: see modernWall.
  const modern=open && !glazed,edge=(p.f.seed>>>11)%997/997;
  const roll=(p.f.seed>>>9)%997/997,late=age==='new' && !OPENHALL.test(use) && !c.greek,brim=(late || modern) && roll<(use==='hall'?.25:glazed?.45:!modern?0:c.n>1?.12:.6)?1.5:0;
  // One of three of those roofs, on unions one of two, runs on over the doors, four metres out on columns (6 of 46 new halls and 5 of 20 unions with a photo).
  const deck=(brim>0 || modern) && use!=='hall' && (p.f.seed>>>5)%(use==='union'?2:3)===1;
  const quiet=age==='new' && use!=='hall' && !open && !OPENHALL.test(use);
  // What stands on old halls and how often: photographs of 96 of them on 83 campuses (tools/housing/halls/README.md). By lot, for nothing on the map tells the single one.
  const lot=n=>rng((p.f.seed^n)>>>0)(),old=age==='old',{lat=40,lon=-90}=p.f.region ?? {},round=old && lot(0x51a3)<ROUND(lat,lon)?pick(rng((p.f.seed^0x33c1)>>>0),['ground','ground','top']):null;
  if (round==='top') win={...win,bay:Math.min(win.bay,2.15)};
  return {...c,fh,floors,win,round,wall,glazed,foot,stone,metal,modern:modern?edge<.6?'slab':edge<.8?'frame':'plain':null,quiet:quiet?todayOf(p,{wall,stone,metal,floors}):null,mass:modern && (other || (p.f.seed>>>3)%3?null:{code:WALL.stone,colour:stone}),brim,deck,glass:pick(random,WALLS.glass),scheme,seed:p.f.seed&255,corners:modern || glazed || age==='new' && use==='hall'?[c.way,...modern?second(c.way,p.f.area):(c.way?.more ?? []).filter(w=>w.grand)].map(w=>cornerOf(p,w)).filter(Boolean):null};
}
/**
 * What a building of today with windows in its walls is put together from, drawn once for all its walls. What such ones have in common, and how often, is
 * counted in tools/housing/halls/README.md (photos of dated ones on campuses and in towns).
 * order: how the windows stand: 0 evenly, floors parted by pale bands (not when plain), 1 groups between broad piers, 2 upright strips over two floors
 * and more. Long bands of glass are kept rare: where they are wrong they look worse than single windows that are wrong.
 */
function todayOf(p,{wall,stone,metal,floors}) {
  const r=rng((p.f.seed^0x2b7d)>>>0),low=floors<2,n=r(),brick=wall.code===WALL.brick,red=wall.colour[0]>wall.colour[1]*1.65;
  const own=(code,list)=>({code,colour:pick(r,list)}),dark={code:WALL.brick,colour:mix(wall.colour,[.09,.06,.05],.5)},plate=own(WALL.panel,METALS),block={code:WALL.stone,colour:stone},clay=own(WALL.brick,WALLS.brick),deep={code:wall.code,colour:scale(wall.colour,.62)};
  // The second stuff of its walls: pale panels or stone by red brick, red brick by tan, metal, brick or a deeper shade of its own by plaster and stone.
  const other=weighted(r,brick?red?[[block,.48],[plate,.3],[dark,.22]]:[[clay,.36],[block,.3],[plate,.34]]:[[deep,.34],[plate,.36],[clay,.3]]),foot=weighted(r,brick?[[block,.6],[red?dark:clay,.4]]:[[deep,.5],[clay,.25],[own(WALL.stone,WALLS.stone),.25]]);
  const order=low?n<.5?0:1:n<.42?0:n<.8?1:2,k=r(),way=r(),j=r();
  return {order,other,foot,base:low?k<.45?1:0:k<.28?2:k<.52?1:0,band:mix(stone,PALE,.4),bay:order===2?5.2+r()*1.6:order===1?low?6.4+r()*2.4:7.6+r()*3.6:0,pier:1+r()*1.1,style:order===2?null:order?j<.55?{style:PAIR,bay:3.6}:{style:SASH,bay:3.1}:j<.18?{style:RIBBON,bay:3.2}:j<.5?{style:PAIR,bay:4.2}:{style:SASH,bay:4.6},plain:j>.6,
    way:way<.22?'slab':way<.46?'block':floors<4 && way<(p.f.zone?.campus?.5:.62)?'gable':'',rise:.9+r()*1.1,tower:!low && r()<.32?r()<.5?-1:1:0,shaft:r()<.4,mass:r()<.5,top:floors>2 && order!==2 && r()<.3,brow:r()<.22?.75:0};
}
const ROUND=(lat,lon)=>lon<-103 || lat>39 && lon>-80.5?.25:.16;
/** What the aerial says of a steep roof: red ones are of clay tile, green and blue ones of painted or weathered metal. Null: as the region has them. */
export function campusRoofing(tint) {
  // Clay on halls of brick is a dull red, not the peach and orange of tracts in the sun. Half of a tiled roof lies in its own shade, and no other roof is that red; a dark one with a cast of blue is only dark.
  const c=tint?.colour,red=c && (tint.hue===0?c[0]>c[1]*1.4:tint.hue===1 && c[0]>c[1]*1.6 && c[1]>c[2]);
  if (!c || !(tint.share>(red?.2:.34)) || tint.cool && !tint.sure && Math.max(...c)<.24) return null;
  return red?{code:ROOF.tile,colour:nearest(CLAY,scale(tileTone(tint.colour),.5))}:tint.cool?{code:ROOF.seam,colour:nearest(ROOFS.seam,tint.colour)}:null;
}
/** Doors on other sides of a large public hall that have a tall corner of their own as well, thirty metres and more from the great ones: one, two from 7000 m2. */
function second(way,area) {
  const out=[],far=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  if (way && area>3000) for (const m of [...way.more ?? []].sort((a,b)=>far(b,way)-far(a,way))) if (out.length<Math.min(2,Math.round(area/4600)) && m.nx*way.nx+m.nz*way.nz<.5 && [way,...out].every(q=>far(q,m)>30)) out.push(m);
  return out;
}
/**
 * The middle of an old hall that steps out: c.bay={i,deep,wide}, and its main door there. The outline steps two metres or more forward in the middle of a side, over
 * less than half of it, a door is there, and the survey saw the step reach up to the eaves or nearly and no higher than the hall behind. Of ten such halls on
 * photographs four had tall columns of stone, three a stone frame, three neither. Steeper roofs are of other styles.
 */
export function middleBay(r) {
  const {campus:c,reg,obs}=r;
  if (c?.age!=='old' || !c.way || c.greek || !obs?.cells || !(c.sure>.4) || !(c.h<24) || obs.pitch>35 || OPENHALL.test(c.use) && c.use!=='museum') return;
  const {more=[],...way}=c.way,L=reg.local,n=L.length;
  for (const d of [way,...more]) {
    const p=L[d.i],q=L[(d.i+1)%n],a=Math.abs(p[0]-q[0])<Math.abs(p[1]-q[1])?0:1,b=1-a,w=Math.abs(p[b]-q[b]),lo=reg.box[b],hi=reg.box[b+2],x=(p[a]+q[a])/2,out=x>(reg.box[a]+reg.box[a+2])/2?1:-1;
    const deep=Math.min(...[L[(d.i+n-1)%n],L[(d.i+2)%n]].map(r=>(x-r[a])*out)),{y,x0,z0,step,cols}=obs.cells,on=[],back=[],l=Math.min(p[b],q[b]);
    if (!(w>6.5 && w<21 && w<(hi-lo)*.5 && Math.abs((p[b]+q[b])/2-(lo+hi)/2)<(hi-lo)*.08 && deep>2 && deep<6.5)) continue;
    for (let j=0;j<y.length;j++) {
      const at=reg.frame.local(x0+(j%cols+.5)*step,z0+(Math.floor(j/cols)+.5)*step),o=(x-at[a])*out;
      if (y[j]===y[j] && at[b]>l && at[b]<l+w && o>.3 && o<deep+5) (o<deep-.3?on:o>deep+1?back:[]).push(y[j]-obs.ground);
    }
    const mid=v=>v.sort((a,b)=>a-b)[v.length>>1];
    if (on.length<3 || back.length<3 || !(mid(on)>Math.max(6,c.h*.75) && mid(on)-mid(back)<.6)) continue;
    const [e,f]=[reg.ring[d.i],reg.ring[(d.i+1)%n]],[u,v]=reg.frame.localDir(d.nx,d.nz);
    r.front=Math.abs(u)>Math.abs(v)?(u>0?0:2):v>0?1:3;c.bay={i:d.i,deep,wide:w};
    c.way={i:d.i,s:Math.hypot(e[0]-f[0],e[1]-f[1])/2,x:(e[0]+f[0])/2,z:(e[1]+f[1])/2,nx:d.nx,nz:d.nz,more:d===way?more:[way,...more.filter(m=>m!==d)]};
    return;
  }
}
/** The corner that a new building opens up in glass: on the side a walk comes from to its great doors, between two walls long enough to show it. */
function cornerOf(p,way) {
  const [u0,v0,u1,v1]=p.reg.box,L=p.reg.local,n=L.length,d=way && p.reg.frame?.localDir?.(way.nx,way.nz),f=d?Math.abs(d[0])>Math.abs(d[1])?d[0]>0?0:2:d[1]>0?1:3:p.front,nu=[1,0,-1,0][f],nv=[0,1,0,-1][f],k=p.f.seed&4?1:-1;
  // The tall room is where the survey saw the building stand highest behind the corner.
  const q=p.obs?.cells,tall=(x,z)=>{let n=0,sum=0;if (q) for (let j=0;j<q.y.length;j++) if (q.y[j]===q.y[j] && Math.hypot(q.x0+(j%q.cols+.5)*q.step-x,q.z0+(Math.floor(j/q.cols)+.5)*q.step-z)<8) {n++;sum+=q.y[j]-p.obs.ground;}return n>3?sum/n:0;};
  let best=null,most=-Infinity;
  // It is a true one: the outline turns there by fifty degrees and more, outward, not a facet of a round wall or the inside of a wing.
  const wind=Math.sign(L.reduce((a,p,i)=>{const q=L[(i+1)%n];return a+p[0]*q[1]-q[0]*p[1];},0));
  for (const [i,[u,v]] of L.entries()) {
    const [a,b]=[L[(i+n-1)%n],L[(i+1)%n]],la=Math.hypot(u-a[0],v-a[1]),lb=Math.hypot(b[0]-u,b[1]-v),turn=((u-a[0])*(b[1]-v)-(v-a[1])*(b[0]-u))*wind/Math.max(.01,la*lb);
    const at=(u-(u0+u1)/2)*(nu || nv*k)+(v-(v0+v1)/2)*(nv || nu*k)-(Math.min(la,lb)<4.5?12:0)+Math.min(la,lb,12)*.5-(turn<.77?25:0)+tall(...p.reg.ring[i])*2-(way?Math.hypot(p.reg.ring[i][0]-way.x,p.reg.ring[i][1]-way.z)*.35:0);
    if (at>most) {most=at;best=turn<.77?null:i;}
  }
  return best===null?null:p.reg.ring[best];
}

/** Rows of a building whose main walls are H high: {n, fh, cap}. */
/** No storey is lower than this, whatever the map counts. */
const LOWEST=2.7,lowest=look=>look.chapter?2.2:LOWEST;
export function campusRows(look,H,pitched=false) {
  const cap=pitched || look.chapter?.late?.35:Math.min(H*.2,look.age==='old'?1.15:look.age==='mid'?.8:.95),free=H-cap,own=free/look.floors,least=lowest(look);
  // The count fits the highest part of the building: its storeys, over this one too.
  if (look.tall) return {n:Math.max(1,Math.round(free/look.fh)),fh:look.fh,cap};
  const n=Math.max(1,Math.abs(own-look.fh)<1.05 && own>=least?look.floors:Math.min(Math.round(free/look.fh),Math.floor(free/least)));
  return {n,fh:(H-cap)/n,cap};
}
/**
 * What stands in the end wall over the eave of an arched roof. caps: the wall there, cut where the roof bends, [{s0, s1, t0, t1}]; eave and heights over the
 * floor. A coping of stone runs along the arch; a high one is lit by a row of tall windows that rise to its middle, in a lower one stands the name.
 * -> {fields, trims, coping:[{a,b,y0,y1}], letters|null}, as campusWall.
 */
export function archEnd(look,caps,eave) {
  const a=caps[0].s0,b=caps[caps.length-1].s1,mid=(a+b)/2,at=s=>{const c=caps.find(c=>s<=c.s1) ?? caps[caps.length-1];return c.t0+(c.t1-c.t0)*(s-c.s0)/Math.max(.01,c.s1-c.s0);};
  const rise=at(mid)-eave,out={fields:[],trims:[],coping:caps.map(c=>({a:c.s0,b:c.s1,y0:c.t0,y1:c.t1,colour:look.stone})),letters:null};
  if (b-a<9 || rise<1.5) return out;
  if (rise>3.3) {
    const n=b-a>21?5:3,w=1.5,d=2.35,lo=eave+.75;
    for (let i=0;i<n;i++) {
      const s=mid+(i-(n-1)/2)*d,hi=Math.min(at(s-w/2),at(s+w/2))-1;
      if (hi-lo>1.5) {
        out.fields.push({a:s-w/2,b:s+w/2,lo,hi,o:.04,code:WALL.panel,colour:look.glass,style:CURTAIN,bay:w/2,fh:(hi-lo)/Math.max(1,Math.round((hi-lo)/1.5))});
        out.trims.push({a:s-w/2-.2,b:s+w/2+.2,lo:hi,hi:hi+.3,o:.12,colour:look.stone});
      }
    }
    if (out.fields.length) out.trims.push({a:out.fields[0].a-.3,b:out.fields[out.fields.length-1].b+.3,lo:lo-.28,hi:lo,o:.16,colour:look.stone});
  } else {
    const h=Math.min(.75,rise*.3),y=eave+rise*.3;
    let w=(b-a)*.7;
    while (w>3 && at(mid-w/2)-.75<y+h) w-=.5;
    if (w>3) out.letters={s:mid,y,h,w,o:.05,on:look.wall.colour};
  }
  return out;
}
/** The window grid that goes on down a slope below the floor. */
export const campusBelow=(look,H)=>({floorH:campusRows(look,H).fh,bay:look.win.bay,style:look.win.style+(CLAD[look.wall.code] ?? 0),colour:look.wall.colour});

/**
 * One stretch of wall, heights over the floor. w: {len, y0, y1, body (height of the main walls), role, ground, crown (the roof's edge is its
 * top), main, open (a street runs along it), door (s of the way in, or null), glassAt (0 | 1 | null: the end that turns the glass corner), pitched}
 * side: {y0, y1, ground, len} of all the stretches of one side of a mass, or null: they share the lines of their storeys. gabled: the roof rises over
 * this wall, y1 is its eave and nothing stands over that.
 * -> {fields:[{a,b,lo,hi,o,code,colour,style?,bay,fh}], trims:[{a,b,lo,hi,o,colour,metal}], lobby:{a,b,hi}|null}
 * The fields at o=0 tile the stretch exactly.
 */
export function campusWall(look,w) {
  const {len,y0,y1,role}=w,{use,age,wall,stone,metal}=look,R=campusRows(look,w.body,w.pitched),fields=[],trims=[],H=y1-y0;
  const alt={code:WALL.panel,colour:metal},base={code:WALL.stone,colour:stone};
  const flat=(a,b,lo,hi,skin=wall,o=0)=>{if (b-a>.02 && hi-lo>.02) fields.push({a,b,lo,hi,o,...skin});};
  const win=(a,b,lo,hi,{style,bay,arch=false}=look.win,skin=wall,o=0)=>{if (b-a<1.1) flat(a,b,lo,hi,skin,o);else if (hi-lo>.02) {
    // A wall a hand short of its last floor still shows that floor's windows; glass is cut to fill its frame whatever the height.
    // A strip lower than a floor is one row of its own height, or the wall would show none. Too low for a sill and a head, it is all glass.
    const n=Math.max(1,Math.round((hi-lo)/R.fh)),own=(hi-lo)/n;
    if (style===RIBBON && hi-lo<2.2) return glass(a,b,lo,hi,o);
    fields.push({a,b,lo,hi,o,...skin,style,bay,arch,fh:style===CURTAIN || hi-lo<R.fh || own-R.fh<.35 && R.fh-own<.35?own:R.fh});
  }};
  const glass=(a,b,lo,hi,o=0)=>win(a,b,lo,hi,{style:CURTAIN,bay:1.5},{code:WALL.panel,colour:look.glass},o);
  const band=(lo,hi,o,colour=stone,a=0,b=len,m=false)=>trims.push({a,b,lo,hi,o,colour,metal:m});
  // A hall that needs no windows still shows some to a street: tall ones, no more than five metres of bare wall between them.
  const bare=(a,b,lo,hi,skin=wall)=>{
    const n=w.open && b-a>5?Math.ceil((b-a)/6):0,d=(b-a)/n,q=age==='old'?.8:.65;
    if (!n) return flat(a,b,lo,hi,skin);
    for (let i=0;i<n;i++) {const s=a+d*(i+.5);flat(s-d/2,s-q,lo,hi,skin);if (age==='old') win(s-q,s+q,lo,hi,{style:SASH,bay:2},skin);else glass(s-q,s+q,lo,hi);flat(s+q,s+d/2,lo,hi,skin);}
  };
  // A low wing keeps a storey under a thin edge.
  const S=w.side ?? {y0,y1,ground:w.ground,len},tall=S.y1-S.y0,edge=Math.min(R.cap,tall*.4,S.ground && !w.pitched && tall<4.2?Math.max(.35,tall-lowest(look)):9),cap=w.crown?edge:0,top=y1-cap,high=w.side?S.y1-edge:top;
  let org=0,from=Math.max(0,Math.ceil((S.y0-.15)/R.fh)),to=Math.floor((high+.2)/R.fh);
  // The floors of one hall run on from mass to mass. Where that would leave a blank strip under a roof, or over the roof of a lower wing, that wall has rows of its own: one at least in a low wing or under low eaves.
  const free=high-S.y0-(S.ground?0:.3),want=free>=lowest(look)?Math.max(1,Math.floor(Math.min(free/R.fh+.4,free/lowest(look)))):S.ground && free>2.2?1:0,own=want>0 && (to-from<want || (w.side || w.crown) && high-to*R.fh>R.fh*.3);
  if (own) {R.fh=free/want;org=high-free;from=0;to=want;}
  const k0=Math.max(from,Math.ceil((y0-.15-org)/R.fh)),k1=Math.min(to,Math.floor((top-org+.2)/R.fh)),lo=Math.min(top,Math.max(y0,org+k0*R.fh)),hi=Math.max(lo,Math.min(top,org+k1*R.fh)),rows=k1-k0,all=to-from,out={fields,trims,lobby:null};
  // Edge of the roof: a stone cornice under a parapet, a thin metal fascia, a flat eave that stands out.
  if (w.crown && len>.6 && !look.chapter) {
    if (age==='old' && !w.pitched) {
      if (y1-y0>4) {band(y1-1.22,y1-.98,.2);band(y1-.98,y1-.74,.52);}
      band(y1-.16,y1+.02,.07);
    } else if (!w.pitched) {
      band(y1-(age==='mid'?.42:.3),y1+.03,.07,age==='mid' && look.scheme<.6?PALE:scale(metal,.8),0,len,true);
    }
  }
  // A thin roof far out over the walls, round the corners too.
  if (w.crown && !w.pitched && look.brim && len>3 && H>2.4) band(y1-.02,y1+.3,look.brim,scale(metal,.62),-look.brim,len+look.brim,true);
  if (H<2.4 || len<2.2 || rows<1) {flat(0,len,y0,y1);if (look.chapter) chapterTrim(look,w,null,out);return out;}
  // Halls under one arched roof of the years before the war were cast in frames: a pale pier at every corner and between each pair of windows.
  const framed=w.arched && age==='old' && H>4;
  if (framed && len>5) {
    const m=len>7?Math.min(1.1,len*.07):0,d=use==='rec'?6:look.win.bay,n=Math.max(1,Math.round((len-2*m)/d)),k=Math.max(1,Math.round(5/d));
    for (let i=0;i<=n;i+=k) {
      const s=i===0?.45:i+k>n?len-.45:m+(len-2*m)*i/n;
      if (w.door==null || !w.ground || Math.abs(s-w.door)>2.9) trims.push({a:s-.42,b:s+.42,lo:y0,hi:y1+.2,o:.34,colour:stone});
    }
  }
  flat(0,len,y0,lo);flat(0,len,hi,y1);
  const top0=k1===Math.floor((w.body-R.cap+.2)/R.fh),street=w.ground && k0===0,floorY=k=>Math.min(hi,lo+k*R.fh),front=role==='front' || w.main,D=w.door;
  const L=D!=null && street?Math.min(len*.62,look.deck && w.main?18:use==='union' || use==='arts' || use==='library'?15:age==='new'?12:9):0,la=L?Math.max(0,Math.min(len-L,D-L/2)):0,lb=la+L;

  if (look.quiet) return todayWall(look,w,out,{lo,hi,rows,R,street,floorY,L,la,lb,front,flat,win,glass,band,topped:top0});
  const bareHall=OPENHALL.test(use) && !(use==='museum' && age==='old');
  if (street && tall<4.2 && bareHall && (use!=='rec' || age!=='old')) {
    // The low wing of a stage, a gallery, a sports hall or a plant: a door, small windows high in the wall, one every six metres; a plant takes its goods in here.
    const q=Math.min(L,age==='old'?3:6)/2,see=w.open || /^[pr]/.test(use) && role!=='rear',gate=use==='plant' && L && len>18?D<len/2?len-4:4:null;
    const slots=(a,b)=>{
      const n=see && b-a>3?Math.ceil((b-a)/6):0,d=(b-a)/n,u=hi-1.15;
      flat(a,b,lo,n?u:hi);
      for (let i=0;i<n;i++) {const s=a+d*(i+.5);flat(s-d/2,s-.7,u,hi);glass(s-.7,s+.7,u,hi-.2);flat(s-.7,s+.7,hi-.2,hi);flat(s+.7,s+d/2,u,hi);}
    };
    const cut=[];
    if (L) {const a=Math.max(0,Math.min(len-2*q,D-q));glass(a,a+2*q,lo,hi);out.lobby={a,b:a+2*q,hi};cut.push([a,a+2*q]);}
    if (gate!=null) {const up=Math.min(hi,lo+2.6);flat(gate-1.6,gate+1.6,lo,up,{code:WALL.panel,colour:scale(metal,1.25)});flat(gate-1.6,gate+1.6,up,hi);cut.push([gate-1.6,gate+1.6]);}
    let s=0;for (const [a,b] of cut.sort((a,b)=>a[0]-b[0])) {slots(s,a);s=b;}
    slots(s,len);
    return out;
  }
  if (look.modern) return modernWall(look,w,out,{lo,hi,rows,street,floorY,L,la,lb,front,base,alt,flat,win,glass,band,bare,topped:top0 && all>2});
  if (bareHall) {
    if (use==='plant') {
      const m=Math.min(1.4,len*.12);
      flat(0,m,lo,hi);flat(len-m,len,lo,hi);
      // Tall sashes one above the other in the boiler hall, bare brick at the back.
      if (role==='rear' && !w.open || len<7) flat(m,len-m,lo,hi);else win(m,len-m,lo,hi);
    } else if (use==='rec') {
      const sill=Math.max(lo,hi-Math.min(3,H*.3));
      if (look.foot) {
        const up=Math.min(hi,lo+3.1),day=role==='front' || role==='rear' || w.open?Math.max(up,hi-2.2):hi;
        bare(0,la,lo,up,look.foot);bare(lb,len,lo,up,look.foot);
        if (L) {glass(la,lb,lo,up);out.lobby={a:la,b:lb,hi:up};}
        flat(0,len,up,day-(day<hi?1.2:0));
        if (day<hi) {win(0,len,day-1.2,hi-1.2,{style:RIBBON,bay:3},alt);flat(0,len,hi-1.2,hi);}
        const n=Math.round(len/7.5);
        for (let i=1;i<n;i++) trims.push({a:len*i/n-.14,b:len*i/n+.14,lo:up,hi:y1-.3,o:.12,colour:scale(wall.colour,.86),metal:true});
        if (street) band(up-.1,up+.12,.08);
      } else if (framed && len>9) win(0,len,lo,hi,{style:SASH,bay:len/Math.max(1,Math.round(len/6))});
      else if (age==='old' && len>9) {
        // A drill hall: bays between brick piers, one great window in each.
        win(0,len,lo,hi,{style:SASH,bay:6});
        const n=Math.max(1,Math.round(len/6));
        for (let i=0;i<=n;i++) trims.push({a:Math.max(0,len*i/n-.42),b:Math.min(len,len*i/n+.42),lo:y0,hi:hi+.1,o:.3,colour:wall.colour,brick:wall.code===WALL.brick});
      } else {
        bare(0,la,lo,sill);bare(lb,len,lo,sill);
        if (L) glass(la,lb,lo,sill);
        if ((role!=='rear' || w.open) && len>9) win(0,len,sill,hi,{style:RIBBON,bay:2.4},alt);else flat(0,len,sill,hi,alt);
        if (street) band(y0+3.1,y0+3.32,.05);
      }
    } else {
      // Stages, galleries: walls without windows in broad panels, all the glass about the doors.
      const head=Math.min(hi,lo+(use==='arts'?Math.min(8.5,H*.75):4.6));
      bare(0,la,lo,hi);bare(lb,len,lo,hi);
      if (L) {glass(la,lb,lo,head);flat(la,lb,head,hi);out.lobby={a:la,b:lb,hi:head};}
      if (age==='old') {if (street) band(lo+4.4,lo+4.65,.09);}
      else if (!w.open) {const n=Math.round(len/7.2);for (let i=1;i<n;i++) if (Math.abs(len*i/n-(la+lb)/2)>L/2+.3) trims.push({a:len*i/n-.09,b:len*i/n+.09,lo:y0,hi:y1-.45,o:.05,colour:scale(wall.colour,.72)});}
    }
    if (street) band(y0,y0+(age==='old'?.9:.4),.06,age==='old'?stone:scale(stone,.8));
    return out;
  }

  if (look.chapter) {
    const m=len>7?.6:0;
    flat(0,m,lo,hi);flat(len-m,len,lo,hi);win(m,len-m,lo,hi);
    if (street) band(y0,y0+.3,.05,scale(wall.colour,.7));
    chapterTrim(look,w,len-2*m>1.1?{a:m,b:len-m,lo,hi,bay:look.win.bay,fh:R.fh}:null,out);
    return out;
  }
  if (age==='old') {
    // A ground floor of stone carries the brick, on the larger ones.
    const m=len>7?Math.min(1.1,len*.07):0,under=street && all>2 && wall.code===WALL.brick && (/^(main|library|museum)$/.test(use) || look.scheme>.62)?floorY(1):0;
    // Round heads over the windows of the ground floor or of the top one. Over all of them (6 of 32 photographs) they were wrong more often than right.
    const round=R.fh>3.2 && look.round,cut=round==='top' && top0 && rows>1?floorY(rows-1):round==='ground' && street && !under && rows>1?floorY(1):0;
    const tall=(a,b,style=look.win,o=0)=>{
      const on={...style,arch:true},from=under || lo;
      if (under) win(a,b,lo,under,round==='ground'?on:style,base,o);
      if (cut>from) {win(a,b,from,cut,round==='top'?style:on,wall,o);win(a,b,cut,hi,round==='top'?on:style,wall,o);} else win(a,b,from,hi,style,wall,o);
    };
    flat(0,m,lo,hi);flat(len-m,len,lo,hi);
    // The middle of the front stands forward and rises over the cornice.
    const pw=L && len>26 && rows>1 && (!w.pitched || w.middle) && !w.gabled?Math.max(9.6,Math.min(16,len*.27)):0,pa=D-pw/2,pb=D+pw/2,mid=pw>0 && pa>m+3 && pb<len-m-3;
    // A public hall of one floor, or under a long pitched roof: a gabled bay of brick with a round arch about the doors.
    const aw=3.1,at_=w.pitched?Math.max(4.3,Math.min(5,H-.55)):Math.min(5,H-1.35),arch=!mid && L && rows<(w.pitched?3:2) && /^(main|library|museum)$/.test(use) && len>11 && at_>3.9 && D>aw+.6 && D<len-aw-.6;
    if (arch) {
      out.forward={a:D-aw,b:D+aw,o:.9,hi:y0+at_,skin:wall,gable:1.9,rake:stone,back:w.pitched?Math.min(8,4.2+Math.max(0,at_-H)*2.4):2.5,arch:{s:D,r:1.45,spring:2.2,stone,set:w.pitched?.58:.06}};
      for (const k of [-1,1]) flat(...(k<0?[D-aw,D-1.45]:[D+1.45,D+aw]),y0-.5,y0+2.2,wall,.9);
      flat(D-aw,D+aw,lo,hi);tall(m,D-aw);tall(D+aw,len-m);
    } else if (mid) {
      tall(m,pa);tall(pb,len-m);flat(pa,pb,lo,hi);
      const n=pw>15 && look.scheme>.6?5:3,w0=.45,d=(pw-2*w0)/n,mid_=(pa+pb)/2,own=mix(stone,wall.colour,.22),pilaster=(s,q)=>trims.push(
        {a:s-q,b:s+q,lo:floorY(1)+.3,hi:y1-1.22,o:.78,colour:own},{a:s-q-.1,b:s+q+.1,lo:y1-1.62,hi:y1-1.22,o:.9,colour:own},{a:s-q-.1,b:s+q+.1,lo:floorY(1)+.3,hi:floorY(1)+.72,o:.88,colour:own});
      flat(pa,pa+w0,lo,hi,wall,.55);flat(pb-w0,pb,lo,hi,wall,.55);
      tall(pa+w0,pb-w0,{style:SASH,bay:d},.55);flat(pa,pb,hi,y1+1,wall,.55);
      if (street) flat(pa,pb,y0,lo,wall,.55);
      trims.push({a:pa-.15,b:pb+.15,lo:y1-1.22,hi:y1-.74,o:1.08,colour:stone},{a:pa-.05,b:pb+.05,lo:y1+.82,hi:y1+1.04,o:.64,colour:stone});
      // Between the windows of the middle pilasters of the wall's own stone run up two floors or three, and the parapet over them steps up once more.
      const peak=w.pitched || look.seed%2===0;
      for (let i=0;i<=n;i++) pilaster(pa+w0+d*i,.31);
      if (!peak) trims.push({a:mid_-pw*.24,b:mid_+pw*.24,lo:y1+1.04,hi:y1+1.72,o:.55,colour:wall.colour,brick:wall.code===WALL.brick},{a:mid_-pw*.26,b:mid_+pw*.26,lo:y1+1.72,hi:y1+1.92,o:.68,colour:stone},{a:mid_-.7,b:mid_+.7,lo:y1+1.92,hi:y1+2.3,o:.5,colour:stone});
      if (street && !w.pitched) {
        trims.push({a:pa-.1,b:pb+.1,lo:floorY(1)-.36,hi:floorY(1)+.3,o:.7,colour:stone});
        // Where the hood of the doors reaches up to that band, the name is cut in the wall under the parapet.
        const low=floorY(1)<5.4;
        out.letters={s:mid_,y:low?y1+.2:floorY(1)-.2,h:low?.42:.34,w:low && peak?pw*.6:pw-1.4,o:low?.57:.72,on:low?wall.colour:stone,cut:true};
      }
      // One in two of them carries a gable instead of a step (pediments without columns under them: 11 of 96 old halls).
      out.forward={a:pa,b:pb,o:.55,hi:y1+1,skin:wall,...peak && {gable:Math.min(2.6,pw*.18),back:w.pitched?Math.min(12,3.6/w.middle+.6):4,rake:stone}};
    } else if (w.bay && L && rows>1 && len>6 && len<22) {
      // The middle of a hall that steps out: flat piers of stone two floors high or more, what they carry, and a gable. Free columns stand there too often on photographs to leave it plain, and too seldom to draw them.
      const n=len<9?1:len<16.5?3:5,q=Math.min(.42,len*.03),d=(len-2*m)/n,foot=rows>2?floorY(1)+.3:y0+.9,head=w.pitched?y1-.7:y1-1.5,g=w.gabled || w.pitched && !w.middle?0:Math.min(3.2,len*.17);
      tall(m,len-m,{style:look.win.style,bay:n<3?d/3:d});
      for (let i=0;i<=n;i++) {
        const s=i===0?q:i===n?len-q:m+d*i;
        trims.push({a:s-q,b:s+q,lo:foot,hi:head,o:.24,colour:stone},{a:s-q-.1,b:s+q+.1,lo:foot,hi:foot+.42,o:.34,colour:stone},{a:s-q-.1,b:s+q+.1,lo:head-.42,hi:head,o:.36,colour:stone});
      }
      trims.push({a:-.05,b:len+.05,lo:head,hi:y1-(w.pitched?.12:.98),o:.32,colour:stone},{a:-.2,b:len+.2,lo:y1-(w.pitched?.3:.98),hi:y1-(w.pitched?0:.74),o:.62,colour:stone});
      if (rows>2) trims.push({a:-.05,b:len+.05,lo:floorY(1)-.2,hi:floorY(1)+.3,o:.3,colour:stone});
      if (g) out.forward={a:0,b:len,o:0,hi:y1+.02,skin:wall,gable:g,rake:stone,back:w.bay+1.5};
    } else {
      tall(m,len-m);
      // The part of the front that holds the door, where it stands as a piece of its own: pilasters of stone from the second floor to the cornice.
      if (L && len>=8 && len<=27 && rows>1 && !w.pitched && (/^(main|library|museum)$/.test(use) || look.scheme>.45)) {
        const n=Math.max(1,Math.round((len-2*m)/look.win.bay));
        for (let i=0;i<=n;i++) {const s=m+(len-2*m)*i/n;trims.push({a:s-.25,b:s+.25,lo:floorY(1)+.16,hi:y1-1.22,o:.2,colour:stone});}
      }
    }
    if (street) {band(y0,y0+.78,.07);if (all>2) band(floorY(1)-(under?.3:.12),floorY(1)+.16,.09);}
    if (top0 && all>2 && look.scheme>.3) band(floorY(rows-1)-.1,floorY(rows-1)+.1,.06);
    return out;
  }

  if (age==='mid') {
    const tower=use==='hall' && look.floors>=6;
    // The ends are blank brick but for a slot of glass that lights the corridor; not one that stands on a street.
    if (role!=='front' && !w.main && !w.open && S.len<18 && S.len<w.long*.62 && use!=='library') {
      const s=len*(look.scheme<.5?.5:.32),q=Math.min(1.1,len*.12);
      flat(0,s-q,lo,hi);flat(s+q,len,lo,hi);win(s-q,s+q,lo,hi,{style:CURTAIN,bay:1.1},{code:WALL.panel,colour:look.glass});
      return out;
    }
    // Stairs stand in towers of the wall's own brick against the long sides and rise over the roof: one narrow bay, well in from the corners, a tenth of the wall at most.
    const st=!tower && street && w.crown && !w.gabled && rows>1 && len>34 && role!=='other',cast=use==='hall',sw=3.6,at=st?(len>72?[len*.2,len*.8-sw]:[look.seed&1?len*.22:len*.78-sw]).filter(a=>a+sw<la-1 || a>lb+1):[];
    const L0=L && rows>1 && !tower?[la,lb]:null;
    let x=0;
    const run=(a,b)=>{
      if (b-a<.02) return;
      if (tower && len>9) {
        // Slabs of rooms: strips of windows between piers that run up all the floors.
        const e=Math.min(2,(b-a)*.08);
        flat(a,a+e,lo,hi);flat(b-e,b,lo,hi);
        const from=street?floorY(1):lo;
        if (street) {if (front || w.open || role==='side') win(a+e,b-e,lo,from,{style:PIERS,bay:3.4},{code:WALL.concrete,colour:stone});else flat(a+e,b-e,lo,from,base);}
        win(a+e,b-e,from,hi);
        if (street) band(from-.2,from+.12,.12);
      } else if (L0 && a<L0[1] && b>L0[0]) {
        const p=Math.max(a,L0[0]),q=Math.min(b,L0[1]),up=floorY(1);
        win(a,p,lo,hi);win(q,b,lo,hi);glass(p,q,lo,up);win(p,q,up,hi);
        out.lobby={a:p,b:q,hi:up};
      } else win(a,b,lo,hi);
    };
    for (const a of at) {
      run(x,a);x=a+sw;
      flat(a,x,lo,hi);
      const s=a+sw/2;
      if (cast) {
        // A hall of residence of those years: the tower is a blank slab a shade deeper than the wall, with the name high up on it.
        const slab={code:wall.code,colour:scale(wall.colour,.92)};
        flat(a,x,y0,y1+.35,slab,1.3);
        trims.push({a:a-.05,b:x+.05,lo:y1+.3,hi:y1+.46,o:1.36,colour:DARK,metal:true});
        (out.risers??=[]).push({a,b:x,lo:y1-.1,hi:y1+.35,o:1.3,deep:2.6,...slab});
        if (role!=='rear') out.letters??={s,y:y1-2.5,w:sw-.5,o:1.32,on:slab.colour,h:.42};
        continue;
      }
      flat(a,x,y0,y1+1.3,wall,.7);
      fields.push({a:s-.75,b:s+.75,lo:floorY(1)-.6,hi,o:.73,code:WALL.panel,colour:look.glass,style:CURTAIN,bay:1.5,fh:(hi-floorY(1)+.6)/Math.max(1,rows-1)});
      trims.push({a:a-.06,b:x+.06,lo:y1+1.05,hi:y1+1.33,o:.78,colour:PALE,metal:true});
      (out.risers??=[]).push({a,b:x,lo:y1-.1,hi:y1+1.3,o:.7,deep:3.4,...wall});
    }
    run(x,len);
    if (street) band(y0,y0+.35,.05,scale(stone,.82));
    if (use==='library' && look.win.style===RIBBON) {
      // Slabs of concrete between the floors, a dark hood of metal under the roof.
      for (let k=1;k<rows;k++) band(floorY(k)-.3,floorY(k)+.5,.35);
      if (w.crown && len>5) band(y1-1.15,y1+.05,.5,DARK,0,len,true);
    }
    if (look.win.style===PIERS) {const n=Math.max(1,Math.round(len/look.win.bay));if (len<70) for (let i=0;i<=n;i++) trims.push({a:len*i/n-.16,b:len*i/n+.16,lo:street?floorY(1):lo,hi:hi+.25,o:.42,colour:stone});}
    return out;
  }

  // Since the nineties: a foot of stone, brick over it, the top floor in metal, and glass at the way in, the corner and the lounges.
  const upper=top0 && all>2 && look.scheme>(use==='hall'?.78:.25),one=street && rows>1,a1=one?floorY(1):lo,b1=upper?floorY(rows-1):hi;
  const body=(a,b)=>{
    if (b-a<.02) return;
    if (look.glazed) {
      // Glass from floor to floor, a strip of blind panels every nine metres, clear glass at the ground.
      const n=Math.max(1,Math.round((b-a)/9)),d=(b-a)/n,q=n>1 || d>6?Math.min(2.2,d*.24):0;
      if (one) glass(a,b,lo,a1);
      for (let i=0;i<n;i++) {const s=a+d*i,t=q?s+((look.seed+i)%3)*(d-q)*.4:s;glass(s,t,a1,hi);flat(t,t+q,a1,hi);glass(t+q,s+d,a1,hi);}
      return;
    }
    if (one) win(a,b,lo,a1,look.win,base);
    win(a,b,a1,b1);
    if (upper) win(a,b,b1,hi,look.win,alt);
  };
  // A hall of suites is entered under a gable of brick that stands before the wall, a slot of glass up its middle.
  const gate=use==='hall' && L && rows>1 && len>8 && !w.pitched && !w.gabled && w.crown && D>3.5 && D<len-3.5?{a:D-3.3,b:D+3.3}:null;
  const cuts=[],C=w.glassAt!=null && len>3 && rows>1 && (len>7 || D==null)?len<7?len:Math.min(8,len*(len<15?.45:.3)):0;
  if (C) cuts.push(w.glassAt?{a:len-C,b:len,kind:'corner'}:{a:0,b:C,kind:'corner'});
  if (gate && !(C && (w.glassAt?gate.b>len-C-1:gate.a<C+1))) cuts.push({...gate,kind:'gate'});
  else if (L && !(C && (w.glassAt?lb>len-C:la<C))) cuts.push({a:la,b:lb,kind:'door'});
  if (front || role==='side') {
    // Rooms where people meet break the long walls into lengths; the wings of a hall of suites do it with bays.
    const every=use==='hall'?25:22,n=Math.floor(len/every),wide=use==='hall'?5.8:3;
    for (let i=0;i<n;i++) {const s=len*(i+.5)/n;if (!cuts.some(q=>s+wide/2+1.5>q.a && s-wide/2-1.5<q.b)) cuts.push({a:s-wide/2,b:s+wide/2,kind:use==='hall'?'bay':'slot'});}
  }
  // Where its walls are too short for that, two in five of them have one at the end.
  if (use==='hall' && !cuts.length && rows>1 && street && w.crown && !w.pitched && role!=='rear' && len>10 && len<25 && (look.seed+Math.round(len*7))%5<2)
    cuts.push(look.seed&4?{a:.6,b:6.4,kind:'bay'}:{a:len-6.4,b:len-.6,kind:'bay'});
  cuts.sort((p,q)=>p.a-q.a);
  let x=0;
  for (const q of cuts) {
    body(x,q.a);x=q.b;
    if (q.kind==='slot') {if (one) flat(q.a,q.b,lo,a1,base);glass(q.a,q.b,a1,hi);continue;}
    if (q.kind==='gate') {
      const m=(q.a+q.b)/2,o=.8,top=y1+1.2;
      flat(q.a,q.b,lo,hi);
      flat(q.a,q.b,lo,a1,base,o);flat(q.a,m-2,a1,top,wall,o);flat(m+2,q.b,a1,top,wall,o);
      // A frame of stone about it from the door to the eaves, a dark hood on top.
      for (const s of [m-2,m+1.2]) flat(s,s+.8,a1,hi,base,o);
      win(m-1.2,m+1.2,a1,hi,{style:CURTAIN,bay:1.2},{code:WALL.panel,colour:look.glass},o);flat(m-2,m+2,hi,top,wall,o);
      trims.push({a:m-2.3,b:m+2.3,lo:hi-.02,hi:hi+.3,o:1.7,colour:DARK,metal:true});
      out.forward={a:q.a,b:q.b,o,hi:top,skin:wall,gable:2.5};
      continue;
    }
    if (q.kind==='bay') {
      // Lounges one over the other, all glass between dark posts, under a dark roof edge that stands out.
      const o=.6;
      flat(q.a,q.b,lo,hi,alt);
      glass(q.a,q.b,street?y0:lo,hi,o);flat(q.a,q.b,hi,y1+.3,{code:WALL.panel,colour:DARK},o);
      for (const s of [q.a,q.b-.3]) trims.push({a:s,b:s+.3,lo:street?y0:lo,hi:y1,o:.68,colour:DARK,metal:true});
      trims.push({a:q.a-.5,b:q.b+.5,lo:y1+.02,hi:y1+.42,o:1.5,colour:DARK,metal:true});
      continue;
    }
    glass(q.a,q.b,lo,hi);
    if (q.kind==='door') out.lobby={a:q.a,b:q.b,hi:Math.min(hi,lo+2*R.fh)};
    // The roof runs on over the glass.
    if (w.crown && !w.pitched && !look.brim) trims.push({a:q.a-(q.a>0?.5:0),b:q.b+(q.b<len?.5:0),lo:y1-.36,hi:y1+.06,o:1.15,colour:scale(metal,.7),metal:true});
    for (const s of [q.a,q.b]) if (s>.1 && s<len-.1) trims.push({a:s-.22,b:s+.22,lo:street?y0:lo,hi:y1-.3,o:.24,colour:wall.colour,brick:wall.code===WALL.brick});
  }
  body(x,len);
  if (one) band(a1-.13,a1+.13,.07);
  if (upper) band(b1-.08,b1+.08,.05,scale(metal,.75),0,len,true);
  return out;
}

/**
 * A wall with windows of a building of today, put together from what todayOf drew: a foot, windows in one of three orders, a way in that stands forward and
 * rises over the roof, a stair tower, and on long walls a part of a second stuff now and then. All that reads from afar is a field or a mass.
 */
function todayWall(look,w,out,{lo,hi,rows,R,street,floorY,L,la,lb,front,flat,win,glass,band,topped}) {
  const {len,y0,y1}=w,{wall,metal,quiet:K}=look,{fields,trims}=out,D=w.door,free=w.crown && !w.pitched && !w.gabled && street,cuts=[],clear=(a,b,m=1.2)=>a>=0 && b<=len && !cuts.some(q=>a-m<q.b && b+m>q.a) && !w.ways?.some(s=>s>a-2.2 && s<b+2.2);
  const base=K.base===2 && street && rows>1,up=Math.min(hi,floorY(base || rows>1 && street?1:0)),roof=w.crown && !w.pitched && !look.brim;
  // The way in: of the second stuff, with the name on it; under a slab, a gable, or between the walls as a piece of glass two floors high.
  const wide=Math.min(len-1.4,Math.max(7.6,Math.min(12.5,len*.24)));
  if (L && free && K.way && wide>6.4) {const a=Math.max(.7,Math.min(len-wide-.7,D-wide/2));if (D-a>3 && a+wide-D>3) cuts.push({a,b:a+wide,kind:'way'});}
  if (L && !cuts.length) cuts.push({a:la,b:lb,kind:'door'});
  if (free && rows>1) {
    // One stair tower, by an end of the front; the short sides have a shaft of the second stuff in their middle.
    if (front && w.main && K.tower && len>30) {const m=Math.min(6,len*.1),a=K.tower<0?m:len-m-4.4;if (clear(a,a+4.4,2)) cuts.push({a,b:a+4.4,kind:'tower'});}
    else if (w.role==='side' && K.shaft && len>13 && len<34) {const a=len*(look.seed&2?.5:.36)-1.9;if (clear(a,a+3.8)) cuts.push({a,b:a+3.8,kind:'tower',low:true});}
  }
  if (free && K.mass && len>38 && w.role!=='other') {
    const n=Math.floor(len/27),d=len/n,m=6+look.seed%4;
    for (let i=0;i<n;i++) {const a=d*(i+(look.seed&8?.68:.32))-m/2;if (clear(a,a+m,2.4)) cuts.push({a,b:a+m,kind:'mass'});}
  }
  cuts.sort((p,q)=>p.a-q.a);
  const lid=(a,b,o,top,deep)=>{(out.risers??=[]).push({a,b,lo:y1-.1,hi:top,o,deep,...K.other});trims.push({a:a-.05,b:b+.05,lo:top-.02,hi:top+.14,o:o+.05,colour:scale(metal,.75),metal:true});};
  const lines=(a,b,from,to,skin,o=0)=>{
    // Floor over floor, each with a pale band at its foot.
    for (let y=from,k=Math.max(1,Math.round((to-from)/R.fh)),h=(to-from)/k,i=0;i<k;i++,y+=h) {
      const s=!K.plain && (i || from>lo || !street)?.42:0;
      if (s) flat(a,b,y,y+s,{code:WALL.stone,colour:K.band},o);
      const on=K.top && topped && i===k-1 && k>1 && !o?K.other:skin;
      if (b-a<1.1) flat(a,b,y+s,y+h,on,o);else fields.push({a,b,lo:y+s,hi:y+h,o,...on,...K.style,fh:h-s});
    }
  };
  const body=(a,b)=>{
    if (b-a<.02) return;
    const m=b-a,n=K.bay?Math.max(1,Math.round(m/K.bay)):1,d=m/n;
    if (base) win(a,b,lo,up,{style:PAIR,bay:3.8},K.foot);
    else if (K.base && street) trims.push({a,b,lo:y0,hi:Math.min(hi,lo+.8),o:.27,colour:K.foot.colour,brick:K.foot.code===WALL.brick});
    const from=base?up:lo;
    if (K.order===0) return lines(a,b,from,hi,wall);
    if (K.order===1) {
      const top=K.top && topped && rows>2?floorY(rows-1):hi,p=Math.min(K.pier,d*.2);
      for (let i=0;i<n;i++) {const s=a+d*i;flat(s,s+p,from,top);win(s+p,s+d-p,from,top,K.style);flat(s+d-p,s+d,from,top);}
      if (top<hi) win(a,b,top,hi,{style:PAIR,bay:3},K.other);
      return;
    }
    // Upright strips: glass and panels of the second stuff in turn from the second floor to the eaves, windows at the ground.
    const foot=Math.max(from,up),q=Math.min(1.05,d*.2);
    if (foot>from) win(a,b,from,foot,{style:PAIR,bay:3.8});
    flat(a,b,hi-.5,hi);
    if (hi-.5-foot<1.5) return flat(a,b,foot,hi-.5);
    for (let i=0;i<n;i++) {
      const s=a+d*(i+.5);
      flat(s-d/2,s-q,foot,hi-.5);
      for (let k=0,c=Math.max(1,Math.round((hi-foot)/R.fh)),h=(hi-.5-foot)/c;k<c;k++) {flat(s-q,s+q,foot+h*k,foot+h*k+.85,K.other);glass(s-q,s+q,foot+h*k+.85,foot+h*(k+1));}
      flat(s+q,s+d/2,foot,hi-.5);
    }
  };
  let x=0;
  for (const q of cuts) {
    body(x,q.a);x=q.b;
    const {a,b}=q,m=(a+b)/2;
    if (q.kind==='door') {const g=floorY(Math.min(2,rows));glass(a,b,lo,g);win(a,b,g,hi,look.win);out.lobby={a,b,hi:g};continue;}
    flat(a,b,lo,hi);
    if (q.kind==='tower') {
      const o=q.low?.35:.6,top=y1+(q.low?.7:K.rise+.8),s=.8,from=floorY(1)-.5,c=rows-1;
      flat(a,b,y0,top,K.other,o);
      fields.push({a:m-s,b:m+s,lo:from,hi:hi-.2,o:o+.03,code:WALL.panel,colour:look.glass,style:CURTAIN,bay:1.6,fh:(hi-.2-from)/c});
      lid(a,b,o,top,q.low?2:4.4);
      continue;
    }
    if (q.kind==='mass') {
      const o=.5,top=y1+.75;
      if (K.order===0) {flat(a,b,y0,lo,K.other,o);for (let k=0;k<rows;k++) win(a,b,floorY(k),floorY(k+1),{style:PAIR,bay:(b-a)/2},K.other,o);}
      else {flat(a,a+1.1,y0,hi,K.other,o);flat(b-1.1,b,y0,hi,K.other,o);flat(a+1.1,b-1.1,y0,lo,K.other,o);win(a+1.1,b-1.1,lo,hi,K.style ?? {style:SASH,bay:3.1},K.other,o);}
      flat(a,b,hi,top,K.other,o);
      lid(a,b,o,top,4);
      continue;
    }
    const o=.9,gable=K.way==='gable',top=y1+(gable?.25:K.rise),p=Math.min(1.9,(b-a)*.17),g=Math.min(hi,Math.max(lo+3.4,floorY(Math.min(2,rows)))),skin=K.other;
    flat(a,a+p,y0,top,skin,o);flat(b-p,b,y0,top,skin,o);flat(a+p,b-p,y0,lo,skin,o);glass(a+p,b-p,lo,g,o);flat(a+p,b-p,g,top,skin,o);
    out.lobby={a:a+p,b:b-p,hi:g};
    out.forward={a,b,o,hi:top,skin,own:!gable,gable:gable?Math.min(3,(b-a)*.23):0,back:4};
    if (!gable) lid(a,b,o,top,5);
    if (K.way==='slab') trims.push({a:a-.8,b:b+.8,lo:top-.02,hi:top+.36,o:o+1.4,colour:scale(metal,.8),metal:true,deep:true});
    if (top-g>1.15) out.letters={s:m,y:g+(top-g)*.5-.24,h:.48,w:b-a-1.2,o:o+.02,on:skin.colour};
  }
  body(x,len);
  if (street) band(y0,y0+.3,.05,scale(look.stone,.82));
  if (base) band(up-.12,up+.12,.07);
  if (roof && K.brow && len>3) trims.push({a:-K.brow,b:len+K.brow,lo:y1-.02,hi:y1+.26,o:K.brow,colour:scale(metal,.62),metal:true,deep:true});
  return out;
}
/**
 * A wall of a public hall of today: one tall room of glass at the corner by the doors, under a flat roof that stands far out over it on square piers or
 * in a deep frame; beside it a mass of plain masonry, a little forward and higher than the rest; the doors in a lower strip of glass; quiet windows in
 * the wall everywhere else.
 */
function modernWall(look,w,out,{lo,hi,rows,street,floorY,L,la,lb,front,base,alt,flat,win,glass,band,bare,topped}) {
  const {len,y0,y1}=w,{wall,stone,metal,use}=look,trims=out.trims,edge=mix(look.stone,PALE,.45),tall=y1-y0>4.6 && w.crown && !w.pitched && !w.gabled && street;
  const a1=street && rows>1?floorY(1):lo,b1=topped && rows>1 && look.scheme>.5?floorY(rows-1):hi,cuts=[];
  let C=w.glassAt!=null && len>5 && y1-y0>3.4?len<9?len:Math.min(14,Math.max(6,len*.38)):0,at=w.glassAt;
  if (C && L && C<len) {
    // The doors keep clear of the corner, or stand in it.
    const d=w.door,k=at?len-d:d;
    if (k<C+4) C=Math.min(len,Math.max(C,k+4.5));
  }
  const slab=(a,b,l,r)=>{
    // The roof over the glass, its edge pale and as thick as a man's arm is long, and the square piers that carry it.
    const o=look.modern==='slab'?2.3:.9;
    if (look.modern==='slab') trims.push({a:l?a-o:a-.9,b:r?b+o:b+.9,lo:y1-.12,hi:y1+.5,o,colour:edge,deep:true});
    else if (look.modern==='frame') {
      const t=.55,f=y0+(rows>1 && street?a1-y0:.1),c=scale(metal,.95);
      trims.push({a:l?a-o:a,b:r?b+o:b,lo:y1-.35,hi:y1+.25,o,colour:c,metal:true,deep:true},{a:l?a-o:a,b:r?b+o:b,lo:f-.25,hi:f+.25,o,colour:c,metal:true,deep:true});
      if (!l) trims.push({a,b:a+t,lo:f+.25,hi:y1-.35,o,colour:c,metal:true,deep:true});
      if (!r) trims.push({a:b-t,b,lo:f+.25,hi:y1-.35,o,colour:c,metal:true,deep:true});
      return;
    } else trims.push({a:l?a-.5:a,b:r?b+.5:b,lo:y1-.36,hi:y1+.06,o:.5,colour:scale(metal,.7),metal:true});
    const n=Math.max(1,Math.round((b-a)/5.4)),q=.36;
    for (let i=0;i<=n;i++) {const s=Math.max(a+q,Math.min(b-q,a+(b-a)*i/n));trims.push({a:s-q,b:s+q,lo:y0,hi:y1-.12,o:.42,colour:edge});}
  };
  if (C) cuts.push({a:at?len-C:0,b:at?len:C,kind:'corner'});
  else if (L && tall && w.main) cuts.push({a:la,b:lb,kind:'corner',mid:true});
  const c=cuts[0];
  // The glass about the doors ends where the corner's begins.
  if (L && !(c && w.door>c.a && w.door<c.b)) cuts.push({a:c && c.b<w.door?Math.max(la,c.b):la,b:c && c.a>w.door?Math.min(lb,c.a):lb,kind:'door'});
  // The solid part stands next to the glass, on the side with more room.
  if (c && w.crown && !w.pitched && y1-y0>4) {
    const M=(a,b)=>Math.min(8,(b-a)*.42),l=[c.b<len-.1?[c.b,cuts[1]?.b>c.b?cuts[1].a:len]:null,c.a>.1?[cuts[1]?.b<=c.a?cuts[1].b:0,c.a]:null].filter(Boolean).sort((p,q)=>q[1]-q[0]-p[1]+p[0])[0],m=l?M(...l):0;
    const q=m>2.6 && (l[0]===c.b?{a:c.b,b:c.b+m,kind:'mass'}:{a:c.a-m,b:c.a,kind:'mass'});
    if (q && !w.ways?.some(s=>s>q.a-2 && s<q.b+2)) cuts.push(q);
  }
  cuts.sort((p,q)=>p.a-q.a);
  // The top floor of half of them is clad in metal.
  const upper=(a,b)=>{win(a,b,a1,b1);if (b1<hi) {win(a,b,b1,hi,{style:RIBBON,bay:3},alt);trims.push({a,b,lo:b1-.08,hi:b1+.08,o:.05,colour:scale(metal,.75),metal:true});}};
  const body=(a,b)=>{
    if (b-a<.02) return;
    if (OPENHALL.test(use)) {
      // Courts and stages need walls more than windows: a foot of stone, over a gym a strip of glass under the roof.
      const up=look.foot || use==='rec'?Math.min(hi,lo+3.1):lo,day=use==='rec' && (front || w.open || w.role==='side') && hi-up>4?1.3:0;
      bare(a,b,lo,up,look.foot || base);flat(a,b,up,hi-day-(day?.8:0));
      if (day) {win(a,b,hi-day-.8,hi-.8,{style:RIBBON,bay:3},alt);flat(a,b,hi-.8,hi);}
      for (let i=1,n=Math.round((b-a)/7.4);i<n;i++) trims.push({a:a+(b-a)*i/n-.07,b:a+(b-a)*i/n+.07,lo:up,hi:hi-day-(day?.8:0),o:.05,colour:scale(wall.colour,.74)});
      return;
    }
    // Dining rooms and reading rooms look out over the walks; the rest is wall with a window to a room or two.
    if (a1>lo) {if (/^(union|library)$/.test(use) && front && b-a>4) {flat(a,b,lo,lo+.5,base);glass(a,b,lo+.5,a1-.4);flat(a,b,a1-.4,a1);} else win(a,b,lo,a1,{style:PAIR,bay:look.win.bay},base);}
    upper(a,b);
  };
  let x=0;
  for (const q of cuts) {
    body(x,q.a);x=q.b;
    if (q.kind==='mass') {
      const skin=look.mass || wall,o=.5,top=y1+(look.modern==='slab'?-.12:.9);
      flat(q.a,q.b,lo,hi,skin);flat(q.a,q.b,y0,top,skin,o);
      trims.push({a:q.a-.04,b:q.b+.04,lo:top-.02,hi:top+.12,o:o+.05,colour:scale(metal,.75),metal:true});
      if (top>y1) (out.risers??=[]).push({a:q.a,b:q.b,lo:y1-.1,hi:top,o,deep:4,...skin});
      if (front && q.b-q.a>4.5) out.letters={s:(q.a+q.b)/2,y:Math.min(hi,y1)-1.5,h:.46,w:q.b-q.a-.8,o:o+.02,on:skin.colour};
      continue;
    }
    if (q.kind==='door') {glass(q.a,q.b,lo,a1>lo?a1:hi);if (a1>lo) upper(q.a,q.b);out.lobby={a:q.a,b:q.b,hi:a1>lo?a1:hi};continue;}
    glass(q.a,q.b,lo,hi);
    if (L && w.door>q.a && w.door<q.b) out.lobby={a:q.a,b:q.b,hi};
    if (tall || C && w.crown && !w.pitched) slab(q.a,q.b,!q.mid && at===0,!q.mid && at===1);
  }
  body(x,len);
  if (street) band(y0,y0+.35,.05,scale(stone,.82));
  if (street && /^(union|library|arts)$/.test(use) && (front || C)) out.lounge=c && !front?[c.a,c.b]:[0,len];
  return out;
}
/** Tables under umbrellas before the glass of a union or a library, where there is a paved court eight metres deep and no way to a door. */
export function terrace(sink,e,s0,span,{p,tile,ways}) {
  if (!span || !tile.surfaceAt) return;
  const paved=/^(path|sidewalk|hard)$/,cloth=[18,18,9,8][p.f.seed%4],court=s=>[-1.6,0,1.6].every(k=>[1,3,5,7,8].every(o=>paved.test(tile.surfaceAt(...e.at(s+k,o)))));
  let n=0;
  for (let s=s0+span[0]+2;s<s0+span[1]-1.8 && n<10;s+=3.7) {
    if (ways.some(d=>Math.abs(d.s-s)<(d.main?7:4)) || !court(s)) continue;
    for (const o of n%3===1?[3]:[2.6,6]) {
      const [x,z]=e.at(s+(o>3?1.1:0),o),y=tile.height(x,z);
      if (Math.abs(tile.height(...e.at(s,o+1))-y)>.12) continue;
      sink.instance('site.table',x,y,z,s*2,1,1,1,cloth>9?11:8);
      if ((n+(o>3?1:0))%3<2) sink.instance('site.umbrella',x,y,z,s,1,1,1,cloth);
      sink.colliders.push({type:'cylinder',x,z,r:.55,y0:y-.2,y1:y+.76,kind:'post'});
    }
    n++;
  }
}

export const shifted=(e,o)=>o?{...e,F:(s,y,q=0)=>e.F(s,y,q+o),at:(s,q=0)=>e.at(s,q+o)}:e;
/** Draw a layout on a wall. e: its face frame, s0: where the stretch starts. */
export function drawCampusWall(sink,e,s0,floor,layout,seed) {
  if (layout.shutters) drawShutters(sink,e,s0,floor,layout.shutters);
  for (const f of layout.fields) {
    const q=shifted(e,f.o),a=s0+f.a,b=s0+f.b,lo=floor+f.lo,hi=floor+f.hi,skin={code:f.code,colour:f.colour};
    if (f.style!=null) grid(sink,q,a,b,lo,hi,{floorH:f.fh,bay:f.bay,style:f.style+(f.style===CURTAIN?0:CLAD[f.code] ?? 0)+(f.arch?64:0),colour:f.colour,seed});
    else panel(sink,q,a,b,lo,lo,hi,hi,skin,{floor,seed});
    if (f.o<.2) continue;
    // Returns of what stands forward, and its top.
    panel(sink,{F:(t,y)=>e.F(a,y,t)},0,f.o,lo,lo,hi,hi,skin,{floor,seed});
    panel(sink,{F:(t,y)=>e.F(b,y,f.o-t)},0,f.o,lo,lo,hi,hi,skin,{floor,seed});
    trim(sink,e,a,b,hi-.02,hi,0,f.o,scale(f.colour,.8),{skip:'bdflr'});
  }
  for (const c of layout.coping ?? []) copingOf(sink.buf('bldgTrim'),e,s0,floor,c,c.colour,[FINISH.concrete,0]);
  for (const t of layout.trims) box(sink.buf('bldgTrim','all',t.o>.3),e.F,s0+t.a,s0+t.b,floor+t.lo,floor+t.hi,0,t.o,t.colour,[t.metal?FINISH.metal:t.brick?FINISH.brick:FINISH.concrete,0],'b');
  for (const r of layout.risers ?? []) riser(sink,e,s0,floor,r,(F,w,lo,hi)=>panel(sink,{F},0,w,lo,lo,hi,hi,r,{floor,seed}),c=>trim(sink,e,s0+r.a,s0+r.b,floor+r.hi-.05,floor+r.hi,-r.deep,r.o,c,{skip:'bdflr'}));
  const v=layout.forward;
  if (v?.arch) archway(sink,e,s0,floor,v,seed);
  else if (v && !v.own) riser(sink,e,s0,floor,{...v,lo:v.hi-1.1,deep:.9},(F,w,lo,hi)=>panel(sink,{F},0,w,lo,lo,hi,hi,v.skin,{floor,seed}),c=>trim(sink,e,s0+v.a,s0+v.b,floor+v.hi-.05,floor+v.hi,-.9,v.o,c,{skip:'bdflr'}));
  if (v?.gable) {
    const m=s0+(v.a+v.b)/2,y=floor+v.hi,G=shifted(e,v.o),back=v.back ?? 2.5;
    for (const [a,b,p,q] of [[s0+v.a,m,0,v.gable],[m,s0+v.b,v.gable,0]]) {
      panel(sink,G,a,b,y,y,y+p,y+q,v.skin,{floor,seed});
      panel(sink,{F:(t,h,o=0)=>e.F(a+b-t,h,.1-back-o)},a,b,y,y,y+q,y+p,v.skin,{floor,seed});
      polygon(sink.buf('bldgTrim'),[e.F(a,y+p+.06,v.o+.3),e.F(b,y+q+.06,v.o+.3),e.F(b,y+q+.06,-back),e.F(a,y+p+.06,-back)],DARK,null,[FINISH.metal,0]);
      polygon(sink.buf('bldgTrim'),[e.F(a,y+p-.22,v.o+.3),e.F(b,y+q-.22,v.o+.3),e.F(b,y+q+.06,v.o+.3),e.F(a,y+p+.06,v.o+.3)],v.rake ?? DARK,null,[FINISH.metal,0]);
    }
  }
}
// The stone on the edge of an arched end, one straight piece of it.
function copingOf(b,e,s0,floor,c,colour,X) {
  const P=(k,h,o)=>e.F(s0+(k?c.b:c.a),floor+(k?c.y1:c.y0)+h,o);
  polygon(b,[P(0,-.5,.14),P(1,-.5,.14),P(1,.14,.14),P(0,.14,.14)],colour,null,X);
  polygon(b,[P(0,.14,.14),P(1,.14,.14),P(1,.14,-.3),P(0,.14,-.3)],colour,null,X);
  polygon(b,[P(1,-.5,.14),P(0,-.5,.14),P(0,-.5,0),P(1,-.5,0)],colour,null,X);
}
// A round arch in a wall that stands forward: the brick over it, a ring of stone, the depth of the opening.
function archway(sink,e,s0,floor,v,seed) {
  const {s,r,spring}=v.arch,G=shifted(e,v.o),T=sink.buf('bldgTrim'),X=[FINISH.concrete,0],m=s0+s,n=10,top=floor+v.hi,ring=v.arch.stone,inner=scale(v.skin.colour,.72);
  const P=(k,q,o)=>{const a=Math.PI*k/n;return G.F(m-q*Math.cos(a),floor+spring+q*Math.sin(a),o);},side=(k,h)=>G.F(m+k*r,floor+h,0);
  for (const k of [-1,1]) panel(sink,G,k<0?s0+v.a:m+r,k<0?m-r:s0+v.b,floor+spring,floor+spring,top,top,v.skin,{floor,seed});
  for (let i=0;i<n;i++) {
    const [a,b]=[i,i+1].map(k=>Math.PI*k/n),y=q=>floor+spring+r*Math.sin(q);
    panel(sink,G,m-r*Math.cos(a),m-r*Math.cos(b),y(a),y(b),top,top,v.skin,{floor,seed});
    polygon(T,[P(i,r,.05),P(i+1,r,.05),P(i+1,r+.34,.05),P(i,r+.34,.05)],ring,null,X);
    polygon(T,[P(i,r,-v.o),P(i+1,r,-v.o),P(i+1,r,.05),P(i,r,.05)],inner,null,X);
  }
  box(T,G.F,m-.2,m+.2,floor+spring+r-.04,floor+spring+r+.46,0,.12,ring,X,'b');
  for (const k of [-1,1]) {
    const q=[G.F(m+k*r,floor-.5,-v.o),G.F(m+k*r,floor-.5,0),side(k,spring),G.F(m+k*r,floor+spring,-v.o)];
    polygon(T,k<0?q:q.reverse(),inner,null,X);
    box(T,G.F,m+k*(r+.2)-.24,m+k*(r+.2)+.24,floor+spring-.22,floor+spring,-.02,.1,ring,X,'b');
  }
}
// The part of a stair tower or a raised middle that shows over the roof: two sides, a back and a lid.
function riser(sink,e,s0,floor,r,side,lid) {
  const a=s0+r.a,b=s0+r.b,lo=floor+r.lo,hi=floor+r.hi;
  side((t,y)=>e.F(a,y,t-r.deep),r.deep,lo,hi);
  side((t,y)=>e.F(b,y,-t),r.deep,lo,hi);
  side((t,y)=>e.F(b-t,y,-r.deep),b-a,lo,hi);
  lid(r.colour?scale(r.colour,.75):[.35,.34,.32]);
}
const LOOKS={[PAIR]:[.72,.5,.2,1],[RIBBON]:[.94,.47,.23,4],[CURTAIN]:[.92,.8,.1,4],[PIERS]:[.82,.72,.2,1],[LOFT]:[.8,.72,.16,1],[PANELLED]:[.88,.66,.06,4],[SASH]:[.64,.62,.18,1],[STRIP]:[.5,.6,.2,1],[SLOTS]:[.34,.6,.2,1],[TWIN]:[.42,.6,.18,1]};
const byte=v=>Math.max(0,Math.min(255,Math.round(v*255)));
/** The same layout from afar. */
export function farCampusWall(sink,e,s0,floor,layout,farWall) {
  const b=sink.buf('bldgFar','far',false),X=[0,0,0,0];
  for (const f of layout.fields) {
    const a=s0+f.a,c=s0+f.b,lo=floor+f.lo,hi=floor+f.hi,colour=f.style===CURTAIN?f.colour:farWall(f.code,f.colour),pts=[e.F(a,lo,f.o),e.F(c,lo,f.o),e.F(c,hi,f.o),e.F(a,hi,f.o)];
    if (f.style!=null) {
      const n=Math.max(1,Math.round((c-a)/f.bay))*(f.style===TWIN?2:1),rows=(hi-lo)/f.fh,[w,h,sill,kind]=LOOKS[f.style];
      polygon(b,pts,colour,(_,i)=>[i%3?n:0,i<2?0:rows],[byte(w),byte(h),byte(sill),f.arch?5:kind]);
    } else polygon(b,pts,colour,null,X);
    if (f.o>=.2) {polygon(b,[e.F(a,lo,0),e.F(a,lo,f.o),e.F(a,hi,f.o),e.F(a,hi,0)],colour,null,X);polygon(b,[e.F(c,lo,f.o),e.F(c,lo,0),e.F(c,hi,0),e.F(c,hi,f.o)],colour,null,X);}
  }
  // Only the bands wide enough to be seen from there.
  for (const t of layout.trims) if (t.o>.25 && (t.deep || t.b-t.a>1.2)) box(b,e.F,s0+t.a,s0+t.b,floor+t.lo,floor+t.hi,0,t.o,farWall(WALL.concrete,t.colour),X,t.deep?'b':'blr');
  for (const c of layout.coping ?? []) copingOf(b,e,s0,floor,c,farWall(WALL.concrete,c.colour),X);
  const v=layout.forward;
  if (v?.gable) {
    const m=s0+(v.a+v.b)/2,y=floor+v.hi,c=farWall(v.skin.code,v.skin.colour),back=v.back ?? 2.5;
    if (v.arch) polygon(b,[e.F(m-3.1,floor+3.4,v.o),e.F(m+3.1,floor+3.4,v.o),e.F(m+3.1,y,v.o),e.F(m-3.1,y,v.o)],c,null,X);
    polygon(b,[e.F(s0+v.a,y,v.o),e.F(s0+v.b,y,v.o),e.F(m,y+v.gable,v.o)],c,null,X);
    polygon(b,[e.F(s0+v.a,y,v.o),e.F(m,y+v.gable,v.o),e.F(m,y+v.gable,-back),e.F(s0+v.a,y,-back)],DARK,null,[0,0,0,2]);
    polygon(b,[e.F(m,y+v.gable,v.o),e.F(s0+v.b,y,v.o),e.F(s0+v.b,y,-back),e.F(m,y+v.gable,-back)],DARK,null,[0,0,0,2]);
  }
  for (const r of layout.risers ?? []) riser(sink,e,s0,floor,r,(F,w,lo,hi)=>polygon(b,[F(0,lo),F(w,lo),F(w,hi),F(0,hi)],farWall(r.code,r.colour),null,X),c=>polygon(b,[e.F(s0+r.a,floor+r.hi,r.o),e.F(s0+r.b,floor+r.hi,r.o),e.F(s0+r.b,floor+r.hi,-r.deep),e.F(s0+r.a,floor+r.hi,-r.deep)],c,null,[0,0,0,2]));
}

/** Whether a wall looks on a street; one on the slant counts for both the sides it stands between. */
export function streetWall(p,e) {
  const [u,v]=p.reg.frame.localDir(e.nx,e.nz);
  return [u,v,-u,-v].some((k,i)=>k>.35 && p.campus.open?.[i]);
}
/** Which end of a wall stands at a corner that is opened up in glass: 0, 1 or null. */
export function glassEnd(look,e,s0,s1) {
  const near=s=>{const [x,z]=e.at(s);return look.corners?.some(c=>Math.hypot(x-c[0],z-c[1])<.7);};
  return near(s0)?0:near(s1)?1:null;
}

const seedOf=v=>Math.abs(Math.round(v*31))&255;
const blocked=/^(road|curb|parking|water|building|driveway)$/;
/** A way up without steps, along the wall from the landing of a flight: one in twelve, a kerb and rails on its open side. */
function ramp(sink,e,s,half,y,tile) {
  half=Math.min(1.4,half+.12);
  for (const d of s>e.len/2?[-1,1]:[1,-1]) {
    const foot=t=>tile.height(...e.at(s+d*(half+t),.85)),rise=y-foot(1),L=Math.max(1.8,rise*12);
    if (rise<.2 || rise>.74 || s+d*(half+L+1.2)<.5 || s+d*(half+L+1.2)>e.len-.5 || [.3,.7,1].some(k=>[.3,1.5].some(o=>blocked.test(tile.surfaceAt?.(...e.at(s+d*(half+L*k),o)) ?? '')))) continue;
    const end=foot(L)+.02,T=sink.buf('bldgTrim'),X=[FINISH.concrete,0],M=[FINISH.metal,0],h=t=>d>0?y-.025+(end-y+.025)*t/L:end+(y-.025-end)*t/L,F=(t,v,o)=>e.F(d>0?s+half+t:s-half-L+t,h(t)+v,o);
    box(T,F,0,L,-rise-.4,0,.02,1.18,[.5,.48,.43],X,'b');box(T,F,0,L,-.1,.14,1.18,1.32,[.46,.44,.4],X,'b');
    for (const v of [.5,.9]) box(T,F,0,L,v,v+.045,1.22,1.265,DARK,M,'');
    for (let i=0,n=Math.max(2,Math.ceil(L/2));i<=n;i++) {const t=Math.min(L-.05,Math.max(0,L*i/n-.02));box(T,F,t,t+.045,.1,.92,1.22,1.265,DARK,M,'bd');}
    for (let i=0,n=Math.max(2,Math.ceil(rise/.14));i<n;i++) {const a=L*i/n,b=L*(i+1)/n,p=(t,o)=>{const q=F(t,0,o);return [q[0],q[2]];};sink.colliders.push({kind:'stairs',type:'prism',y0:end-.6,y1:F((a+b)/2,0,0)[1],ring:[p(a,0),p(b,0),p(b,1.2),p(a,1.2)]});}
    return;
  }
}
const top_=a=>a.spring+a.r;
const grade=(f,s,floor,tile)=>Math.min(floor+.02,tile.height(...f.at(s,1.6))+.04);
const clearAt=(tile,f,s,hw,deep)=>[0,.25,.5,.75,1].every(k=>[1.2,deep].every(q=>!blocked.test(tile.surfaceAt?.(...f.at(s+(k-.5)*2*hw,q)) ?? '')));
/**
 * A flat roof run far out over the glass before the main doors, on columns, the same near and far. f: the frame of the wall; d: the door; H: the height of the
 * wall. Null: none, or no room for it. Old halls have no columns here: outline and survey do not tell which of them do (4 right, 4 wrong and most missed: tools/housing/halls/README.md).
 */
export function campusFront(look,f,d,H,tile) {
  const s=d.s,room=f.len;
  if (!d.main || !look.deck || look.pitched || !(H>4.6) || H>=16 && !look.modern || room<=10) return null;
  // It covers the doors, not always with them in its middle.
  const hw=Math.min(room*.46,look.use==='union'?11:8.5),deep=4.3,cap=look.modern && H>6.6?Math.min(H-2,campusRows(look,H).fh+.25):H+.02,off=Math.max(hw,Math.min(room-hw,s))-s;
  return clearAt(tile,f,s+off,hw,deep)?{off,hw,deep,cap,n:Math.max(2,Math.round(hw/2.9)),r:.24,colour:mix(look.stone,PALE,.5),roof:scale(look.metal,.62)}:null;
}
/** The same in the distant shell. */
export function farFront(sink,e,d,{look,top,floor,tile,forward:v=null,letters=null,s0=0},far) {
  const f=v && d.s>s0+v.a && d.s<s0+v.b?shifted(e,v.o):e;
  const q=campusFront(look,e,d,top,tile);
  if (q) drawFront(sink,e,d.s,q,{y:floor-.6,floor},far);
  else if (d.main && portalAt(look,f,d.s,top,tile,v?.arch || letters)) portal(sink.buf('bldgFar','far',false),f,d.s,floor,look,tile,far);
}
/** Its columns and the roof they carry. At: {y (their foot), floor, low}; far: the wall colours of the distant shell, or nothing. */
export function drawFront(sink,f,s,q,{y,floor,low=y},far=null) {
  const {hw,deep,n,r,colour}=q;
  s+=q.off;
  const b=far?sink.buf('bldgFar','far',false):sink.buf('bldgTrim'),X=far?[0,0,0,0]:[FINISH.concrete,0],c=far?far(WALL.concrete,colour):colour,up=floor+q.cap;
  for (let i=0;i<n;i++) {
    const a=(hw-.7)*(2*i/(n-1)-1),o=deep-.7;
    if (far) {box(b,f.F,s+a-r,s+a+r,y,up,o-r,o+r,c,X,'ud');continue;}
    const [x,z]=f.at(s+a,o);
    post(b,x,z,low-.3,up,r,r,12,colour,X,false);
    sink.colliders.push({type:'cylinder',x,z,r:r+.02,y0:low-.6,y1:up,kind:'post'});
  }
  box(b,f.F,s-hw,s+hw,up,up+.34,0,deep,far?far(WALL.concrete,q.roof):q.roof,X,'b');
}
// The way into an old hall: a block of stone one storey high before the wall, the doors deep in a round arch, near and far the same.
const PORTAL={w:2.35,o:1.05,r:1.25,spring:2.15,hi:4.35};
/** Whether an old hall has that one (four in ten, where the wall has no name or arch of its own there), or a frame of stone with a hood. */
export const portalAt=(look,f,s,H,tile,own)=>look.age==='old' && !look.chapter && !own && look.scheme*97%1<.42 && H>PORTAL.hi+.6 && Math.min(s,f.len-s)>PORTAL.w+.2 && clearAt(tile,f,s,PORTAL.w,PORTAL.o+.5);
function portal(b,f,s,y,look,tile,far) {
  const {w,o,r,spring,hi}=PORTAL,F=f.F,low=Math.min(y,...[-w,w].map(k=>tile.height(...f.at(s+k,o))))-.3,X=far?[0,0,0,0]:[FINISH.concrete,0],stone=far?far(WALL.concrete,look.stone):look.stone,top=y+hi;
  for (const k of [-1,1]) box(b,F,s+(k<0?-w:r),s+(k<0?-r:w),low,y+spring,0,o,stone,X,'bdu');
  box(b,F,s-r,s+r,low,y-.02,0,o,scale(stone,.8),X,'bd');
  // Over the springing: the front round the arch and the two ends of the block.
  const n=far?4:10,at=i=>Math.PI*i/n,P=(q,a,d)=>F(s-q*Math.cos(a),y+spring+q*Math.sin(a),d),dark=scale(stone,.62);
  for (const k of [-1,1]) {const q=[F(s+k*w,y+spring,0),F(s+k*w,y+spring,o),F(s+k*w,top,o),F(s+k*w,top,0)];polygon(b,k<0?q:q.reverse(),stone,null,X);
    const f=[F(s+k*w,y+spring,o),F(s+k*r,y+spring,o),F(s+k*r,top,o),F(s+k*w,top,o)];polygon(b,k<0?f:f.reverse(),stone,null,X);}
  for (let i=0;i<n;i++) {
    const [a,c]=[at(i),at(i+1)];
    polygon(b,[P(r,a,o),P(r,c,o),F(s-r*Math.cos(c),top,o),F(s-r*Math.cos(a),top,o)],stone,null,X);
    polygon(b,[P(r,a,.02),P(r,c,.02),P(r,c,o),P(r,a,o)],dark,null,X);
    if (!far) polygon(b,[P(r+.06,a,o+.05),P(r+.06,c,o+.05),P(r+.4,c,o+.05),P(r+.4,a,o+.05)],mix(stone,PALE,.35),null,X);
  }
  box(b,F,s-w-.14,s+w+.14,top,top+.32,0,o+.16,mix(stone,PALE,.25),X,'b');
  if (far) return polygon(b,[F(s-r,y,.03),F(s+r,y,.03),F(s+r,y+spring+r*.7,.03),F(s-r,y+spring+r*.7,.03)],DARK,null,X);
  box(b,F,s-.2,s+.2,y+spring+r-.02,y+spring+r+.5,o,o+.12,mix(stone,PALE,.35),X,'b');
}
/** Doors, steps, porch and name. d: {s} on the wall e; top: height of that wall over the floor; o: how far the wall stands forward there. */
export function campusDoor(sink,e,d,{p,floor,tile,look,top,o=0,steps=null,named=false,letters=false,arch=null,span=[0,e.len]}) {
  const {use,age,stone}=look,f=shifted(e,o),s=d.s,clear=(hw,deep)=>clearAt(tile,f,s,hw,deep);
  let y=grade(f,s,floor,tile);
  // A flight up to the floor of the hall; without room for one the doors stand at the ground.
  const rise=(q,half)=>{if (floor-y>.2 && steps?.(q,s,half,floor+.02)) y=floor+.02;};
  if (top-(y-floor)<3) return;
  const T=sink.buf('bldgTrim'),X=[FINISH.concrete,0],metal=[FINISH.metal,0],name=plain(p.b.name ?? ''),room=e.len;
  const front=campusFront(look,f,d,top,tile);
  const write=(at,h,w,out)=>name?lettering(sink,f.F,s,at,h,name.toUpperCase(),scale(stone,.3),w,out,.13):0;
  if (look.chapter) return chapterDoor(sink,f,s,{look,floor,H:top,lo:span[0],hi:span[1],main:Boolean(d.main),fh:campusRows(look,top,look.pitched).fh,clear,tile,shifted,up:(q,half)=>{rise(q,half);return y;},seed:seedOf(s)});
  if (arch) {
    rise(f,1.35);
    pane(sink,shifted(e,arch.set).F,s,y,arch.r*2,floor-y+arch.spring+arch.r,OPEN.entrance,[.16,.11,.08],seedOf(s),.1);
    box(T,e.F,s-arch.r,s+arch.r,y-.7,y-.02,0,o,scale(stone,.8),X,'b');
    if (name) {box(T,f.F,s-1.9,s+1.9,floor+top_(arch)+.62,floor+top_(arch)+1.2,0,.08,stone,X,'b');write(floor+top_(arch)+.76,.3,3.4,.1);}
    ramp(sink,f,s,1.35,y,tile);
    return;
  }
  if (age==='old') {
    const h=3.05;
    if (d.main && portalAt(look,f,s,top,tile,letters)) {
      const {w,r,o:out,spring,hi}=PORTAL;
      rise(shifted(f,out),1.35);
      portal(T,f,s,y,look,tile);
      for (const k of [-1,1]) sink.colliders.push({type:'prism',ring:[[k<0?-w:r,0],[k<0?-r:w,0],[k<0?-r:w,out],[k<0?-w:r,out]].map(([a,q])=>f.at(s+a,q)),y0:y-1,y1:y+hi,kind:'wall'});
      pane(sink,shifted(f,.06).F,s,y,r*2,spring+r,OPEN.entrance,[.16,.11,.08],seedOf(s),.1);
      if (name && !named) lettering(sink,f.F,s,y+hi+.02,.27,name.toUpperCase(),scale(stone,.3),2*PORTAL.w-.4,out+.19,.13);
      ramp(sink,shifted(f,out),s,1.35,y,tile);
      return;
    }
    rise(f,1.35);
    const w=use==='main'?2.5:1.95,In=shifted(f,.1);
    // Stone about the doors, not the windows of the bay they take the place of.
    box(T,f.F,s-w,s+w,y-.4,y+h+.3,0,.1,stone,X,'b');
    pane(sink,In.F,s,y,2.3,h,OPEN.entrance,[.16,.11,.08],seedOf(s),.4);
    // A frontispiece: piers, a flat hood on brackets or a small gable, the name cut over the door.
    const hood=y+h+.95;
    if (w>2) for (const k of [-1,1]) pane(sink,In.F,s+k*1.62,y,.8,h-.5,OPEN.sidelite,[.16,.11,.08],seedOf(s),.4);
    for (const k of [-1,1]) box(T,f.F,s+k*w-.36,s+k*w+.36,y-.4,hood,0,.42,stone,X,'bd');
    box(T,f.F,s-w-.62,s+w+.62,hood,hood+.34,0,.72,stone,X,'b');
    box(T,f.F,s-w+.36,s+w-.36,y+h+.06,hood,0,.3,stone,X,'b');
    if (use==='hall' || look.scheme>.5) pediment(T,f.F,s,hood+.34,w+.62,.72,stone,1.1);
    else {box(T,f.F,s-w,s+w,hood+.34,hood+.95,0,.5,stone,X,'b');box(T,f.F,s-w-.12,s+w+.12,hood+.95,hood+1.1,0,.6,stone,X,'b');}
    if (!named) write(y+h+.3,.36,2*w-.8,.33);
    ramp(sink,f,s,1.35,y,tile);
    return;
  }
  // What stands about the doors, by the shares counted on photos of dated halls (tools/housing/halls/README.md).
  const lot=(p.f.seed>>>7)%100,mid=age==='mid',h=mid?2.75:3.1,hw=Math.min(room*.42,use==='union' || use==='arts'?7:mid?4.4:4),open=!front && clear(hw,3.4),set=!front && lot>=(mid?50:35) && lot<78 && top>5 && clear(hw,1.4),lip=!front && !set && lot>=78,free=open && !set && !lip,deep=set?1.25:lip?.5:free?mid?3.6:3.2:1.1,own=look.foot ?? look.wall,
    edge=set?own.colour:mid?(look.scheme<.6?PALE:stone):scale(look.metal,.75),thick=set?1:mid?.42:.5;
  const half=Math.min(1.9,hw*.5);
  rise(f,half);
  if (front) drawFront(sink,f,s,front,{y,floor,low:Math.min(y,...[-1,0,1].map(k=>tile.height(...f.at(s+(front.off ?? 0)+k*front.hw,front.deep-.7))))});
  pane(sink,f.F,s,y,half*2,h,OPEN.entrance,mid || look.scheme>.6?[.6,.6,.57]:[.05,.05,.05],seedOf(s),.12,.05);
  for (const k of [-1,1]) if (hw-half>1.1) pane(sink,f.F,s+k*(half+(hw-half)/2),y,hw-half-.1,h,OPEN.lobby,[.06,.06,.06],seedOf(s+k),.12,.05);
  // Under a roof on columns that crosses the wall over the doors there is no second one; the name stands on its edge.
  const under=front && front.cap<top-.5;
  if (!under) box(T,f.F,s-hw-.3,s+hw+.3,y+h+.12,y+h+.12+thick,0,deep,edge,set?[own.code===WALL.brick?FINISH.brick:FINISH.concrete,0]:mid?X:metal,'b');
  // A frame of pale stone about the doors, and one end of the canopy on a wall of its own: what tells the way in from the far side of a lawn.
  for (const k of [-1,1]) box(T,f.F,s+k*(hw+.12)-.18,s+k*(hw+.12)+.18,y-.4,y+h+.12,0,.24,stone,X,'bd');
  // Doors set back stand between two such walls, under a deep lintel.
  for (const fin of set?[-1,1]:free && look.scheme>.45?[look.seed&1?-1:1]:[]) {
    const g=Math.min(tile.height(...f.at(s+fin*(hw-.2),deep-.3)),y)-.3,ring=[[-.2,0],[.2,0],[.2,deep-.25],[-.2,deep-.25]].map(([a,q])=>f.at(s+fin*(hw-.2)+a,q));
    box(T,f.F,s+fin*(hw-.2)-.2,s+fin*(hw-.2)+.2,g,y+h+.13,0,deep-.25,set?own.colour:look.wall.code===WALL.brick?look.wall.colour:stone,[(set?own:look.wall).code===WALL.brick?FINISH.brick:FINISH.concrete,0],'bu');
    sink.colliders.push({type:'prism',ring,y0:g,y1:y+h,kind:'wall'});
  }
  if (free) for (const k of [-1,1]) {
    if (look.scheme>.45 && k===(look.seed&1?-1:1)) continue;
    const [x,z]=f.at(s+k*(hw-.35),deep-.4),g=tile.height(x,z);
    post(T,x,z,g-.2,y+h+.14,mid?.11:.09,mid?.11:.09,10,mid?edge:DARK,metal,false);
    sink.colliders.push({type:'cylinder',x,z,r:.16,y0:g-.2,y1:y+h,kind:'post'});
  }
  // The name on the edge of the canopy; one too long for it without what follows the first comma or dash, or not at all.
  if (name && !named) {
    const tall=under?.27:mid?.3:.36,at=under?floor+front.cap+.035:y+h+.12+(thick-tall)/2;
    for (const text of [name,name.split(/,| [-\u2013(]/)[0]]) if (lettering(sink,f.F,s,at,tall,text,against(under?front.roof:edge,[.07,.07,.075]),2*hw-.2,(under?front.deep:deep)+.03,.13)) break;
  }
  ramp(sink,f,s,half,y,tile);
}

/** The name in letters on a blank end of the building. */
export function campusLetters(sink,e,s0,floor,q,p) {
  const name=plain(p.b.name ?? '').toUpperCase();
  // Letters cut into stone are only as dark as their own shade.
  if (q && name) return lettering(sink,e.F,s0+q.s,floor+q.y,q.h ?? .62,name,q.cut?scale(q.on,.3):against(q.on,[.08,.08,.085]),q.w,q.o,.13);
}
/** A lesser door where another walk ends: in a pier of masonry of its own that covers the windows behind it, under a flat hood. */
export function campusSideDoor(sink,e,s,{p,floor,tile,look,top,steps=null}) {
  const old=look.age==='old',h=old?2.9:2.5,hw=old?1.5:1.7,y=floor-grade(e,s,floor,tile)>.2 && steps?.(shifted(e,.34),s,hw-.2,floor+.02)?floor+.02:grade(e,s,floor,tile),up=y+h+(old?.95:.75);
  if (up>floor+top-.4) return;
  const T=sink.buf('bldgTrim'),wall=look.foot ?? look.wall,brick=wall.code===WALL.brick,o=.34,f=shifted(e,o),X=[brick?FINISH.brick:FINISH.concrete,0];
  for (const k of [-1,1]) box(T,e.F,s+k*(hw+.28)-.28,s+k*(hw+.28)+.28,y-.5,up,0,o,wall.colour,X,'bd');
  box(T,e.F,s-hw,s+hw,y+h,up,0,o,wall.colour,X,'b');
  box(T,e.F,s-hw-.62,s+hw+.62,up,up+.16,0,o+.06,look.stone,[FINISH.concrete,0],'b');
  pane(sink,shifted(e,.12).F,s,y,hw*2-.06,h,OPEN.entrance,old?[.15,.11,.08]:[.06,.06,.06],seedOf(s+3),.1);
  box(T,f.F,s-hw-.1,s+hw+.1,y+h+.05,y+h+.24,0,old?.55:1.5,look.stone,[FINISH.concrete,0],'b');
  // A pale frame tells the doors from the dark glass and brick about them.
  if (!old) for (const k of [-1,1]) box(T,f.F,s+k*(hw+.08)-.12,s+k*(hw+.08)+.12,y-.3,y+h+.05,0,.12,look.stone,[FINISH.concrete,0],'bd');
}

/** What stands on the roofs: fume stacks over laboratories, flues over boilers. decks: [{outer, y}] open to the sky, floor-relative heights settled. */
export function campusRoof(sink,p,look,decks,{far=null,base=0}={}) {
  const random=rng((p.f.seed^0x1f53)>>>0),deck=decks.filter(d=>d.area>90).sort((a,b)=>b.y-a.y+(b.area-a.area)*.004)[0];
  if (!deck) return;
  const b=far?sink.buf('bldgFar','far',false):sink.buf('bldgTrim'),X=far?[0,0,0,0]:[FINISH.metal,0],q=orientedBox(deck.outer),c=Math.cos(q.angle),n=Math.sin(q.angle);
  const free=(x,z,r)=>inside(x,z,deck.outer) && edgeDistance(x,z,deck.outer)>r && !(deck.holes ?? []).some(h=>inside(x,z,h) || edgeDistance(x,z,h)<r);
  const at=(s,t)=>[q.cx+c*s-n*t,q.cz+n*s+c*t];
  if (look.use==='lab' && deck.area>260) {
    // Exhausts in one straight row, each drawing from the hoods below it.
    const count=Math.min(9,Math.max(4,Math.round(q.w/7))),t=(random()-.5)*q.d*.36,tall=2.6+random()*1.3,r=.26+random()*.12,colour=random()<.6?[.56,.57,.57]:[.3,.29,.27];
    for (let i=0;i<count;i++) {
      const [x,z]=at((i-(count-1)/2)*Math.min(3.1,q.w*.7/count)+q.w*.12,t);
      if (!free(x,z,1.6)) continue;
      post(b,x,z,deck.y-.05,deck.y+tall*.42,r*2.1,r*1.7,far?5:9,scale(colour,.8),X,true);
      post(b,x,z,deck.y+tall*.42,deck.y+tall,r,r*.82,far?5:9,colour,X,true);
    }
  }
  if (look.use==='plant') {
    const count=look.scheme<.45?1:look.scheme<.8?2:3,old=look.age==='old',tall=Math.min(46,Math.max(deck.y-base+9,(deck.y-base)*(old?2.6:1.9)));
    for (let i=0;i<count;i++) {
      const [x,z]=at((i-(count-1)/2)*4.4+q.w*.22,q.d*.2),r=old?1.25:.75;
      if (!free(x,z,r+.4)) continue;
      const colour=old?look.wall.code===WALL.brick?look.wall.colour:[.4,.32,.26]:[.5,.51,.51];
      post(b,x,z,deck.y-.1,base+tall,r,r*(old?.72:1),far?8:16,far?far(old?WALL.brick:WALL.metal,colour):colour,far?X:[old?FINISH.brick:FINISH.metal,0],true);
      if (!far) post(b,x,z,base+tall-1.1,base+tall-.7,r*(old?.86:1.08),r*(old?.86:1.08),16,scale(colour,.7),X,true);
    }
  }
}
