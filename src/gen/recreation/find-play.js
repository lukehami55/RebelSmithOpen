// Unmapped equipment. The metre grid is already built by the vehicle
// survey. A raised deck and roof give a mixture of both height bands
// above an exposed safety bed. Cars usually have only the lower one.
import {areaOf,depthInside,lineDistance,makeFrame,rectFrame} from './geometry.js';

function returns(g,i,j) {
  let high=0,low=0,sx=0,sz=0,n=0,both=0;
  const points=[];
  for (let v=j-5;v<=j+5;v++) for (let u=i-5,k=v*g.cols+u;u<=i+5;u++,k++) {
    if (!g.tall[k] && !g.car[k] || (u-i)**2+(v-j)**2>26) continue;
    const x=g.bounds[0]+u+.5,z=g.bounds[1]+v+.5;
    points.push([x,z]);sx+=x;sz+=z;n++;
    if (g.tall[k]) high++;
    if (g.car[k]) low++;
    if (g.tall[k] && g.car[k]) both++;
  }
  if (high<3 || low<5 || n<9 || n>58 || high>3*low) return null;
  const f=rectFrame(points);
  if (f.hv<1.1 || f.hu<1.6) return null;
  return {x:sx/n,z:sz/n,score:n+both*2,high,low,f};
}

function surface(tile,q) {
  let total=0,paint=0,highBlue=0,teal=0,rich=0,buff=0,shade=0;
  const c=[0,0,0];
  for (let j=-6;j<=6;j++) for (let i=-6;i<=6;i++) {
    const x=q.x+i,z=q.z+j;
    if (i*i+j*j>40 || !tile.imagery.color(x,z,c)) continue;
    const [r,g,b]=c,v=tile.imagery.ndvi(x,z);
    if (v==null || v>.18) continue;
    if (b>r+42 && g>r+33) rich++;
    if (i*i+j*j<21 && (b-r>27 && b-g>8 && b>80 || r-g>32 && r-b>44 && r>122)) paint++;
    if (i*i+j*j<21 && b-r>32 && b-g>13 && b>80) highBlue++;
    if (g<70) {shade++;continue;}
    if (b-r>16 && g-r>14 && b>=g-13) teal++;
    if (r-b>=12 && r>=g && g>b && g>=100) buff++;
    total++;
  }
  const rubber=teal>=42 && teal>total*.5 && (rich>=6 || paint>=3),wood=buff>=76 && q.score>=31 && q.park;
  if (shade>40 || !(rubber || total>=83 && (wood || paint>=5 && (buff>=35 || teal>=28)))) return null;
  // Colour confined to the raised cluster (rather than a whole teal
  // carpet) supports an overhead canopy.
  q.canopy=paint>=28 && highBlue>=24 && teal<total*.65 && q.high>=8;
  return teal>buff?'rubber-teal':buff>38?'woodchips-blond':'rubber-black';
}

export function findPlay(tile,known) {
  const v=tile.vectors,g=tile.lidar?.vehicles;
  if (!g || !tile.imagery || g.step!==1) return [];
  const [w,n,e,s]=tile.bounds,picks=[];
  for (const ground of v.grounds ?? []) {
    if (!/^(school|schoolyard|park|recreation_ground)$/.test(ground.kind) || areaOf(ground)<400) continue;
    const [l,t,r,b]=ground.box,west=Math.max(l,w-26),north=Math.max(t,n-26),east=Math.min(r,e+26),south=Math.min(b,s+26);
    // Fixed lattice, including the neighbouring tile's candidates.
    for (let z=Math.ceil(north/4)*4;z<south;z+=4) for (let x=Math.ceil(west/4)*4;x<east;x+=4) {
      const i=Math.floor(x-g.bounds[0]),j=Math.floor(z-g.bounds[1]);
      if (i<6 || j<6 || i+6>=g.cols || j+6>=g.rows) continue;
      let hit=false;
      for (let a=j-2;a<=j+2 && !hit;a++) {
        const k=a*g.cols+i;
        hit=Boolean(g.tall[k-2] || g.tall[k-1] || g.tall[k] || g.tall[k+1] || g.tall[k+2]);
      }
      if (!hit) continue;
      const q=returns(g,i,j);
      if (q && depthInside(q.x,q.z,ground)>6) {q.park=ground.kind==='park';picks.push(q);}
    }
  }
  if (!picks.length) return [];
  const blocked=[...(v.nearBuildings ?? []),...(v.water ?? []),...(v.parking ?? []),...(v.pools ?? []),...known];
  const ok=(q,r)=>p=>q.x>=p.box[0]-r && q.x<=p.box[2]+r && q.z>=p.box[1]-r && q.z<=p.box[3]+r;
  const out=[];
  picks.sort((a,b)=>b.score-a.score || a.x-b.x || a.z-b.z);
  for (let i=0;i<picks.length;i++) {
    const q=picks[i],{x,z,f}=q;
    // Local maxima only. The answer at a seam cannot depend on a chain
    // of suppressions that starts outside the neighbour's survey.
    let best=true;
    for (let k=0;k<i;k++) if ((x-picks[k].x)**2+(z-picks[k].z)**2<14*14) {best=false;break;}
    if (!best || x<w-11 || x>e+11 || z<n-11 || z>s+11) continue;
    const near=ok(q,10);
    if (blocked.some(p=>near(p) && depthInside(x,z,p)>-9) ||
        (v.roads ?? []).some(p=>near(p) && lineDistance(x,z,p.points)<10) ||
        (v.paths ?? []).some(p=>near(p) && lineDistance(x,z,p.points)<3)) continue;
    const finish=surface(tile,q);
    if (!finish) continue;
    const frame=makeFrame(x,z,f.ux,f.uz,Math.min(8,f.hu+3.5),Math.min(7,f.hv+3.5));
    const {hu,hv}=frame,outer=frame.rect(-hu,-hv,hu,hv);
    out.push({id:'survey '+x+','+z,frame,home:[x,z],shape:{outer,holes:[]},area:4*hu*hv,region:tile.region,finish,
      seen:true,measured:true,canopy:q.canopy});
  }
  return out;
}
