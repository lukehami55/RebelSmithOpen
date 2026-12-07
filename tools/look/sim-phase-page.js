// Counts simulated 60 Hz frames with a visible obstruction inside the projectile.
export function auditPhase({id,ball,shots,conifers,after,stress}) {
  const {arena,start,makePlay}=window.sim,{view}=arena,play=makePlay(id,after);
  const {solids,source}=view,soup=solids.soup(),crowns=[],veg=new Map(),closest={x:0,y:0,z:0};
  const pos=[[0,0,0],[0,0,0],[0,0,0]],out={shots:0,frames:0,inside:0,geometry:0,plants:0,conifers:0,unrested:0,under:0,insideAtRest:0,stuck:0,wedged:0,water:0,lost:0,roof:0,msPerFrame:0,slowest:0,examples:[]};
  const eps=.001,short=ball.radius-eps,long=(ball.width ?? ball.length/2) || ball.radius;
  let seed=7,total=0,at={...start,y:start.y+ball.radius},origin=at;
  const random=()=>(seed=(seed*16807)%2147483647)/2147483647;

  function living(x,z) {
    const i=Math.floor(x/12),j=Math.floor(z/12),key=i+','+j;
    let entry=veg.get(key);
    if (entry) return entry;
    const px=(i+.5)*12,pz=(j+.5)*12;
    solids.crowns(px,pz,9,crowns);
    entry={
      plants:source.plants.shrubs(px,pz,22).filter(p=>p.height>.35 && p.radius>.06),
      cones:crowns.filter(c=>conifers.includes(c.species)).map(c=>({...c,y:c.gy ?? view.groundAt(c.x,c.z)?.y ?? 0})),
    };
    veg.set(key,entry);
    return entry;
  }

  function clip(poly,y,sign) {
    const fine=[];
    for (let k=0,j=poly.length-1;k<poly.length;j=k++) {
      const a=poly[j],b=poly[k],p=(a[1]-y)*sign,q=(b[1]-y)*sign;
      if ((p<0)!==(q<0)) {const f=p/(p-q);fine.push([a[0]+(b[0]-a[0])*f,y,a[2]+(b[2]-a[2])*f]);}
      if (q>=0) fine.push(b);
    }
    return fine;
  }

  function discTriangle() {
    // The disc is flat across the rim. Clip to its thickness before testing the circular footprint.
    const poly=clip(clip(pos,-.019,1),.0125,-1),r2=(ball.width-eps)**2;
    let inside=false;
    for (let k=0,j=poly.length-1;k<poly.length;j=k++) {
      const [ax,,az]=poly[j],[bx,,bz]=poly[k],dx=bx-ax,dz=bz-az;
      const f=Math.max(0,Math.min(1,-(ax*dx+az*dz)/(dx*dx+dz*dz || 1)));
      if ((ax+dx*f)**2+(az+dz*f)**2<r2) return true;
      if ((az>0)!==(bz>0) && ax-az*dx/dz>0) inside=!inside;
    }
    return inside;
  }

  function geometry(s,r,h,nx,ny,nz) {
    const {x,y,z}=s;
    soup.clear();
    solids.gather(x-r,y-h,z-r,x+r,y+h,z+r,soup);
    if (!soup.count) return false;
    let ux=nz,uz=-nx,l=Math.hypot(ux,uz);
    if (l<.00001) {ux=1;uz=0;l=1;}
    ux/=l;uz/=l;
    const vx=ny*uz,vy=nz*ux-nx*uz,vz=-ny*ux,p=soup.p;
    for (let i=0;i<soup.count*9;i+=9) {
      if ((p[i+3]-p[i])**2+(p[i+4]-p[i+1])**2+(p[i+5]-p[i+2])**2<1e-12 ||
          (p[i+6]-p[i])**2+(p[i+7]-p[i+1])**2+(p[i+8]-p[i+2])**2<1e-12) continue;
      for (let k=0;k<3;k++) {
        const q=i+k*3,a=p[q]-x,b=p[q+1]-y,c=p[q+2]-z,o=pos[k];
        o[0]=ux*a+uz*c;o[1]=nx*a+ny*b+nz*c;o[2]=vx*a+vy*b+vz*c;
        if (!ball.disc) {o[0]/=short;o[1]/=(ball.oval && s.mode==='air' && !s.bounces?long-eps:short);o[2]/=short;}
      }
      if (ball.disc) {if (discTriangle()) return true;}
      else {
        window.simClosest(0,0,0,...pos[0],...pos[1],...pos[2],closest);
        if (closest.x**2+closest.y**2+closest.z**2<1) return true;
      }
    }
    return false;
  }

  function frame(s) {
    const {x,y,z}=s,fly=s.mode==='air' && !s.bounces;
    let nx=0,ny=1,nz=0,r=ball.radius,h=ball.radius;
    if (ball.disc) {
      if (fly) {const n=play.plane,l=Math.hypot(...n);nx=n[0]/l;ny=n[1]/l;nz=n[2]/l;}
      r=Math.hypot(long,.02);h=long*Math.sqrt(Math.max(0,1-ny*ny))+.02*Math.abs(ny);
    } else if (ball.oval && fly) {
      const l=play.speed || 1;nx=s.vx/l;ny=s.vy/l;nz=s.vz/l;
      r=long;h=Math.hypot(long*ny,ball.radius*Math.sqrt(Math.max(0,1-ny*ny)));
    }
    const entry=living(x,z),geo=geometry(s,r,h,nx,ny,nz);
    const plant=entry.plants.some(p=>y+h>p.y && y-h<p.y+p.height*.79 && Math.hypot(x-p.x,z-p.z)<p.radius*.66+r*.73);
    const cone=entry.cones.some(p=>{
      const f=(y-p.y-p.h*.04)/(p.h*.96),w=p.r*(1-Math.max(0,f));
      return y+h>p.y+p.h*.04 && f<1 && Math.hypot(x-p.x,z-p.z)<w*.76+r*.65;
    });
    out.frames++;out.geometry+=geo;out.plants+=plant;out.conifers+=cone;out.inside+=geo || plant || cone;
  }

  for (let k=0;k<shots;k++) {
    if (k%13===0) {
      const p=arena.openNear(start.x+(random()-.5)*260,start.z+(random()-.5)*260);
      at=origin={x:p.x,y:p.y+ball.radius,z:p.z};
    }
    if (!stress) at=origin;
    play.place(at.x,ball.ground?at.y:at.y+ball.release,at.z);
    const v=3+random()*(id==='golf'?60:24),a=random()*Math.PI*2,e=random()*.9;
    play.launch({vx:Math.sin(a)*Math.cos(e)*v,vy:Math.sin(e)*v,vz:Math.cos(a)*Math.cos(e)*v},k);
    let n=0,ms=0,reach=0;
    const began=performance.now();
    while (play.moving && n<60*70) {
      n++;
      if (stress) play.update(1/60);
      else {const t=performance.now();play.update(1/60);ms+=performance.now()-t;frame(play.state);}
      reach=Math.max(reach,Math.hypot(play.state.x-at.x,play.state.z-at.z));
    }
    if (stress) {ms=performance.now()-began;out.frames+=n;}
    total+=ms;
    out.slowest=Math.max(out.slowest,ms/Math.max(1,n));
    const s=play.state,g=arena.view.groundAt(s.x,s.z,s.y),top=arena.topAt(s.x,s.z);
    out.shots++;
    const bad=why=>{
      out[why]++;
      if (out.examples.length<8) out.examples.push({why,k,v:+v.toFixed(1),from:[at.x,at.y,at.z].map(q=>+q.toFixed(2)),to:[s.x,s.y,s.z].map(q=>+q.toFixed(2)),end:s.end,surface:s.surface,time:+s.time.toFixed(1)});
    };
    if (play.moving || s.time>=44.9) bad('unrested');
    if (s.end==='water') out.water++;
    else if (s.end==='lost') bad('lost');
    else if (g && s.y<g.y-.05) bad('under');
    else if (top?.roof && s.y<top.y-.5 && !view.raycast(s.x,s.y+.05,s.z,0,1,0,60,{posts:false,ground:false})) bad('insideAtRest');
    else if (top?.roof && Math.abs(s.y-ball.radius-top.y)<.3) out.roof++;
    if (v>4 && reach<.5) out.wedged++;
    if (Math.hypot(s.x-at.x,s.z-at.z)<.5 && v>4) bad('stuck');
    at=s.end?at:{x:s.x,y:s.y,z:s.z};
    if (Math.hypot(at.x-start.x,at.z-start.z)>420) at={...start,y:start.y+ball.radius};
  }
  out.msPerFrame=total/out.frames;
  return out;
}
