import {sitesOf} from '../../data/sites.js';
import {overlaps} from '../../data/geography.js';
import {venuesOf} from '../venues/find.js';
import {components} from '../recreation/evidence.js';
import {colourClass,lightness} from '../recreation/palette.js';
import {areaOf,boxCorners,insideShape,rectFrame,makeFrame} from '../recreation/geometry.js';
import {schemeSlot} from '../recreation/read-play-pieces.js';

const covered=(tile,f)=>[...(tile.vectors.nearBuildings ?? []),...(tile.vectors.parking ?? []),...(tile.vectors.pools ?? []),...(tile.vectors.pitches ?? [])].some(p=>{
  const b=[f.x-f.hu-f.hv,f.z-f.hu-f.hv,f.x+f.hu+f.hv,f.z+f.hu+f.hv];
  return overlaps(b,p.box) && ([...boxCorners(f),[f.x,f.z]].some(q=>insideShape(...q,p)) || p.outer.some(q=>Math.abs(f.local(...q)[0])<f.hu && Math.abs(f.local(...q)[1])<f.hv));
});
const owns=(b,x,z)=>x>=b[0] && z>=b[1] && x<b[2] && z<b[3];

// Survey in fixed world cells with a margin wider than a supported roof; each component has one owner.
export function readShade(tile) {
  const sites=[...(tile.vectors.playgrounds ?? []),...(tile.vectors.grounds ?? []).filter(s=>/park|school|recreation|playground/.test(s.kind))];
  if (!sites.length || !tile.imagery) return [];
  const out=[],cell=64,margin=13,step=1.5,n=(cell+2*margin)/step;
  for (let z0=Math.floor((tile.bounds[1]-13)/cell)*cell;z0<tile.bounds[3]+13;z0+=cell) for (let x0=Math.floor((tile.bounds[0]-13)/cell)*cell;x0<tile.bounds[2]+13;x0+=cell) {
    const b=[x0,z0,x0+cell,z0+cell],areas=sites.filter(p=>overlaps(p.box,b,margin));
    if (!areas.length) continue;
    const hueAt=(x,z)=>{
      const c=tile.imagery.color(x,z);
      if (!c || Math.max(...c)-Math.min(...c)<49 || lightness(c)<55 || (tile.imagery.ndvi(x,z) ?? 1)>.1) return '';
      const hue=colourClass(c);
      return /^(blue|teal|red|orange|purple|yellow)$/.test(hue)?hue:'';
    };
    let seed=false;
    for (let z=z0+2;z<z0+cell && !seed;z+=4) for (let x=x0+2;x<x0+cell;x+=4) if (hueAt(x,z) && areas.some(s=>insideShape(x,z,s))) {seed=true;break;}
    if (!seed) continue;
    const mask=new Uint8Array(n*n),hues=[];
    for (let j=0;j<n;j++) for (let i=0;i<n;i++) {
      const x=x0-margin+(i+.5)*step,z=z0-margin+(j+.5)*step,h=hueAt(x,z);
      if (h) {mask[j*n+i]=1;hues[j*n+i]=h;}
    }
    for (const b0 of components(mask,n,n,step,{min:7,origin:[x0-margin,z0-margin]})) {
      const {u:x,v:z,long,short,fill}=b0;
      if (!owns(b,x,z) || !areas.some(s=>insideShape(x,z,s)) || long>22 || short<3.2 || short/long<.32 || fill<.45 || b0.area<16) continue;
      const f=makeFrame(x,z,b0.ux,b0.uz,long/2,short/2);
      if (covered(tile,f)) continue;
      const votes={};for (const i of b0.cells) votes[hues[i]]=(votes[hues[i]] ?? 0)+1;
      const [h,nHue]=Object.entries(votes).sort((a,b)=>b[1]-a[1])[0];
      if (nHue<b0.cells.length*.82) continue;
      // Roof height leaves a contiguous shadow beside one edge. Coloured safety mats do not.
      let shadow=0;
      for (const [a,c] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        let votes=0;
        for (const t of [-.7,-.35,0,.35,.7]) {
          const p=f.at(a*(f.hu+1.25)+c*t*f.hu,c*(f.hv+1.25)+a*t*f.hv),q=f.at(a*(f.hu+4)+c*t*f.hu,c*(f.hv+4)+a*t*f.hv);
          const dark=tile.imagery.color(...p),far=tile.imagery.color(...q);
          if (dark && far && lightness(dark)<95 && lightness(far)-lightness(dark)>23) votes++;
        }
        shadow=Math.max(shadow,votes);
      }
      if (shadow<3) continue;
      const form=fill<.61?'triangle':fill<.76?'sail':long/short>1.5?'gable':'hip';
      out.push({x,z,ux:f.ux,uz:f.uz,width:long,depth:short,height:Math.max(2.7,Math.min(5,short*.46)),form,variant:schemeSlot(h,3,2),confidence:shadow/5});
    }
  }
  return out;
}

