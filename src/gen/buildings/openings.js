// Windows and doors. The pane itself (frame, sash, muntins, glass, reveal, room)
// is one shaded quad drawn at every distance; casings and sills are near trim.
import {polygon,box} from './mesh.js';
import {FADE} from './shell.js';
import {FINISH,scale,mix} from './style.js';
import {bay,entryFittings} from './house-joinery.js';
import {recordDetail} from './house-edges.js';
import {streetSill,apron} from './threshold.js';
import {runs} from './faces.js';

export const OPEN={hung:0,pair:1,triple:2,slider:3,small:4,patio:5,door:6,doorLite:7,garage:8,garageLite:9,store:10,service:11,dock:12,
  punched:13,entrance:14,louver:15,sidelite:16,casement:17,lobby:18};
export const MUNTIN=32;
const CLAIM={[OPEN.garage]:'garage',[OPEN.garageLite]:'garage',[OPEN.dock]:'garage',[OPEN.door]:'door',[OPEN.doorLite]:'door',[OPEN.sidelite]:'door',[OPEN.entrance]:'door',[OPEN.service]:'door',[OPEN.patio]:'patio',[OPEN.louver]:'shutter'};

// Narrow extrusions inside the opening's own limits. Keep the entire floor
// clear, including the return of a shop next to its window or a loading bay.
function portal(sink,F,s,y,w,h,publicDoor,colour,suite) {
  const b=sink.near('bldgTrim',FADE.trim),metal=[FINISH.metal,FADE.trim];
  const l=s-w/2,r=s+w/2,depth=publicDoor?.125:.07,head=y+h;
  const frame=publicDoor?mix(colour,[.47,.45,.40],.45):scale(colour,.48);
  for (const a of [l,r-.067]) box(b,F,a,a+.067,y,head-.08,.01,depth,frame,metal,'bud');
  box(b,F,l,r,head-.08,head,.01,depth+.035,frame,metal,'bu');
  box(b,F,l,r,y-.07,y+.012,0,.20,[.33,.32,.29],metal,'bd');
  if (publicDoor) {
    const d=depth+.037;
    polygon(b,[F(l+.09,head-.068,d),F(r-.09,head-.068,d),F(r-.09,head-.032,d),F(l+.09,head-.032,d)],
      [.72,.57,.37],null,[suite?-513-suite.id:FINISH.lamp,FADE.trim]);
  }
}

// Door, display and transom share a trading day and a floor datum. On
// uncased commercial quads a negative aCase.y identifies the shop suite.
const RECEPTION=/(?:^|_)(?:bank|credit_union|financial|insurance|office|agency|real_estate|medical|clinic|dental|dentist|physician|doctor|optometrist|salon|spa|lawyer|attorney|accountant|hotel|motel)(?:_|$)/;
const STOCK=/(?:^|_)(?:grocery|supermarket|convenience|pharmacy|drugstore|book|bookstore|liquor|hardware|market)(?:_|$)/;
const DISPLAY=/(?:^|_)(?:art|gallery|boutique|clothing|florist|jewelry|furniture|fashion|apparel|shoe|showroom)(?:_|$)/;
export function shopPane(sink,F,floor,unit,food=false,tenant=null) {
  const kind=tenant?.place?.category,reception=!food && RECEPTION.test(kind);
  const layout=food || !kind?0:reception?1:STOCK.test(kind)?2:DISPLAY.test(kind)?3:0;
  const suite={floor,id:(unit&255)+(food?256:0),layout};
  return (s,y,w,h,type,frame,seed,depth)=>pane(sink,F,s,y,w,h,reception && type===OPEN.store?OPEN.lobby:type,frame,seed,depth,.014,suite);
}

