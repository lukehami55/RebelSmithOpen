// Swept body and vegetation for the target game. The arena still owns rays and floors.
import {boxOf,discOverlap,segmentHit} from '../game/physics/shapes.js';
import {CROP_BEDS} from '../gen/vegetation/crop-forms.js';
import {LOW as HERBS} from '../gen/vegetation/bushes.js';
import {crownDensity,crownOf} from './crowns.js';

const CELL=12,CACHE=160,PLANT_REACH=24;
const LOW=new Set(['mulch',...HERBS]);
const LEVEL=[0,1,0],SOFT={bounce:.035,grip:1.35,dig:.65,keep:.15},EPS=.001;
const RING=Array.from({length:8},(_,i)=>[Math.cos(i*Math.PI/4),Math.sin(i*Math.PI/4)]);
const overlap={depth:0,nx:0,nz:0};
const dot=(ax,ay,az,bx,by,bz)=>ax*bx+ay*by+az*bz;

function plantOf(p) {
  const crop=Object.hasOwn(CROP_BEDS,p.name.replace(/End$/,''));
  const low=p.height<.35 && LOW.has(p.name),hard=p.name==='rock',bed=p.name==='hedge' || crop;
  const r=p.radius*(crop?.61:bed?.86:hard?.90:.83);
  return {...p,r,ry:p.height*(bed?.68:.56),cy:p.y+p.height*(bed?.27:.34),low,hard};
}

/** Distance along a ray to the plant's core. All dimensions are in metres. */
function plantHit(p,x,y,z,dx,dy,dz,max) {
  const a=(x-p.x)/p.r,b=(y-p.cy)/p.ry,c=(z-p.z)/p.r,u=dx/p.r,v=dy/p.ry,w=dz/p.r;
  const start=dot(a,b,c,a,b,c)-1,along=dot(a,b,c,u,v,w),rate=dot(u,v,w,u,v,w);
  if (along>=0) return null;
  const disc=along*along-rate*start;
  if (disc<0) return null;
  const t=Math.max(0,(-along-Math.sqrt(disc))/rate);
  if (t>max) return null;
  const nx=(a+u*t)/p.r,ny=(b+v*t)/p.ry,nz=(c+w*t)/p.r,l=Math.hypot(nx,ny,nz);
  return l?{t,nx:nx/l,ny:ny/l,nz:nz/l,soft:!p.hard}:null;
}

function outward(c,x,y,z,hit) {
  if (!c || !discOverlap(c,x,z,EPS,overlap)) return;
  const top=c.y1-y,bottom=y-c.y0;
  if (top<overlap.depth && top<bottom) {hit.nx=hit.nz=0;hit.ny=1;}
  else if (bottom<overlap.depth) {hit.nx=hit.nz=0;hit.ny=-1;}
  else {hit.nx=overlap.nx;hit.ny=0;hit.nz=overlap.nz;}
}

