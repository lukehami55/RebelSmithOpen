// Plan: what grows along the front of a home. Each house gets one hand: nothing, a few lone shrubs, a clipped row, old yews grown broad, a
// cottage border or the deep layered bed of a newer house, drawn by the years it was built in. In the desert it is stones and spikes.
import {localRegion} from '../../core/region.js';
import {hashPoint,pick,rng,weighted} from '../../core/rng.js';
import {fixedOf} from '../../core/fixed.js';
import {spaceOf} from '../../world/clearance.js';
import {ageOf} from '../homefront/odds.js';
import {FORM_SIZE} from './species.js';

export const HOME=/^(house|mobilehome|rowhouse|townhouse|tripledecker)$/;
/** Weight of each hand by age, as in homefront/odds.js: before 1940, 1940 to 59, 1960 to 79, 1980 to 99, 2000 on. */
const HANDS={bare:[26,20,14,10,10],few:[14,13,12,9,9],clipped:[13,21,21,16,12],grown:[25,26,19,9,2],layered:[13,16,31,55,65],cottage:[9,4,3,1,2]};
/** Shrubs by name: [form, radius, height, spread of both, leaf colour over the form's own]. Metres. */
const YEW=['yew',.62,.95,.16],BOX=['boxwood',.45,.68,.14],HOLLY=['holly',.55,.9,.16],SPIREA=['spirea',.55,.72,.18],BARBERRY=['barberry',.5,.7,.18],
  HYDRANGEA=['hydrangea',.68,1.05,.2],LILAC=['lilac',.95,2,.2],JUNIPER=['juniper',.8,.46,.2],LOROPETALUM=['privet',.7,1.05,.2,[1,.38,1.1]],NANDINA=['privet',.42,.85,.2,[1.08,.94,.8]],
  AZALEA=['azalea',.6,.8,.2],CROTON=['privet',.5,.8,.2,[1.5,.78,.45]],PITTOSPORUM=['privet',.65,.85,.16,[1,1.1,.92]],RHODODENDRON=['rhododendron',1,1.5,.2],FORSYTHIA=['forsythia',1,1.45,.2],
  BURNINGBUSH=['burningbush',.85,1.4,.2],ROSE=['rose',.48,.85,.2],PALMETTO=['palmetto',.8,1,.2];
const HOSTA=['hosta',.42,.4,.2],FERN=['fern',.45,.55,.2],BLOOM=['flowers',.34,.4,.25],DAISIES=['daisies',.32,.62,.2],SALVIA=['salvia',.32,.5,.2],DAYLILY=['daylily',.42,.66,.2],GRASS=['bunchgrass',.45,.7,.25],TALLGRASS=['reedgrass',.55,1.3,.18],LIRIOPE=['liriope',.32,.36,.2];
const BOOK={
  cold:{name:'cold',back:[[YEW,3],[BOX,3],[SPIREA,2.2],[BARBERRY,1.6],[HYDRANGEA,3],[ROSE,1.2]],low:[[HOSTA,4],[BLOOM,2.2],[DAYLILY,2.2],[DAISIES,1.2],[SALVIA,.8],[TALLGRASS,.8],[GRASS,.6],[JUNIPER,1.6]],old:[[YEW,5],[RHODODENDRON,1.6],[LILAC,1],[FORSYTHIA,1],[BURNINGBUSH,1.2]],row:[[YEW,4],[BOX,4],[HOLLY,1]],corner:'arborvitae',hedge:[1,1,.92]},
  warm:{name:'warm',back:[[HOLLY,4],[AZALEA,3.4],[LOROPETALUM,2],[NANDINA,1.8],[BOX,2],[ROSE,1]],low:[[LIRIOPE,4],[BLOOM,2],[DAYLILY,1.6],[SALVIA,.6],[TALLGRASS,1],[JUNIPER,1]],old:[[AZALEA,4],[HOLLY,4],[HYDRANGEA,1]],row:[[HOLLY,5],[BOX,3],[AZALEA,2]],corner:'arborvitae',hedge:[.92,.98,.86]},
  tropic:{name:'tropic',back:[[CROTON,3],[PITTOSPORUM,3],[HOLLY,2],[LOROPETALUM,1],[PALMETTO,.8]],low:[[LIRIOPE,3],[BLOOM,3],[FERN,2],[GRASS,1]],old:[[PITTOSPORUM,3],[CROTON,2],[HOLLY,2],[PALMETTO,.8]],row:[[PITTOSPORUM,4],[HOLLY,3]],corner:'yucca',hedge:[1.02,1.06,.86]},
  west:{name:'west',back:[[PITTOSPORUM,4],[HOLLY,2],[NANDINA,1.6],[LOROPETALUM,1],[ROSE,1.6]],low:[[TALLGRASS,1.6],[GRASS,1.4],[BLOOM,2],[SALVIA,1.8],[LIRIOPE,2],[JUNIPER,1.4]],old:[[PITTOSPORUM,3],[HOLLY,2],[JUNIPER,2],[ROSE,.8]],row:[[BOX,4],[PITTOSPORUM,3]],corner:'arborvitae',hedge:[1,1.04,.86]},
};
/** Where camellias, hollies and azaleas are the common hedge: the frost-free south, and the Southeast up to the hills of Virginia. */
export const mild=r=>r.warm || r.biome==='southeast' && !(r.elevation>700);
export const bookOf=r=>r.biome==='florida' || r.biome==='hawaii'?BOOK.tropic:r.biome==='california'?BOOK.west:mild(r)?BOOK.warm:BOOK.cold;
const DRY=[[['agave',.55,.55,.25],3],[['yucca',.6,1.2,.25],2],[['barrel',.3,.5,.25],1.6],[['bunchgrass',.45,.7,.25],2.4],[['creosote',.8,1.1,.25],1.2],[['sagebrush',.6,.85,.2],1.4],[['rock',.45,.4,.4],3]];
const area2=ring=>ring.reduce((n,p,i)=>{const q=ring[(i+1)%ring.length];return n+p[0]*q[1]-q[0]*p[1];},0);

