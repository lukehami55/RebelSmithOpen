// Trained offline on public-domain NAIP. The bundled file holds the byte length
// of the parameters, CAR1 parameters (int8 filters, per-output float scale and
// bias), then WebAssembly SIMD kernels.
export const SURE=.6;
/** The cars of a reading at a lower cut that a reading at SURE would have given. */
export const sureCars=calls=>calls.filter(q=>q.score>=SURE||q.display&&q.score>=.46);
export function carReader(buffer,wasm=globalThis.WebAssembly) {
  const header=new DataView(buffer),size=header.getUint32(0,true);
  if(header.getUint32(4)!==0x43415231 || size>=buffer.byteLength-4)throw Error('Invalid parked-car model');
  const code=new Uint8Array(buffer,4+size);
  if(!wasm?.validate(code))return null; // Without SIMD the usual demand draw stands.
  const read=makeReader(buffer.slice(4,4+size),code);
  // A lower cut lists the doubtful ones too: a street full of those is a street with cars (street-cars.js).
  return (tile,kerbs,cut=SURE)=>read(tile,cut,kerbs);
}

// One synchronous reader per worker. Never share a scratch plane across workers,
// and never hold a tile's signal on the asset shared by the next tile.
let source,loading;
export const parkedEvidence={
  name:'parked',optional:true,
  reset(base) {
    const url=new URL('ground/parked-naip-1.bin',base).href;
    if(source!==url){source=url;loading=null;}
  },
  async evidence(tile) {
    if(tile.noParking||!tile.imageBlocks?.some(b=>b?.source?.startsWith('naip')))return;
    loading??=fetch(source,{signal:AbortSignal.timeout(8000)}).then(async r=>{
      if(!r.ok)throw Error('Parked-car model unavailable');
      return carReader(await r.arrayBuffer());
    }).catch(error=>{loading=null;throw error;});
    tile.readCars=await loading;
  }
};

