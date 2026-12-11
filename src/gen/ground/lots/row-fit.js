// A row is one tangent or one circular arc. Choose a standard bay and repeat it, at one
// pitch and phase per uninterrupted run. The image is sampled in metres in the row's frame.
// t runs along the row, q across it. Positive q points to the heads of the cars.
import {BLOCK} from '../../../data/imagery.js';
import {photoOf} from './grid.js';

const STEP=1/3,TAU=2*Math.PI,DEG=Math.PI/180;
const clamp=v=>Math.max(0,Math.min(1,v));

/** Sample the car band, a strip of aisle behind it, and thin light separators.
 * A dark or coloured car and a white car both vote for a centre. A narrow white
 * stripe on paving votes for a boundary, half a period away. */
export function rowRead(frame,start,end,imagery,base) {
  const rgb=[0,0,0],cols=[];
  for (let i=0;i*STEP<=end-start;i++) {
    const t=start+i*STEP,{x,z,nx,nz}=frame(t),cells=[];
    let plant=0,car=0,aisle=0;
    for (let j=-5;j<=9;j++) {
      const q=j<0?j*.5-3:(j-4.5)*.5,a=x+q*nx,b=z+q*nz;
      const c=imagery.color(a,b,rgb),green=!c || (imagery.ndvi(a,b) ?? -1)>base.ndvi+.17;
      const L=c?(c[0]+c[1]+c[2])/3:0,tone=c?Math.max(...c)-Math.min(...c):0;
      const v=green?0:clamp(Math.max((Math.abs(L-base.L)-19)/32,(tone-31)/24));
      if (j<0) {aisle+=green?1:v;continue;}
      cells.push({v,L,q,green,paint:0});
      car+=v;
      if (green) plant++;
    }
    cols.push({t,cells,car:car/10,plant:plant/10,aisle:aisle/5});
  }
  for (let i=2;i<cols.length-2;i++) {
    const col=cols[i];
    for (let j=0;j<10;j++) {
      const p=col.cells[j],a=cols[i-2].cells[j],b=cols[i+2].cells[j];
      if (p.green || a.green || b.green || Math.abs(a.L-base.L)>24 || Math.abs(b.L-base.L)>24) continue;
      const ridge=p.L-Math.max(a.L,b.L);
      p.paint=clamp((ridge-4)/14)*clamp((p.L-base.L-3)/12);
    }
  }
  return cols;
}

// Project the band on a comb of stripes. Weight directions by agreement of the
// near and far ends of a bay: a slant needs more support than the square case.
function comb(cols) {
  let best=null;
  const n=cols.length,w=new Float32Array(10*n);
  for (let j=0;j<10;j++) for (let i=0;i<n;i++) {
    const p=cols[i].cells[j];
    w[j*n+i]=p.green?0:p.v-1.55*p.paint-.18;
  }
  // A positive and a negative slant have the same pitch. Project each
  // depth only once and rotate those sums in opposite directions.
  const re=new Float64Array(10),im=new Float64Array(10);
  for (const deg of [0,15,30,45]) {
    const sin=Math.cos(deg*DEG);
    for (let width=2.52;width<=3.001;width+=.03) {
      const pitch=width/sin,k=TAU/pitch,dx=Math.cos(k*STEP),dz=Math.sin(k*STEP);
      for (let j=0;j<10;j++) {
        let x=1,z=0,r=0,h=0;
        for (let i=j*n;i<(j+1)*n;i++) {
          r+=x*w[i];h+=z*w[i];
          const u=x*dx-z*dz;z=z*dx+x*dz;x=u;
        }
        re[j]=r;im[j]=h;
      }
      for (const angle of deg?[deg,-deg]:[0]) {
        const shear=Math.tan(angle*DEG);
        let x=0,z=0;
        for (let j=0;j<10;j++) {
          const a=-k*shear*cols[0].cells[j].q,c=Math.cos(a),s=Math.sin(a);
          x+=c*re[j]-s*im[j];z+=s*re[j]+c*im[j];
        }
        const score=Math.hypot(x,z)/(10*n)/(1+Math.abs(width-2.76)*.85+(angle ? .35 : 0));
        if (!best || score>best.score) best={pitch,angle,score,phase:(cols[0].t+Math.atan2(z,x)/k)%pitch,shear,sin};
      }
    }
  }
  return best;
}

/** A long blank aisle, or a planted median, breaks phase. An empty painted bay
 * belongs to the same run as its occupied neighbours. */