/** How far the ground stands over the foot of an opening, m; 0 where it does not. sink.soil: the ground and its highest about the building (index.js). */
function buried(sink,F,s,y,w) {
  const {soil}=sink,[,base]=F(s,y,.3);
  if (!soil || base>soil.top) return 0;
  let over=0;
  for (const k of [-.4,.4]) {const [x,,z]=F(s+w*k,y,.3);over=Math.max(over,soil.at(x,z)-base);}
  return over;
}
export function pane(sink,F,s,y,w,h,style,colour,seed,depth=.06,o=.014,suite=null) {
  const type=style%32,entry=(type===OPEN.entrance || type===OPEN.service) && w>.75 && h>1.85;
  sink.moved=null;
  if (entry) {
    // Follow modest grade changes at street doors without moving the lintel
    // or pulling raised landings down to the street.
    ({y,h}=streetSill(sink,F,s,y,w,h,type===OPEN.service));
    // The way out of a back door that lies under the bank is not there.
    if (type===OPEN.service && sink.grade && buried(sink,F,s,y,w)>.35) return;
    apron(sink,F,s,y+.01,w,'walk',suite);
    portal(sink,F,s,y,w,h,type===OPEN.entrance,colour,suite);
  } else if (!CLAIM[type]) {
    // A window stands clear of the soil: its sill goes up with the bank, and where too little is left of it there is wall.
    const up=buried(sink,F,s,y,w)+.1;
    if (up>(type===OPEN.store || type===OPEN.lobby?.35:.1)) {
      const from=y,left=h-up;
      if (left<Math.max(.45,h*.4)) {sink.moved={s,y:from,h:0};return;}
      y+=up;h=left;sink.moved={s,y:from,to:y,h};
    }
  }
  if (sink.claims) {
    // One door stands in a place; a window beside one keeps to what wall is left.
    const kind=CLAIM[type] ?? 'window',over=sink.claims.doors(F,s,y,w,h);
    if (kind==='door' && over>w*.5) return;
    if (kind==='window' && over>.04) {
      const fits=sink.claims.fit(F,s,y,w,h);
      if (fits<Math.min(.5,w*.8)) {sink.moved={s,y,h:0};return;}
      w=fits;
    }
    sink.claims.take(kind,F,s,y,w,h);
  }
  if (type===OPEN.dock && w>2 && sink.grade) {
    const [x,base,z]=F(s,0,.25);
    apron(sink,F,s,sink.grade(x,z)-base,w,'dock');
  }
  // Return faces at each division, registered to the shader's 1.45 m
  // module. Only the close pass needs actual projecting metal.
  if ((type===OPEN.store || type===OPEN.lobby) && h>1.2 && w>2.17) {
    const count=Math.round(w/1.45),b=sink.near('bldgTrim',FADE.trim);
    for (let i=1;i<count;i++) {
      const at=s-w/2+i*w/count;
      box(b,F,at-.029,at+.029,y+.055,y+h-.055,o-.005,o+.075,colour,[FINISH.metal,FADE.trim],'bud');
    }
  }
  const b=sink.buf('bldgOpening','all',false),e=[w,h,style*256+seed,depth];
  const base=b.count;
  polygon(b,[F(s-w/2,y,o),F(s+w/2,y,o),F(s+w/2,y+h,o),F(s-w/2,y+h,o)],colour,(_,i)=>[i===1 || i===2?w:0,i<2?0:h],e);
  if (b.count===base+4) {
    sink.lastPane={b,base,F,s,y,w,h,o};
    if (suite) for (let i=base;i<base+4;i++) {
      b.y[i*2]=y-suite.floor;
      // Upper bits identify the interior even through a glass door.
      // Its lamp and threshold keep their original 9-bit lighting key.
      b.y[i*2+1]=-1-suite.id-512*(suite.layout ?? 0);
    }
  }
  if (type===OPEN.door || type===OPEN.doorLite || type===OPEN.sidelite) entryFittings(sink,F,s,y,w,type===OPEN.sidelite,depth>.3);
  // Where glass can break: a few positions per building are enough.
  if (sink.panes && sink.panes.length<48*3 && w*h>.5 && style%32<15) sink.panes.push(...F(s,y+h/2,0));
}