/** frontage: tile.buildingPlan.frontage of this home. seen(ax,az,tx,tz,nx,nz,l): share of green beside a wall, or null. */
export function planHomeFront(tile,site,b,put,beds,frontage,seen) {
  const door=frontage.door ?? frontage.doors?.[0] ?? frontage.garage;
  if (!door || !(b.area>=35)) return;
  const [cx,cz]=[(b.box[0]+b.box[2])/2,(b.box[1]+b.box[3])/2],random=rng(hashPoint(...fixedOf(cx,cz,tile.origin),163)),region=localRegion(tile,cx,cz),group=tile.housing?.at?.(cx,cz),age=ageOf(group?.year);
  const hand=region.arid?'dry':weighted(random,Object.entries(HANDS).map(([k,v])=>[k,v[age]])),book=bookOf(region);
  if (hand==='bare') return;
  const ring=tile.buildingPlan?.byId?.get?.(b.id)?.reg?.ring ?? b.outer,sign=area2(ring)>0?1:-1,space=tile.surfaceAt?spaceOf(tile):null;
  // One gardener shears to the knee, the next lets them grow to the sill; and where nobody shears no two are of a height.
  // Planted knee high, they stand to the sill after twenty years and past it after forty.
  const lush=[1.22,1.24,1.28,1.1,.88][age]*(.8+.5*random()**1.3),loose=hand==='grown' || hand==='few'?.62:hand==='clipped'?.1:.24;
  let left=hand==='layered' || hand==='cottage'?46:26;
  const set=([form,r,h,vary,tint],x,z,k=1,more={})=>{
    if (left<=0 || !site.free(x,z,Math.min(.5,r*k*.7),.3)) return false;
    // Before a window it is kept to the sill; what cannot be kept so low gives way to something that grows low.
    const sill=site.sill?.(x,z,r*k*.8) ?? Infinity;
    if (sill<h*.55) {if (form!==low[0] && h>.6 && sill>.25) return set(low,x,z,Math.min(1,sill/low[2]),more);if (sill<h*.4) return false;}
    left--;
    const [H,R]=FORM_SIZE[form],a=k*(1+vary*(random()*2-1)),c=k*(1+vary*(random()*2-1))*(h>.6?lush*(1+loose*(random()-.42)):1),wide=h>.6?Math.sqrt(lush):1,most=hand==='clipped'?.95:hand==='layered'?1.15:9; // shorn under the sill
    put(form,x,z,{yaw:random()*6.28,sx:r*a*wide/R,sz:r*a*wide/R,sy:Math.min(h*c,Math.max(most,h),Math.max(.25,sill))/H,shade:.92+.16*random(),...(tint?{tint}:null),...more});
    return true;
  };
  // Planting often turns the corner: a shrub or three along the side wall, from its street end.
  const round=hand!=='dry' && random()<.6;
  const corner=(at,l,toFront)=>{
    const kind=hand==='clipped'?row:hand==='layered'?backKind:old,k=(hand==='grown'?1.3:1)*(.95+.25*random()),step=kind[1]*k*1.95,n=Math.min(1+Math.floor(random()*3),Math.floor(l*.6/step));
    let last=0;
    for (let j=0;j<n;j++) {const d=.35+step*(j+.5),[x,z]=at(toFront?l-d:d,kind[1]*k+.3);if (!set(kind,x,z,k*(1-.12*j))) break;last=d+step/2;}
    if (last && hand!=='grown') {const p=at(toFront?l-.2:.2,.5),q=at(toFront?l-last:last,.5);beds.push({ax:p[0],az:p[1],bx:q[0],bz:q[1],r:.95});}
  };
  const gaps=[];
  for (const d of frontage.doors?.length?frontage.doors:[frontage.door]) if (d) gaps.push([d,(d.walk?.width ?? 1.1)/2+.55]);
  for (const g of frontage.garages?.length?frontage.garages:[frontage.garage]) if (g) gaps.push([g,(g.width ?? 3)/2+.5]);
  const backKind=weighted(random,book.back),second=weighted(random,book.back),low=weighted(random,book.low),lower=weighted(random,book.low),row=weighted(random,book.row),old=weighted(random,book.old),mixed=weighted(random,random()<.5?book.old:book.back),tall=random()<.24;
  const deep=hand==='layered'?1.7+.9*random():hand==='cottage'?1.5+.4*random():hand==='grown'?1.5:1.15,curved=hand==='layered' && random()<.7;
  for (let i=0;i<ring.length;i++) {
    const [ax,az]=ring[i],[bx,bz]=ring[(i+1)%ring.length],l=Math.hypot(bx-ax,bz-az);
    if (l<1.4) continue;
    const tx=(bx-ax)/l,tz=(bz-az)/l,nx=tz*sign,nz=-tx*sign;
    const faces=nx*door.dirX+nz*door.dirZ;
    if (faces<-.5) continue;
    const green=seen(ax,az,tx,tz,nx,nz,l);
    if (green!=null && green<.08) continue;
    const at=(d,o)=>[ax+tx*d+nx*o,az+tz*d+nz*o];
    if (faces<.7) {if (round && faces<.5 && l>4) corner(at,l,tx*door.dirX+tz*door.dirZ>0);continue;}
    // What stands before the wall (a porch, a landing) keeps the planting before it.
    const foot=d=>{
      if (!space) return 0;
      for (let o=.35;o<3.4;o+=.3) {const [x,z]=at(d,o);if (!space.standing('plant',{x,z,r:.12},{gap:.02,y0:.05,y1:1})) return o-.35;}
      return null;
    };
    const shut=gaps.map(([g,half])=>{const d=(g.x-ax)*tx+(g.z-az)*tz,o=(g.x-ax)*nx+(g.z-az)*nz;return o>-2.5 && o<4?[d-half,d+half]:null;}).filter(Boolean).sort((p,q)=>p[0]-q[0]),free=[];
    let from=.15;
    for (const [p,q] of shut) {if (p-from>.9) free.push([from,p]);from=Math.max(from,q);}
    if (l-.1-from>.9) free.push([from,l-.1]);
    for (const [d0,d1] of free) {
      const long=d1-d0,mid=foot((d0+d1)/2),ends=[foot(d0+.35),foot(d1-.35)],known=[mid,...ends].filter(v=>v!=null);
      if (!known.length) continue;
      const base=Math.max(...known);
      if (hand==='dry') {
        for (let k=0,n=1+Math.round(long*(.35+.5*random()));k<n;k++) {const [x,z]=at(d0+random()*long,base+.6+3.6*random()**1.4);set(weighted(random,DRY),x,z,.8+.5*random());}
        continue;
      }
      if (hand==='few') {
        for (let k=0,n=Math.min(4,1+Math.floor(long/2.6*(.4+.6*random())));k<n;k++) {const t=long*(k+.25+.5*random())/n,[x,z]=at(d0+Math.max(Math.min(.55,long/2),Math.min(long-.55,t)),base+.8);if (set(random()<.5?backKind:old,x,z,1.05+.4*random()) && random()<.4) beds.push({ax:x-tx*.1,az:z-tz*.1,bx:x+tx*.1,bz:z+tz*.1,r:.62});}
        continue;
      }
      if (hand!=='grown' || random()<.45) {
        // The bed: straight and shallow under a clipped row, swelling toward the corner in a newer front.
        const n=Math.max(4,Math.ceil(long/.7)),outer=[],swell=curved?.35+.5*random():0,to=random()<.5;
        for (let k=0;k<=n;k++) {
          const t=k/n,end=Math.min(1,Math.min(t,1-t)*long/.75),q=to?t:1-t;
          outer.push(at(d0-.1+(long+.2)*t,base+deep*(.45+.55*Math.sqrt(end))+swell*Math.sin(Math.PI*Math.min(1,q*1.15))**2*(long>3?1:.4)));
        }
        beds.push({ring:[at(d0-.1,Math.max(-.1,base-.25)),...outer,at(d1+.1,Math.max(-.1,base-.25))],inset:0});
      }
      if (hand==='clipped' || hand==='grown') {
        const kind=hand==='grown'?old:row,k=hand==='grown'?1.25+.35*random():.95+.2*random(),step=kind[1]*k*(hand==='grown'?1.75:2.02),n=Math.max(1,Math.floor((long-.2)/step));
        for (let j=0;j<n;j++) {
          if (random()<(hand==='grown'?.16:.05)) continue;
          const [x,z]=at(d0+long*(j+.5)/n,base+kind[1]*k+.22);
          set(hand==='grown' && random()<.3?mixed:kind,x,z,k*(hand==='grown'?.85+.35*random():1));
        }
        if (hand==='clipped' && random()<.4) edging(low,.62);
        continue;
      }
      // Layers: groups of one kind behind, something upright at the end by the corner, drifts of low plants before them.
      const n=Math.max(1,Math.round(long/1.12));
      for (let j=0;j<n;j++) {
        const outerEnd=(j===0 && d0<.5) || (j===n-1 && d1>l-.5),[x,z]=at(d0+long*(j+.5)/n+(random()-.5)*.2,base+.72+.14*random());
        if (tall && outerEnd && long>2 && l>3.5 && book.corner==='arborvitae') {const k=.27+.1*random();if (left>0 && site.free(x,z,.5,.35) && !((site.sill?.(x,z,k*1.6) ?? 9)<2)) {left--;put('arborvitae',x,z,{yaw:random()*6.28,sx:k*3.77,sy:k*4.1,sz:k*3.77,shade:1});}continue;}
        set(Math.floor(j/2)%2?second:backKind,x,z,.9+.2*random());
      }
      edging(low,.66);
      if (deep>2.05) edging(lower,.74,.62);
      if (random()<.22) {const [x,z]=at(d0+long*(.2+.6*random()),base+deep*.8);set(['rock',.42,.36,.3],x,z);}

      function edging(kind,step,back=0) {
        const m=Math.max(1,Math.floor(long/(step*(kind[1]>.6?1.9:1))));
        for (let j=0;j<m;j++) {
          if (random()<.14) continue;
          const drift=Math.floor(j/4)%2 && hand!=='clipped'?lower:kind,[x,z]=at(d0+long*(j+.5)/m+(random()-.5)*.16,base+deep-.34-back+(random()-.5)*.16);
          set(drift,x,z,.9+.25*random());
        }
      }
    }
  }
  if ((hand==='layered' || hand==='cottage') && frontage.door && random()<.38) {
    // Low plants along the start of the front walk, as far as it runs straight.
    const d=frontage.door,s=d.walk ?? d,half=(s.width ?? 1.1)/2+.38,side=random()<.5?[1]:[1,-1],end=3.6+random()*2;
    let run=0;
    while (run<end && /^(sidewalk|path)$/.test(tile.surfaceAt?.(s.x+d.dirX*(run+.3),s.z+d.dirZ*(run+.3)))) run+=.3;
    for (const k of side) for (let u=.5;u<run;u+=.62) set(low,s.x+d.dirX*u-d.dirZ*half*k,s.z+d.dirZ*u+d.dirX*half*k,.85);
  }
}