export function fitRows(cols,frame,{min=3,arc=false,wall=false,model=null}={}) {
  const out=[];
  function fit(part) {
    if (part.length<16) return;
    // A single step in brightness (e.g. the edge of a building shadow)
    // leaks into the comb on a short stretch. Require internal variation.
    let variation=0;
    for (let i=1;i<part.length;i++) variation+=Math.abs(part[i].car-part[i-1].car);
    if (variation<=1 && !part.some(c=>c.cells.some(p=>p.paint>.2))) return;
    const fit=model ?? comb(part),{pitch,angle,score,phase,shear,sin}=fit;
    const bins=new Map();
    for (const col of part) for (const p of col.cells) {
      const u=(col.t-p.q*shear-phase)/pitch,k=Math.round(u),d=Math.abs(u-k);
      let b=bins.get(k);
      if (!b) bins.set(k,b={n:0,plant:0,car:0,aisle:0,paint:0,mid:0});
      b.n++;b.plant+=+p.green;b.aisle+=col.aisle;b.car+=p.v;
      if (d>.32) b.paint+=p.paint;
      if (d<.26) b.mid+=p.v;
    }
    const cells=[];
    for (const k of [...bins.keys()].sort((a,b)=>a-b)) {
      const b=bins.get(k),n=pitch/STEP*10,t=phase+k*pitch;
      const car=b.car/n,plant=b.plant/n,paint=b.paint/n,aisle=b.aisle/b.n;
      const bad=b.n<n*(wall ? .8 : .47) || plant>.42 || aisle>.52;
      const seen=car>.155 && b.mid/n>.085 && car>aisle*.67 || paint>(model ? .018 : .038);
      const {x,z,ux,uz,nx,nz}=frame(t);
      const fx=(nx+shear*ux)*sin,fz=(nz+shear*uz)*sin;
      const stall={x,z,ux,uz,fx,fz,k,pitch,depth:Math.min(6.1,5.4/sin),angled:!!angle,slant:!!angle};
      cells.push({bad,seen,stall,car,paint,aisle,plant});
    }
    let run=[];
    function flush() {
      while (run.length && !run.at(-1).seen) run.pop();
      const n=run.length;
      if (n>=min) {
        const avg=key=>run.reduce((s,c)=>s+c[key],0)/n;
        const cars=run.filter(c=>c.car>.19).length;
        const strong=avg('paint')>(model ? .014 : .032) || cars>=Math.max(2,n*.28) && avg('car')>avg('aisle')+.09;
        if (strong && (arc || score>.031)) out.push({score,angle,stalls:run.map(c=>({...c.stall,support:c.seen}))});
      }
      run=[];
    }
    let gap=0;
    for (const cell of cells) {
      if (cell.bad || !cell.seen && gap>=3) {flush();gap=0;continue;}
      if (cell.seen || run.length) run.push(cell);
      gap=cell.seen?0:gap+1;
    }
    flush();
  }
  let start=-1,last=-1,plants=0;
  for (let i=0;i<cols.length;i++) {
    const c=cols[i];
    plants=c.plant>.53?plants+1:0;
    const support=wall?c.car>.5 && c.aisle<.2:c.car>.12 || c.cells.reduce((a,b)=>a+b.paint,0)>.75;
    if (start>=0 && (plants>=4 || i-last>(wall?9:32))) {fit(cols.slice(start,last+5));start=-1;}
    if ((support || model && c.cells.some(p=>p.paint>.16)) && c.plant<.5) {if (start<0) start=Math.max(0,i-4);last=i;}
  }
  if (start>=0) fit(cols.slice(start,last+5));
  return out;
}

// The tile source guarantees the blocks straddling each service way. A tile
// may have other photographs too. Never extend a fit into those extra blocks.
export function driveImage([w,n,e,s],imagery) {
  const x0=Math.floor((w-12)/BLOCK),z0=Math.floor((n-12)/BLOCK);
  const x1=Math.floor((e+12)/BLOCK),z1=Math.floor((s+12)/BLOCK),keys=[];
  for (let j=z0;j<=z1;j++) for (let i=x0;i<=x1;i++) {
    const b=imagery.blocks.get(i+','+j);
    if (!b) return null;
    keys.push(i+','+j+'='+photoOf(b));
  }
  const held=(x,z)=>x>=x0*BLOCK && x<(x1+1)*BLOCK && z>=z0*BLOCK && z<(z1+1)*BLOCK;
  return {signature:keys.join(','),color:(x,z,c)=>held(x,z)?imagery.color(x,z,c):null,
    ndvi:(x,z)=>held(x,z)?imagery.ndvi(x,z):null};
}