// The pane's own quad also paints the casing, so it looks the same once the near trim has faded.
function paintCasing(sink,F,s,y,w,h,{kind,colour,width,door}) {
  const q=sink.lastPane;
  if (!q || q.F!==F || q.s!==s || q.y!==y || q.w!==w || q.h!==h) return;
  const board=kind==='board',side=board?width:.06,top=board?width+.015:0,low=door?0:board?.075:.085,{b,base}=q;
  const c=colour.map(v=>Math.round(Math.sqrt(Math.max(0,Math.min(1,v)))*255)),packed=c[0]*65536+c[1]*256+c[2];
  const offset=board && !door?.039:q.o;
  for (let i=0;i<4;i++) {
    const u=i===1 || i===2?w+side:-side,v=i<2?-low:h+top;
    const P=F(s-w/2+u,y+v,offset),k=(base+i)*3;
    b.p[k]=P[0];b.p[k+1]=P[1];b.p[k+2]=P[2];
    b.t[(base+i)*2]=u;b.t[(base+i)*2+1]=v;
    b.x[(base+i)*4+3]+=offset-q.o;
    b.y[(base+i)*2]=packed;b.y[(base+i)*2+1]=board?width:2+width;
  }
  q.o=offset;
  sink.lastPane=null;
  return true;
}

// Projecting trim seen in section. The exposed top sheds rain, the lip
// stands proud and the shaded underside returns to the wall. Five faces
// like the old blunt box, with each corner transformed only once.
export function dripTrim(b,F,l,r,low,high,depth,drop,colour,finish) {
  const foot=depth-Math.min(depth*.16,(high-low)*.35);
  const a=F(l,low,0),c=F(r,low,0),d=F(r,high,0),e=F(l,high,0);
  const f=F(l,low,foot),g=F(r,low,foot),h=F(r,high-drop,depth),i=F(l,high-drop,depth);
  polygon(b,[f,g,h,i],colour,null,finish);
  polygon(b,[a,f,i,e],colour,null,finish);
  polygon(b,[g,c,d,h],colour,null,finish);
  polygon(b,[i,h,d,e],colour,null,finish);
  polygon(b,[a,c,g,f],scale(colour,.56),null,finish);
}

/** How high the moulded head of a window stands over its opening. */
export const HEAD={shelf:.22,pediment:.24};
// The head carpenters gave a window or a door before the first war: a flat frieze, a moulded shelf over it and, on the better
// fronts, a low gable on the shelf. l, r: the outer edges of the casing.
function cornice(b,F,l,r,y,kind,colour,x) {
  const m=(l+r)/2,top=y+.13,up=.03+.075*(r-l),d=.07;
  polygon(b,[F(l,y,.05),F(r,y,.05),F(r,top,.05),F(l,top,.05)],colour,null,x);
  polygon(b,[F(l,y,0),F(l,y,.05),F(l,top,.05),F(l,top,0)],colour,null,x);
  polygon(b,[F(r,y,.05),F(r,y,0),F(r,top,0),F(r,top,.05)],colour,null,x);
  dripTrim(b,F,l-.07,r+.07,top,top+.07,.12,.01,colour,x);
  if (kind!=='pediment') return;
  const y0=top+.06,a=l-.05,c=r+.05;
  polygon(b,[F(a,y0,d),F(c,y0,d),F(m,y0+up,d)],colour,null,x);
  for (const [p,q] of [[a,m],[m,c]]) {
    const yp=p===a?y0:y0+up,yq=q===c?y0:y0+up;
    polygon(b,[F(p,yp-.012,d+.045),F(q,yq-.012,d+.045),F(q,yq+.034,d+.045),F(p,yp+.034,d+.045)],colour,null,x);
    polygon(b,[F(p,yp+.034,d+.045),F(q,yq+.034,d+.045),F(q,yq+.034,0),F(p,yp+.034,0)],colour,null,x);
    polygon(b,[F(p,yp-.012,d),F(q,yq-.012,d),F(q,yq-.012,d+.045),F(p,yp-.012,d+.045)],scale(colour,.6),null,x);
  }
}

