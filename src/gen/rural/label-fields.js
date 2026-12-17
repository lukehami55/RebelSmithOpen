// A crop sequence outline can be missing even when the 16 m crop survey
// covers the whole field. Join agreeing labels before clipping the rows,
// so neither survey cells nor tile edges become planting boundaries.
import {cdlCrop} from '../../data/crop-tags.js';
import {fromRing,polygonRegion,rectRegion,subtract,toPolygons,union} from '../ground/clip.js';
import {rowSpectrum} from './row-spectrum.js';
import {rowAxis,variety} from './row-block.js';
import {area,touches} from './layout.js';

const STEP=16;
const planted=code=>{
  const crop=cdlCrop(code);
  return crop && !/^(bare|pasture)$/.test(crop)?crop:null;
};

// Sample disjoint patches. A dark tree has shade and high contrast within
// the patch. Low crops tend to have many small gradients in one direction.
function patch(photo,x,z,checkGreen=true) {
  const rgb=[0,0,0];
  let green=0,n=0,xx=0,zz=0,rough=0;
  for (let j=-3;j<=3;j++) for (let i=-3;i<=3;i++) {
    const u=x+i*2.13+j*.17,v=z+j*2.03;
    const a=photo.color(u,v,rgb);
    if (!a) continue;
    const g=a[1];
    if (checkGreen && g>a[0]*1.13 && g>a[2]*1.1 && g>65 && (photo.ndvi?.(u,v) ?? 0)>.25) green++;
    const dx=(photo.color(u+.85,v,rgb)?.[1] ?? g)-g,dz=(photo.color(u,v+.85,rgb)?.[1] ?? g)-g;
    const w=Math.min(1,144/(dx*dx+dz*dz || 1));
    xx+=dx*dx*w;zz+=dz*dz*w;n++;
    if (w<.55) rough++;
  }
  const power=xx+zz;
  return {open:green>=40 && rough<=8,green:green>=35 && rough<=17,axis:n>40 && power>5*n?(xx-zz)/power:0};
}

