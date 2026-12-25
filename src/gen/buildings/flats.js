// What kind of apartment building this is, from its years, floors, outline and region, and how its walls are divided. Pure: the
// near kit (apartment.js), the far shell, the door and the finishes all ask here.
import {hashPoint,hashString,rng} from '../../core/rng.js';

const span=(y,a,b,c,d)=>y<=a || y>=d?0:y<b?(y-a)/(b-a):y<=c?1:(d-y)/(d-c);
const DRY=/florida|desert|california/,WARM=/florida|desert|california|texas/;

/**
 * Weights by what went up where and when. Stairs outside and walks along the front belong to warm places from the fifties to the
 * eighties; open stair bays through the building to suburbs since the late seventies; five floors of flats over shops or a lobby to
 * the time since about 2000, when the codes began to allow wood that high.
 */
export const KINDS={
  walkup:h=>h.year<1942?1:h.year<1950?.4:0,
  // A small one of any late year has one plain closed stair.
  block:h=>span(h.year,1940,1949,1965,1978)*(h.warm?.35:1)+(h.year>1975 && (h.storeys<2 || h.len<27)?1.2:0),
  garden:h=>span(h.year,1956,1964,1979,1988)*(h.storeys<=3?1:.15)*(h.warm?.6:1),
  gallery:h=>span(h.year,1948,1956,1984,1993)*(h.storeys<=3?1:.2)*(h.wid<17?1:.4)*({florida:1.4,desert:1.5,california:1.7,texas:1,south:.4}[h.group] ?? .08),
  breezeway:h=>span(h.year,1975,1984,2030,2060)*(h.storeys<=3?1:h.storeys===4?.3:0)*(h.wid<11 || h.storeys<2 || h.len<27?.3:1)*(h.group==='northeast'?.7:1.1),
  corridor:h=>span(h.year,1964,1982,2004,2040)*(h.storeys<3?.12:h.storeys===3?.5:1)*(h.warm?.35:1)*(h.len>34?1:.4),
  urban:h=>span(h.year,1996,2006,2060,2090)*(h.storeys>=4?3.4:h.storeys===3?.12:0),
};

/** p: a building under way in plan.js. -> what the whole complex shares, plus this building's own few choices. */
export function flatLook(p) {
  const {f,built,district,massing:{storeys},obs}=p,[X,Z]=f.fix,group=district.group;
  // One builder put up a whole complex: its look hangs on the census block group and a cell of 400 m, not on the building.
  const site=rng((hashString(String(built?.key ?? ''))^hashPoint(Math.floor(X/400),Math.floor(Z/400),0x5f1a))>>>0),own=rng((f.seed^0x2c61)>>>0);
  const a=site(),b=site(),c=site(),d=site(),e=site(),g=site();
  let year=Math.round(f.year || (built?.year ?? (district.era==='old'?1925:1975)));
  // The census has one name for all before 1940; walk-ups went up in the boom that ended in 1930.
  if (!f.year && year>1930 && year<1942) year=Math.round(1903+27*site()**.7);
  // A slab as deep as two flats and a corridor, four floors or more, under a flat roof, is seldom older than the lifts and codes
  // that made it: among old neighbours it is what replaced them.
  if (!f.year && year<1994 && storeys>=4 && storeys<=7 && f.wid>17 && f.wid<27 && f.len>42 && obs?.flat!==false && own()<.6) year=2014;
  const h={year,group,storeys,len:f.len,wid:f.wid,warm:WARM.test(group)};
  let list=Object.entries(KINDS).map(([k,w])=>[k,w(h)]),t=a*list.reduce((n,q)=>n+q[1],0),type=list.at(-1)[0];
  if (!(t>0)) type=year<1950?'walkup':storeys>4?'urban':'block';
  else for (const [k,w] of list) if ((t-=w)<0) {type=k;break;}
  const old=type==='walkup',new_=type==='urban';
  const look={type,year,core:{walkup:17,block:19,garden:18,breezeway:23}[type] ?? 0,hall:{breezeway:'open',garden:b<.45?'open':'closed',gallery:'none',corridor:'lobby',urban:'lobby'}[type] ?? 'closed',
    hallW:type==='breezeway'?3.4:type==='garden' && b<.45?3.2:2.9,room:old?3.3:new_?3.9:3.7,near:c<.5,pattern:Math.floor(d*3),
    balcony:old?null:type==='block'?(year>1956 && d<.6?'hung':null):type==='garden'?(d<.12?null:d<.6?'hung':'stack'):type==='gallery'?null:type==='breezeway'?(d<.5?'recess':'stack'):type==='corridor'?(d<.4?'recess':'hung'):d<.45?'recess':'hung',
    rail:new_?(e<.35?'glass':'metal'):type==='breezeway'?(e<.5?'wood':'metal'):type==='garden'?(e<.35?'wood':e<.6?'solid':'metal'):type==='gallery'?(e<.25?'solid':'metal'):'metal',
    bay:old && b<({midwest:.62,california:.6,northeast:.4}[group] ?? .3)?(c<.45?'canted':'square'):null,
    head:old?(year<1926 && e<.75 && !DRY.test(group)?'cornice':'parapet'):type==='garden' && e>.55?'mansard':'plain',
    shops:new_ && (f.downtown || f.dense || f.zone?.commercial || f.zone?.retail) && g<.7,relief:new_,seed:Math.floor(g*1e6),
    window:old?{kind:'hung',w:1.02,h:1.55,sill:.72}:type==='block'?{kind:year<1958?'hung':'slider',w:1.5,h:1.3,sill:.86}:type==='garden' || type==='gallery'?{kind:'slider',w:1.7,h:1.25,sill:.88}:
      new_?{kind:'pair',w:1.9,h:1.9,sill:.42}:{kind:e<.5?'pair':'hung',w:e<.5?1.75:1,h:1.5,sill:.62}};
  return look;
}