/** Casing around an opening. kind: 'board' (siding), 'sill' (masonry), 'none'. */
export function casing(sink,F,s,y,w,h,{kind='board',colour,width=.095,proud=.034,door=false,head=null}) {
  // The pane went up with the soil, or is not there at all.
  if (sink.moved?.s===s && sink.moved.y===y) {if (!sink.moved.h) return;({to:y,h}=sink.moved);}
  const rowlock=kind==='rowlock',pane=sink.lastPane;   // rowlock: a masonry sill laid of bricks on edge
  if (rowlock) kind='sill';
  const address=sink.numberDoor;
  if (door && address?.F===F && address.s===s && address.y===y) address.headDepth=kind==='board'?proud+.049:0;
  if (pane?.F===F && pane.s===s && pane.y===y && pane.w===w && pane.h===h) {
    const packed=pane.b.x[pane.base*4+2],type=Math.floor(packed/256)%32;
    if (type===OPEN.triple && kind==='board' && w>2 && Math.floor(packed/8192)===0 && packed%2===0) bay(sink,F,s,y,w,h,colour);
  }
  if (kind==='none') return;
  const painted=(kind==='board' || !door) && paintCasing(sink,F,s,y,w,h,{kind,colour,width,door});
  const b=sink.near('bldgTrim',FADE.trim),x=[FINISH.paint,FADE.trim],l=s-w/2,r=s+w/2;
  // A moulded head is never saved on: with one window of a row going without, the front looks broken.
  if (kind==='board' && head) cornice(b,F,l-width,r+width,y+h,head,colour,x);
  const index=b.indices,vertex=b.count;
  if (kind==='board') {
    const foot=door?y:y-.013;
    // The all-distance pane already owns the two painted faces. Only their
    // outside returns need polygons. The inside returns are the opening reveal.
    const skin=painted?pane.o:proud;
    if (!painted) {
      box(b,F,l-width,l,foot,y+h,0,proud,colour,x,'lbud');
      box(b,F,r,r+width,foot,y+h,0,proud,colour,x,'rbud');
    }
    polygon(b,[F(l-width,foot,0),F(l-width,foot,skin),F(l-width,y+h,skin),F(l-width,y+h,0)],colour,null,x);
    polygon(b,[F(r+width,foot,skin),F(r+width,foot,0),F(r+width,y+h,0),F(r+width,y+h,skin)],colour,null,x);
    if (!head) dripTrim(b,F,l-width-.015,r+width+.015,y+h,y+h+width+.015,proud+.049,.006,colour,x);
    if (!door) {
      dripTrim(b,F,l-width-.045,r+width+.045,y-.085,y-.002,proud+.095,.015,colour,x);
    }
  } else if (!door) {
    dripTrim(b,F,l-.06,r+.06,y-.09,y,.10,.012,colour,[rowlock?FINISH.soldier:FINISH.concrete,FADE.trim]);
  }
  if (!door && painted) recordDetail(sink,b,index,vertex,F,s,y);
}

/** Positions along a run, kept clear of blocked stretches. */
function columns(a,b,spacing,blocked,minGap=.7,odd=false,fill=null) {
  const len=b-a;
  if (len<1.3) return [];
  let n=Math.max(1,Math.round((len-.4)/spacing));
  // A door in the middle has a window over it and as many on either side.
  if (odd && n>1 && n%2===0) n+=(len-.4)/spacing>n?1:-1;
  const out=[];
  for (let i=0;i<n;i++) {
    const s=a+len*(i+.5)/n;
    if (blocked.every(([p,q])=>s<p-minGap || s>q+minGap)) out.push(s);
  }
  if (fill && blocked.length) {
    // Beside a chimney or a door a wide stretch of wall still gets its window.
    let from=fill[0];
    for (const [p,q] of [...blocked.slice().sort((x,y)=>x[0]-y[0]),[fill[1],fill[1]]]) {
      if (p-from>1.25 && !out.some(s=>s>from && s<p)) out.push((from+p)/2);
      from=Math.max(from,q);
    }
    out.sort((x,y)=>x-y);
  }
  if (!out.length && blocked.length) {
    // One window in the widest free stretch.
    let best=null,from=a;
    for (const [p,q] of [...blocked.slice().sort((x,y)=>x[0]-y[0]),[b,b]]) {
      if (!best || p-from>best[1]-best[0]) best=[from,p];
      from=Math.max(from,q);
    }
    if (best[1]-best[0]>1.9) out.push((best[0]+best[1])/2);
  }
  return out;
}

