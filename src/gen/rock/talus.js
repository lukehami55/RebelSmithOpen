// Boulder fields: under old cliffs of hard rock the blocks that came down since the ice lie on one another as steep as thrown blocks will,
// with no soil between them and nothing growing. From above: a steep slope, no green on it, grey and wide, in country where every other
// slope that steep is wooded.
import {pixelReader} from '../ground/pixels.js';
import {project} from '../../core/line.js';
import {overlaps} from '../../data/geography.js';
import {hashPoint} from '../../core/rng.js';
import {anchorOf,toAnchor,fromAnchor} from '../../core/anchor.js';
import {ROCKS} from './kinds.js';
import {kindAt} from './find.js';

const ramp=(v,a,b)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};
const CELL=4,HOUSE=55,AROUND=[[0,0],[5,0],[-5,0],[0,5],[0,-5],[4,4],[-4,-4],[4,-4],[-4,4]];
const SOFT=/^shale$/; // falls to chips, not to blocks

/** -> null | (x,z)=>0..1, how surely blocks cover the ground there. */
export function talusOf(tile,height=tile.rawHeight) {
  if (!tile.imagery || !height || tile.region?.arid) return null;
  const px=pixelReader(tile.imagery),[w,n,e]=tile.bounds,x0=w-CELL*5,z0=n-CELL*5,N=(e-w)/CELL+11,held=new Float32Array(N*N);
  let any=false;
  for (let j=0;j<N;j++) for (let i=0;i<N;i++) {
    const x=x0+i*CELL,z=z0+j*CELL,g=Math.hypot(height(x+4,z)-height(x-4,z),height(x,z+4)-height(x,z-4))/8;
    // Thrown blocks come to rest between 30 and 40 degrees.
    const lies=ramp(g,.42,.56)*(1-ramp(g,.95,1.15));
    if (!lies) continue;
    let bald=0,seen=0;
    for (const [a,b] of AROUND) if (px.at(x+a,z+b) && Number.isFinite(px.v)) {
      seen++;
      // Bare earth is brown, blocks are grey or a little pink; a shadow says nothing.
      if (px.v<.12 && px.r+px.g+px.b>230 && (px.r-px.b)/(px.r+px.g+px.b)<.12) bald++;
    }
    const v=seen>6?lies*ramp(bald/seen,.5,.85):0;
    if (v) {held[j*N+i]=v;any=true;}
  }
  // A field is wide, and wild: a bald strip over a street or behind a house is a cut bank.
  if (!any || !keepFields(held,N,(i,j)=>{const x=x0+i*CELL,z=z0+j*CELL;return (tile.vectors?.nearBuildings ?? []).some(b=>b.box && overlaps(b.box,[x,z,x,z],HOUSE));})) return null;
  return (x,z)=>{
    const u=(x-x0)/CELL,v=(z-z0)/CELL,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,o=j*N+i;
    return i<0 || j<0 || i>N-2 || j>N-2?0:(held[o]*(1-a)+held[o+1]*a)*(1-b)+(held[o+N]*(1-a)+held[o+N+1]*a)*b;
  };
}
/** Drops the patches that are too small or have a house beside them; is one left? */
function keepFields(held,N,housed) {
  const seen=new Uint8Array(held.length);
  let left=false;
  for (let k=0;k<held.length;k++) {
    if (seen[k] || held[k]<.15) continue;
    const list=[k];
    seen[k]=1;
    for (let q=0;q<list.length;q++) {const i=list[q]%N,j=(list[q]-i)/N;for (const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]) {const c=i+a,d=j+b,o=d*N+c;if (c>=0 && d>=0 && c<N && d<N && !seen[o] && held[o]>=.15) {seen[o]=1;list.push(o);}}}
    // One that runs on past the tile counts as wide.
    const edge=list.some(o=>o%N<1 || o%N>N-2 || o<N || o>=N*N-N);
    if (list.length*CELL*CELL<(edge?160:560) || list.some(o=>housed(o%N,Math.floor(o/N)))) for (const o of list) held[o]=0;else left=true;
  }
  return left;
}

/** The blocks of a field: big ones that touch and, near where people go, smaller ones wedged between. */
export function layTalus(tile,plan,talus,height,out) {
  const {bounds:[w,n,e,s],origin}=tile,a=anchorOf(origin),[u0,v0]=toAnchor(w,n,a),[u1,v1]=toAnchor(e,s,a),tone=[0,0,0],rows=new Map(),kind=plan?.kind ?? ((x,z)=>kindAt(origin,x,z));
  const ways=[...(tile.network?.edges ?? []),...(tile.vectors?.paths ?? [])].filter(q=>q.points?.length>1 && !q.tunnel),near=(x,z)=>ways.some(q=>(!q.box || overlaps(q.box,[x-28,z-28,x+28,z+28])) && project(q.points,x,z)?.distance<28);
  const put=(name,...data)=>{const r=rows.get(name);if (r) r.push(...data);else rows.set(name,data);};
  for (const [step,least,most,salt] of [[1.85,1.25,1.7,1500],[1.35,.6,.8,1520]]) for (let j=Math.floor(v0/step);j<=v1/step;j++) for (let i=Math.floor(u0/step);i<=u1/step;i++) {
    const h=k=>hashPoint(i,j,salt+k)/4294967296,[x,z]=fromAnchor((i+.15+.7*h(0))*step,(j+.15+.7*h(1))*step,a);
    if (x<w || x>=e || z<n || z>=s) continue;
    const p=talus(x,z);
    if (p<.12 || h(2)>p*1.25 || tile.surfaceAt(x,z)!=='ground' && tile.surfaceAt(x,z)!=='rock' || plan?.bare(x,z)>.5 || tile.openGround?.(x,z)<1.6 || tile.buildingDistance?.(x,z)<3) continue;
    const rock=ROCKS[kind(x,z)];
    if (!rock || SOFT.test(kind(x,z))) continue;
    const big=step>1.6;
    if (!big && !near(x,z)) continue;
    const size=(least+most*h(3)**2.2)*Math.min(1.25,.6+rock.stone*.8),sx=size*(.85+.5*h(4)),sy=size*(.6+.4*h(5)),sz=size*(.85+.4*h(6)),y=height(x,z)-sy*.3;
    if (plan) plan.tone(x,z,rock,tone);else for (let k=0;k<3;k++) tone[k]=rock.tones[1][k];
    const t=.78+.42*h(7);
    put(`rock.${big?'talus':'laid'}${h(8)<.5?0:1}`,x,y,z,h(9)*Math.PI*2,sx,sy,sz,0,tone[0]*t,tone[1]*t,tone[2]*t,0);
    if (big && size>1.1) out.colliders.push({type:'cylinder',kind:'rock',material:'stone',x,z,r:Math.min(sx,sz)*.45,y0:y,y1:y+sy*.75});
  }
  for (const [name,data] of rows) out.instances.push({kind:name,count:data.length/12,data:Float32Array.from(data)});
}
