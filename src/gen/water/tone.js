// How blue, green or brown the water is, and how pale with silt, read from the
// pictures and snapped to a few steps. The colours themselves are the kit's own.
// Readings sit on a 64 m lattice fixed to the ground, so adjoining tiles share them.
const STEP=64,REACH=40;

/** One reading: [tone 0 blue .. 1 green .. 2 brown, pale 0..1] or null where the picture shows glare or land. Pure. */
export function classifyWater(samples) {
  const use=samples.filter(([r,g,b])=>{const l=r*.3+g*.59+b*.11,c=(Math.max(r,g,b)-Math.min(r,g,b))/Math.max(30,Math.max(r,g,b));return l<150 && (l<80 || c>.2);});
  if (use.length<samples.length*.35 || use.length<5) return null;
  // Haze lends every dark pixel a little blue.
  use.sort((a,b)=>a[0]+a[1]*2+a[2]-b[0]-b[1]*2-b[2]);
  // The darker half: weeds, glare and the bed all read brighter than the water itself.
  const clear=use.slice(0,Math.max(5,Math.ceil(use.length*.55))),mid=k=>clear.map(s=>s[k]).sort((a,b)=>a-b)[clear.length>>1],r=mid(0),g=mid(1),b=mid(2)-8,l=r*.3+g*.59+b*.11;
  const green=(g-b)/Math.max(24,g),brown=(r-b)/Math.max(24,r);
  const tone=brown>.04?1+Math.min(1,brown*3.2):Math.max(0,Math.min(1,.5+green*2.6));
  return [Math.round(tone*4)/4,Math.round(Math.max(0,Math.min(1,(l-42)/85))*4)/4];
}

const FALLBACK={ocean:[.35,.25],bay:[.45,.15],lake:[.25,.1],pond:[1,.1],river:[1.45,.25],stream:[1.25,.2],canal:[1.1,.2],basin:[.8,.3]};

/** sample(x,z,kind,out[2]) over the tile. */
export function waterTone(tile,distance) {
  const {bounds:[w,n],imagery}=tile,size=Math.round((tile.bounds[2]-w)/STEP)+1,data=new Array(size*size).fill(null);
  if (imagery) for (let r=0;r<size;r++) for (let c=0;c<size;c++) {
    const list=[];
    for (let z=-REACH;z<=REACH;z+=10) for (let x=-REACH;x<=REACH;x+=10) {
      const px=w+c*STEP+x,pz=n+r*STEP+z,t=[0,0,0];
      if (distance(px,pz)<-5 && imagery.color(px,pz,t)) list.push(t);
    }
    if (list.length>6) data[r*size+c]=classifyWater(list);
  }
  return (x,z,kind,out)=>{
    const u=Math.max(0,Math.min(size-1.0001,(x-w)/STEP)),v=Math.max(0,Math.min(size-1.0001,(z-n)/STEP)),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,base=FALLBACK[kind] ?? FALLBACK.lake;
    out[0]=out[1]=0;
    const least=kind==='pond' || kind==='stream'?.95:0;
    for (const [k,g] of [[j*size+i,(1-a)*(1-b)],[j*size+i+1,a*(1-b)],[(j+1)*size+i,(1-a)*b],[(j+1)*size+i+1,a*b]]) {const q=data[k] ?? base;out[0]+=Math.max(least,q[0])*g;out[1]+=q[1]*g;}
    return out;
  };
}

/** How thickly duckweed, pads or algae cover the water here, 0..1. d: distance outside the waterline. */
export function floatingPlants(imagery,x,z,d) {
  if (!imagery || d>-1.5) return 0;
  const c=[0,0,0];
  let sum=0,k=0;
  for (const [i,j] of [[0,0],[2.5,0],[-2.5,0],[0,2.5],[0,-2.5]]) {
    const v=imagery.ndvi(x+i,z+j);
    if (v==null || !imagery.color(x+i,z+j,c)) continue;
    const l=c[0]*.3+c[1]*.59+c[2]*.11,t=Math.max(0,Math.min(1,(v-.05)/.12));
    // Crowns hanging over the bank are darker than anything that floats.
    sum+=c[1]>c[2] && l>(d>-7?88:58)?t:0;k++;
  }
  return k?sum/k:0;
}

/** A single reading for a distant body: samples inside its polygon. */
export function toneOfBody(imagery,points,kind) {
  const list=[];
  if (imagery) for (const [x,z] of points) {const t=[0,0,0];if (imagery.color(x,z,t)) list.push(t);}
  return (list.length>8?classifyWater(list):null) ?? FALLBACK[kind] ?? FALLBACK.lake;
}
