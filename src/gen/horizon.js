// Distant country, rebuilt from the same evidence as the near field with fewer
// pieces: terrain under cover-class materials, streets as ribbons, buildings as
// blocks with palette finishes, and canopy points for far trees.
// Near ring patches are 1024 m; the far ring is 4096 m of terrain and massing.
import {ruralEvidence} from '../data/crop-data.js';
import {readSites} from '../data/sites.js';
import {readFields} from './rural/read-field.js';
import {massesOf} from './buildings/parts-horizon.js';
import {extent,geoBounds,overlaps,toGeo,toWorld,wrapLongitude} from '../data/geography.js';
import {terrariumHeights} from '../data/terrarium.js';
import {basemap,pseudoInfrared} from '../data/imagery.js';
import {loadVectors} from '../data/vectors.js';
import {regionAt} from '../core/region.js';
import {hashPoint} from '../core/rng.js';
import {readCover,weightMaps,CLASS} from './ground/cover.js';
import {createGrid,fillPolygon} from './ground/raster.js';
import {corridor,fromRing,polygonRegion} from './ground/clip.js';
import {samples} from '../core/line.js';
import {farTrees} from './vegetation/index.js';
import {kindOf} from './water/kinds.js';
import {toneOfBody} from './water/tone.js';

export const PATCH=[1024,4096];
const ZOOM=[16,14],STEP=[4,16],CELLS=[72,64],COVER=[256,256];
const HALF={motorway:8,trunk:7,primary:7,secondary:6.5,tertiary:5.4,residential:4.5,unclassified:4.2,service:3};

export async function loadHorizon({level,px,pz,origin},source,signal) {
  const size=PATCH[level],bounds=[px*size,pz*size,(px+1)*size,(pz+1)*size],context={signal,count(){}};
  const n=level===0?65:65,coords=new Float64Array(n*n*2),geo=geoBounds(bounds,origin);
  for (let r=0;r<n;r++) for (let c=0;c<n;c++) {
    const [lat,lon]=toGeo(bounds[0]+size*c/(n-1),bounds[1]+size*r/(n-1),origin);
    coords[(r*n+c)*2]=wrapLongitude(lon);coords[(r*n+c)*2+1]=lat;
  }
  const imageSize=Math.round(size/STEP[level])*2;
  const [heights,image,vectors]=await Promise.all([
    terrariumHeights(coords,level===0?14:12,signal),
    basemap(bounds,origin,imageSize,ZOOM[level],signal).catch(()=>{signal.throwIfAborted();return null;}),
    level===0?loadVectors(source.map,bounds,bounds,origin,geo,context).catch(()=>{signal.throwIfAborted();return null;}):far(source,geo,bounds,origin,context),
  ]);
  const [lat,lon]=toGeo((bounds[0]+bounds[2])/2,(bounds[1]+bounds[3])/2,origin);
  const region=regionAt(lat,lon),survey={origin,bounds,vectors,region,horizon:true};
  if(vectors){
    [survey.cdl,survey.cropBoundaries]=await ruralEvidence(survey,signal);
    const {out,lanes}=readFields(survey);
    survey.ruralCrops=out.reverse().concat(lanes.map(shape=>({shape,crop:shape.bare?'bare':'vegetable'})));
  }
  return build(level,bounds,heights,n,image,imageSize,vectors,region,survey.ruralCrops);
}

// The far ring needs only water and tall buildings.
async function far(source,geo,bounds,origin,context) {
  const [base]=await Promise.allSettled([source.map.theme('base',geo,context)]);
  const empty={water:[],woods:[],farmland:[],wetland:[],sand:[],zones:[],roads:[],parking:[],nearBuildings:[],buildings:[]};
  if (base.status!=='fulfilled') return empty;
  empty.sites=readSites(base.value.tiles,bounds,origin).filter(p=>['farm','vineyard','orchard'].includes(p.kind));
  for (const tile of base.value.tiles) for (const [list,target] of [[tile.water,'water'],[tile.land,'woods']]) for (const f of list ?? []) {
    if (f.type!==3 || target==='woods' && !/^(wood|forest)$/.test(f.tags.class)) continue;
    for (const p of f.geom) {
      const outer=p.outer.map(([a,b])=>toWorld(a,b,origin)),box=extent(outer);
      if (overlaps(box,bounds)) empty[target].push({outer,holes:p.holes.map(h=>h.map(([a,b])=>toWorld(a,b,origin))),box,kind:target});
    }
  }
  return empty;
}

