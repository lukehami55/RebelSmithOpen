// The strip beside a road without a kerb, from the edge of the paving to the grass or the wood: how wide it lies bare (grit, sand, earth)
// and how thin what grows behind that is. In fifteen photographs from all over the country hardly one road goes over into even green turf;
// from the air it shows as green that comes back only some metres out, on the average of a stretch of road.
import {fixedOf} from '../../core/fixed.js';

// Metres between the places a road is asked at, places to either side a stretch is made of, and how far out is looked.
const STEP=3,REACH=4,OUT=9,IN=2,SPAN=IN+OUT+1;
/** Metres of bare strip where nothing tells: what wheels and salt keep open beside a road of its kind. */
const USUAL={motorway:1.7,trunk:1.6,primary:1.5,secondary:1.35,tertiary:1,unclassified:.85,residential:.55,living_street:.35};
/** Metres no brush grows on, where the laser does not tell: in fourteen photographs of wooded roadsides it came nearer than three on one. */
const CLEAR={motorway:6,trunk:4.5,primary:3.6,secondary:3.4,tertiary:2.8,unclassified:2.4,residential:2.2,living_street:2};
const ramp=(v,a,b)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};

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
  if (seen<3) return {wide:null,green:out};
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
 * {at(x,z) -> null, or {wide, thin 0..1, clear (metres from the paving to the brush), slow (seldom mown), d}} beside the unkerbed roads of a tile. read: the ground cover (cover.js) with its greenness
 * (none without a photograph), road: metres to the paving, by the cell; box: cells asked for. Costs a few thousand look-ups a tile.
 */
export function readVerge(tile,{grid,green},road) {
  const {cols,rows,bounds:[w,n]}=grid,cell=(x,z)=>{const i=Math.floor(x-w),j=Math.floor(z-n);return i<0 || j<0 || i>=cols || j>=rows?-1:j*cols+i;};
  const wide=new Float32Array(cols*rows),thin=new Float32Array(cols*rows),many=new Uint8Array(cols*rows),slowly=new Uint8Array(cols*rows),free=new Float32Array(cols*rows),laser=tile.lidar?.vehicles?.brush?tile.lidar.vehicles:null;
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
    const slow=/^(secondary|tertiary|unclassified|residential)$/.test(e.cls),h=e.facts?.hpms,loose=h?.shoulderType===4 || h?.shoulderType===5;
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
        const mean=new Float32Array(OUT),low=new Float32Array(OUT),high=new Float32Array(OUT);
        for (let o=0;o<OUT;o++) {
          let s=0,c=0;
          for (let q=Math.max(0,i-REACH);q<=Math.min(places.length-1,i+REACH);q++) {const v=found[q]?.row[o+IN];if (v===v && v!==undefined) {s+=Math.max(-.3,Math.min(1.3,v));c++;}if (found[q]) {low[o]+=found[q].low[o];high[o]+=found[q].high[o];}}
          mean[o]=c>2?s/c:NaN;
        }
        const seen=bareStrip(mean),[X,Z]=fixedOf(x,z,tile.origin);
        // Wider where they pull off, a hand where nobody does; where the picture shows the ground it says how wide on the whole.
        const pull=.8+.5*Math.sin(X*.061+1.3*Math.sin(Z*.043))*Math.sin(Z*.057+.7)+1.5*ramp(Math.sin(X*.023+2.1*Math.sin(Z*.017)+side*1.7)*Math.sin(Z*.029-.4),.62,.93);
        let width=USUAL[e.cls]*pull;
        if (loose) width=Math.max(width,Math.min(3,h.shoulderR ?? 1.2));
        if (seen.wide!=null) width=Math.min(4.5,.45*width+.8*seen.wide);
        // Two metres of it anywhere: what stands nearer is cut by whoever keeps the road.
        const clear=Math.max(1.6,Math.max(clearStrip(low,high) ?? CLEAR[e.cls]*(.85+.3*pull),width+.4));
        any=true;
        for (let t=-STEP/2+.5;t<STEP/2;t++) for (let o=-.5;o<OUT;o+=.7) {
          const k=cell(x+nz*t+nx*(here.edge+o)*side,z-nx*t+nz*(here.edge+o)*side);
          if (k<0 || many[k]>250) continue;
          const v=seen.green[Math.max(0,Math.min(OUT-1,Math.round(o)))],poor=v===v?1-ramp(v,.34,.92):.75*Math.exp(-Math.max(0,o-width)/2.2);
          wide[k]+=width;thin[k]+=poor;free[k]+=clear;many[k]++;if (slow) slowly[k]=1;
        }
      });
    }
  }
  if (!any) return null;
  // A cell no ray went through takes its neighbours'.
  for (let k=cols+1;k<many.length-cols-1;k++) if (!many[k] && road.data[k]>0 && road.data[k]<OUT) {
    let a=0,b=0,f=0,c=0;
    for (const q of [k-1,k+1,k-cols,k+cols]) if (many[q] && many[q]<255) {a+=wide[q]/many[q];b+=thin[q]/many[q];f+=free[q]/many[q];c++;}
    if (c>1) {wide[k]=a/c*255;thin[k]=b/c*255;free[k]=f/c*255;slowly[k]=slowly[k-1] || slowly[k-cols];many[k]=255;}
  }
  return {at(x,z) {const k=cell(x,z);return k<0 || !many[k]?null:{wide:wide[k]/many[k],thin:thin[k]/many[k],clear:free[k]/many[k],slow:slowly[k]===1,d:road.data[k]};}};
}