/**
 * Lays windows out on all wall faces of a house.
 * o: {faces, solids, front, old, win (what the type of the house has: types.js), attics (walls over a porch under the main roof), random, groundAt(F,s)->relative ground height, anchors:[{side,u,v,w,top}], clearance(face,s)->m to neighbour}
 * -> [{face,s,y,w,h,style,role}]
 */
export function layoutWindows(o) {
  const {faces,solids,front,random,old,floorsOf,anchors}=o,out=[];
  const wide=[.92,1.02,1.12][Math.floor(random()*3)],upperKind=random()<.55?OPEN.hung:random()<.5?OPEN.slider:OPEN.casement;
  const livingKind=random()<.5?OPEN.triple:OPEN.pair,W=o.win;
  // The windows of a type: their kind says how wide, the type how tall. drop: upper ones hang lower, for the heads over them.
  const sized=(name,k,fl)=>{
    const h=Math.min(W.tall,k?1.55:1.9),head=fl.y+fl.head+(h>1.6 && !k?.12:0)-(k && !fl.dormer?W.drop ?? 0:0),one=W.w;
    const [style,w,tall]={hung:[OPEN.hung,one,h],pair:[OPEN.pair,one*1.82,h],triple:[OPEN.triple,Math.min(2.5,one*2.45),h],casement:[OPEN.casement,Math.max(1.15,one),h],slider:[OPEN.slider,1.5,Math.min(h,1.15)],picture:[OPEN.triple,2.55,1.5]}[name];
    return {style,w,y0:head-tall,y1:head};
  };
  for (const face of faces) {
    const s=solids[face.solid],role=face.side===front?'front':face.side===(front+2)%4?'rear':'side';
    for (const ground of [true,false]) for (const r of runs(face,ground)) {
      const len=r.s1-r.s0;
      if (len<1.5) continue;
      const l=face.line,blocked=anchors.filter(a=>a.side===face.side && Math.abs((a.u-l.u)*l.nu+(a.v-l.v)*l.nv)<.12).map(a=>{
        const c=(a.u-l.u)*l.ru+(a.v-l.v)*l.rv;
        return [c-a.w/2,c+a.w/2,a.top ?? 2.6,a.floor ?? 0];
      });
      const spacing=W?W.spacing*(role==='front'?1:role==='rear'?1.08:1.4):role==='front'?(old?2.5:3.1):role==='rear'?(old?2.9:3.1):(old?3.4:4.6),odd=role==='front' && Boolean(o.centred?.(face,(r.s0+r.s1)/2));
      const margin=Math.min(.75,len*.14),floors=floorsOf(s),living=Math.floor(random()*8);
      floors.forEach((fl,k)=>{
        if (fl.low && !ground) return;
        const here=blocked.filter(b=>b[2]>fl.y+fl.sill-.1);
        const cols=fl.dormer && len<2.4?[(r.s0+r.s1)/2]:columns(r.s0+margin,r.s1-margin,spacing,here,.7,odd,W && role==='front'?[r.s0+.3,r.s1-.3]:null);
        cols.forEach((c,i)=>{
          if (o.clearance(face,c)<(old?1:1.35)) return;
          if (role==='side' && random()<(k?.18:.3)) return;
          let w=wide,y0=fl.y+fl.sill,y1=fl.y+fl.head,style=k?upperKind:OPEN.hung;
          let room=Math.min(c-r.s0,r.s1-c)*2-.5;
          if (W) for (const b of here) room=Math.min(room,Math.max(b[0]-c,c-b[1])*2-.36);
          if (fl.short) {style=OPEN.slider;w=1.35;}
          else if (W && !fl.dormer && (role==='front' || random()<.62)) {
            const room1=role==='front' && k===0 && len>3.6 && i===living%Math.max(1,cols.length);
            ({style,w,y0,y1}=sized(room1?W.living:k?W.upper:W.bed ?? 'hung',k,fl));
          }
          else if (role==='front' && k===0 && (i===living%Math.max(1,cols.length)) && len>3.6) {style=livingKind;w=style===OPEN.triple?2.35:1.85;y0=fl.y+.55;}
          else if (role==='rear' && k===0 && random()<.3) {style=OPEN.pair;w=1.8;}
          else if (role==='rear' && random()<.2) {style=OPEN.small;w=.75;y0=y1-.7;}
          else if (role==='side' && random()<.25) {style=OPEN.small;w=.6;y0=y1-.75;}
          else if (style===OPEN.slider) {w=1.45;y0=fl.y+.95;}
          else if (style===OPEN.casement) {w=1.25;y0=fl.y+.9;}
          else if (role==='front' && k>0 && len>5 && random()<.3) {style=OPEN.pair;w=1.75;}
          w=Math.min(w,room);
          if (w<.5) return;
          if (w<1.1 && (style===OPEN.pair || style===OPEN.triple || style===OPEN.casement)) style=OPEN.hung;
          if (here.some(b=>c+w/2+.16>b[0] && c-w/2-.16<b[1])) return;
          const left=r.topAt(c-w/2-.1),right=r.topAt(c+w/2+.1),roof=Math.min(left,right),bot=ground?o.groundAt(face,c):Math.max(r.botAt(c-w/2),r.botAt(c+w/2));
          // Under a level eave the soffit hangs below the roof line at the wall.
          const level=Math.abs(left-right)<.02,limit=roof-(level?.1+s.slope*s.over[face.local]+.18:.22);
          if (y1>limit) {y0=Math.min(y0,Math.max(fl.y+.45,y0-(y1-limit)));y1=limit;}
          const least=fl.dormer?.14:.32;
          if (y0<bot+least) y0=bot+least;
          // Over the roof of a garage that stands before the wall there is still a window, set as high as the eave lets it.
          if (W && !ground && !fl.dormer && y1-y0<1.05) y1=Math.max(y1,Math.min(limit,y0+1.05));
          for (const z of o.zones ?? []) {
            if (z.side!==face.side || Math.abs((z.u-l.u)*l.nu+(z.v-l.v)*l.nv)>.4) continue;
            const zc=(z.u-l.u)*l.ru+(z.v-l.v)*l.rv;
            // A gabled porch roof falls away to its sides.
            const top=z.y1-(z.fall ?? 0)*Math.max(0,Math.abs(c-zc)-w/2);
            if (c+w/2+.15>zc-z.w/2 && c-w/2-.15<zc+z.w/2 && y1>z.y0 && y0<top) {
              if (y1-.3<top && y0<z.y0) y1=Math.min(y1,z.y0);
              // Over a high porch roof the window moves up with its head, as far as the wall goes.
              else {y0=Math.max(y0,top);if (y1-y0<1.05) y1=Math.max(y1,Math.min(limit,y0+1.05));}
            }
          }
          // Not into the head of a garage door under it, which hangs as its drive has it.
          for (const b of blocked) if (c+w/2+.1>b[0] && c-w/2-.1<b[1] && y0<b[2] && y1>b[3]+1) y0=b[2];
          if (y1-y0<(fl.short || fl.dormer || style===OPEN.small?.5:.78)) return;
          // Stock shutters need both pockets, including the head/sill returns.
          // Anchors already include casing. Reserve extra room for the lantern
          // and lettering alongside entries and garage openings.
          const gap=Math.min(c-r.s0,r.s1-c)-w/2-.18;
          let shutterRoom=gap;
          for (const [a,b,top,bottom] of blocked) {
            if (bottom>y1+.08 || top<y0-.08) continue;
            shutterRoom=Math.min(shutterRoom,Math.max(a-c,c-b)-w/2-.38);
          }
          // Over a low roof two floors can come to the same strip of wall: the first has it.
          if (out.some(q=>q.face===face && Math.abs(q.s-c)<(q.w+w)/2+.1 && y0<q.y+q.h+.1 && q.y<y1+.1)) return;
          out.push({face,s:c,y:y0,w,h:y1-y0,style,role,floor:k,shutterRoom});
        });
      });
      // A vent or small window high in a gable.
      const last=floors.at(-1);
      inPeak(face,r,last.y+last.head,s.storeys>=2 && old,role);
    }
  }
  for (const {face,over} of o.attics ?? []) for (const r of runs(face,true)) inPeak(face,r,over,old,'front');
  function inPeak(face,r,under,tall,role) {
    const peak=peakOf(r);
    // The room up there has its window already.
    let lit=false;
    if (peak) for (const w of out) if (w.face===face && w.y+w.h>under && Math.abs(w.s-peak.s)<w.w/2+1.4) {under=w.y+w.h;lit=true;}
    const free=peak && peak.y-under;
    if (!peak || free<=1.15 || peak.s<=r.s0+.8 || peak.s>=r.s1-.8) return;
    // Behind the wide gables since the eighties there are rooms: nobody builds a front of boards three metres high without a window.
    const rooms=W?.rooms && !lit && free>2.5 && role!=='rear' && !(role==='side' && free<3.2);
    const want=W?.attic && role==='front' && W.attic!=='louver'?W.attic:rooms?(role==='front' && free>2.9?'pair':'hung'):tall && free>2.5?'hung':null,slope=(peak.y-r.topAt(peak.s-.8))/.8;
    if (want) {
      const h=want==='hung'?1.2:1.12;
      let kind=want,w={hung:.82,pair:1.56,triple:2.1}[want],y=0;
      // The widest that fits under the rakes.
      for (;;) {
        const most=peak.y-.42-slope*w/2-h;
        y=Math.min(under+.8,most);
        if (y>=under+.42 || kind==='hung') break;
        kind=kind==='triple'?'pair':'hung';w=kind==='pair'?1.5:.72;
      }
      if (y>=under+.35) {out.push({face,s:peak.s,y,w,h,style:OPEN[kind],role,gable:true});return;}
    }
    const h=.62,w=.46,y=peak.y-.55-h-w*.35;
    if (y>under+.25) out.push({face,s:peak.s,y,w,h,style:OPEN.louver,role,gable:true});
  }
  for (const w of out) {
    if (w.role!=='front' || w.shutterRoom===undefined) continue;
    for (const q of out) {
      if (q===w || q.face!==w.face || q.y>w.y+w.h+.1 || w.y>q.y+q.h+.1) continue;
      w.shutterRoom=Math.min(w.shutterRoom,(Math.abs(q.s-w.s)-(q.w+w.w)/2)/2-.035);
    }
  }
  return out;
}
function peakOf(r) {
  let best=null;
  for (const p of r.parts) for (const [s,y] of [[p.s0,p.t0],[p.s1,p.t1]]) if (!best || y>best.y) best={s,y};
  const edge=Math.min(r.topAt(r.s0+.01),r.topAt(r.s1-.01));
  return best && best.y>edge+.8?best:null;
}

export function shutters(sink,F,win,colour,seed) {
  const gap=.15,w=Math.min(.46,win.w*.46,win.shutterRoom-gap);
  if (!(w>=Math.min(.29,win.w*.34))) return;
  const b=sink.near('bldgTrim',FADE.fine),x=[FINISH.paint,FADE.fine],edge=scale(colour,.70);
  for (const k of [-1,1]) {
    const s=win.s+k*(win.w/2+gap+w/2);
    pane(sink,F,s,win.y-.02,w,win.h+.05,OPEN.louver,colour,seed,0,.058);
    box(b,F,s-w/2,s+w/2,win.y-.02,win.y+win.h+.03,0,.058,edge,x,'fb');
    box(b,F,s-w/2,s+w/2,win.y+win.h*.48,win.y+win.h*.52,.057,.066,colour,x,'blru');
  }
}
export {mix};