const sampler=(image,size,bounds)=>{
  if (!image) return null;
  const cir=pseudoInfrared(image),[w,n,e,s]=bounds;
  const at=(data,x,z,out)=>{
    const i=Math.max(0,Math.min(size-1,Math.floor((x-w)/(e-w)*size))),j=Math.max(0,Math.min(size-1,Math.floor((z-n)/(s-n)*size))),o=(j*size+i)*4;
    for (let k=0;k<3;k++) out[k]=data[o+k];
    return out;
  };
  const t=[0,0,0];
  return {color:(x,z,out=[0,0,0])=>at(image,x,z,out),ndvi:(x,z)=>{const c=at(cir,x,z,t);return (c[0]-c[1])/(c[0]+c[1]+1);},nir:()=>null};
};

function build(level,bounds,heights,n,image,imageSize,vectors,region,ruralCrops) {
  const size=PATCH[level],[w,nz]=bounds;
  const heightAt=(x,z)=>{
    const u=Math.min(n-1.001,Math.max(0,(x-w)/size*(n-1))),v=Math.min(n-1.001,Math.max(0,(z-nz)/size*(n-1))),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,o=j*n+i;
    return (heights[o]*(1-a)+heights[o+1]*a)*(1-b)+(heights[o+n]*(1-a)+heights[o+n+1]*a)*b;
  };
  const v=vectors ?? {water:[],woods:[],farmland:[],wetland:[],sand:[],zones:[],roads:[],parking:[],nearBuildings:[],buildings:[]};
  const taken=createGrid(bounds,STEP[level],Uint8Array),road=createGrid(bounds,STEP[level],Uint8Array);
  for (const p of v.water) fillPolygon(taken,[p.outer,...p.holes],1);
  const at=grid=>(x,z)=>{const i=Math.floor((x-w)/grid.step),j=Math.floor((z-nz)/grid.step);return i<0 || j<0 || i>=grid.cols || j>=grid.rows?0:grid.data[j*grid.cols+i];};
  for (const r of v.roads) if (HALF[r.cls]) fillPolygon(road,corridor(r.points,HALF[r.cls]).map(fromRing),1);
  const tile={imagery:sampler(image,imageSize,bounds),vectors:v,region,ruralCrops};
  const cover=readCover(tile,bounds,STEP[level],{taken:at(taken),isRoad:at(road)});
  const maps=weightMaps(cover,bounds,COVER[level]);
  const crowns=level===0?canopyPoints(tile,bounds,at(taken),at(road),heightAt):null;
  // Forest reads as massing in the far ring.
  const relief=level===1?(x,z)=>{const i=Math.floor((x-w)/STEP[1]),j=Math.floor((z-nz)/STEP[1]),q=cover.grid.data[j*cover.grid.cols+i];return q===CLASS.forest?9:0;}:()=>0;
  return {level,bounds,cover:packCover(maps),terrain:terrain(level,bounds,heightAt,relief),ribbons:ribbons(v,bounds,heightAt),
    water:water(v.water,bounds,heightAt,tile.imagery),blocks:blocks(v.buildings,heightAt),trees:crowns?farTrees(crowns,region):[]};
}

export function packCover({a,b,condition,size},age=null,open=null,shore=null) {
  const out=new Uint8Array(size*size*4*3);
  out.set(a,0);out.set(b,size*size*4);
  for (let i=0;i<size*size;i++) {const o=size*size*8+i*4;out[o]=condition[i];out[o+1]=age?age[i]:120;out[o+2]=open?open[i]:255;out[o+3]=shore?shore[i]:255;}
  return {data:out,size};
}

