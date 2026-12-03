// Track over open water the map forgot to call a bridge: it is one where land lies at both ends, and ends at the bank
// where the line just stops in the river (what is left of a bridge that is gone).
import {insidePolygon} from '../../data/geography.js';

const STEP=4,LEAST=9,BANK=5;

/** wet(x,z) -> boolean from water polygons known well past the tile. */
export function wetTest(polygons) {
  const list=(polygons ?? []).filter(p=>p.outer && (p.box[2]-p.box[0])*(p.box[3]-p.box[1])>600);
  return list.length?(x,z)=>list.some(p=>x>p.box[0] && x<p.box[2] && z>p.box[1] && z<p.box[3] && insidePolygon(x,z,p)):null;
}

/** chain {points,bridge per segment} -> the same with vertices at the banks, or null where nothing of it is left. */
export function overWater(chain,wet,within=()=>true) {
  if (!wet) return chain;
  const pts=[chain.points[0]],flag=[];
  for (let i=1;i<chain.points.length;i++) {
    const [a,b]=[chain.points[i-1],chain.points[i]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=chain.bridge[i-1] && !chain.loose?.some(Boolean)?1:Math.max(1,Math.ceil(l/STEP));
    for (let k=1;k<=n;k++) {pts.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n]);flag.push(chain.bridge[i-1]?2:0);}
  }
  const at=[0];
  for (let i=1;i<pts.length;i++) at.push(at[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
  const soaked=pts.map(([x,z])=>wet(x,z));
  flag.forEach((f,i)=>{if (!f && soaked[i] && soaked[i+1]) flag[i]=1;});
  let lo=0,hi=flag.length,any=false;
  // A line that starts or stops in the water starts or stops at the bank, though what is left of it is called a bridge.
  const stops=k=>chain.loose?.[k] && soaked[k?pts.length-1:0] && within(pts[k?pts.length-1:0]),ends=[stops(0),stops(1)];
  while (lo<hi && (flag[lo]===1 || flag[lo]===2 && ends[0] && soaked[lo])) lo++;
  while (hi>lo && (flag[hi-1]===1 || flag[hi-1]===2 && ends[1] && soaked[hi])) hi--;
  if (lo && at[lo]<LEAST) lo=0;
  if (hi<flag.length && at.at(-1)-at[hi]<LEAST) hi=flag.length;
  for (let i=lo;i<hi;) {
    if (flag[i]!==1) {i++;continue;}
    let j=i;
    while (j<hi && flag[j]===1) j++;
    const beside=flag[i-1]===2 || flag[j]===2;
    let next=j;
    if (at[j]-at[i]<LEAST && !beside) flag.fill(0,i,j);
    else {
      any=true;
      // Out to the dry ground of each bank.
      for (let k=i-1;k>=lo && at[i]-at[k]<BANK;k--) flag[k]||=1;
      for (let k=j;k<hi && at[k+1]-at[j]<BANK;k++) {flag[k]||=1;next=k+1;}
    }
    i=next;
  }
  if (!any && lo===0 && hi===flag.length) return chain;
  if (hi-lo<2) return null;
  return {...chain,points:pts.slice(lo,hi+1),bridge:flag.slice(lo,hi).map(Boolean)};
}
