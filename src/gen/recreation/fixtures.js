import {colourClass,lightness} from './palette.js';
import {schemeSlot} from './read-play-pieces.js';
import {components,patch} from './evidence.js';
import {makeFrame} from './geometry.js';

export function fixtureParts(kind,{x=0,z=0,yaw=0,width,depth,height,variant=11}) {
  const dug=kind==='dugout',w=dug?7.5:5.6,d=dug?2.75:.22,h=dug?2.68:5.05;
  const common={x,z,yaw,sx:width/w,sz:depth/d,sy:height/h,variant};
  return [{...common,kind:'sport.'+kind,box:[width/2,depth/2],h:height,loose:true,open:!dug},
    ...(dug?[{...common,kind:'sport.dugoutNet',variant:0,follows:true}]:[])];
}

// A small roof can miss the nominal dugout centre entirely. Search along
// the foul line for a compact, coloured rectangle parallel to the fence.
// The caller fits the fence opening and the shelter to this same reading.
export function teamRoof(tile,p) {
  if (!tile?.imagery) return null;
  const f=makeFrame(p.x,p.z,Math.cos(p.yaw),-Math.sin(p.yaw)),q=patch(tile,f,12,6,.5);
  if (q) {
    const mask=new Uint8Array(q.n);
    for (let i=0;i<q.n;i++) {
      if (q.lum[i]<65 || q.ndvi[i]>.1) continue;
      const r=q.rgb[3*i],g=q.rgb[3*i+1],b=q.rgb[3*i+2];
      if (b>r+5 && b>g-3 || r>g+35 && r>b+38 || g>r+17 && g>b+12) mask[i]=1;
    }
    for (const b of components(mask,q.cols,q.rows,.5,{origin:[-12,-6],min:30})) {
      if (b.long<4.5 || b.long>12 || b.short<1.6 || b.short>4.7 || b.long<b.short*1.65 ||
          b.fill<.56 || Math.abs(b.uz)>.24 || Math.abs(b.v)>3.6 || Math.abs(b.u)>7) continue;
      const [x,z]=f.at(b.u,b.v),color=tile.imagery.color(x,z);
      if (!color) continue;
      return {x,z,yaw:p.yaw,width:b.long,depth:b.short,height:2.68,variant:schemeSlot(colourClass(color),3,p.variant)};
    }
  }
  return readDugout(tile,p);
}

function readDugout(tile,p) {
  if (!tile.imagery) return null;
  const f=makeFrame(p.x,p.z,Math.cos(p.yaw),-Math.sin(p.yaw)),at=(u,v)=>tile.imagery.color(...f.at(u,v));
  const c=at(0,0);
  if (!c || lightness(c)<70 || (tile.imagery.ndvi(p.x,p.z) ?? 1)>.08) return null;
  const same=(u,v)=>{const q=at(u,v);return q && Math.hypot(...q.map((x,i)=>x-c[i]))<28 && tile.imagery.ndvi(...f.at(u,v))<.1;};
  const limits=[[1,0],[-1,0],[0,1],[0,-1]].map(([a,b])=>{
    let r=.35;while (r<8 && same(a*r,b*r)) r+=.35;
    return r;
  });
  const [r,l,b,t]=limits,w=r+l,d=b+t;
  if (w<4 || w>14 || d<1.7 || d>4.3 || w/d<1.6) return null;
  const u=(r-l)/2,v=(b-t)/2;
  if (![-1,1].every(a=>[-1,1].every(s=>same(u+a*w*.38,v+s*d*.33)))) return null;
  if (![-1,1].some(s=>[-.33,0,.33].every(a=>{
    const near=at(u+a*w,v+s*(d/2+.6)),far=at(u+a*w,v+s*(d/2+2.8));
    return near && far && lightness(far)-lightness(near)>22;
  }))) return null;
  const [x,z]=f.at(u,v);
  return {x,z,yaw:p.yaw,width:w,depth:d,height:2.68,variant:schemeSlot(colourClass(c),3,p.variant)};
}

/** Aluminium stands show as a bright, lifeless slab beside the wing fence. */
function standSeen(tile,p) {
  if (!tile.imagery) return false;
  const f=makeFrame(p.x,p.z,Math.cos(p.yaw),-Math.sin(p.yaw)),c=[0,0,0];
  let n=0,hit=0;
  for (let u=-2;u<=2;u+=.5) for (let v=-1.1;v<=1.1;v+=.55) {
    const [x,z]=f.at(u,v);
    if (!tile.imagery.color(x,z,c)) continue;
    n++;
    if (lightness(c)>128 && (tile.imagery.ndvi(x,z) ?? 1)<.1) hit++;
  }
  return n>20 && hit>n*.55;
}

// Dugouts and stands only where the picture shows them, or on a complex field (an outfield fence, lights, a full-size infield);
// a park diamond's dugout spot gets an open players' bench instead. A surveyed scoreboard moves the planned one to where it is.
export function fitDiamondFixtures(recipe,tile) {
  const out=[];
  for (let i=0;i<recipe.pieces.length;i++) {
    const p=recipe.pieces[i];
    if (p.kind==='sport.dugout') {
      const o=p.roof===undefined?readDugout(tile,p):p.roof;
      if (o) {out.push(...fixtureParts('dugout',o));if (recipe.pieces[i+1]?.kind==='sport.dugoutNet') i++;continue;}
      if (!recipe.big) {
        if (recipe.pieces[i+1]?.kind==='sport.dugoutNet') i++;
        const f=makeFrame(p.x,p.z,Math.cos(p.yaw),-Math.sin(p.yaw)),[x,z]=f.at(0,-.4);
        out.push({kind:'sport.teamBench',x,z,yaw:p.yaw,box:[2.3,.4],h:.9,loose:true});
        continue;
      }
    } else if (p.kind==='sport.bleacher' && p.unseen && !standSeen(tile,p)) continue;
    else if (p.kind==='sport.scoreboard') {
      const q=tile.vectors.landmarks?.find(s=>s.kind==='scoreboard' && s.point && Math.hypot(s.point[0]-p.x,s.point[1]-p.z)<28);
      if (q) {out.push(...fixtureParts('scoreboard',{x:q.point[0],z:q.point[1],yaw:p.yaw,width:q.width || 5.6,depth:.22,height:q.height || 5.05,variant:p.variant}));continue;}
    }
    out.push(p);
  }
  recipe.pieces=out;
  return recipe;
}