export function readStands(tile) {
  const out=[],fields=(tile.vectors.pitches ?? []).filter(p=>areaOf(p)>900 && /american_football|soccer|football|baseball|softball|athletics/.test(p.sport ?? ''));
  const add=(f,field,confidence)=>{
    const g=field && rectFrame(field.outer),sign=g && (g.x-f.x)*-f.uz+(g.z-f.z)*f.ux<0?-1:1;
    if (out.some(o=>Math.hypot(f.x-o.x,f.z-o.z)<(o.depth+f.hv*2)*.5)) return;
    out.push({x:f.x,z:f.z,ux:f.ux*sign,uz:f.uz*sign,width:f.hu*2,depth:f.hv*2,rows:[3,5,10,15].reduce((a,b)=>Math.abs(b*.76-f.hv*2)<Math.abs(a*.76-f.hv*2)?b:a),variant:11,confidence});
  };
  for (const p of sitesOf(tile,'leisure')) if (p.outer && /grandstand|bleachers/.test([p.cls,p.raw?.building,p.raw?.leisure].join(' '))) {
    const f=rectFrame(p.outer);
    if (f.hu>2.5 && f.hv>1 && !covered(tile,f)) add(f,fields.slice().sort((a,b)=>Math.hypot(rectFrame(a.outer).x-f.x,rectFrame(a.outer).z-f.z)-Math.hypot(rectFrame(b.outer).x-f.x,rectFrame(b.outer).z-f.z))[0],1);
  }
  if (!tile.imagery) return out;
  const watched=venuesOf(tile);
  for (const field of fields) {
    if (watched.some(v=>v.id===field.id)) continue;
    if (!overlaps(field.box,tile.bounds,45) || /baseball|softball/.test(field.sport)) continue;
    const f=rectFrame(field.outer);
    for (const side of [-1,1]) {
      // Slats produce parallel bright/dark bands with the SAME phase at separated stations.
      const tone=(u,v)=>{const q=f.at(u,side*v),c=tile.imagery.color(...q);return c && (tile.imagery.ndvi(...q) ?? 1)<.12?lightness(c):NaN;};
      const peaks=[];
      for (let v=f.hv+3;v<f.hv+44;v+=.35) {
        const differences=[-8,-4,0,4,8].map(u=>tone(u,v)-(tone(u,v-.6)+tone(u,v+.6))*.5);
        if (differences.filter(d=>d>9).length>=4 && (!peaks.length || v-peaks.at(-1)>.7)) peaks.push(v);
      }
      let group=[];
      for (const v of [...peaks,Infinity]) {
        if (group.length && v-group.at(-1)>2.1) {
          if (group.length>=4) {
            const lo=group[0],hi=group.at(-1),v0=(lo+hi)/2,ends=[];
            for (const s of [-1,1]) {let u=8;while (u<f.hu && group.filter(v=>tone(u*s,v)-(tone(u*s,v-.6)+tone(u*s,v+.6))*.5>6).length>=group.length*.55) u+=2;ends.push(u);}
            const [x,z]=f.at((ends[1]-ends[0])/2,side*v0),g=makeFrame(x,z,f.ux,f.uz,(ends[0]+ends[1])/2,(hi-lo+1)/2);
            if (!covered(tile,g)) add(g,field,.8);
          }
          group=[];
        }
        group.push(v);
      }
    }
  }
  return out;
}
