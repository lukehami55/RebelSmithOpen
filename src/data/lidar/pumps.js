// The roofs over the pumps of filling stations that no map has. Pure. Near the places asked about, returns outside every mapped outline that
// lie at one height, higher than a truck, are joined; a flat, full, straight-sided one of the right size is a pump roof.

const REACH=48,SHARED=12,LOW=4,HIGH=7.9,TURNS=30,PI2=Math.PI/2;
const SHORT=[5,27],LONG=[7.5,78],AREA=[55,1150];

/**
 * points {n,x,z,hag}; at(x,z): index of the building there or -1; asked [{id,x,z}]; box: the points' extent; density: returns a square metre.
 * One outline often holds shop and pump roof: mapped ones beside a place are looked through too, for a part that stands higher than the rest.
 * -> [{id,x,z,ux,uz,long,short,top,fill,within?}], one roof once, by the id of the nearest place, the largest first; within: the building it was mapped with
 */
export function pumpRoofs(points,at,asked,box,density,buildings=[]) {
  if (!asked.length || !(density>=.5)) return [];
  const step=Math.max(1,Math.min(2,1.45/Math.sqrt(density))),[w,n,e,s]=box,cols=Math.ceil((e-w)/step),rows=Math.ceil((s-n)/step);
  const near=(x,z,r)=>asked.some(a=>Math.abs(a.x-x)<r && Math.abs(a.z-z)<r);
  const shared=buildings.map(b=>!b.holes?.length && b.area>=130 && b.area<=1400 && asked.some(a=>a.x>b.box[0]-SHARED && a.x<b.box[2]+SHARED && a.z>b.box[1]-SHARED && a.z<b.box[3]+SHARED));
  const high=new Float32Array(cols*rows),low=new Uint16Array(cols*rows),holds=new Uint16Array(cols*rows),lists=new Map();
  for (let i=0;i<points.n;i++) {
    const x=points.x[i],z=points.z[i],h=points.hag[i];
    if (!(h<14) || x<w || z<n || x>=e || z>=s || !near(x,z,REACH+40)) continue;
    const c=Math.floor((z-n)/step)*cols+Math.floor((x-w)/step);
    const b=at(x,z);
    if (h<(shared[b]?2.2:LOW-.6)) {if (low[c]<65535) low[c]++;continue;}
    if (b>=0 && !shared[b]) continue;
    if (b>=0) holds[c]=b+1;
    high[c]=Math.max(high[c],h);
    if (!lists.has(c)) lists.set(c,[]);
    lists.get(c).push(i);
  }
  // What a cell is at: the middle of its high returns. A lamp or a sign on the roof does not move it.
  const level=new Float32Array(cols*rows);
  for (const [c,l] of lists) {const s=l.map(i=>points.hag[i]).sort((a,b)=>a-b);level[c]=s[s.length>>1];}
  const seen=new Uint8Array(cols*rows),out=[];
  for (const first of lists.keys()) {
    if (seen[first] || !(level[first]>=LOW && level[first]<=HIGH)) continue;
    const cells=[first];
    seen[first]=1;
    for (let k=0;k<cells.length;k++) {
      const c=cells[k],i=c%cols,j=(c-i)/cols;
      for (let dj=-1;dj<=1;dj++) for (let di=-1;di<=1;di++) {
        const u=i+di,v=j+dj,q=v*cols+u;
        if (u<0 || v<0 || u>=cols || v>=rows || seen[q] || !(level[q]>=LOW && level[q]<=HIGH) || Math.abs(level[q]-level[c])>.32) continue;
        seen[q]=1;
        cells.push(q);
      }
    }
    if (cells.length*step*step<AREA[0]*.7 || cells.length*step*step>AREA[1]*1.3) continue;
    const roof=measure(cells,lists,points,low,step,density);
    if (!roof) continue;
    let id=null,least=REACH;
    for (const a of asked) {
      const dx=a.x-roof.x,dz=a.z-roof.z,d=Math.hypot(Math.max(0,Math.abs(dx*roof.ux+dz*roof.uz)-roof.long/2),Math.max(0,Math.abs(dz*roof.ux-dx*roof.uz)-roof.short/2));
      if (d<least) {least=d;id=a.id;}
    }
    if (id===null) continue;
    const k=commonest(cells,holds);
    if (k===0) {out.push({id,...roof});continue;}
    // The rest of the outline is the shop: large enough for one, and lower.
    const b=buildings[k-1],mine=new Set(cells),rest=[];
    for (const [c,l] of lists) if (holds[c]===k && !mine.has(c)) rest.push(level[c]);
    rest.sort((p,q)=>p-q);
    if (b.area-roof.long*roof.short>=45 && rest.length*step*step>=30 && roof.top-rest[rest.length>>1]>=.4) out.push({id,...roof,within:b.id});
  }
  return out.sort((a,b)=>b.long*b.short-a.long*a.short || a.x-b.x);
}

const commonest=(cells,holds)=>{const n=new Map();for (const c of cells) n.set(holds[c],(n.get(holds[c]) ?? 0)+1);return [...n].sort((a,b)=>b[1]-a[1])[0][0];};

/** The least box round the group, if a pump roof fills it. */
function measure(cells,lists,points,low,step,density) {
  const list=cells.flatMap(c=>lists.get(c)),heights=list.map(i=>points.hag[i]).sort((a,b)=>a-b),q=k=>heights[Math.min(heights.length-1,Math.floor(heights.length*k))],mid=q(.5);
  // Flat: a crown of leaves or a gabled house is not.
  if (list.length<16 || q(.88)-q(.12)>.62) return null;
  const on=list.filter(i=>Math.abs(points.hag[i]-mid)<.6);
  if (on.length<list.length*.82) return null;
  const reach=(a,k)=>{const l=a.sort((p,r)=>p-r),m=Math.floor(l.length*.004);return k?l[l.length-1-m]:l[m];};
  let best=null;
  for (let k=0;k<TURNS;k++) {
    const c=Math.cos(k/TURNS*PI2),d=Math.sin(k/TURNS*PI2),U=on.map(i=>points.x[i]*c+points.z[i]*d),V=on.map(i=>points.z[i]*c-points.x[i]*d);
    const u0=reach(U,0),u1=reach(U,1),v0=reach(V,0),v1=reach(V,1),area=(u1-u0)*(v1-v0);
    if (!best || area<best.area) best={area,c,d,u0,u1,v0,v1};
  }
  // The last returns lie a little inside the edge.
  const rim=Math.min(.5,.35/Math.sqrt(density)),cu=(best.u0+best.u1)/2,cv=(best.v0+best.v1)/2;
  let long=best.u1-best.u0+rim*2,short=best.v1-best.v0+rim*2,ux=best.c,uz=best.d;
  const x=cu*ux-cv*uz,z=cu*uz+cv*ux;
  if (short>long) [long,short,ux,uz]=[short,long,-uz,ux];
  const fill=cells.length*step*step/((long+step)*(short+step)),area=long*short;
  if (short<SHORT[0] || short>SHORT[1] || long<LONG[0] || long>LONG[1] || area<AREA[0] || area>AREA[1] || fill<.74) return null;
  // Leaves let the light through.
  const under=cells.reduce((t,c)=>t+low[c],0);
  if (under>on.length*.6) return null;
  return {x,z,ux,uz,long,short,top:mid,fill};
}