/**
 * The columns of one wall, left to right: [{s, w, kind}], kind hall | living | bed | bath | door. `at`: where the walk meets the wall,
 * taken by the nearest hall.
 */
export function flatBays(look,len,{role='front',at=null}={}) {
  if (len<2.2) return [];
  const out=[],pad=Math.min(.35,len*.06),through=role!=='side' || len>21;
  if (look.type==='gallery' && role==='front' && len>9) {
    // One flat after another along the walk: its door, its big window, its small one.
    const n=Math.max(1,Math.round((len-pad*2)/7)),w=(len-pad*2)/n;
    for (let i=0;i<n;i++) {
      const q=pad+i*w,cols=[['door',.16],['living',.5],['bath',.83]];
      if (i%2) cols.forEach(v=>{v[1]=1-v[1];});
      for (const [kind,k] of cols.sort((m,o)=>m[1]-o[1])) out.push({s:q+w*k,w:w*(kind==='living'?.4:.24),kind});
    }
    return out;
  }
  const lobby=look.hall==='lobby' || look.hall==='none',hw=look.hallW/2,halls=[];
  if (lobby) {if (at!==null) halls.push(Math.max(hw+pad,Math.min(len-hw-pad,at)));}
  else if (through && len>=11) {
    const n=Math.max(1,Math.round(len/look.core));
    for (let i=0;i<n;i++) halls.push((i+.5)*len/n);
    if (at!==null) {
      let k=0;
      halls.forEach((s,i)=>{if (Math.abs(s-at)<Math.abs(halls[k]-at)) k=i;});
      halls[k]=Math.max(hw+pad,Math.min(len-hw-pad,at));
    }
  } else if (at!==null) halls.push(Math.max(Math.min(hw+pad,len/2),Math.min(len-Math.min(hw+pad,len/2),at)));
  const cuts=[pad,...halls.flatMap(s=>[s-hw,s+hw]),len-pad];
  for (let g=0;g<cuts.length;g+=2) {
    const a=cuts[g],b=cuts[g+1],left=g>0,right=g+2<cuts.length;
    if (left) out.push({s:halls[g/2-1],w:look.hallW,kind:'hall'});
    if (b-a<1.5) continue;
    if (role==='side' && !through) {
      const n=Math.max(1,Math.round((b-a)/(look.type==='urban' || look.type==='walkup'?3.9:5.6)));
      for (let i=0;i<n;i++) out.push({s:a+(b-a)*(i+.5)/n,w:(b-a)/n,kind:n>1 && i%2===1?'bath':'bed'});
      continue;
    }
    const n=Math.max(1,Math.round((b-a)/look.room)),w=(b-a)/n,mid=(n-1)/2;
    const living=i=>n<2?left || right:lobby?i%3===(look.pattern+(left?0:1))%3:look.near?left && i===0 || right && i===n-1:left && right?i===Math.floor(mid) || i===Math.ceil(mid):left?i===n-1:i===0;
    for (let i=0;i<n;i++) out.push({s:a+w*(i+.5),w,kind:living(i)?'living':n>3 && (look.near?i===1 && left || i===n-2 && right:i===0 && left || i===n-1 && right)?'bath':'bed'});
  }
  return out;
}

/** The parts of a new front that stand before the rest, over the ground floor: [{s0,s1,i}]. Two rooms out, two rooms back. */
export function flatRelief(look,bays,len) {
  if (!look.relief || len<13) return [];
  const out=[],rooms=bays.filter(b=>b.kind!=='hall');
  for (let i=look.seed%2?0:2;i+1<rooms.length;i+=4) {
    const a=rooms[i],b=rooms[i+1];
    if (b.s-a.s>a.w+.5) continue;
    out.push({s0:Math.max(.05,a.s-a.w/2+.08),s1:Math.min(len-.05,b.s+b.w/2-.08),i:out.length});
  }
  return out;
}

/** Where the walk to the door meets a stretch of front wall `len` long about (x,z), or null. */
export function walkAt(p,x,z,nx,nz,len) {
  const dx=p.door?.x-x,dz=p.door?.z-z,along=dx*nz-dz*nx;
  return Math.abs(dx*nx+dz*nz)<.35 && Math.abs(along)<len/2-1?len/2+along:null;
}

/** Floors in the lower of two wall materials. */
export const lowerFloors=(look,storeys)=>look.type==='urban' || look.type==='garden'?1:Math.max(1,storeys>3?storeys-1:look.pattern?1:storeys-1);