// Fixed world grid in metres. Every 2.4 m cell has 4 x 4 output samples.
const W=144,H=W*2,I=W*4,N=W*W;
// Eight metres reaches across the longest pair of touching parked bodies.
// Both readers use only aerial votes in this strip. Local paving and prop
// decisions belong to the tile containing the measured centre.
const seam=(x,z,width=8)=>Math.min(Math.abs(x-256*Math.round(x/256)),Math.abs(z-256*Math.round(z/256)))<=width;
const valid=k=>k==='parking'||k==='driveway'||k==='hard';
function makeReader(file,simd){
  const c=new DataView(file).getUint32(4,true),d=c*2;
  if(![16,24,32].includes(c))throw Error('Unknown car model');
  const layers=[
    ['stem',3,c,4,2,I,7],
    ['high',c,c,3,1,H,6],['mix',c,c,1,1,H,6],
    ['high',c,c,3,1,H,5],['mix',c,c,1,1,H,5],
    ['down',c,c,3,2,H,4],['lift',c,d,1,1,W,4],
    ['low',d,d,3,1,W,3],['deep',d,d,1,1,W,3],
    ['low',d,d,3,1,W,2],['deep',d,d,1,1,W,2],
    ['low',d,d,3,1,W,1],['deep',d,d,1,1,W,1],
    ['join',c+d,c,1,1,H,1],
    ['high',c,c,3,1,H,0],['mix',c,c,1,1,H,0],
    ['head',c,12,1,1,H,0]
  ];
  let top=0;
  function alloc(len){const p=top;top+=len;return p;}
  let pos=8;
  for(const op of layers){
    const [name,i,o,k]=op,dw=k===3,count=dw?k*k*o:k*k*i*o;
    const w=alloc(o+count);
    op.params=w;op.pos=pos;pos+=8*o+count;
  }
  if(pos!==file.byteLength)throw Error('Wrong vehicle model size '+pos);
  // The input, second scratch plane and output never need storage at the same time.
  const spans=alloc(N*4),a=alloc(H*H*c),b=alloc(H*H*c),rgb=b,skip=alloc(H*H*c),temp=alloc(H*3*c);
  const memory=new WebAssembly.Memory({initial:Math.ceil(top/16384)});
  const M=new Float32Array(memory.buffer),R=new Int32Array(memory.buffer);
  const ops=new WebAssembly.Instance(new WebAssembly.Module(simd),{env:{memory}}).exports;
  for(const op of layers){
    const [,i,o,k]=op,w=op.params,bias=new Float32Array(file,op.pos,o),scale=new Float32Array(file,op.pos+o*4,o),weights=new Int8Array(file,op.pos+o*8,k*k*o*(k===3?1:i));
    M.set(bias,w);
    for(let j=0;j<weights.length;j++)M[w+o+j]=weights[j]*scale[j%o];
  }
  const mask=new Uint8Array(N);
  // Chebyshev distance on the sparse grid. A stage reads only the margin it needs.
  function expand(){
    for(let i=W+1;i<N-W-1;i++)mask[i]=Math.min(mask[i],1+Math.min(mask[i-1],mask[i-W-1],mask[i-W],mask[i-W+1]));
    for(let i=N-W-2;i>=W+1;i--)mask[i]=Math.min(mask[i],1+Math.min(mask[i+1],mask[i+W-1],mask[i+W],mask[i+W+1]));
  }
  const origin=[0,0];let groups=[];
  function plan(tile,bounds,kerbs,dealers){
    const [x0,z0,x1,z1]=bounds;
    const X=Math.floor(x0/2.4)-18,Y=Math.floor(z0/2.4)-18;
    origin[0]=X;origin[1]=Y;
    mask.fill(30);
    let found=0;
    // Include row neighbours across ownership boundaries. Two samples per dimension.
    for(let j=10;j<W-10;j++)for(let i=10;i<W-10;i++){
      const x=(X+i)*2.4,z=(Y+j)*2.4;
      if(x>x1+19||z>z1+19)continue;
      if(valid(tile.surfaceAt(x+.6,z+.6))||valid(tile.surfaceAt(x+1.8,z+.6))||
            valid(tile.surfaceAt(x+.6,z+1.8))||valid(tile.surfaceAt(x+1.8,z+1.8))){mask[j*W+i]=0;found++}
    }
    // Only road margins with room for a legal stall. Do not read passing traffic.
    for(const p of kerbs){
      const i=Math.floor(p.x/2.4)-X,j=Math.floor(p.z/2.4)-Y;
      for(let y=Math.max(10,j-2);y<=Math.min(W-11,j+2);y++)
        for(let x=Math.max(10,i-2);x<=Math.min(W-11,i+2);x++){mask[y*W+x]=0;found++}
    }
    if(!found&&!dealers.length)return false;
    // A peak compares the next two pixels, so read two metres beyond the
    // common strip. A dealer may have an unpaved display beside its lot.
    for(let j=10;j<W-10;j++)for(let i=10;i<W-10;i++){
      const x=(X+i+.5)*2.4,z=(Y+j+.5)*2.4;
      if(seam(x,z,11)||
         dealers.length&&dealers.some(p=>(p.x-x)**2+(p.z-z)**2<96*96))mask[j*W+i]=0;
    }
    expand();
    groups=[];
    for(let level=0;level<=9;level++){
      const runs=[];
      for(let j=1;j<W-1;j++)for(let i=1;i<W-1;i++){
        if(mask[j*W+i]>level)continue;
        let x=i;while(mask[j*W+i+1]<=level)i++;
        runs.push(x,j,i-x+1);
      }
      groups.push(runs);
    }
    return true;
  }
  // Runs are in 2.4 m cells. Kernels take spans of pixels in their own resolution.
  function conv(n,src,dst){
    const op=layers[n],[name,,,k,step,width,r]=op,side=width/step,scale=side/W;
    const runs=groups[r+1],offset=k>1?width+1:0;
    let t=spans;
    for(let h=0;h<runs.length;h+=3)for(let y=0;y<scale;y++){
      const x=runs[h]*scale,j=runs[h+1]*scale+y,len=runs[h+2]*scale;
      const p=(j*width+x)*step-offset,q=j*side+x;
      R[t++]=p;R[t++]=q;R[t++]=len;
    }
    ops[name](4*spans,4*t,4*src,4*dst,4*op.params);
  }
  const xi=new Int32Array(I),xf=new Float32Array(I);
  // Read the same padded NAIP blocks on either side of the tile boundary.
  // Sample at pixel centres on a common 0.6 m lattice, with neutral fill for gaps.
  function read(tile,runs,X,Y){
    const photo=tile.imagery;
    const bx=Math.floor(X*2.4/512),by=Math.floor(Y*2.4/512);
    const blocks=[photo.blockAt(bx,by),photo.blockAt(bx+1,by),photo.blockAt(bx,by+1),photo.blockAt(bx+1,by+1)];
    const sx=Math.ceil((bx+1)*512/.6-X*4-.5),sy=Math.ceil((by+1)*512/.6-Y*4-.5);
    for(let b=0;b<4;b++){
      const block=blocks[b];
      if(!block||!block.source?.startsWith('naip')){
        const left=(b&1)?Math.max(0,sx):0,right=(b&1)?I:Math.min(sx,I);
        if(right<=left)continue;
        for(let j=0;j<I;j++)if((j>=sy)===!!(b&2))M.fill(0,rgb+3*(j*I+left),rgb+3*(j*I+right));
        continue;
      }
      const {size,rgb:p,bounds:[w,n,e,s]}=block;
      const ku=size/(e-w),kv=size/(s-n);
      const left=(b&1)?Math.max(0,sx):0,right=(b&1)?I:Math.min(sx,I);
      for(let i=left;i<right;i++){
        const u=((X*4+i+.5)*.6-w)*ku-.5,j=Math.floor(u);
        xi[i]=j*4;xf[i]=u-j;
      }
      for(let h=0;h<runs.length;h+=3){
        const start=Math.max(left,runs[h]*4),end=Math.min(right,(runs[h]+runs[h+2])*4);
        if(start>=end)continue;
        for(let row=runs[h+1]*4;row<runs[h+1]*4+4;row++){
          if((row>=sy)!==!!(b&2))continue;
          const v=((Y*4+row+.5)*.6-n)*kv-.5,j=Math.floor(v),dy=v-j,q=j*4*size;
          let m=rgb+(row*I+start)*3;
          for(let i=start;i<end;i++){
            const a=q+xi[i],u=a+4*size,dx=xf[i];
            if(block.masked&&!(p[a+3]&&p[a+7]&&p[u+3]&&p[u+7])){M[m++]=0;M[m++]=0;M[m++]=0;continue}
            for(let l=0;l<3;l++){
              const top=p[a+l]+(p[a+l+4]-p[a+l])*dx,bot=p[u+l]+(p[u+l+4]-p[u+l])*dx;
              M[m++]=(top+(bot-top)*dy-116)/55;
            }
          }
        }
      }
    }
  }
  // Keep the first two residual-resolution layers for the skip across the 2.4 m path.
  function forward(tile){
    const [X,Y]=origin,runs=groups[9];
    read(tile,runs,X,Y);
    conv(0,rgb,a);conv(1,a,b);conv(2,b,a);conv(3,a,b);conv(4,b,skip);
    conv(5,skip,a);conv(6,a,b);
    for(let i=7;i<=11;i+=2){conv(i,b,a);conv(i+1,a,b)}
    const join=groups[2];
    for(let h=0;h<join.length;h+=3)for(let y=0;y<2;y++){
      const j=join[h+1]*2+y;
      for(let i=join[h]*2;i<(join[h]+join[h+2])*2;i++){
        const p=(j*H+i)*c,q=temp+i*c*3,k=b+((j>>1)*W+(i>>1))*d;
        for(let l=0;l<c;l++)M[q+l]=M[skip+p+l];
        for(let l=0;l<d;l++)M[q+c+l]=M[k+l];
      }
      const x=join[h]*2,len=join[h+2]*2,p=j*H+x;
      R[spans]=x;R[spans+1]=p;R[spans+2]=len;
      ops.join(spans*4,spans*4+12,temp*4,a*4,layers[13].params*4);
    }
    conv(14,a,b);conv(15,b,a);conv(16,a,rgb);
  }
  const posOf=(x,y)=>rgb+((y>>1)*H+(x>>1))*12+(x&1)+2*(y&1);
  const prob=t=>1/(1+Math.exp(-t));
  function detect(tile,cut,dealers){
    const runs=groups[0],out=[],[X,Y]=origin,minimum=Math.log(.28/.72);
    for(let h=0;h<runs.length;h+=3)for(let y=runs[h+1]*4;y<runs[h+1]*4+4;y++){
      search:for(let x=runs[h]*4;x<(runs[h]+runs[h+2])*4;x++){
        const p=posOf(x,y),raw=M[p];if(raw<minimum)continue;
        for(let j=y-2;j<=y+2;j++)for(let i=x-2;i<=x+2;i++)if(M[posOf(i,j)]>raw)continue search;
        let dx=0,dy=0,w=0;
        for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
          const v=prob(M[posOf(x+i,y+j)])**4;dx+=v*i;dy+=v*j;w+=v;
        }
        const u=(X*4+x+.5+dx/w)*.6,v=(Y*4+y+.5+dy/w)*.6;
        const ground=tile.surfaceAt(u,v);
        const edge=seam(u,v);
        const display=!edge&&dealers.some(q=>(q.x-u)**2+(q.z-v)**2<92*92);
        if(!edge&&!valid(ground)&&ground!=='road'&&!(display&&ground==='ground'))continue;
        const a=Math.atan2(M[p+8],M[p+4])*.5;
        out.push({x:u,z:v,a,edge,display,s:prob(raw),cell:(Y*4+y)+','+(X*4+x)});
      }
    }
    // Average doubled angles so votes across the 180 degree wrap reinforce each other.
    const cars=[];
    out.sort((a,b)=>a.z-b.z||a.x-b.x);
    let start=0;
    for(const car of out){
      if(car.s+.216*(1-car.s)<cut&&(!car.display||car.s<.35))continue;
      const {x,z,a,s}=car,ux=Math.cos(a),uz=Math.sin(a);
      let support=0,oblique=0,w=0,cx=s*Math.cos(a*2),cz=s*Math.sin(a*2);
      while(out[start].z<z-11.3)start++;
      for(let i=start;i<out.length&&out[i].z<=z+11.3;i++){
        const q=out[i];if(Math.abs(q.x-x)>11.3||car.edge&&!q.edge)continue;
        const r=Math.abs((q.x-x)*ux+(q.z-z)*uz),t=Math.abs((q.x-x)*uz-(q.z-z)*ux);
        // A diagonal display line can advance along the car axis as
        // quickly as across it. Count well-separated parallel neighbours
        // without pulling the predicted heading toward a different aisle.
        if(car.display&&s>=.50&&q.s>=.4&&t>2.1&&r<2*t&&r*r+t*t<121&&
          Math.abs(Math.cos(a-q.a))>.819152)oblique++;
        if(r>2.3||t<=2.1||t>=11||Math.abs(Math.cos(a-q.a))<.8571673)continue;
        if(q.s>=.34&&r<1.85)support++;
        const k=q.s*Math.exp(-.22*r*r-.065*t);w+=k;cx+=k*Math.cos(q.a*2);cz+=k*Math.sin(q.a*2);
      }
      const score=w?s+.135*(1-s)*Math.min(w,1.6):s*.936;
      // Resolve weak peaks only in a repeated line of dealer stock. One
      // isolated patch of glare or a stripe is never enough for this draw.
      const display=car.display&&s>=.35&&(support>=2||oblique>=2);
      if(score>=cut||display&&score>=.46)cars.push({x,z,display,angle:Math.atan2(cz,cx)*.5,score,cell:car.cell});
    }
    return cars;
  }
  return (tile,cut,kerbs)=>{
    if(tile.noParking||!tile.imagery)return [];
    const dealers=(tile.vectors?.places??[]).filter(p=>p.confidence>=.8&&
      /^(?:used_)?(?:auto|car|automotive|vehicle|truck)_dealer$/.test(p.category));
    if(!plan(tile,tile.bounds,kerbs,dealers))return [];
    forward(tile);
    return detect(tile,cut,dealers);
  };
}
