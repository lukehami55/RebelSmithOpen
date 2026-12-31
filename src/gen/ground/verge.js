// The strip beside a road without a kerb, from the edge of the paving to the fence, the crop or the wood: how wide it lies bare (grit, sand,
// earth), how thin and dry what grows behind that is, and how far out the mower comes. Counted along 84 sides of country roads: where it
// rains a hand lies bare (one side in six half a metre to 1.3), and all behind it is one closed sward, green or straw; in dry country
// a metre and more. Straw is as grey from the air as gravel, so the picture tells of a bare strip only where the ground behind it is green.
import {fixedOf} from '../../core/fixed.js';
import {hashPoint} from '../../core/rng.js';
import {VERGE as RESERVE} from '../rural/set-back.js';
import {landOf} from '../farm/land.js';

// Metres between the places a road is asked at, places to either side a stretch is made of, and how far out is looked.
const STEP=3,REACH=4,OUT=9,IN=2,SPAN=IN+OUT+1;
/** Metres of bare strip where nothing tells: what wheels and salt keep open beside a road of its kind; in dry country DRY times that. */
const USUAL={motorway:1.4,trunk:.6,primary:.42,secondary:.36,tertiary:.28,unclassified:.24,residential:.18,living_street:.12},DRY=3;
/** How green the ground behind the strip must be for the picture to tell the strip from it. */
const TELLS=.62;
/** Metres no brush grows on, where the laser does not tell: in fourteen photographs of wooded roadsides it came nearer than three on one. */
const CLEAR={motorway:6,trunk:4.5,primary:3.6,secondary:3.4,tertiary:2.8,unclassified:2.4,residential:2.2,living_street:2};
const ramp=(v,a,b)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};
/** 0..1, slow over the ground and fixed on the Earth. */
export function slow(X,Z,size,salt) {
  const u=X/size,v=Z/size,i=Math.floor(u),j=Math.floor(v),h=(p,q)=>hashPoint(p,q,salt)/4294967296,s=t=>t*t*(3-2*t),p=s(u-i),q=s(v-j);
  return (h(i,j)*(1-p)+h(i+1,j)*p)*(1-q)+(h(i,j+1)*(1-p)+h(i+1,j+1)*p)*q;
}

/**
 * Greenness by the metre outwards from the paving (0: as grey as the road, 1: as green as the turf round about, NaN: not to be seen) ->
 * {wide: metres that lie bare or null where too little shows, green: the same row, never less green further in}.
 * The picture smears the road's edge over a metre: so much is taken off.
 */
export function bareStrip(green) {
  let wide=0,seen=0,last=0;
  const out=new Float32Array(OUT);
  for (let o=0;o<OUT;o++) {
    const v=green[o];
    if (v===v) {if (o<5) seen++;last=Math.max(last*.8,Math.min(1.2,v));}
    out[o]=v===v?last:NaN;
  }
  if (seen<3 || !(Math.max(...out.subarray(4).map(v=>v===v?v:0))>=TELLS)) return {wide:null,green:out};
  for (let o=0;o<OUT-2;o++) {
    const v=out[o];
    if (v!==v) break;
    if (v<.34) wide=o+1;
    else {const p=o?out[o-1]:0;if (p<.34) wide=o+(.34-p)/Math.max(.05,v-p);break;}
  }
  return {wide:Math.max(0,wide-1),green:out};
}

/** Beams by the metre outwards from the paving, off the ground and off brush -> metres that are clear of brush, null where too few got down. */
export function clearStrip(low,high) {
  let clear=0,known=0;
  for (let o=0;o<OUT;o++) {
    const all=low[o]+high[o];
    if (all<9 || low[o]<4) {if (o-known>1) break;continue;}
    if (high[o]>all*.035+.5) break;
    clear=o+1;known=o;
  }
  return known || clear?clear:low[0]+high[0]+low[1]+high[1]<14?null:0;
}

/**
 * {at(x,z) -> null, or {wide, thin 0..1, clear (metres from the paving to the brush), mow (metres the mower takes, from the paving), usual (as far as it
 * would come but for a thicket), keep (metres to
 * the field's edge, 0 where no closed grass grows), rub (how much wheels and feet come there, about 0..1.4), d}} beside the unkerbed roads of a tile. read: the ground cover (cover.js) with its greenness
 * (none without a photograph), road: metres to the paving, by the cell; box: cells asked for. Costs a few thousand look-ups a tile.
 */
