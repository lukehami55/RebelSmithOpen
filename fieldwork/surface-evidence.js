import {contains,extent,insidePolygon,overlaps} from './geography.js';
import {traceGroundPolygons} from './ground-contour.js';
import {fitBallfield} from './ballfield-plan.js';

export const RECREATION_CELL_SIZE=2.5;
export const BALLFIELD_SOIL='#a67b58';
export const BALLFIELD_PALE_SOIL='#bea787';
const STEP=RECREATION_CELL_SIZE;
const PROBES=[[-.58,-.58],[.58,-.58],[-.58,.58],[.58,.58],[0,0]];
const adjacent=(i,j)=>[[i-1,j],[i+1,j],[i,j-1],[i,j+1]];
export const isBallfield=shape=>/^\s*(baseball|softball)\s*$/i.test(shape.sport ?? '');

function materialAt(rgb) {
  if (!rgb) return null;
  const [r,g,b]=rgb, luma=(r+2*g+b)*.25;
  if (luma<52 || luma>232) return null;
  if (g-r>=3 && g-b>=10) return 'vegetation';
  if (b-r>20 && b>g+4 || g-r>21 && b-r>15) return 'painted-blue';
  if (r-g>=20 && g-b>=4 && r-b>=31) return 'warm-surface';
  if (r>115 && g>105 && r-g>=3 && r-g<24 && g-b>=12 && g-b<=40) return 'pale-mineral';
  return null;
}

function ballfieldMaterialAt(rgb) {
  if (!rgb) return null;
  const [r,g,b]=rgb, luma=(r+2*g+b)*.25;
  if (luma<60 || luma>232) return null;
  const red=r-g, yellow=g-b;
  if (red>=19 && yellow>=5 && r-b>=29 || luma>=181 && red>=1 && red<=22 && yellow>=4 && yellow<=32) {
    return 'infield';
  }
  if (luma>=155 && red>=1 && red<=25 && yellow>=4 && yellow<=39) return 'soil-candidate';
  if (g-r>=3 && yellow>=10 || red<=7 && yellow>=18) return 'vegetation';
  return null;
}

function interiorCell(x,z,polygon) {
  const half=STEP*.5;
  return [[-half,-half],[-half,half],[half,-half],[half,half],[0,0]]
    .every(([dx,dz])=>insidePolygon(x+dx,z+dz,polygon));
}

function supportedInfield(cells) {
  const values=[...cells.values()];
  const seeds=values.filter(cell=>cell.material==='infield');
  const vegetation=values.filter(cell=>cell.material==='vegetation').length;
  if (vegetation<12 || seeds.length<6) return new Map();
  const middle=Math.floor(seeds.length/2);
  const reference=seeds[0].rgb.map((_,channel)=>seeds.map(cell=>cell.rgb[channel]).sort((a,b)=>a-b)[middle]);
  const soil=new Map([...cells].filter(([,cell])=>cell.material==='infield' ||
    cell.material==='soil-candidate' && cell.rgb.reduce((sum,value,i)=>sum+(value-reference[i])**2,0)<=31**2));
  if (soil.size>vegetation*2.8) return new Map();
  let accepted=new Map();
  while (soil.size) {
    const key=soil.keys().next().value;
    const cluster=new Map([[key,soil.get(key)]]);
    soil.delete(key);
    for (const {i,j} of cluster.values()) for (const [x,z] of adjacent(i,j)) {
      const neighbour=`${x},${z}`;
      if (!soil.has(neighbour)) continue;
      cluster.set(neighbour,soil.get(neighbour));
      soil.delete(neighbour);
    }
    // A usable infield has a broad interior. Narrow paths and separated flecks
    // of cream or brown inside an old pitch outline are weak evidence.
    if (cluster.size>accepted.size && [...cluster.values()].filter(cell=>cell.material==='infield').length>=6 &&
        [...cluster.values()].some(({i,j})=>[-1,0,1].every(dz=>[-1,0,1].every(dx=>cluster.has(`${i+dx},${j+dz}`))))) {
      accepted=cluster;
    }
  }
  return accepted;
}

