// Garden apartments: two to five floors, unit rhythm, balconies, pitched or flat roofs.
import {courtyards,ringEdges,flatRoof,copingEdge,rooftopUnits} from './flat.js';
import {emitRoof,placement,wallPolygon,FADE,cornerBoards} from './shell.js';
import {pitchedSolids} from './massroof.js';
import {mappedForm} from './roof.js';
import {wallFaces,runs} from './faces.js';
import {pane,casing,dripTrim,OPEN,MUNTIN} from './openings.js';
import {gradeAlong,neighbourClearance} from './site.js';
import {railing,steps} from './porch.js';
import {box} from './mesh.js';
import {WALL,FINISH,rgb,scale,mix,ROOF} from './style.js';
import {groundAtFront} from './retail.js';
import {apartmentBays} from './frontage.js';
import {offset} from './poly.js';

const STOREY=2.95;

/** Solids of a pitched roof over the wings, or null for a flat one. */
function pitched(p,eave) {
  const {reg,district,obs,finish}=p,span=Math.min(reg.box[2]-reg.box[0],reg.box[3]-reg.box[1]);
  const form=!obs?.good && mappedForm(p.b);
  if (obs?.good) {if (obs.flat) return null;}
  else if (form==='flat' || form && p.b.holes?.length) return null;
  else if (!form) {
    const flatChance={florida:.25,desert:.45,california:.45,texas:.2,south:.2,northeast:.55,northwest:.4,midwest:.42}[district.group];
    if (finish.flatChance<flatChance || p.massing.storeys>4 || span>26) return null;
  }
  const s=obs?.good && obs.pitch>6?Math.tan(Math.min(50,obs.pitch)*Math.PI/180):district.pitch;
  return pitchedSolids(p,{eave:obs?.good?Math.max(2.5,obs.eave-p.lift+s*.2):eave,slope:s,hip:finish.hip,maxRise:obs?.good?9:3.4});
}

/** Massing shared with the far shell. */
export function apartmentSolids(p) {
  const storeys=p.massing.storeys,ST=p.obs?.good?Math.max(2.6,Math.min(3.5,(p.obs.eave-p.lift-.1)/storeys)):STOREY,H=storeys*ST;
  const eave=p.obs?.good && p.obs.flat?Math.max(2.8,p.obs.eave-p.lift):H+.15,solids=pitched(p,eave);
  return {solids,eave,ST,H,storeys,top:solids?eave:eave+.55};
}

