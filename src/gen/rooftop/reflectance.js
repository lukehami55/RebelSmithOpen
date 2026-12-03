import {contains,overlapsRect} from './geometry.js';

// Within a single roof compare the two visible bands and the IR response on
// both sides of straight module edges. This also reads pale laminates whose
// individual seams split the connected colour mask.
export function reflectanceArrays(im,f,box,step,nx,nz,mask,local,holes,prior,samples) {
  let hits=0;for (const c of mask) hits+=c===1;
  if (hits<17 || hits>mask.length*.82 || nx*nz>3600) return [];
  const pad=3,W=nx+2*pad,H=nz+2*pad,size=W*H;
  const l=new Float32Array(size),blue=new Float32Array(size),ir=new Float32Array(size),roof=new Uint8Array(size),scratch=[];
  for (let j=0;j<H;j++) for (let i=0;i<W;i++) {
    const k=i+j*W,cell=(j-pad)*nx+i-pad;
    if (i>=pad && i<nx+pad && j>=pad && j<nz+pad && samples.valid[cell]) {
      roof[k]=1;l[k]=samples.tone[cell];blue[k]=samples.hue[cell];ir[k]=samples.infra[cell];continue;
    }
    const u=box[0]+(i-pad+.5)*step,v=box[1]+(j-pad+.5)*step,[x,z]=f.world(u,v),c=im.color(x,z,scratch);
    if (!c) continue;
    roof[k]=contains(local,holes,u,v);l[k]=(c[0]+2*c[1]+c[2])/4;blue[k]=c[2]-c[0];ir[k]=im.ndvi?.(x,z) ?? 0;
  }
  const props=[];
  const templates=[[3,2],[2,3],[4,2],[2,4],[3,3],[5,3],[3,5],[6,2],[2,6],[7,3],[3,7]].map(([a,b])=>{
    const cu=Math.max(1,Math.round(a*.6)),cv=Math.max(1,Math.round(b*.6));
    return {a,b,offsets:[-cu-cv*W,cu-cv*W,-cu+cv*W,cu+cv*W],edges:[[a+2,cv*W],[-a-2,cv*W],[(b+2)*W,cu],[-(b+2)*W,cu]]};
  });
  const corners=(buf,k,o)=>(buf[k]+buf[k+o[0]]+buf[k+o[1]]+buf[k+o[2]]+buf[k+o[3]])*.2;
  const sideMean=(buf,k,d)=>(buf[k-d]+buf[k]+buf[k+d])/3;
  for (let j=pad;j<H-pad;j+=2) for (let i=pad;i<W-pad;i+=2) {
    const k=j*W+i;
    if (!roof[k] || !mask[(j-pad)*nx+i-pad] || ir[k]>.17 || blue[k]<-14) continue;
    for (const {a,b,offsets,edges} of templates) {
      if (i-a-2<0 || i+a+2>=W || j-b-2<0 || j+b+2>=H) continue;
      let lo=l[k],hi=lo,valid=true;
      for (const off of offsets) {
        const q=k+off;
        if (!roof[q] || ir[q]>.17) {valid=false;break;}
        lo=Math.min(lo,l[q]);hi=Math.max(hi,l[q]);
      }
      if (!valid || hi-lo>49) continue;
      const value=corners(l,k,offsets),colour=corners(blue,k,offsets),nd=corners(ir,k,offsets);
      if (value<32 || value>194) continue;
      let sides=0,inside=0,score=0,edgeND=0;
      for (const [off,along] of edges) {
        const e=k+off,delta=sideMean(l,e,along)-value;
        if (delta<15) continue;
        const contrast=sideMean(ir,e,along)-nd;
        if (colour-sideMean(blue,e,along)<7 && contrast<.066) continue;
        edgeND+=contrast;sides++;if (roof[e-along]+roof[e]+roof[e+along]>=2) inside++;score+=Math.min(48,delta);
      }
      if (sides<3 || inside<2 || sides===3 && (score<87 || inside<3 && colour<13)) continue;
      if (nd<-.12 && (sides<4 || edgeND/sides<.055 || score<150)) continue;
      let left=a,right=-a,top=b,bottom=-b,n=0;
      const good=q=>l[q]<value+20 && blue[q]>colour-11 && ir[q]<nd+.095;
      for (let y=-b;y<=b;y++) {
        let count=0;for(let x=-a;x<=a;x++) if(good(k+y*W+x)) count++;
        if (count>(2*a+1)*.48) {top=Math.min(top,y);bottom=y;n+=count;}
      }
      for (let x=-a;x<=a;x++) {
        let count=0;for(let y=top;y<=bottom;y++) if(good(k+y*W+x)) count++;
        if (count>(bottom-top+1)*.53) {left=Math.min(left,x);right=x;}
      }
      const w=(right-left+.6)*step,d=(bottom-top+.6)*step;
      if (Math.min(w,d)<1.2 || n*step*step<7 || n*step*step<w*d*.72) continue;
      const u=box[0]+(i-pad+.5+(left+right)/2)*step,v=box[1]+(j-pad+.5+(top+bottom)/2)*step;
      const [x,z]=f.world(u,v);props.push({x,z,u,v,w,d,angle:f.angle,blue:colour>22,score:score+w*d*.45,type:'solar',confidence:.84});
    }
  }
  const out=[];
  for (const p of props.sort((a,b)=>b.score-a.score)) {
    if (prior.some(q=>q.type==='solar' && overlapsRect(p,q,.3)) || out.some(q=>overlapsRect(p,q,.3))) continue;
    out.push(p);if (out.length===6) break;
  }
  return out;
}