function terrain(level,bounds,heightAt,relief) {
  const cells=CELLS[level],side=cells+1,size=PATCH[level],[w,n]=bounds,position=[],index=[];
  for (let r=0;r<side;r++) for (let c=0;c<side;c++) {
    const x=w+size*c/cells,z=n+size*r/cells,edge=r===0 || c===0 || r===cells || c===cells;
    position.push(x,heightAt(x,z)+(edge?0:relief(x,z)),z);
  }
  for (let r=0;r<cells;r++) for (let c=0;c<cells;c++) {const a=r*side+c,b=a+1,d=a+side,e=d+1;if ((r+c)%2) index.push(a,d,b,b,d,e);else index.push(a,d,e,a,e,b);}
  const rim=[];
  for (let c=0;c<side;c++) rim.push(c);
  for (let r=1;r<side;r++) rim.push(r*side+side-1);
  for (let c=side-2;c>=0;c--) rim.push((side-1)*side+c);
  for (let r=side-2;r>0;r--) rim.push(r*side);
  const base=side*side;
  rim.forEach(v=>position.push(position[v*3],position[v*3+1]-(level?90:25),position[v*3+2]));
  rim.forEach((v,i)=>{const j=(i+1)%rim.length;index.push(v,rim[j],base+i,rim[j],base+j,base+i);});
  return {position:new Float32Array(position),index:new Uint32Array(index)};
}

// Streets and lots as flat strips; the near field replaces them with full kits.
function ribbons(v,[w,n,e,s],heightAt) {
  const position=[],shade=[],index=[];
  const inside=(x,z)=>x>=w && x<e && z>=n && z<s;
  for (const r of v.roads) {
    const half=HALF[r.cls];
    if (!half || r.service==='driveway') continue;
    const list=samples(r.points,14),tone=r.cls==='service'?.1:.085;
    for (let i=1;i<list.length;i++) {
      const a=list[i-1],b=list[i];
      if (!inside((a.x+b.x)/2,(a.z+b.z)/2)) continue;
      const o=position.length/3;
      for (const p of [a,b]) for (const q of [-half,half]) {const x=p.x-p.dz*q,z=p.z+p.dx*q;position.push(x,heightAt(x,z)+.5,z);shade.push(tone);}
      index.push(o,o+1,o+2,o+1,o+3,o+2);
    }
  }
  for (const p of v.parking) {
    if (p.holes.length || p.outer.length>40) continue;
    const region=polygonRegion([p]);
    for (const ring of region) fan(ring.map(q=>[q.X/1000,q.Y/1000]),.1);
  }
  function fan(ring,tone) {
    let cx=0,cz=0;
    for (const [x,z] of ring) {cx+=x;cz+=z;}
    cx/=ring.length;cz/=ring.length;
    if (!inside(cx,cz)) return;
    const o=position.length/3;
    position.push(cx,heightAt(cx,cz)+.45,cz);shade.push(tone);
    for (const [x,z] of ring) {position.push(x,heightAt(x,z)+.45,z);shade.push(tone);}
    for (let i=0;i<ring.length;i++) index.push(o,o+1+(i+1)%ring.length,o+1+i);
  }
  return {position:new Float32Array(position),shade:new Float32Array(shade),index:new Uint32Array(index)};
}

