import {components,median} from './evidence.js';
import {boundsOf,boxInside,boxesOverlap,depthInside,makeFrame} from './geometry.js';
import {lightness} from './palette.js';
import {reliefMesh} from '../streetscape/relief.js';

export function readPlaza(tile,site,bowls) {
  const out=[];
  const add=(f,form,height,treads=0)=>{
    if (!boxInside(f,site,.4) || bowls.some(q=>depthInside(f.x,f.z,q)>-Math.hypot(f.hu,f.hv)-.5) || out.some(s=>boxesOverlap(f,s.frame,.5))) return;
    out.push({frame:f,outer:f.rect(-f.hu,-f.hv,f.hu,f.hv),holes:[],form,height,treads,fill:'concrete'});
  };
  for (const path of tile.vectors.paths ?? []) if (path.cls==='steps' && path.points.length>=2) {
    const [a,b]=[path.points[0],path.points.at(-1)],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
    if (l<1.5 || l>9) continue;
    const up=(tile.rawHeight?.(...b) ?? 0)>=(tile.rawHeight?.(...a) ?? 0)?1:-1;
    add(makeFrame((a[0]+b[0])/2,(a[1]+b[1])/2,dz*up/l,-dx*up/l,(+path.width || 2)/2,l/2),'stairs',Math.min(1.8,l*.37),Math.round(l/.4));
  }
  if (!tile.imagery) return out;
  // Look for a straight narrow shadow with a bright, parallel concrete top on one side.
  const box=boundsOf(site.outer),step=.7,nx=Math.ceil((box[2]-box[0])/step),nz=Math.ceil((box[3]-box[1])/step);
  if (nx*nz>22000) return out;
  const mask=new Uint8Array(nx*nz),c=[];
  for (let j=0;j<nz;j++) for (let i=0;i<nx;i++) {
    const x=box[0]+(i+.5)*step,z=box[1]+(j+.5)*step;
    if (tile.imagery.color(x,z,c) && lightness(c)<82 && (tile.imagery.ndvi(x,z) ?? 1)<.1) mask[j*nx+i]=1;
  }
  for (const s of components(mask,nx,nz,step,{origin:box,min:5})) {
    if (s.long<3 || s.long>17 || s.short>1.7 || s.fill<.65 || s.long<s.short*3.4 || depthInside(s.u,s.v,site)<2) continue;
    const axis=makeFrame(s.u,s.v,s.ux,s.uz),tone=(u,v)=>{
      const q=axis.at(u,v),c=tile.imagery.color(...q);return c && (tile.imagery.ndvi(...q) ?? 1)<.12?lightness(c):NaN;
    };
    for (const sign of [-1,1]) {
      const widths=[],heights=[];
      for (const t of [-.34,-.17,0,.17,.34]) {
        const u=t*s.long,ambient=tone(u,-sign*(s.short/2+1)),edge=tone(u,sign*(s.short/2+.45));
        if (!Number.isFinite(ambient+edge) || ambient<94 || edge<ambient+15) continue;
        let w=.45;
        while (w<4 && tone(u,sign*(s.short/2+w))>ambient+12) w+=.45;
        if (w>=4) continue;
        widths.push(w);heights.push(edge-tone(u,sign*(s.short/2+w*.75)));
      }
      if (widths.length<4 || Math.max(...widths)-Math.min(...widths)>1) continue;
      const width=median(widths),[x,z]=axis.at(0,sign*(s.short+width)/2),f=makeFrame(x,z,sign*s.ux,sign*s.uz,s.long/2,width/2);
      const rise=tile.rawHeight?tile.rawHeight(...f.at(f.hu*.8,0))-tile.rawHeight(...f.at(-f.hu*.8,0)):0;
      const form=width<1.45 && Math.abs(rise)>.25?'hubba':median(heights)>15?'bank':'manual';
      add(f,form,Math.min(1.35,Math.max(.24,s.short*.57)));
      break;
    }
  }
  return out;
}

export function plazaMesh(tile,o,available) {
  const f=o.frame,offset=(x,z)=>{
    const [u,v]=f.local(x,z),a=Math.max(0,Math.min(1,(v+f.hv)/(2*f.hv)));
    const side=Math.max(0,Math.min(1,(f.hu-Math.abs(u))/.15,(f.hv-Math.abs(v))/.15));
    const profile=o.form==='stairs'?Math.floor(a*o.treads)/o.treads:o.form==='bank'?1-a:o.form==='hubba'?.4+.6*(u+f.hu)/(2*f.hu):1;
    return .012+o.height*side*profile;
  };
  return reliefMesh(tile,o,o.fill,offset,.2,available);
}
