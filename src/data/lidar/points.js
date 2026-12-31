// Merge decoded nodes into one local-frame point set, tie it to the ground datum, and summarise its classes.
const FEET=.3048006;
const NOISE=new Uint8Array(256);
for (const c of [7,18]) NOISE[c]=1;

/** Points inside `box` from decoded nodes: {n,x,z,y,cls,rn,nr}. y is in file units until `applyDatum`. */
export function gatherPoints(decoded,frame,box,noise=null) {
  // Only the points of the window: the files hold many times as many.
  let capacity=0;
  for (const node of decoded) {
    const x0=frame.toX(node.x0),z0=frame.toZ(node.y0),ix=1/frame.kx,iz=1/frame.kz;
    for (let i=0;i<node.count;i++) {
      const x=x0+node.dx[i]*ix,z=z0+node.dy[i]*iz;
      if (!(x<box[0] || x>=box[2] || z<box[1] || z>=box[3] || NOISE[node.cls[i]])) capacity++;
    }
  }
  const out={n:0,x:new Float32Array(capacity),z:new Float32Array(capacity),y:new Float32Array(capacity),
    cls:new Uint8Array(capacity),rn:new Uint8Array(capacity),nr:new Uint8Array(capacity),it:new Uint16Array(capacity),line:new Uint8Array(capacity)};
  let n=0;
  for (const node of decoded) {
    const x0=frame.toX(node.x0),z0=frame.toZ(node.y0),ix=1/frame.kx,iz=1/frame.kz;
    for (let i=0;i<node.count;i++) {
      const x=x0+node.dx[i]*ix,z=z0+node.dy[i]*iz;
      if (x<box[0] || x>=box[2] || z<box[1] || z>=box[3]) continue;
      if (NOISE[node.cls[i]]) {
        // Isolated laser hits never enter the terrain, canopy or roof fit.
        if (noise && noise.length<8192) noise.push({x,z,y:node.z0+node.dz[i]});
        continue;
      }
      out.x[n]=x;
      out.z[n]=z;
      out.y[n]=node.z0+node.dz[i];
      out.cls[n]=node.cls[i];
      out.rn[n]=node.rn[i] || 1;
      out.nr[n]=node.nr[i] || 1;
      if (node.it) {out.it[n]=node.it[i];out.line[n]=node.line[i];}
      n++;
    }
  }
  out.n=n;
  if (noise) out.noise=noise;
  // Older surveys add 16 to a class to mean "overlap", which reads as bridge deck. No tile is mostly bridge.
  let decks=0;
  for (let i=0;i<n;i++) decks+=Number(out.cls[i]===17);
  if (decks>n*.12) for (let i=0;i<n;i++) if (out.cls[i]===17) out.cls[i]=1;
  return out;
}

const median=list=>{
  list.sort((a,b)=>a-b);
  return list.length?list[list.length>>1]:NaN;
};
function spread(values) {
  const mid=median(values);
  return [mid,median(values.map(v=>Math.abs(v-mid)))];
}

/** Ground samples: class 2 (and 8), else the lowest return in each 6 m cell. */
function groundSamples(points,box) {
  const picked=[];
  for (let i=0;i<points.n;i++) if (points.cls[i]===2 || points.cls[i]===8) picked.push(i);
  if (picked.length>=200) return {samples:picked,classified:true};
  const side=6,width=Math.ceil((box[2]-box[0])/side),lowest=new Map();
  for (let i=0;i<points.n;i++) {
    const key=Math.floor((points.z[i]-box[1])/side)*width+Math.floor((points.x[i]-box[0])/side),held=lowest.get(key);
    if (held===undefined || points.y[i]<points.y[held]) lowest.set(key,i);
  }
  return {samples:[...lowest.values()],classified:false};
}

/** A 2 m ground grid from the samples, holes filled outward. */
function ownGround(points,samples,box) {
  const side=2,w=Math.ceil((box[2]-box[0])/side)+1,h=Math.ceil((box[3]-box[1])/side)+1;
  const sum=new Float32Array(w*h),hits=new Uint16Array(w*h);
  for (const i of samples) {
    const c=Math.floor((points.z[i]-box[1])/side)*w+Math.floor((points.x[i]-box[0])/side);
    sum[c]+=points.y[i];
    hits[c]++;
  }
  for (let c=0;c<sum.length;c++) if (hits[c]) sum[c]/=hits[c];
  for (let pass=0;pass<60;pass++) {
    const fill=[];
    for (let j=0;j<h;j++) for (let i=0;i<w;i++) {
      const c=j*w+i;
      if (hits[c]) continue;
      let total=0,count=0;
      for (let b=Math.max(0,j-1);b<=Math.min(h-1,j+1);b++) for (let a=Math.max(0,i-1);a<=Math.min(w-1,i+1);a++) {
        if (hits[b*w+a]) {total+=sum[b*w+a];count++;}
      }
      if (count) fill.push(c,total/count);
    }
    if (!fill.length) break;
    for (let q=0;q<fill.length;q+=2) {sum[fill[q]]=fill[q+1];hits[fill[q]]=1;}
  }
  return (x,z)=>{
    const u=Math.min(w-1.001,Math.max(0,(x-box[0])/side-.5)),v=Math.min(h-1.001,Math.max(0,(z-box[1])/side-.5));
    const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,c=j*w+i;
    return (sum[c]*(1-a)+sum[c+1]*a)*(1-b)+(sum[c+w]*(1-a)+sum[c+w+1]*a)*b;
  };
}