function water(list,[w,n,e,s],heightAt,imagery) {
  const position=[],index=[],tone=[];
  for (const p of list) {
    const grid=createGrid([w,n,e,s],16,Uint8Array);
    fillPolygon(grid,[p.outer,...p.holes],1);
    const values=[];
    for (let i=0;i<grid.data.length;i++) if (grid.data[i]) values.push(heightAt(w+(i%grid.cols+.5)*16,n+(Math.floor(i/grid.cols)+.5)*16));
    if (!values.length) continue;
    const spots=[],stride=Math.max(1,Math.floor(values.length/120));
    for (let i=0,k=0;i<grid.data.length;i++) if (grid.data[i] && k++%stride===0) spots.push([w+(i%grid.cols+.5)*16,n+(Math.floor(i/grid.cols)+.5)*16]);
    const [hue,pale]=toneOfBody(imagery,spots,kindOf(p));
    values.sort((a,b)=>a-b);
    // The elevation source carries sea floors: uneven water that mostly reads below zero is the sea.
    const at=f=>values[Math.floor(values.length*f)],level=at(.75)-at(.1)<3,sea=!level && at(.4)<-1;
    const flat=sea?.35:at(.3)+.35,steady=level || sea;
    // Still water lies flat, so cells merge into the largest rectangles that fit.
    const {data,cols}=grid,rows=data.length/cols;
    for (let i=0;i<data.length;i++) if (data[i]) {
      const c=i%cols,r=Math.floor(i/cols);
      let across=1,down=1;
      if (steady) {
        while (c+across<cols && data[i+across]) across++;
        grow:while (r+down<rows) {
          for (let k=0;k<across;k++) if (!data[i+down*cols+k]) break grow;
          down++;
        }
        for (let q=0;q<down;q++) data.fill(0,i+q*cols,i+q*cols+across);
      }
      const x=w+c*16,z=n+r*16,o=position.length/3;
      for (const [a,b] of [[0,0],[across*16,0],[0,down*16],[across*16,down*16]]) position.push(x+a,steady?flat:heightAt(x+a,z+b)+.4,z+b);
      for (let q=0;q<4;q++) tone.push(Math.round(hue*127.5),Math.round(pale*255),0,255);
      index.push(o,o+2,o+1,o+1,o+2,o+3);
    }
  }
  return {position:new Float32Array(position),index:new Uint32Array(index),tone:new Uint8Array(tone)};
}