export function buildApartment(sink,p,tile,ctx) {
  const {reg,style,random,seed}=p,ring=reg.ring,g=gradeAlong(tile,ring),edges=ringEdges(ring,p);
  const floor=Math.max(groundAtFront(tile,edges,g)+.16,g.hi-.9),{solids,eave,ST,storeys}=apartmentSolids(p),base=g.lo-.5;
  const {pal,roof}=p.finish,place=placement(reg.frame,floor);
  const st={...style,roofCode:solids?style.roofCode:ROOF.membrane};
  const parapet=.55,top=solids?eave:eave+parapet;
  const runsList=[];
  const bands=[{to:-.1,code:WALL.concrete,colour:style.foundation},{to:pal.lower===pal.upper?undefined:ST*Math.max(1,storeys>3?storeys-1:1)-.08,code:pal.lower.code,colour:pal.lower.colour},{code:pal.upper.code,colour:pal.upper.colour}];
  if (solids) {
    const faces=wallFaces(solids);
    for (const f of faces) {
      const F=place.face(f.line);
      for (const q of f.spans) {
        const b0=q.ground?base-floor:q.b0-.06,b1=q.ground?base-floor:q.b1-.06;
        wallPolygon(sink,F,[[q.s0,b0],[q.s1,b1],[q.s1,q.t1-.015],[q.s0,q.t0-.015]].filter((v,i,a)=>Math.hypot(v[0]-a[(i+3)%4][0],v[1]-a[(i+3)%4][1])>1e-4),
          t=>q.t0+(q.t1-q.t0)*(t-q.s0)/Math.max(1e-6,q.s1-q.s0),bands.map(v=>({...v})),seed,f.line.u*f.line.ru+f.line.v*f.line.rv);
      }
      for (const r of runs(f)) {
        const l=f.line,at=(s,o=0)=>reg.frame.world(l.u+l.ru*s+l.nu*o,l.v+l.rv*s+l.nv*o),[nx,nz]=reg.frame.dir(l.nu,l.nv);
        runsList.push({F,at,s0:r.s0,s1:r.s1,topAt:r.topAt,nx,nz,role:f.side===p.front?'front':f.side===(p.front+2)%4?'rear':'side'});
      }
    }
    emitRoof(sink,{place,solids,style:st,seed,fascia:.2});
    if (pal.upper.code===WALL.lap) cornerBoards(sink,place,faces,solids,style,{base:pal.lower===pal.upper?0:ST});
  } else {
    flatRoof(sink,{ring,holes:p.b.holes ?? [],y:floor+eave,parapet,code:roof.code,colour:roof.colour,coping:rgb('#55504a'),seed,frame:reg.frame,inner:scale(pal.upper.colour,.8)});
    courtyards(sink,p.b.holes,{y0:base,floor,top:floor+eave,code:pal.upper.code,colour:pal.upper.colour,seed,facade:{floorH:ST,bay:3.2,style:7+(pal.upper.code===WALL.brick?16:0)}});
    rooftopUnits(sink,p,ring,floor+eave,random,{per:190,max:12,size:.75});
    for (const e of edges) {
      wallPolygon(sink,(s,y)=>e.F(s,floor+y),[[0,base-floor],[e.len,base-floor],[e.len,top],[0,top]],()=>top,bands.map(v=>({...v})),seed,0);
      copingEdge(sink,e,floor+top,rgb('#55504a'));
      runsList.push({F:(s,y,o=0)=>e.F(s,floor+y,o),at:e.at,s0:0,s1:e.len,topAt:()=>top,nx:e.nx,nz:e.nz,role:e.role==='other'?'side':e.role});
    }
  }
  const brick=pal.lower.code===WALL.brick,stucco=pal.lower.code===WALL.stucco,trim=brick || stucco?'sill':'board',muntin=style.muntins && random()<.5?MUNTIN:0;
  const balconies=random()<.86,wood=!solids?false:random()<.5,rail=random()<.5?rgb('#26282a'):wood?rgb('#8c7a64'):style.trim;
  let entries=0;
  for (const r of runsList) {
    const len=r.s1-r.s0;
    if (len<2) continue;
    const m=r.at((r.s0+r.s1)/2);
    if (neighbourClearance(ctx,p.id,m[0],m[1],r.nx,r.nz,3)<1.5) continue;
    const grade=(s,o=.4)=>{const [x,z]=r.at(s,o);return tile.height(x,z)-floor;};
    const n=apartmentBays(p,len),w=(len-.6)/n,long=len>12,phase=Math.floor(random()*3);
    // Pitched wings use their own wall origins. Project the walk onto the
    // exposed run before choosing which unit gives way to the lobby.
    const dx=p.door?.x-m[0],dz=p.door?.z-m[1],along=dx*r.nz-dz*r.nx;
    const main=r.role==='front' && Math.abs(dx*r.nx+dz*r.nz)<.35 && Math.abs(along)<len/2-1.9;
    const entry=main?Math.floor(n/2+along/w):r.role!=='side' && long?Math.floor(n/2):-1;
    const lobbyS=main?(r.s0+r.s1)/2+along:r.s0+.3+w*(entry+.5);
    for (let i=0;i<n;i++) {
      const isEntry=i===entry && (main || entries<4),s=isEntry?lobbyS:r.s0+.3+w*(i+.5);
      const living=(long || r.role!=='side') && balconies && (i+phase)%3===0 && !isEntry && i>0 && i<n-1 &&
        (entry<0 || Math.abs(s-lobbyS)>1.9+Math.min(w*.47,1.8));
      if (isEntry) {
        entries++;
        lobby({sink,r,s,grade,style,storeys,seed,pal,floor});
      }
      // All the units in one stack read the same ground sample.
      const ground=isEntry?0:grade(s);
      for (let k=isEntry?1:0;k<storeys;k++) {
        const y=k*ST+.02,seedK=(seed+i*29+k*67)&255;
        if (Math.min(r.topAt(s-1),r.topAt(s+1))<y+2.3) continue;
        if (isEntry) {pane(sink,r.F,s,y+.75,1.2,1.4,OPEN.small,style.frame,seedK,.08);continue;}
        if (living) {
          if (ground>y+.1) continue;
          pane(sink,r.F,s,y,2.1,2.08,OPEN.patio,style.frame,seedK,.1);
          casing(sink,r.F,s,y,2.1,2.08,{kind:trim==='board'?'board':'none',colour:style.trim,door:true});
          balcony({ST,sink,r,s,y,k,w:Math.min(w*.94,3.6),storeys,rail,wood,style,grade,top:k===storeys-1});
        } else {
          const kind=(i+phase)%3===1?OPEN.pair:r.role==='side'?OPEN.slider:OPEN.hung,ww=Math.min(len-.8,kind===OPEN.pair?1.8:kind===OPEN.slider?1.5:1.05);
          const yy=y+.78;
          if (ground>yy-.25) continue;
          pane(sink,r.F,s,yy,ww,1.36,kind+muntin,style.frame,seedK,brick || stucco?.11:.055);
          casing(sink,r.F,s,yy,ww,1.36,{kind:trim,colour:brick?[.5,.47,.42]:style.trim});
        }
      }
    }
  }
  sink.colliders.push({type:'prism',ring:ring.map(q=>q.slice()),y0:g.lo-1,y1:floor+top,kind:'building'});
}