export function labelFields(tile,claimed) {
  const {bounds,cdl,imagery,vectors:v}=tile,code=cdl?.code;
  // Photo alone can identify open tilled ground, never a particular crop.
  const photograph=imagery && !v.zones?.length && !v.golf?.length && !(v.buildings?.length>4) && !v.grounds?.length;
  if (!code && !photograph) return [];
  const [w,n,e,s]=bounds.map((q,i)=>(i<2?Math.floor(q/STEP)-3:Math.ceil(q/STEP)+3)*STEP);
  const cols=(e-w)/STEP,rows=(s-n)/STEP,cells=[],groups=new Map(),bearings=new Map();
  const keep=[...claimed,...(v.woods ?? []),...(v.water ?? []),...(v.wetland ?? []),...(v.golf ?? []),
    ...(v.parking ?? []),...(v.pitches ?? []),...(v.nearBuildings ?? [])].filter(p=>p.outer && touches(p.box,bounds,STEP));
  const cut=polygonRegion(keep);
  // Estimate one axis per crop over the same 256 m neighbourhood for
  // every owner. A few faint or transverse stripes must not turn a lone
  // label through 90 degrees. The windows straddle the tile boundaries,
  // within the 512 m photo blocks and 2048 m survey blocks already held.
  function bearing(x,z,crop) {
    if (!imagery) return {yaw:0};
    const left=Math.floor((x+128)/256)*256-128,top=Math.floor((z+128)/256)*256-128;
    const key=left+','+top+':'+crop;
    if (bearings.has(key)) return bearings.get(key);
    const woody=crop==='orchard' || crop==='vineyard',centres=[];
    // A window wholly covered by mapped parcels cannot contribute
    // fallback geometry. Avoid surveying the same rows twice.
    if (woody && cut.length && !subtract(rectRegion([left,top,left+256,top+256]),cut).length) {
      const empty={yaw:0};
      bearings.set(key,empty);
      return empty;
    }
    let vote=0;
    for (let b=top+16;b<top+256;b+=32) for (let a=left+16;a<left+256;a+=32) {
      if (crop!=='farmland' && planted(code(a,b))!==crop) continue;
      if (woody) {centres.push([a,b]);continue;}
      const p=patch(imagery,a,b,crop==='farmland');
      if (crop!=='farmland' || p.green) vote+=p.axis;
    }
    const survey=woody?rowSpectrum(imagery,centres,crop):null;
    const result={survey,yaw:survey?.yaw ?? (woody?rowAxis(imagery,centres,0):vote<-.8?Math.PI/2:0)};
    bearings.set(key,result);
    return result;
  }
  // One berry label (CDL caneberries or blueberries) can remove a
  // 16 m square and two headlands from otherwise continuous fruit rows.
  // Keep berry plots open unless the surrounding orchard and the local
  // photo agree on both the row direction and the spacing.
  function inOrchard(x,z) {
    let neighbours=0;
    for (let j=-1;j<=1;j++) for (let i=-1;i<=1;i++) {
      if ((i || j) && planted(code(x+i*STEP,z+j*STEP))==='orchard') neighbours++;
    }
    if (neighbours<7) return false;
    const block=bearing(x,z,'orchard').survey;
    if (!block) return false;
    const local=rowSpectrum(imagery,[[x,z]],'orchard');
    return local && Math.abs(Math.sin(local.yaw-block.yaw))<.1 && Math.abs(local.across/block.across-1)<.1;
  }
  for (let z=n+8;z<s;z+=STEP) for (let x=w+8;x<e;x+=STEP) {
    const label=code?.(x,z) ?? -1;
    const bridge=(label===55 || label===242) && imagery && inOrchard(x,z);
    const crop=bridge?'orchard':label<0 && photograph?'farmland':planted(label);
    if (!crop) {cells.push(null);continue;}
    const p=crop==='farmland'?patch(imagery,x,z):null;
    cells.push({crop,label:bridge?null:label,...p});
  }
  // A four-row bundle can straddle the boundary by more than one
  // cell after rotation and headland inset. Keep the full woody halo.
  for (let j=1;j<rows-1;j++) for (let i=1;i<cols-1;i++) {
    const cell=cells[j*cols+i];
    if (!cell) continue;
    const {crop}=cell,radius=crop==='farmland'?2:1;
    if (crop!=='orchard' && crop!=='vineyard' && (i<2 || j<2 || i>=cols-2 || j>=rows-2)) continue;
    let count=0,open=0,across=0,along=0;
    for (let b=-radius;b<=radius;b++) for (let a=-radius;a<=radius;a++) {
      const p=cells[(j+b)*cols+i+a];
      if (p?.crop!==crop) continue;
      if (Math.abs(a)<=1 && Math.abs(b)<=1) count++;
      if (radius===1) continue;
      if (p.open) open++;
      if (p.axis<-.22) across++;
      if (p.axis>.22) along++;
    }
    if (count<5) continue;
    if (crop==='farmland' && (!cell.green || open<10 || Math.max(across,along)<4 || Math.max(across,along)<2*Math.min(across,along))) continue;
    // Use neighbourhood agreement for cultivar as well as crop. Do not
    // let one mislabelled tree cut a new boundary across the orchard.
    let cultivar;
    if (crop==='orchard') {
      const votes=new Map();
      for (let b=-1;b<=1;b++) for (let a=-1;a<=1;a++) {
        const p=cells[(j+b)*cols+i+a];
        if (p?.crop!==crop || p.label===null) continue;
        const name=variety(p.label);
        votes.set(name,(votes.get(name) ?? 0)+1);
      }
      cultivar=[...votes].sort((a,b)=>b[1]-a[1])[0][0];
    }
    const x=w+i*STEP,z=n+j*STEP,{yaw,survey}=bearing(x,z,crop),key=[crop,yaw,cultivar,survey?.across,survey?.alley,survey?.cover].join(':');
    if (!groups.has(key)) groups.set(key,{crop,yaw,survey,variety:cultivar,runs:[]});
    const runs=groups.get(key).runs,last=runs.at(-1);
    if (last && last[1]===z && last[2]===x) last[2]+=STEP;
    else runs.push([x,z,x+STEP,z+STEP]);
  }
  if (!groups.size) return [];
  const plots=[];
  for (const {crop,yaw,survey,runs,variety} of groups.values()) {
    const joined=union(...runs.map(rectRegion));
    for (const poly of toPolygons(cut.length?subtract(joined,cut):joined)) {
      const shape=area(fromRing(poly.outer),poly.holes.map(fromRing));
      if (!touches(shape.box,bounds) || shape.box[2]-shape.box[0]<8 || shape.box[3]-shape.box[1]<8) continue;
      plots.push({...shape,id:`labels-${crop}-${shape.box.join(',')}`,kind:'farm',cls:crop,yaw,survey,variety});
    }
  }
  return plots;
}
