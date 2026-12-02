import {contains, insidePolygon} from './geography.js';
import {hasResidentialUse} from './building-facade.js';
import {residentialContext} from './residential-context.js';
import {rectangularRoof} from './roof-geometry.js';

// Aerial chroma can support a broad finish family. Exposure, glare, shadow and
// capture color are not material measurements, so neutral roofs keep their
// existing mapped or representative finish.
function family(rgb) {
  if (!rgb) return null;
  const [r,g,b]=rgb;
  const luma=(r+2*g+b)/4;
  if (luma<62 || luma>222) return null;
  if (r-g>=20 && g-b>=7 && r-b>=34) return 'warm';
  if (b-g>=10 && b-r>=28 && g-r>=7) return 'blue';
  return null;
}

function interior(x,z,building) {
  for (const [dx,dz] of [[0,0],[-.85,0],[.85,0],[0,.85],[0,-.85]]) {
    if (!insidePolygon(x+dx,z+dz,building)) return false;
  }
  return true;
}

export function inferRoofFinishes(vectors,bounds,sample) {
  const result=[];
  for (const [index,building] of vectors.buildings.entries()) {
    if (building.roofColor || building.part || building.area<35 || building.area>8000 ||
        building.outer.length>72 || building.holes.length>5) continue;
    const [west,north,east,south]=building.box;
    if (!contains(bounds,(west+east)*.5,(north+south)*.5)) continue;
    const votes={warm:0,blue:0};
    let total=0;
    for (let j=0;j<6;j++) for (let i=0;i<6;i++) {
      const x=west+(i+.5)*(east-west)/6,z=north+(j+.5)*(south-north)/6;
      if (!interior(x,z,building)) continue;
      total++;
      const type=family(sample(x,z));
      if (type) votes[type]++;
    }
    const finish=votes.warm>=votes.blue?'warm':'blue';
    if (total<10 || votes[finish]<10 || votes[finish]/total<.78) continue;
    result.push({index,finish,confidence:Math.round(votes[finish]/total*100)/100});
  }
  return result;
}

const stations=[.23,.32,.41,.50,.59,.68,.77];
const strips=[-.26,-.18,-.085,.085,.18,.26];
const light=([r,g,b])=>(r+2*g+b)/4;
const vegetation=([r,g,b])=>g-r>4 && g-b>4 || g-r>8 && g>b;

function ridgeSignal(frame,sample,offset) {
  if (!frame || Math.min(frame.span,frame.width)<6.8 || Math.max(frame.span,frame.width)>31) return null;
  const {a,b,c,d}=frame;
  const rows=[];
  for (const u of stations) {
    const at=v=>{
      const position=i=>(a[i]*(1-u)+b[i]*u)*(1-v)+(d[i]*(1-u)+c[i]*u)*v;
      return sample(position(0),position(1));
    };
    const colors=strips.map(delta=>at(.5+offset+delta));
    if (colors.some(rgb=>!rgb || light(rgb)<46 || light(rgb)>223 || vegetation(rgb))) continue;
    const gray=colors.map(light);
    const left=(gray[0]+gray[1]+gray[2])/3,right=(gray[3]+gray[4]+gray[5])/3;
    const spread=(Math.max(...gray.slice(0,3))-Math.min(...gray.slice(0,3))+
      Math.max(...gray.slice(3))-Math.min(...gray.slice(3)))/2;
    const [r,g,blue]=colors[2], [red,green,b2]=colors[3];
    const chroma=Math.abs((r-g)-(red-green))+Math.abs((blue-g)-(b2-green));
    const contrast=right-left,edge=gray[3]-gray[2];
    if (Math.abs(contrast)<15 || Math.sign(contrast)!==Math.sign(edge) ||
        Math.abs(edge)<Math.abs(contrast)*.53 || spread>Math.abs(contrast)*.62+3 || chroma>21) continue;
    // A darker plane that continues across the eave can be a tree or cast shadow.
    const inner=at(contrast>0?.18:.82),outer=at(contrast>0?-.15:1.15);
    const distinctEave=inner && outer && !vegetation(inner) && Math.abs(light(inner)-light(outer))>=12;
    rows.push({contrast,distinctEave});
  }
  const rising=rows.filter(row=>row.contrast>0),falling=rows.filter(row=>row.contrast<0);
  const aligned=rising.length>falling.length?rising:falling;
  if (aligned.length<5 || aligned.length!==rows.length || aligned.filter(row=>row.distinctEave).length<4) return null;
  const contrast=aligned.map(row=>Math.abs(row.contrast)).sort((a,b)=>a-b);
  const median=contrast[Math.floor(contrast.length/2)];
  if (median<19 || contrast.at(-1)-contrast[0]>Math.max(19,median*.75)) return null;
  return {score:median*aligned.length/stations.length, contrast:median, support:aligned.length};
}

// RGB supports the axis of a consistent tone break on some roofs. It does
// not measure pitch, eave height, or whether the ends are gabled or hipped.
export function inferRoofRidges(vectors,bounds,sample) {
  const residential=residentialContext(vectors,bounds),records=[];
  for (const [index,building] of vectors.buildings.entries()) {
    if (building.part || building.hasParts || building.towerReplacement || building.roofShape || building.roofOrientation ||
        building.minHeight>=.2 || building.height>9 || building.levels>2 || building.area<65 || building.area>480 ||
        building.outer.length!==4 || building.holes.length) continue;
    if (!hasResidentialUse(building) && !residential(building)) continue;
    const [w,n,e,s]=building.box;
    if (!contains(bounds,(w+e)*.5,(n+s)*.5)) continue;
    const choices=['along','across'].map(orientation=>{
      const frame=rectangularRoof({...building,roofOrientation:orientation});
      const signal=[0,-.035,.035].map(offset=>ridgeSignal(frame,sample,offset)).filter(Boolean)
        .sort((a,b)=>b.score-a.score)[0];
      return {orientation,...signal};
    }).sort((a,b)=>(b.score ?? 0)-(a.score ?? 0));
    const [best,alternate]=choices;
    if (best.score==null || best.score<(alternate.score ?? 0)*1.4) continue;
    const confidence=Math.round((.55+.29*best.support/stations.length+.10*Math.min(1,best.contrast/36))*100)/100;
    records.push({index,orientation:best.orientation,confidence,contrast:Math.round(best.contrast)});
  }
  return records.sort((a,b)=>b.confidence-a.confidence || b.contrast-a.contrast).slice(0,16);
}