function lobby({sink,r,s,grade,style,seed,pal,floor}) {
  const g=grade(s,1),y=Math.max(0,g+.02),b=sink.buf('bldgTrim');
  pane(sink,r.F,s,y,2.2,2.5,OPEN.entrance,[.06,.06,.06],seed,.14);
  dripTrim(b,r.F,s-1.9,s+1.9,y+2.75,y+3.02,1.7,.035,mix(pal.lower.colour,[.1,.1,.1],.5),[FINISH.metal,0]);
  for (const k of [-1,1]) box(b,r.F,s+k*1.65-.1,s+k*1.65+.1,grade(s+k*1.65,1.5)-.3,y+2.76,1.4,1.6,[.12,.12,.12],[FINISH.metal,0],'ud');
  if (y-g>.1) {
    // A full-depth landing closes the gap between the threshold and
    // the first tread. Posts remain outside the walk and the guard rails.
    const start=1.04,half=1.27,from=y-.02,colour=scale(style.foundation,1.1);
    const low=Math.min(g,grade(s-half,start),grade(s+half,start))-.28;
    box(b,r.F,s-half,s+half,low,from,0,start,colour,[FINISH.concrete,0],'bd');
    const ring=[[s-half,0],[s+half,0],[s+half,start],[s-half,start]].map(([at,d])=>r.at(at,d));
    sink.colliders.push({type:'prism',ring,y0:floor+low,y1:floor+from,kind:'porch'});
    steps(sink,{F:r.F,s,half,from,to:t=>grade(s,t),start,colour,rail:y-g>.7});
  }
}

function balcony({ST,sink,r,s,y,k,w,rail,wood,style,grade,top}) {
  const b=sink.buf('bldgTrim'),d=1.55,a=s-w/2,c=s+w/2,tone=wood?rgb('#8c7a64'):rgb('#9a968f');
  if (k===0) {
    const g=Math.min(grade(a,d),grade(c,d));
    if (grade(s,d)<y+.05) box(b,r.F,a,c,g-.4,y-.04,0,d,rgb('#a39e95'),[FINISH.concrete,0],'bd');
    if (y-g<.5) {
      if (wood) return posts();
      return;
    }
  } else dripTrim(b,r.F,a,c,y-.24,y-.03,d,.012,tone,[wood?FINISH.wood:FINISH.concrete,0]);
  const R={colour:rail,finish:wood?FINISH.wood:FINISH.metal,posts:wood};
  // Timber guards terminate in the structural uprights. Metal railings
  // return to the wall all the way around the slab.
  const left=a+.08,right=c-.08,edge=d-.09,base=y-.04;
  railing(sink,r.F,left,edge,right,edge,base,{...R,startPost:false,endPost:false});
  railing(sink,r.F,left,0,left,edge,base,{...R,endPost:false});
  railing(sink,r.F,right,edge,right,0,base,{...R,startPost:false});
  if (wood) posts();
  if (top && wood) dripTrim(b,r.F,a-.1,c+.1,y+2.5,y+2.62,d+.1,.04,style.trim,[FINISH.paint,0]);
  function posts() {
    for (const q of [a+.08,c-.08]) box(b,r.F,q-.08,q+.08,k===0?grade(q,d-.1)-.3:y-.1,y+(top?2.5:ST-.2),d-.17,d-.01,wood?scale(tone,.85):tone,[FINISH.wood,0],'ud');
  }
}
export {offset};