/** Clipped hedges along the front of a lot (yards/front-fences.js): one piece meets the next. */
export function plantHedges(tile,site,put) {
  const [w,n,e,s]=tile.bounds,mapped=(tile.vectors?.hedges ?? []).flatMap(h=>h.points.slice(1).map((p,i)=>({points:[h.points[i],p],high:Math.max(.5,Math.min(3,h.height ?? 1.05)),home:[(h.points[i][0]+p[0])/2,(h.points[i][1]+p[1])/2],own:true})));
  for (const {points:[a,b],high,home,own} of [...tile.frontHedges ?? [],...mapped]) {
    const l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/1.08)),tx=(b[0]-a[0])/l,tz=(b[1]-a[1])/l,yaw=Math.atan2(-tz,tx),{hedge}=bookOf(localRegion(tile,...home));
    for (let k=0;k<n;k++) {
      const d=l*(k+.5)/n,x=a[0]+tx*d,z=a[1]+tz*d;
      if (own && !(x>=w && x<e && z>=n && z<s)) continue;
      if (![-.45,0,.45].every(q=>site.free(x+tx*q,z+tz*q,.12,.4))) continue;
      const grow=Math.sin(d*.83+l);
      put('hedge',x,z,{yaw,sx:1,sy:high/1.2*(1+.04*grow),sz:.85+.05*grow,shade:.95+.06*grow,tint:hedge});
    }
  }
}