/**
 * Rescale to metres, shift to the caller's datum when it agrees, and add `hag` (height above ground).
 * Returns {mode:'dem'|'lidar', unit, offset, mad, classified, base(x,z), level}; the shift is already applied to points.y. level: the returns' heights
 * by the caller's datum where one shift explains the difference, else null.
 */
export function applyDatum(points,box,groundHeight,unitHint,verifiedMetres=false) {
  const {samples,classified}=groundSamples(points,box);
  const step=Math.max(1,Math.floor(samples.length/3000)),sparse=samples.filter((_,i)=>i%step===0);
  let unit=unitHint ?? 1,offset=0,mad=Infinity,decisive=false;
  if (groundHeight && sparse.length) {
    const foot=unitHint && unitHint!==1?unitHint:FEET;
    // Exact zero (often flat water) and DEM voids provide no scale evidence.
    // Keep them in the terrain itself, but out of both fits and the water test.
    const dem=[],raw=[];
    for (const i of sparse) {
      const h=groundHeight(points.x[i],points.z[i]);
      if (!Number.isFinite(h) || h===0 || h<=-500 || h>=9000 || !Number.isFinite(points.y[i])) continue;
      dem.push(h);
      raw.push(points.y[i]);
    }
    const residual=unit=>spread(raw.map((y,j)=>y*unit-dem[j]));
    const metric=residual(1),feet=residual(foot);
    // Compare both bias and scatter. The source CRS may predate conversion
    // to EPT. Only let it decide fits within the ground survey's noise.
    const m=Math.abs(metric[0])+metric[1],f=Math.abs(feet[0])+feet[1];
    // A sea-level surface over submerged returns cannot resolve scale:
    // shrinking depths always appears to improve the fit.
    const submerged=feet[0]<-.2 && dem.every(h=>Math.abs(h)<.5);
    // With a foreign datum both biases can be large. Require a relative
    // improvement too, so a few metres of a large shift do not set scale.
    const margin=Math.max(.25,Math.min(metric[1],feet[1]),Math.min(m,f)/3);
    // Preserve the legacy metre default and threshold for unhinted surveys.
    decisive=unitHint===undefined?Math.abs(Math.abs(feet[0])-Math.abs(metric[0]))>1.5:
      !submerged && Math.abs(m-f)>margin;
    if (decisive) unit=f<m?foot:1;
    // Three native spans confirm metric EPT Z. Keep the ground decision
    // for large datum mismatches, and keep decisive about the fits alone.
    if (verifiedMetres && unit!==1 && Math.abs(metric[0])<6) unit=1;
    [offset,mad]=unit===1?metric:feet;
  }
  if (unit!==1) for (let i=0;i<points.n;i++) points.y[i]*=unit;
  const mode=Number.isFinite(offset) && mad<.7 && Math.abs(offset)<6?'dem':'lidar';
  let ground;
  if (mode==='dem') {
    for (let i=0;i<points.n;i++) points.y[i]-=offset;
    ground=groundHeight;
  } else ground=ownGround(points,samples,box);
  points.hag=new Float32Array(points.n);
  for (let i=0;i<points.n;i++) points.hag[i]=points.y[i]-ground(points.x[i],points.z[i]);
  // With a mismatched datum, objects keep their height but stand on the caller's ground.
  const base=groundHeight ?? ground;
  // One plain shift between the two (heights above the ellipsoid, as in much of the West): the returns' own heights are good all the same.
  const level=mode==='lidar' && mad<.12?Float32Array.from(points.y,y=>y-offset):mode==='dem'?points.y:null;
  if (mode==='lidar') for (let i=0;i<points.n;i++) points.y[i]=points.hag[i]+base(points.x[i],points.z[i]);
  if (points.noise) for (const q of points.noise) {
    q.y=q.y*unit+(mode==='dem'?-offset:base(q.x,q.z)-ground(q.x,q.z));
  }
  return {mode,unit,decisive,offset:mode==='dem'?offset:Number.isFinite(mad)?offset:null,mad:Number.isFinite(mad)?mad:null,classified,base,level};
}

/** What the classification can be trusted for. */
export function classProfile(points,footprintAt) {
  const histogram={};
  let high=0,vegetation=0,onRoof=0,roof=0;
  for (let i=0;i<points.n;i++) {
    const c=points.cls[i];
    histogram[c]=(histogram[c] ?? 0)+1;
    if (points.hag[i]<2.5 || points.hag[i]>45) continue;
    if (footprintAt(points.x[i],points.z[i])>=0) {
      onRoof++;
      roof+=Number(c===6);
    } else {
      high++;
      vegetation+=Number(c>=3 && c<=5);
    }
  }
  return {histogram,vegetation:high>50 && vegetation>high*.5,buildings:onRoof>50 && roof>onRoof*.4};
}