export function createContact(ball,arena,onObstacle=null) {
  const {env,view}=arena,R=ball.width ?? ball.radius,H=ball.radius,skin=.0002+R*.015;
  const plants=new Map(),trees=new Map(),found=[],rays=[],samples=[],soup=view.solids.soup?.();
  const contact={t:0,nx:0,ny:0,nz:0,push:0,onTop:false,response:null},lie={x:0,y:0,z:0};
  const bound=(ball.disc?Math.hypot(R,H):Math.max(R,ball.length/2 || 0))+skin;
  let pending=view.solids.pending,space=null;
  view.onTile?.(()=>{plants.clear();trees.clear();rays.length=0;space=null;});

  function nearby(cache,x,z) {
    const i=Math.floor(x/CELL),j=Math.floor(z/CELL),key=i+','+j;
    let list=cache.get(key);
    if (list) return list;
    const px=(i+.5)*CELL,pz=(j+.5)*CELL,reach=CELL*Math.SQRT1_2+R+.75;
    if (cache===plants) list=(view.source?.plants?.shrubs(px,pz,reach+PLANT_REACH) ?? []).filter(p=>
      p.radius>0 && p.height>0 && Math.hypot(Math.max(0,Math.abs(p.x-px)-CELL/2),Math.max(0,Math.abs(p.z-pz)-CELL/2))<p.radius+R+1
    ).map(plantOf);
    else {
      view.solids.crowns(px,pz,reach,found);
      list=found.map(t=>crownOf(t,t.gy ?? view.groundAt(t.x,t.z)?.y ?? 0));
    }
    if (cache.size>=CACHE) cache.delete(cache.keys().next().value);
    cache.set(key,list);
    return list;
  }

  function put(k,x,y,z,dx,dy,dz) {
    const p=samples[k] ?? (samples[k]={});
    const lead=dot(x,y,z,dx,dy,dz),front=Math.max(0,lead);
    p.x=x-dx*front;p.y=y-dy*front;p.z=z-dz*front;p.lead=front;
  }

  function body(dx,dy,dz,plane,s) {
    const n=discNormal(plane,s);
    let ux=n[1]*dz-n[2]*dy,uy=n[2]*dx-n[0]*dz,uz=n[0]*dy-n[1]*dx;
    let l=Math.hypot(ux,uy,uz);
    if (l<1e-5) {ux=dz;uy=0;uz=-dx;l=Math.hypot(ux,uz);if (l<1e-5) {ux=1;uz=0;l=1;}}
    ux/=l;uy/=l;uz/=l;
    const vx=dy*uz-dz*uy,vy=dz*ux-dx*uz,vz=dx*uy-dy*ux;
    let k=0;
    if (!ball.disc) {
      const L=ball.oval && s?.mode==='air' && !s.bounces?ball.length/2:R;
      put(k++,dx*L,dy*L,dz*L,dx,dy,dz);
      for (const ring of [.67,.97]) for (const [a,b] of RING) {
        const lead=L*Math.sqrt(1-ring*ring),u=R*ring*a,v=R*ring*b;
        put(k++,ux*u+vx*v+dx*lead,uy*u+vy*v+dy*lead,uz*u+vz*v+dz*lead,dx,dy,dz);
      }
    } else {
      const fx=uy*n[2]-uz*n[1],fy=uz*n[0]-ux*n[2],fz=ux*n[1]-uy*n[0],cap=dot(n[0],n[1],n[2],dx,dy,dz);
      for (const side of [0,-.67,.67,-.98,.98]) {
        const u=side*R,f=R*Math.sqrt(1-side*side),x=ux*u,y=uy*u,z=uz*u;
        for (const h of [0,-H,H]) put(k++,x+fx*f+n[0]*h,y+fy*f+n[1]*h,z+fz*f+n[2]*h,dx,dy,dz);
        if (Math.abs(cap)>.08) {
          const h=Math.sign(cap)*H;
          put(k++,x+n[0]*h,y+n[1]*h,z+n[2]*h,dx,dy,dz);
          put(k++,x-fx*f+n[0]*h,y-fy*f+n[1]*h,z-fz*f+n[2]*h,dx,dy,dz);
        }
      }
    }
    return k;
  }

  function discNormal(plane,s) {
    return ball.disc && s?.mode!=='roll' && !s?.bounces && (plane[0] || plane[2])?plane:LEVEL;
  }

  function support(k,dx,dy,dz,plane,s,{nx,ny,nz}) {
    if (ball.disc) {
      const n=discNormal(plane,s),ax=dot(nx,ny,nz,n[0],n[1],n[2]),x=nx-ax*n[0],y=ny-ax*n[1],z=nz-ax*n[2];
      const radial=Math.hypot(x,y,z),r=radial>1e-6?R/radial:0,h=Math.abs(ax)>1e-6?Math.sign(ax)*H:0;
      put(k,-x*r-h*n[0],-y*r-h*n[1],-z*r-h*n[2],dx,dy,dz);
    } else {
      const L=ball.oval && s?.mode==='air' && !s.bounces?ball.length/2:R;
      const a=dot(nx,ny,nz,dx,dy,dz),e=a*(L*L-R*R),r=R*R,l=Math.sqrt(r+a*e);
      put(k,-(nx*r+dx*e)/l,-(ny*r+dy*e)/l,-(nz*r+dz*e)/l,dx,dy,dz);
    }
    return samples[k];
  }

  function rayAt(k,x,y,z,dx,dy,dz,reach,step) {
    let ray=rays[k];
    if (ray) {
      const gx=x-ray.x,gy=y-ray.y,gz=z-ray.z,along=dot(gx,gy,gz,ray.dx,ray.dy,ray.dz);
      const heading=dot(dx,dy,dz,ray.dx,ray.dy,ray.dz),drift=Math.max(0,gx*gx+gy*gy+gz*gz-along*along);
      const slack=Math.max(.003,R*.14);
      if (heading>.9995 && along>=-EPS && along+reach<=ray.length && drift+2*(1-heading)*reach*reach<slack*slack) {
        const h=ray.hit;
        if (!h) return null;
        const face=-dot(dx,dy,dz,h.nx,h.ny,h.nz);
        if (face>EPS && !h.collider?.gone) {
          const t=(h.t*-dot(ray.dx,ray.dy,ray.dz,h.nx,h.ny,h.nz)+dot(gx,gy,gz,h.nx,h.ny,h.nz))/face;
          // An old plane is enough to say it is still ahead. Recheck the actual edge before striking.
          if (t>reach || drift<1e-12 && heading>1-1e-12 && t>=0) return t<=reach?{...h,t}:null;
        }
      }
    }
    const length=reach+step*6+.07;
    let hit=env.solid(x,y,z,dx,dy,dz,length);
    hit=walled(x,y,z,dx,dy,dz,hit?hit.t:length) ?? hit;
    if (hit?.t===0 && !hit.triangle && !hit.instance) outward(hit.collider,x,y,z,hit);
    if (hit && -dot(dx,dy,dz,hit.nx,hit.ny,hit.nz)<=EPS) {rays[k]=null;return null;}
    rays[k]={x,y,z,dx,dy,dz,length,hit};
    return hit;
  }

  // Yard walls and fences drawn as close detail are not among the indexed triangles: their bodies stand for them.
  const edge={nx:0,ny:0,nz:0};
  function walled(x,y,z,dx,dy,dz,max) {
    let best=null;
    for (const c of view.colliders?.(x+dx*max/2,z+dz*max/2,max/2+.5) ?? []) {
      if (c.gone || c.kind!=='fence' || c.type!=='prism') continue;
      const t=segmentHit(c,x,y,z,x+dx*max,y+dy*max,z+dz*max,best?best.t/max:1,edge);
      if (t>0) best={t:t*max,nx:edge.nx,ny:edge.ny,nz:edge.nz,kind:'fence',collider:c};
    }
    return best;
  }
  function hasSolid(x,y,z,dx,dy,dz,step) {
    if (!soup) return true;
    const x1=x+dx*step,y1=y+dy*step,z1=z+dz*step;
    const a=Math.min(x,x1)-bound,b=Math.min(y,y1)-bound,c=Math.min(z,z1)-bound;
    const p=Math.max(x,x1)+bound,q=Math.max(y,y1)+bound,r=Math.max(z,z1)+bound;
    if (space && a>=space.a && b>=space.b && c>=space.c && p<=space.p && q<=space.q && r<=space.r) return space.solid;
    const n=Math.max(.25,step*5),slack=.14;
    const a0=a+Math.min(0,dx*n)-slack,b0=b+Math.min(0,dy*n)-slack,c0=c+Math.min(0,dz*n)-slack;
    const p0=p+Math.max(0,dx*n)+slack,q0=q+Math.max(0,dy*n)+slack,r0=r+Math.max(0,dz*n)+slack;
    soup.clear();
    view.solids.gather(a0,b0,c0,p0,q0,r0,soup);
    const solid=soup.count>0 || view.colliders((a0+p0)/2,(c0+r0)/2,Math.max(p0-a0,r0-c0)/2).some(o=>{
      if (o.gone || o.y0>q0 || o.y1<b0) return false;
      const [x0,z0,x1,z1]=boxOf(o);
      return x0<=p0 && x1>=a0 && z0<=r0 && z1>=c0;
    });
    space={a:a0,b:b0,c:c0,p:p0,q:q0,r:r0,solid};
    return solid;
  }

  function solid(x,y,z,dx,dy,dz,max,plane=LEVEL,s=null) {
    if (s && s.time<=1/240) {lie.x=x;lie.y=y;lie.z=z;}
    if (pending!==view.solids.pending || s && s.time<=1/240) {pending=view.solids.pending;rays.length=0;space=null;}
    const step=Math.max(0,max-H*4),near=nearby(plants,x,z),reach=bound+step;
    const built=hasSolid(x,y,z,dx,dy,dz,step);
    const planted=near.some(p=>!p.low && Math.abs(y-p.cy)<=p.ry+reach && Math.abs(x-p.x)<=p.r+reach && Math.abs(z-p.z)<=p.r+reach);
    if (!built && !planted) return null;
    const count=body(dx,dy,dz,plane,s);
    const margin=bound*.22;
    let free=step+margin,best=null;
    if (built) for (let k=0;k<count;k++) {
      const p=samples[k],hit=rayAt(k,x+p.x,y+p.y,z+p.z,dx,dy,dz,step+p.lead+skin+margin,step);
      if (!hit) continue;
      const t=hit.t-p.lead-skin;
      if (t<=free) {free=t;best=hit;}
    }
    // A surface that spans two samples may first meet the shoulder between them.
    if (best) {
      const p=support(count,dx,dy,dz,plane,s,best),hit=rayAt(count,x+p.x,y+p.y,z+p.z,dx,dy,dz,Math.max(0,free+p.lead+skin),step);
      if (hit && hit.t-p.lead-skin<free) {free=hit.t-p.lead-skin;best=hit;}
    }
    if (free>step) {free=step;best=null;}
    if (planted) for (const p of near) {
      if (p.low || fromPlant(p,s) || Math.abs(y-p.cy)>p.ry+reach || Math.abs(x-p.x)>p.r+reach || Math.abs(z-p.z)>p.r+reach) continue;
      for (let k=0;k<count;k++) {
        const s=samples[k],hit=plantHit(p,x+s.x,y+s.y,z+s.z,dx,dy,dz,Math.max(0,free+s.lead+skin));
        if (!hit || -dot(dx,dy,dz,hit.nx,hit.ny,hit.nz)<=EPS) continue;
        const t=hit.t-s.lead-skin;
        if (t<free) {free=t;best=hit;}
      }
    }
    if (!best) return null;
    const face=-dot(dx,dy,dz,best.nx,best.ny,best.nz);
    contact.nx=best.nx;contact.ny=best.ny;contact.nz=best.nz;
    contact.t=free+H/Math.max(.15,face);contact.response=best.soft?SOFT:null;contact.onTop=best.ny>(best.soft?.45:.65);
    contact.push=best.soft?0:Math.min(bound*.45,Math.max(0,-free*face));
    onObstacle?.(best.soft?'vegetation':best.kind ?? 'solid',s);
    return contact;
  }

  // A lie already in the outer foliage needs room for the stroke to leave it.
  function fromPlant(p,s) {
    return s && s.time<.19 && !p.hard && !p.low && Math.abs(lie.y-p.cy)<p.ry+H+.025 &&
      Math.hypot(lie.x-p.x,lie.z-p.z)<p.radius+R;
  }

  function foliage(ax,ay,az,x,y,z,plane=LEVEL,s=null) {
    const n=discNormal(plane,s);
    const h=ball.disc?H*Math.abs(n[1])+R*Math.sqrt(Math.max(0,1-n[1]*n[1])):H;
    const r=R*.6,mx=(ax+x)/2,my=(ay+y)/2,mz=(az+z)/2;
    let density=0;
    for (const c of nearby(trees,mx,mz)) {
      if (s && s.time<.19 && crownDensity(c,lie.x,lie.y,lie.z,r,h)>.2) continue;
      const f=Math.max(crownDensity(c,mx,my,mz,r+.10,h),crownDensity(c,x,y,z,r+.10,h));
      density=Math.max(density,Math.min(1,f*3.2)*(c.cone?1.5:1));
    }
    for (const p of nearby(plants,mx,mz)) {
      if (p.hard || fromPlant(p,s) || Math.abs(my-p.cy)>p.ry+h || Math.abs(mx-p.x)>p.radius+r || Math.abs(mz-p.z)>p.radius+r) continue;
      const a=(mx-p.x)/(p.radius+r),b=(my-p.cy)/(p.ry+h),c=(mz-p.z)/(p.radius+r);
      density=Math.max(density,Math.max(0,1-dot(a,b,c,a,b,c))*(p.low?.035:.85));
    }
    if (density>.1) onObstacle?.('foliage',s);
    return density;
  }
  return {...env,solid,foliage};
}