export function readVerge(tile,{grid,green},road) {
  const {cols,rows,bounds:[w,n]}=grid,cell=(x,z)=>{const i=Math.floor(x-w),j=Math.floor(z-n);return i<0 || j<0 || i>=cols || j>=rows?-1:j*cols+i;};
  const wide=new Float32Array(cols*rows),thin=new Float32Array(cols*rows),many=new Uint8Array(cols*rows),mown=new Float32Array(cols*rows),bar=new Float32Array(cols*rows),far=new Float32Array(cols*rows),free=new Float32Array(cols*rows),trod=new Float32Array(cols*rows),laser=tile.lidar?.vehicles?.brush?tile.lidar.vehicles:null;
  let any=false;
  for (const e of tile.network?.edges ?? []) {
    if (e.curbed || e.bridge || e.tunnel || e.foot || !(USUAL[e.cls]>0) || !(e.points?.length>1)) continue;
    const places=[],long=e.points.reduce((s,p,i)=>i?s+Math.hypot(p[0]-e.points[i-1][0],p[1]-e.points[i-1][1]):0,0);
    // Where it runs into a street with a kerb the kerb goes round the corner.
    const [from,to]=[e.a,e.b].map(node=>node?.edges?.some(q=>q.edge?.curbed)?e.half+OUT+3:0);
    let left=STEP/2,gone=0;
    for (let i=1;i<e.points.length;i++) {
      const [ax,az]=e.points[i-1],[bx,bz]=e.points[i],dx=bx-ax,dz=bz-az,l=Math.hypot(dx,dz);
      for (;left<l;left+=STEP) if (gone+left>=from && gone+left<=long-to) places.push([ax+dx*left/l,az+dz*left/l,-dz/l,dx/l]);
      left-=l;gone+=l;
    }
    const h=e.facts?.hpms,loose=h?.shoulderType===4 || h?.shoulderType===5,arid=Boolean(tile.region?.arid),minor=e.surface==='gravel' || /^(residential|unclassified|living_street)$/.test(e.cls),keep=(RESERVE[e.cls] ?? 9.5)-e.half,often=/^(motorway|trunk|primary)$/.test(e.cls)?1.6:0,built=ramp(e.density ?? 0,.5,1.1);
    for (const side of [1,-1]) {
      const found=places.map(([x,z,nx,nz])=>{
        if (cell(x,z)<0) return null;
        let edge=0;
        for (let s=1;s<e.half+7 && !edge;s+=.5) {const k=cell(x+nx*s*side,z+nz*s*side);if (k<0) return null;if (road.data[k]>0) edge=s;}
        if (!edge) return null;
        const row=new Float32Array(SPAN),low=new Uint8Array(OUT),high=new Uint8Array(OUT);
        if (laser) for (let o=0;o<OUT;o++) for (let t=-1;t<2;t++) {
          const i=Math.floor(x+nx*(edge+o+.5)*side+nz*t-laser.bounds[0]),j=Math.floor(z+nz*(edge+o+.5)*side-nx*t-laser.bounds[1]);
          if (i>=0 && j>=0 && i<laser.cols && j<laser.rows) {low[o]+=laser.bare[j*laser.cols+i];high[o]+=laser.brush[j*laser.cols+i];}
        }
        for (let o=-IN;o<OUT+1;o++) {const k=cell(x+nx*(edge+o)*side,z+nz*(edge+o)*side);row[o+IN]=k<0 || !green?NaN:green[k];}
        return {edge,row,low,high};
      });
      places.forEach(([x,z,nx,nz],i)=>{
        const here=found[i];
        if (!here) return;
        // On the dry plains, too, grass stands to the paving wherever the land behind is pasture: what runs off the road waters it.
        const sward=!arid || /^(pasture|hay)$/.test(landOf(tile.land?.(x+nx*(here.edge+25)*side,z+nz*(here.edge+25)*side))),dry=sward?1:DRY;
        const mean=new Float32Array(OUT),low=new Float32Array(OUT),high=new Float32Array(OUT);
        for (let o=0;o<OUT;o++) {
          let s=0,c=0;
          for (let q=Math.max(0,i-REACH);q<=Math.min(places.length-1,i+REACH);q++) {const v=found[q]?.row[o+IN];if (v===v && v!==undefined) {s+=Math.max(-.3,Math.min(1.3,v));c++;}if (found[q]) {low[o]+=found[q].low[o];high[o]+=found[q].high[o];}}
          mean[o]=c>2?s/c:NaN;
        }
        const seen=bareStrip(mean),[X,Z]=fixedOf(x,z,tile.origin);
        // Wider where they pull off, a hand where nobody does; where the picture shows the ground it says how wide on the whole.
        const pull=.8+.5*Math.sin(X*.061+1.3*Math.sin(Z*.043))*Math.sin(Z*.057+.7)+1.5*ramp(Math.sin(X*.023+2.1*Math.sin(Z*.017)+side*1.7)*Math.sin(Z*.029-.4),.62,.93);
        // One stretch in six is wider: a soft edge the lorries use, a row of letter boxes, a wide place to pass.
        let width=dry*USUAL[e.cls]*pull+(dry>1?0:.85*ramp(slow(X,Z,70,271+side),.62,.8));
        if (loose) width=Math.max(width,Math.min(2.4,.8*(h.shoulderR ?? 1.2)));
        // (From Texas to Dakota the turf is straw by August and tells nothing.)
        if (seen.wide!=null && !(sward && tile.region?.lon<-94)) width=dry>1?Math.min(4,.5*width+.55*seen.wide):Math.min(1.4,.7*width+.35*seen.wide);
        // Where houses stand close the turf is kept up to the paving; no lorry pulls off there.
        if (!arid) width*=1-.8*built;
        // Two metres of it anywhere: what stands nearer is cut by whoever keeps the road.
        const met=clearStrip(low,high),clear=Math.max(1.6,Math.max(met ?? CLEAR[e.cls]*(.85+.3*pull),width+.4));
        // How far the mower comes: over the whole strip at two sides of three, one width of its bar at the next, and where nobody
        // has been this year the grass stands from the grit. It keeps two steps off a thicket; along a gravel or back road, and here
        // and there on others, it leaves the whole strip before one, and the grass stands from the grit to the stems.
        // In a built-up place the town or the owner cuts all of it, a median too.
        const usual=Math.max(OUT*built,4.9+often-(4.4+often*.6)*ramp(slow(X,Z,150,281+side),.52,.78)),mow=Math.min(usual,met!=null && met<OUT-2?minor?.3:Math.max(.3,met-1.6-4*ramp(slow(X,Z,60,293+side),.45,.8)):Infinity);
        // Trodden and driven over by chance, most inside a bend, where wheels cut it (vegetation/lawn-marks.js, markVerge).
        const [,,ux,uz]=places[Math.max(0,i-REACH)],[,,vx,vz]=places[Math.min(places.length-1,i+REACH)],turn=(ux*vz-uz*vx)*side,rub=slow(X,Z,38,301+side)+.45*Math.min(1,Math.abs(turn)/.35)*(turn>0?1:.5);
        any=true;
        for (let t=-STEP/2+.5;t<STEP/2;t++) for (let o=-.5;o<OUT;o+=.7) {
          const k=cell(x+nz*t+nx*(here.edge+o)*side,z-nx*t+nz*(here.edge+o)*side);
          if (k<0 || many[k]>250) continue;
          const v=seen.green[Math.max(0,Math.min(OUT-1,Math.round(o)))],poor=v===v?1-ramp(v,.34,.92):.75*Math.exp(-Math.max(0,o-width)/2.2);
          wide[k]+=width;thin[k]+=poor;free[k]+=clear;mown[k]+=mow;bar[k]+=usual;trod[k]+=rub;far[k]+=sward?keep:0;many[k]++;
        }
      });
    }
  }
  if (!any) return null;
  // A cell no ray went through takes its neighbours'.
  for (let k=cols+1;k<many.length-cols-1;k++) if (!many[k] && road.data[k]>0 && road.data[k]<OUT) {
    let a=0,b=0,f=0,m=0,u=0,g=0,t=0,c=0;
    for (const q of [k-1,k+1,k-cols,k+cols]) if (many[q] && many[q]<255) {a+=wide[q]/many[q];b+=thin[q]/many[q];f+=free[q]/many[q];m+=mown[q]/many[q];u+=bar[q]/many[q];g+=far[q]/many[q];t+=trod[q]/many[q];c++;}
    if (c>1) {wide[k]=a/c*255;thin[k]=b/c*255;free[k]=f/c*255;mown[k]=m/c*255;bar[k]=u/c*255;far[k]=g/c*255;trod[k]=t/c*255;many[k]=255;}
  }
  return {at(x,z) {const k=cell(x,z);return k<0 || !many[k]?null:{wide:wide[k]/many[k],thin:thin[k]/many[k],clear:free[k]/many[k],mow:mown[k]/many[k],usual:bar[k]/many[k],keep:far[k]/many[k],rub:trod[k]/many[k],d:road.data[k]};}};
}
