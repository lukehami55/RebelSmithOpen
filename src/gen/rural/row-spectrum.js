// Pool spectral power, not phase: neighbouring survey windows need not
// start on the same vine. The 28 m footprint fits the shared photo halo.
const N=32,span=28;
const table=f=>Float64Array.from({length:N*N},(_,i)=>f(2*Math.PI*(i%N)*(i>>5)/N));
const cos=table(Math.cos),sin=table(Math.sin);
const hann=Float64Array.from({length:N},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/N));

function spectrum(photo,x,z,power,hist,green) {
  const pixels=new Float32Array(N*N),rgb=[],leaf=new Float32Array(N*N);
  let mean=0;
  for (let i=0;i<N*N;i++) {
    const a=x+((i%N)-15.5)*span/N,b=z+((i>>5)-15.5)*span/N;
    const p=photo.color(a,b,rgb);
    if (!p) return false;
    const [r,g,c]=p,light=Math.round((r+g+c)/3);
    pixels[i]=light;mean+=light;
    const v=photo.ndvi?.(a,b);
    leaf[i]=Number(v>.105 || g>r+5 && g>c);
  }
  mean/=N*N;
  let energy=0;
  const re=new Float64Array(N*N),im=new Float64Array(N*N);
  for (let j=0;j<N;j++) {
    for (let i=0;i<N;i++) {
      const k=j*N+i,v=pixels[k];
      hist[v]++;green[v]+=leaf[k];
      pixels[k]=Math.max(-48,Math.min(48,v-mean))*hann[i]*hann[j];
      energy+=pixels[k]**2;
    }
    for (let u=0;u<=N/2;u++) {
      let a=0,b=0;
      for (let i=0;i<N;i++) {
        const v=pixels[j*N+i];
        a+=v*cos[u*N+i];b+=v*sin[u*N+i];
      }
      re[u*N+j]=a;im[u*N+j]=b;
    }
  }
  // Bound the contribution of an unusually bright road or access lane.
  const weight=1/Math.max(1,energy/10000);
  for (let u=0;u<=N/2;u++) for (let v=0;v<N;v++) {
    let a=0,b=0;
    for (let j=0;j<N;j++) {
      const c=cos[v*N+j],s=sin[v*N+j],r=re[u*N+j],t=im[u*N+j];
      a+=r*c-t*s;b+=t*c+r*s;
    }
    power[u*N+v]+=(a*a+b*b)*weight;
  }
  return true;
}

function canopy(hist,green,n) {
  // The darker Otsu population includes shade under the crown. Only
  // sample the exposed, lighter interval for the alley finish.
  let sum=0,low=0,count=0,best=0,split=0;
  for (let i=0;i<256;i++) sum+=hist[i]*i;
  for (let i=0;i<255;i++) {
    low+=hist[i]*i;count+=hist[i];
    if (!count || count===n) continue;
    const score=(sum*count-low*n)**2/(count*(n-count));
    if (score>best) {best=score;split=i;}
  }
  let gaps=0,plants=0;
  for (let i=split+1;i<256;i++) {gaps+=hist[i];plants+=green[i];}
  return {cover:Math.max(.28,Math.min(.92,Math.round((1-gaps/n)*20)/20)),alley:plants>gaps*.42?'grass':plants>gaps*.12?'dry':'soil'};
}

export function rowSpectrum(photo,centres,crop) {
  if (!photo || !centres.length) return null;
  const power=new Float64Array(N*N),hist=new Uint32Array(256),green=new Uint32Array(256);
  let count=0;
  const patches=Math.min(9,centres.length);
  for (let j=0;j<patches;j++) {
    const p=centres[Math.floor((j+.5)*centres.length/patches)];
    if (spectrum(photo,...p,power,hist,green)) count++;
  }
  if (!count) return null;
  const vine=crop==='vineyard',lo=span/(vine?6.5:9),hi=span/(vine?2:3.5);
  let peak=0,x=0,z=0,total=0;
  for (let i=0;i<=hi;i++) for (let j=-Math.floor(hi);j<=hi;j++) {
    const d=Math.hypot(i,j);
    if (d<lo || d>hi || !i && j<0) continue;
    const p=power[i*N+(j+N)%N];
    total+=p;
    if (p>peak) {peak=p;x=i;z=j;}
  }
  // Some trellises alternate bright and dark alleys. Prefer a second
  // strong peak at twice the frequency when it resolves individual rows.
  if (vine && Math.hypot(x,z)<=hi/2) {
    const base=peak,cx=2*x,cz=2*z;
    for (let i=Math.max(0,cx-1);i<=cx+1;i++) for (let j=cz-1;j<=cz+1;j++) {
      const p=power[i*N+(j+N)%N];
      if (p>base*.7 && (peak===base || p>peak)) {peak=p;x=i;z=j;}
    }
  }
  // Broad noise or a smooth field has no trustworthy row period.
  if (peak<count*42000 || peak<total*(vine?.02:.045)) return null;
  const at=(i,j)=>power[Math.abs(i)*N+((i<0?-j:j)+N)%N];
  // Interpolate the peak of the Hann lobe in log power.
  const offset=(l,r)=>{
    const a=Math.log(Math.max(1,l)/peak),b=Math.log(Math.max(1,r)/peak);
    return Math.max(-.5,Math.min(.5,(a-b)/(2*(a+b)||1)));
  };
  const u=x+offset(at(x-1,z),at(x+1,z)),v=z+offset(at(x,z-1),at(x,z+1));
  if (Math.hypot(u,v)<lo-.2 || Math.hypot(u,v)>hi+.2) return null;
  const angle=Math.round(-Math.atan2(v,u)*180/Math.PI);
  const yaw=(Math.abs(angle%90)<=1 || Math.abs(angle%90)>=89?Math.round(angle/90)*90:angle);
  return {yaw:((yaw+180)%180)*Math.PI/180,across:Math.round(span/Math.hypot(u,v)*10)/10,
    ...canopy(hist,green,count*N*N)};
}