const WALLS=[[.42,.39,.34],[.5,.48,.44],[.3,.2,.15],[.36,.35,.34],[.28,.3,.32],[.46,.4,.31]],ROOFS=[[.075,.07,.066],[.11,.1,.095],[.13,.1,.08],[.06,.062,.066]],FLAT=[[.42,.41,.39],[.2,.2,.2],[.3,.29,.27]];
// One part per 256 m tile, flat shaded, so whole tiles can be skipped.
function blocks(buildings,heightAt) {
  const parts=new Map();
  for (const b of buildings.flatMap(massesOf)) {
    if (b.area<45 || b.minHeight>2) continue;
    let best=0,ax=1,az=0;
    b.outer.forEach(([x,z],i)=>{const [p,q]=b.outer[(i+1)%b.outer.length],l=Math.hypot(p-x,q-z);if (l>best) {best=l;ax=(p-x)/l;az=(q-z)/l;}});
    let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity;
    for (const [x,z] of b.outer) {const u=x*ax+z*az,q=-x*az+z*ax;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,q);v1=Math.max(v1,q);}
    const f=Math.sqrt(Math.max(.55,Math.min(1,b.area/((u1-u0)*(v1-v0))))),cu=(u0+u1)/2,cv=(v0+v1)/2;
    let hu=(u1-u0)/2*f,hv=(v1-v0)/2*f;
    const cx=cu*ax-cv*az,cz=cu*az+cv*ax,tx=Math.floor((b.box[0]+b.box[2])/512),tz=Math.floor((b.box[1]+b.box[3])/512),key=`${tx},${tz}`;
    if (!parts.has(key)) parts.set(key,{tx,tz,position:[],normal:[],color:[]});
    const {position,normal,color}=parts.get(key),y=heightAt(cx,cz),seed=hashPoint(...(b.at ?? [cx,cz]),3),house=b.area<420 && (b.height || 5)<10 && !b.foot;
    const h=Math.max(house?2.8:4,Math.min(320,(b.height || 5.4)-(house?1.6:0))),wall=WALLS[seed%WALLS.length],roof=house?ROOFS[(seed>>>4)%ROOFS.length]:FLAT[(seed>>>4)%FLAT.length];
    const at=(s,t,up)=>[cx+s*hu*ax-t*hv*az,y+up,cz+s*hu*az+t*hv*ax];
    const face=(list,c)=>{
      const [p,q,r]=list,ux=q[0]-p[0],uy=q[1]-p[1],uz=q[2]-p[2],vx=r[0]-p[0],vy=r[1]-p[1],vz=r[2]-p[2];
      let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
      const k=127/(Math.hypot(nx,ny,nz) || 1);
      nx=Math.round(nx*k);ny=Math.round(ny*k);nz=Math.round(nz*k);
      for (let i=2;i<list.length;i++) for (const v of [list[0],list[i-1],list[i]]) {position.push(v[0],v[1],v[2]);normal.push(nx,ny,nz,0);color.push(c[0]*255,c[1]*255,c[2]*255,255);}
    };
    const ring=[[-1,-1],[1,-1],[1,1],[-1,1]];
    ring.forEach(([s,t],i)=>{const [p,q]=ring[(i+1)%4];face([at(s,t,b.foot || -2),at(s,t,h),at(p,q,h),at(p,q,b.foot || -2)],wall);});
    if (house) {
      const ridge=h+Math.min(hu,hv)*.62,long=hu>=hv;
      if (long) {face([at(-1,-1,h),at(-1,0,ridge),at(1,0,ridge),at(1,-1,h)],roof);face([at(1,1,h),at(1,0,ridge),at(-1,0,ridge),at(-1,1,h)],roof);
        face([at(-1,1,h),at(-1,0,ridge),at(-1,-1,h)],wall);face([at(1,-1,h),at(1,0,ridge),at(1,1,h)],wall);}
      else {face([at(1,-1,h),at(0,-1,ridge),at(0,1,ridge),at(1,1,h)],roof);face([at(-1,1,h),at(0,1,ridge),at(0,-1,ridge),at(-1,-1,h)],roof);
        face([at(-1,-1,h),at(0,-1,ridge),at(1,-1,h)],wall);face([at(1,1,h),at(0,1,ridge),at(-1,1,h)],wall);}
    } else face([at(-1,1,h),at(1,1,h),at(1,-1,h),at(-1,-1,h)],roof);
  }
  return [...parts.values()].map(p=>({tx:p.tx,tz:p.tz,position:new Float32Array(p.position),normal:new Int8Array(p.normal),color:Uint8Array.from(p.color,Math.round)}));
}

// Tree positions where the picture shows crowns.
function canopyPoints(tile,[w,n,e,s],taken,road,heightAt) {
  const out=[],im=tile.imagery;
  if (!im) return out;
  const c=[0,0,0],spacing=8.5,lum=[];
  for (let z=n+6;z<s;z+=24) for (let x=w+6;x<e;x+=24) {im.color(x,z,c);lum.push(c[0]*.3+c[1]*.59+c[2]*.11);}
  lum.sort((a,b)=>a-b);
  const bright=lum[Math.floor(lum.length*.6)] || 120;
  for (let z=n;z<s;z+=spacing) for (let x=w;x<e;x+=spacing) {
    const h=hashPoint(x,z,11),px=x+(h%100)/100*spacing,pz=z+((h>>>8)%100)/100*spacing;
    if (taken(px,pz) || road(px,pz)) continue;
    const v=im.ndvi(px,pz);
    im.color(px,pz,c);
    const l=c[0]*.3+c[1]*.59+c[2]*.11;
    if (v<.1 || l>bright*.86) continue;
    out.push({x:px,y:heightAt(px,pz),z:pz,radius:2.6+((h>>>5)%100)/100*2.4,wooded:v>.2,conifer:l<bright*.5 && (h>>>3)%3===0?.9:.2});
  }
  return out;
}