export function inferRecreationSurfaces(vectors,bounds,sample) {
  const playgrounds=(vectors.landmarks ?? []).filter(p=>p.kind==='playground' && p.outer && !p.surface);
  const fields=(vectors.courts ?? []).filter(p=>isBallfield(p) && !p.surface);
  if (!playgrounds.length && !fields.length) return [];
  const opaque=[...(vectors.buildings ?? []),...(vectors.water ?? []),...(vectors.courts ?? [])];
  const patches=[];
  for (const shape of [...playgrounds,...fields]) {
    const ballfield=isBallfield(shape);
    const classify=ballfield ? ballfieldMaterialAt : materialAt;
    const [w,n,e,s]=shape.box;
    if (!overlaps(shape.box,bounds) || (e-w)*(s-n)>25000) continue;
    const left=Math.ceil(Math.max(w,bounds[0])/STEP), right=Math.floor(Math.min(e,bounds[2])/STEP);
    const top=Math.ceil(Math.max(n,bounds[1])/STEP), bottom=Math.floor(Math.min(s,bounds[3])/STEP);
    const cells=new Map();
    const obscured=(x,z)=>opaque.some(p=>p!==shape && contains(p.box,x,z) && insidePolygon(x,z,p));
    for (let j=top;j<bottom;j++) for (let i=left;i<right;i++) {
      const x=(i+.5)*STEP,z=(j+.5)*STEP;
      if (!interiorCell(x,z,shape) || obscured(x,z)) continue;
      const votes={};
      let soilLuma=0;
      const soilRgb=[0,0,0];
      for (const [dx,dz] of PROBES) {
        const rgb=sample(x+dx,z+dz), material=classify(rgb);
        if (material==='infield' || material==='soil-candidate') {
          soilLuma+=(rgb[0]+2*rgb[1]+rgb[2])*.25;
          rgb.forEach((value,i)=>{soilRgb[i]+=value;});
        }
        if (material) votes[material]=(votes[material] ?? 0)+1;
      }
      const soilVotes=(votes.infield ?? 0)+(votes['soil-candidate'] ?? 0);
      if (soilVotes>=4) {
        const material=votes.infield>=3?'infield':'soil-candidate';
        cells.set(`${i},${j}`,{i,j,material,confidence:soilVotes/PROBES.length,luma:soilLuma/soilVotes,
          rgb:soilRgb.map(total=>total/soilVotes)});
        continue;
      }
      const [topVote]=Object.entries(votes).sort((a,b)=>b[1]-a[1]);
      if (topVote?.[1]>=4) cells.set(`${i},${j}`,{i,j,material:topVote[0],confidence:topVote[1]/PROBES.length});
    }
    const cellAt=(i,j)=>cells.get(`${i},${j}`);
    const same=(a,b)=>a?.material===b.material;
    const supported=new Map();
    for (const [id,cell] of cells) {
      const {i,j}=cell;
      const agrees=adjacent(i,j).filter(([a,b])=>{
        const next=cellAt(a,b);
        return same(next,cell) || next?.rgb && cell.rgb;
      });
      if (agrees.length>=2) supported.set(id,cell);
    }
    if (ballfield) {
      const soil=supportedInfield(supported);
      if (!soil.size) continue;
      let confidence=0,luma=0;
      const average=[0,0,0];
      for (const cell of soil.values()) {
        confidence+=cell.confidence;luma+=cell.luma;
        cell.rgb.forEach((value,i)=>{average[i]+=value/soil.size;});
      }
      const signal=(x,z)=>{
        if (obscured(x,z)) return -1;
        const rgb=sample(x,z), material=ballfieldMaterialAt(rgb);
        if (material==='infield') return .96;
        if (material==='soil-candidate') return (31-Math.hypot(...rgb.map((value,i)=>value-average[i])))/16;
        return -1;
      };
      const polygons=traceGroundPolygons(soil,shape,bounds,STEP,signal);
      if (polygons.length) {
        patches.push({box:extent(polygons.flatMap(p=>p.outer)),material:'infield',role:'ballfield',featureId:shape.id,
          polygons,confidence:confidence/soil.size,evidenceAreaM2:soil.size*STEP*STEP,pale:luma/soil.size>=173,
          layout:fitBallfield(shape,polygons,bounds)});
      }
      continue;
    }
    // Merge adjacent same-class cells into rectangles. The renderer never receives pixels.
    for (let j=top;j<bottom;j++) for (let i=left;i<right;i++) {
      const first=supported.get(`${i},${j}`);
      if (!first) continue;
      let end=i+1;
      while (same(supported.get(`${end},${j}`),first)) end++;
      let rows=j+1;
      while (rows<bottom && Array.from({length:end-i},(_,n)=>i+n)
        .every(col=>same(supported.get(`${col},${rows}`),first))) rows++;
      let confidence=0;
      for (let row=j;row<rows;row++) for (let col=i;col<end;col++) {
        const key=`${col},${row}`;
        confidence+=supported.get(key).confidence;
        supported.delete(key);
      }
      patches.push({box:[i*STEP,j*STEP,end*STEP,rows*STEP],material:first.material,
        confidence:confidence/((end-i)*(rows-j)),featureId:shape.id,role:'playground',
      });
    }
  }
  return patches;
}
