// Unmapped equipment. The metre grid is already built by the vehicle
// survey. A raised deck and roof give a mixture of both height bands
// above an exposed safety bed. Cars usually have only the lower one.
import {fitBed,inYard,playSites} from './play-sites.js';
import {depthInside,lineDistance,rectFrame} from './geometry.js';

function returns(g,i,j) {
  let high=0,low=0,sx=0,sz=0,n=0,both=0,through=0;
  const points=[];
  for (let v=j-5;v<=j+5;v++) for (let u=i-5,k=v*g.cols+u;u<=i+5;u++,k++) {
    if (!g.tall[k] && !g.car[k] || (u-i)**2+(v-j)**2>26) continue;
    const x=g.bounds[0]+u+.5,z=g.bounds[1]+v+.5;
    points.push([x,z]);sx+=x;sz+=z;n++;
    if (g.bare?.[k]) through++;
    if (g.tall[k]) high++;
    if (g.car[k]) low++;
    if (g.tall[k] && g.car[k]) both++;
  }
  if (high<3 || low<5 || n<9 || n>58 || high>3*low) return null;
  const f=rectFrame(points);
  if (f.hv<1.1 || f.hu<1.6) return null;
  return {x:sx/n,z:sz/n,score:n+both*2,high,low,both,through,f};
}

// A second reading for faded, unpainted beds. A bare patch or a tree
// over sand is insufficient. Look for ground beneath the raised parts
// and a transition from the bed to the surrounding grass or pavement.
function edge(tile,q,c,red,green,blue) {
  let different=0,grass=0,paved=0;
  for (let i=0;i<24;i++) {
    const a=i*Math.PI/12,x=q.x+12*Math.cos(a),z=q.z+12*Math.sin(a);
    if (!tile.imagery.color(x,z,c)) continue;
    const v=tile.imagery.ndvi(x,z);
    if (v==null) continue;
    if (v>.22) grass++;
    else if (Math.max(...c)-Math.min(...c)<20 && c[1]>77 && c[1]<198) paved++;
    if (Math.abs(c[0]-red)+Math.abs(c[1]-green)+Math.abs(c[2]-blue)>83) different++;
  }
  // In leaf-off imagery a continuous colour step can be clearer than
  // the vegetation signal. Still require exposed grass on that ring.
  return different>=10 && (grass>=7 || !q.park && paved>=6 || different>=18 && grass>=3);
}

function surface(tile,q) {
  let total=0,paint=0,highBlue=0,teal=0,rich=0,buff=0,shade=0;
  const c=[0,0,0];
  let red=0,green=0,blue=0;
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
    red+=r;green+=g;blue+=b;total++;
  }
  const rubber=teal>=42 && teal>total*.5 && (rich>=6 || paint>=3);
  if (shade>40) return null;
  const painted=paint>=5 && (buff>=35 || teal>=28);
  if (!rubber && !(total>=83 && painted)) {
    if (total<87 || buff<69 || shade>21 || q.score<22 || q.high<4 || q.low<6 ||
        q.through<5 || q.both<2 && q.score<28 || !edge(tile,q,c,red/total,green/total,blue/total)) return null;
  }
  // Colour confined to the raised cluster (rather than a whole teal
  // carpet) supports an overhead canopy.
  q.canopy=paint>=28 && highBlue>=24 && teal<total*.65 && q.high>=8;
  return teal>buff?'rubber-teal':buff>38?'woodchips-blond':'rubber-black';
}

export function findPlay(tile,known) {
  const v=tile.vectors,g=tile.lidar?.vehicles;
  if (!g || !tile.imagery || g.step!==1) return [];
  const [w,n,e,s]=tile.bounds,picks=[];
  for (const ground of playSites(tile)) {
    const [l,t,r,b]=ground.box,west=Math.max(l,w-32),north=Math.max(t,n-32),east=Math.min(r,e+32),south=Math.min(b,s+32);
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
      if (q && inYard(q,ground,v)) {q.ground=ground;q.park=ground.kind==='park' || ground.kind==='recreation_ground';picks.push(q);}
    }
  }
  if (!picks.length) return [];
  const blocked=[...(v.nearBuildings ?? []),...(v.water ?? []),...(v.parking ?? []),...(v.pools ?? []),...known];
  const ok=(q,r)=>p=>!p.box || q.x>=p.box[0]-r && q.x<=p.box[2]+r && q.z>=p.box[1]-r && q.z<=p.box[3]+r;
  const out=[];
  picks.sort((a,b)=>b.score-a.score || a.x-b.x || a.z-b.z);
  for (let i=0;i<picks.length;i++) {
    const q=picks[i];
    // Local maxima only. The answer at a seam cannot depend on a chain
    // of suppressions that starts outside the neighbour's survey.
    let best=true;
    for (let k=0;k<i;k++) if ((q.x-picks[k].x)**2+(q.z-picks[k].z)**2<14*14) {best=false;break;}
    if (!best || q.x<w-13 || q.x>e+13 || q.z<n-13 || q.z>s+13) continue;
    const frame=fitBed(q,q.ground,v.paths ?? []);
    if (!frame) continue;
    const {x,z,hu,hv}=frame,reach=Math.hypot(hu,hv),near=ok(frame,reach+5);
    if (blocked.some(p=>near(p) && depthInside(x,z,p)>-Math.max(9,reach)) ||
        (v.roads ?? []).some(p=>near(p) && lineDistance(x,z,p.points)<Math.max(10,reach+(p.width ?? 7)*.5)) ||
        (v.barriers ?? []).some(p=>near(p) && lineDistance(x,z,p.points)<reach)) continue;
    const finish=surface(tile,q);
    if (!finish) continue;
    const outer=frame.rect(-hu,-hv,hu,hv);
    out.push({id:'survey '+x+','+z,frame,home:[x,z],shape:{outer,holes:[]},area:4*hu*hv,region:tile.region,finish,
      seen:true,measured:true,canopy:q.canopy});
  }
  return out;
}
