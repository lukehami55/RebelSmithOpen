// What the pixels of one imagery block call pavement and what they call green. Infrared is
// stretched differently from survey to survey, and some blocks have none, so fixed vegetation
// indices mean nothing. Figures come from the whole 512 m block and nothing else: every tile
// that reads a place reads it with the same figures.
const BLOCK=512,STRIDE=4,cache=new WeakMap();

function blockStats(imagery,bx,bz) {
  const c=[0,0,0],grey=[],light=[],all=[],lum=[],px=[];
  for (let z=bz*BLOCK+STRIDE/2;z<(bz+1)*BLOCK;z+=STRIDE) for (let x=bx*BLOCK+STRIDE/2;x<(bx+1)*BLOCK;x+=STRIDE) {
    const v=imagery.ndvi(x,z);
    if (v==null || !imagery.color(x,z,c)) continue;
    const max=Math.max(c[0],c[1],c[2]),min=Math.min(c[0],c[1],c[2]),l=(c[0]+c[1]+c[2])/3;
    all.push(v);lum.push(l);px.push([v,l,c[0],c[1],c[2],(max-min)/Math.max(30,max)]);
    if ((max-min)/Math.max(30,max)<.12 && l>60 && l<215) {grey.push(v);light.push(l);}
  }
  const f=figures(grey,light,all,lum);
  return {...f,cast:castOf(px,f)};
}
/** What this picture makes of grey: its tint over asphalt-dark, lifeless ground, within bounds. */
function castOf(px,{paved,green,light}) {
  const list=px.filter(([v,l,,,,chroma])=>v<paved+(green-paved)*.22 && l>light*.48 && l<light*.85 && chroma<.24);
  if (list.length<60) return [1,1,1];
  // Only a warm tint is taken out: a cold one is mostly shade.
  const [r,g,b]=[2,3,4].map(k=>{const q=list.map(p=>p[k]/p[1]).sort((a,c)=>a-c);return 1/Math.max(.93,Math.min(1.08,q[q.length>>1]));});
  return r<1 && b>1?[r,g,b]:[1,1,1];
}
const at=(list,f)=>list[Math.min(list.length-1,Math.floor(list.length*f))];
/** Pure: index and brightness samples -> {paved,green,light}. */
export function figures(grey,light,all,lum) {
  if (all.length<60) return {paved:0,green:.35,light:140,known:false};
  for (const list of [grey,light,all,lum]) list.sort((a,b)=>a-b);
  // Crowns hang over pavement and roofs shine, so read the low side of what is grey.
  const paved=grey.length>60?at(grey,.3):at(all,.05);
  const spread=at(all,.95)-at(all,.05),green=Math.max(paved+Math.max(.06,spread*.35),at(all,.88));
  return {paved,green,light:light.length>60?at(light,.5):at(lum,.6),known:true};
}

/** {veg(x,z): 0 pavement .. 1 lush, or null; light(x,z): brightness over this block's usual grey; stats(x,z)} */
export function readEvidence(tile) {
  if (!tile.imagery) return null;
  if (cache.has(tile.imagery)) return cache.get(tile.imagery);
  const {imagery}=tile,blocks=new Map(),c=[0,0,0];
  const stats=(x,z)=>{
    const bx=Math.floor(x/BLOCK),bz=Math.floor(z/BLOCK),k=bx*4096+bz;
    if (!blocks.has(k)) blocks.set(k,blockStats(imagery,bx,bz));
    return blocks.get(k);
  };
  const out={stats,
    veg(x,z) {
      const v=imagery.ndvi(x,z);
      if (v==null) return null;
      const s=stats(x,z);
      return (v-s.paved)/(s.green-s.paved);
    },
    /** {chroma,warm,l}, with the picture's own tint taken out where that makes a point greyer. */
    tone(x,z) {
      if (!imagery.color(x,z,c)) return null;
      const {cast}=stats(x,z),[r,g,b]=c,max=Math.max(r,g,b),l=(r+g+b)/3;
      let chroma=(max-Math.min(r,g,b))/Math.max(30,max),warm=(r-b)/Math.max(30,max);
      if (cast[0]<1) {
        const R=r*cast[0],G=g*cast[1],B=b*cast[2],top=Math.max(R,G,B);
        chroma=Math.min(chroma,(top-Math.min(R,G,B))/Math.max(30,top));warm=Math.min(warm,(R-B)/Math.max(30,top));
      }
      return {chroma,warm,l};
    },
    light(x,z) {return imagery.color(x,z,c)?(c[0]+c[1]+c[2])/3/stats(x,z).light:null;},
    /** 0..1: how much a point looks like asphalt or concrete. Shade reads as unknown (.4). */
    paved(x,z) {
      const v=out.veg(x,z);
      if (v==null || !out.tone(x,z)) return .4;
      const {chroma,warm,l}=out.tone(x,z);
      if (l<stats(x,z).light*.42) return v<.3?.5:.25;
      // Fresh concrete is bright and warm, and answers a little like dry grass.
      const pale=Math.max(0,Math.min(1,(l/stats(x,z).light-1.05)/.3))*(chroma<.16?1:0);
      const a=1-Math.max(0,Math.min(1,(v-.1-pale*.3)/.2)),b=1-Math.max(0,Math.min(1,(chroma-.13)/.13)),d=1-Math.max(0,Math.min(1,(warm-.12)/.1));
      return a*Math.min(b,d);
    }};
  cache.set(imagery,out);
  return out;
}
