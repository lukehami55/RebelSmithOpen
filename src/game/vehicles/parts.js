// What stands on a vehicle's shell: mirrors, wipers, handles, rails, plates, light bars, boxes, frames. Pure; no three.
import {M,LIGHT} from './shell.js';
import {formOf} from './specs.js';

const lamp=(S,x0,y0,z0,x1,y1,z1,m,light)=>S.box(x0,y0,z0,x1,y1,z1,m,light);
/** A bar along a path of points on a surface, wide across x or z, t thick. */
export function bar(S,points,w,t,m) {
  for (let k=1;k<points.length;k++) {
    const a=points[k-1],b=points[k],d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d) || 1,u=d.map(v=>v/l);
    let s=[u[1]*a[4]-u[2]*a[3+1]*0,0,0];
    const n=a.slice(3,6);
    s=[u[1]*n[2]-u[2]*n[1],u[2]*n[0]-u[0]*n[2],u[0]*n[1]-u[1]*n[0]].map(v=>v*w/2);
    const q=(p,side,up)=>[p[0]+s[0]*side+n[0]*up,p[1]+s[1]*side+n[1]*up,p[2]+s[2]*side+n[2]*up];
    const A=[q(a,1,0),q(a,-1,0),q(a,-1,t),q(a,1,t)],B=[q(b,1,0),q(b,-1,0),q(b,-1,t),q(b,1,t)];
    for (const [i,j] of [[0,1],[1,2],[2,3],[3,0]]) out(S,[A[i],A[j],B[j],B[i]],m,[A[0],A[2],B[0],B[2]]);
    if (k===1) out(S,A,m,[B[0],B[2]]);
    if (k===points.length-1) out(S,B,m,[A[0],A[2]]);
  }
}
/** A face turned away from the mean of the given inner points. */
function out(S,points,m,inner,light=0) {
  const mean=list=>[0,1,2].map(k=>list.reduce((s,p)=>s+p[k],0)/list.length),c=mean(points),i=mean([...inner,...points]);
  const [a,b,d]=points,u=b.map((v,k)=>v-a[k]),v=d.map((q,k)=>q-a[k]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  S.face(n[0]*(c[0]-i[0])+n[1]*(c[1]-i[1])+n[2]*(c[2]-i[2])<0?points.toReversed():points,m,light);
}
/** Superellipsoid. Use the gradient of the surface for continuous highlights even
 * on thin handles. Both poles are single vertices, so no weld or normal pass. */
export function pod(S,[cx,cy,cz],[rx,ry,rz],m,{n=10,rows=5,power=.6,back=1}={}) {
  const pw=(v,e)=>Math.sign(v)*Math.abs(v)**e;
  const bottom=S.vertex(cx,cy-ry,cz,m,0,[0,-1,0]);
  for (let j=1;j<rows;j++) {
    const v=-Math.PI/2+Math.PI*j/rows,r=Math.cos(v),y=Math.sin(v),base=S.count;
    for (let i=0;i<n;i++) {
      const u=i/n*Math.PI*2,x=r*Math.cos(u),z=r*Math.sin(u),depth=z<0?rz*back:rz;
      const a=pw(x,2-power)/rx,b=pw(y,2-power)/ry,c=pw(z,2-power)/depth,l=Math.hypot(a,b,c);
      S.vertex(cx+pw(x,power)*rx,cy+pw(y,power)*ry,cz+pw(z,power)*depth,m,0,[a/l,b/l,c/l]);
    }
    for (let i=0;i<n;i++) {
      const a=base+i,b=base+(i+1)%n;
      if (j===1) S.tri(bottom,a,b);
      else S.quad(a-n,a,b,b-n);
    }
  }
  const top=S.vertex(cx,cy+ry,cz,m,0,[0,1,0]);
  for (let i=0;i<n;i++) S.tri(top-n+i,top,top-n+(i+1)%n);
}

/** A number plate in its frame. On a body with a painted skin its face is drawn by the shader (plates.js): its corners carry
 *  -2 less the share across and the share up where others carry -1. The one in front goes where the state asks for none. */
export function plate(S,y,z,dir,near=true,at=0) {
  const w=.152,h=.076,f=(x,v,d)=>[at+x,v,z+dir*d],tag=S.skinned && dir>0?LIGHT.front:0;
  const quad=(a,b,c,e,d,m)=>S.face(dir>0?[f(a,b,d),f(c,b,d),f(c,e,d),f(a,e,d)]:[f(c,b,d),f(a,b,d),f(a,e,d),f(c,e,d)],m,tag);
  if (S.skinned) { // no thicker than a finger, or it stands on the body like a box
    S.box(at-w-.011,y-h-.010,z-(dir>0?.012:.003),at+w+.011,y+h+.010,z+(dir>0?.003:.012),M.gloss,tag,dir>0?'z':'Z');
    const from=S.count;
    quad(-w,y-h,w,y+h,near?.005:.022,M.plate); // a hundred metres off the depth buffer no longer tells the face from its frame by two millimetres
    for (let v=from;v<S.count;v++) {S.u[v*2]=-2-(w+dir*(S.p[v*3]-at))/(2*w);S.u[v*2+1]=(S.p[v*3+1]-y+h)/(2*h);}
    return;
  }
  S.box(at-w-.014,y-h-.012,z-.012,at+w+.014,y+h+.012,z+.012,M.gloss,tag,dir>0?'z':'Z');
  quad(-w,y-h,w,y+h,.014,M.plate);
  quad(-w,y+h*.58,w,y+h,.016,[.035,.085,.19,0,.5,0]);
  if (near) {
    for (const x of [-.098,-.063,-.028,.028,.063,.098]) {
      quad(x-.012,y-.033,x+.012,y+.026,.016,M.dark);
      quad(x-.005,y-.003,x+.005,y+.016,.018,M.plate);
    }
    for (const x of [-.126,.126]) quad(x-.006,y-.006,x+.006,y+.006,.016,M.alloy);
  }
}

export function fittings(S,spec,form,detail) {
  const near=detail==='near',low=detail==='low',{half,top,belt,wide}=form,{front,rear,clear,screen:[sf]}=spec;
  const onTop=(x,z,lift=0)=>{ // a point on the upper surface and its normal, as x,y,z,nx,ny,nz
    const y=form.over,d=.02,dy=(y(x,z+d)-y(x,z-d))/(2*d),dx=(y(x+d,z)-y(x-d,z))/(2*d),l=Math.hypot(1,dx,dy),n=[-dx/l,1/l,-dy/l],h=y(x,z);
    return [x+n[0]*lift,h+n[1]*lift,form.along(x,h,z)+n[2]*lift,...n];
  };
  mirrors(S,spec,form,detail);
  if (spec.lightbar) lightbar(S,spec,top,low);
  if (spec.school) {schoolParts(S,spec,near);return;}
  if (spec.bus) {busParts(S,spec,near);return;}
  // Crossover chest and roof bars on a subset of working vehicles. Kept
  // through the middle tier so they don't pop off at the first transition.
  if (spec.bed && !low) {
    const z=spec.bed[1]-.06,y=top(z);
    S.box(-.78,.87,z-.47,.78,y+.09,z,M.dark,LIGHT.work);
    S.box(-.91,y+.09,z-.49,.91,y+.14,z+.01,M.alloy,LIGHT.work);
    if (near) for (const x of [-.48,.48]) S.box(x-.05,y-.01,z-.485,x+.05,y+.055,z-.47,M.chrome,LIGHT.work);
  }
  if (spec.panel && !low) for (const z of [rear+.66,.28]) {
    const y=top(z);
    S.box(-.89,y+.044,z-.032,.89,y+.082,z+.032,M.alloy,LIGHT.work);
    for (const x of [-.69,.69]) S.box(x-.04,y-.076,z-.065,x+.04,y+.045,z+.065,M.black,LIGHT.work);
  }
  if (spec.livery==='police' && !low) pushBar(S,spec);
  if (!spec.tractor && !low) { // plates go as far as the middle tier: they are what one sees change otherwise
    // Held by its two edges, clear of whatever the skin does between them.
    const [ahead,behind]=spec.place ?? [clear+.24,0],reach=(f,y)=>[y-.07,y,y+.07].map(v=>f(0,v));
    plate(S,ahead,Math.max(...reach(form.nose,ahead))+.004,1,near);
    if (!spec.cargo && !spec.spare) plate(S,behind,Math.min(...reach(form.tail,behind))-.004,-1,near);
  }
  if (carries(spec) && !low) luggage(S,spec,form,onTop,near);
  // The high lamp over the rear glass: lit by the brake alone.
  if (spec.back && !low) {
    const z=spec.back[0]-(spec.bed?.0:.05),y=spec.bed?spec.height-.095:top(z)-.012;
    S.box(-.15,y-.014,z-.045,.15,y+.013,z+.05,[.1,.004,.005,0,.2,.05],LIGHT.stop);
  } else if (spec.panel && !low) S.box(-.16,spec.height-.1,spec.rear-.018,.16,spec.height-.066,spec.rear+.03,[.1,.004,.005,0,.2,.05],LIGHT.stop);
  if (spec.wing && !low) { // the lip that carries the roof on past the glass
    const z=spec.back[0],w=form.wide(z,top(z))-spec.edge*.9,y=top(z)+.004,rows=[];
    for (const [dz,dy] of [[.16,.0],[0,.012],[-spec.wing,-.006],[-spec.wing,-.028],[.0,-.04]]) rows.push([-1,-.6,0,.6,1].map(u=>{const x=u*w*(dz<0?.94:1),k=dz>0?form.over(x,z+dz)+.003:form.over(x,z)+dy;return [x,k,form.along(x,y,z)+dz];}));
    const start=S.grid(rows,M.paint);
    S.smooth(start,S.count,.6);
  }
  if (spec.spare && low) {const y=spec.place[1]+.28,z=form.tail(0,y);tube(S,-.1,y,z-.24,z-.02,spec.radius*.94,M.rubber,8);}
  if (spec.spare && !low) { // on the tailgate, the plate low beside it
    const y=spec.place[1]+.28,z=form.tail(0,y);
    tube(S,-.1,y,z-.24,z-.02,spec.radius*.94,M.rubber,near?20:12);tube(S,-.1,y,z-.246,z-.2,spec.radius*.6,M.alloy,near?16:10);tube(S,-.1,y,z-.252,z-.2,spec.radius*.2,M.dark,8);
    plate(S,spec.place[1]+.02,Math.min(...[-.07,0,.07].map(d=>form.tail(half*.58,spec.place[1]+.02+d)))-.004,-1,near,half*.6);
  }
  if (spec.step && !low) for (const s of [1,-1]) {const [a1,a0]=spec.axles.toReversed(),r=spec.radius+.2;S.box(Math.min(s*half*.9,s*half*1.0),clear-.02,a1+r,Math.max(s*half*.9,s*half*1.0),clear+.025,a0-r,M.black);}
  if (!near) return;
  // Wipers: an arm from the cowl and a blade lying on the glass.
  const steep=(top(sf-.3)-top(sf))/.3,reach=Math.min(.16,.4/(1+steep*steep));
  for (const [pivot,tip,far] of [[half*.12,half*.55,half*.06],[-half*.5,-half*.02,-half*.52]]) {
    const z=t=>sf+.03-reach*t;
    bar(S,[onTop(pivot,sf+.035,.012),onTop((pivot+tip)/2,z(.5),.026),onTop(tip*.75+pivot*.25,z(.72),.03)],.016,.01,M.black);
    bar(S,[0,.25,.5,.75,1].map(t=>onTop(far+(tip-far)*t,z(.62+.3*t),.012)),.014,.014,M.black);
  }
  // Washer jets would be lost; handles and the fin are not.
  const {panes}=spec,handle=z=>{
    const y=belt(z)-.085,x=form.ends(z).w-form.flank(z,y)-.002;
    for (const s of [1,-1]) pod(S,[s*(x+.004),y,z],[.02,.017,.1],spec.livery==='police' || spec.panel || spec.cargo || spec.tractor?M.black:M.paint,{n:8,rows:4,power:.7});
  };
  if (panes.length) handle(panes.at(-1)[0]+.06+(spec.panel || spec.cargo || spec.tractor?-.02:0));
  if (panes.length>1 && spec.doors===2) handle(panes.at(-2)[0]+(panes.length>2?.08:.22));
  if (spec.roofRails) for (const s of [1,-1]) {
    const x=half*spec.tumble*.9,a=spec.back[0]+.25,b=spec.screen[1]-.2;
    bar(S,[a,a+.12,(a+b)/2,b-.12,b].map((z,k,l)=>onTop(s*x,z,k===0 || k===l.length-1?.0:.045)),.028,.022,M.dark);
  }
  if (!spec.cargo && !spec.tractor && spec.back && !spec.lightbar) {
    const p=onTop(0,spec.back[0]+.16),y=p[1]-.006,z=p[2];
    out(S,[[-.018,y,z-.1],[0,y+.055,z-.1],[0,y,z+.09]],M.gloss,[[.02,y,z]]);out(S,[[.018,y,z-.1],[0,y,z+.09],[0,y+.055,z-.1]],M.gloss,[[-.02,y,z]]);out(S,[[-.018,y,z-.1],[.018,y,z-.1],[0,y+.055,z-.1]],M.gloss,[[0,y,z]]);
  }
  // A badge in the grille.
  const m=spec.mouth,gy=m?m[2]+(m[3]-m[2])*.62:0;
  if (gy) pod(S,[0,gy,form.nose(0,gy)+.004],[.055,Math.min(.034,(m[3]-m[2])*.36),.014],M.chrome,{n:12,rows:4,power:.9});
  if (spec.back && !spec.bed && !spec.spare && spec.place) {const y=Math.max(spec.tail[1]+.02,spec.place[1]+.17);if (y<spec.top.find(p=>p[1]>spec.tail[1]+.05)?.[1]+.1) pod(S,[0,y,form.tail(0,y)-.003],[.042,.026,.012],M.chrome,{n:12,rows:4,power:.9});}
  // Exhaust.
  if (!spec.panel && !spec.cargo && !spec.tractor) S.box(half*.52,clear+.035,form.tail(half*.6,clear)+.02,half*.63,clear+.085,rear+.3,M.dark);
  if (spec.bed) {
    const metal=spec.old?M.chrome:M.black,y=spec.place[1];
    for (const s of [1,-1]) { // to the corners and a little round them
      const b=(x0,x1,z0,z1)=>S.box(Math.min(s*x0,s*x1),y-.1,z0,Math.max(s*x0,s*x1),y+.075,z1,metal);
      b(.2,half*.9,rear-.085,rear+.06);b(half*.88,half*.985,rear-.05,rear+.17);
    }
    S.box(-.21,y-.1,rear-.05,.21,y+.075,rear+.06,M.black);
    S.box(-half*.9,y+.075,rear-.08,half*.9,y+.083,rear+.02,M.black);
    S.box(-.13,spec.tail[1]-.09,rear-.004,.13,spec.tail[1]-.045,rear+.02,M.black);
  }
}

/** How far out the sheet stands where a plate goes. */
function outermost(S,y,dir) {
  let far=-Infinity;
  for (let k=0;k<S.i.length;k+=3) {
    const [a,b,c]=[S.i[k]*3,S.i[k+1]*3,S.i[k+2]*3],p=S.p;
    if (Math.max(dir*p[a+2],dir*p[b+2],dir*p[c+2])<1 || Math.min(p[a+1],p[b+1],p[c+1])>y+.09 || Math.max(p[a+1],p[b+1],p[c+1])<y-.09) continue;
    for (let i=0;i<=12;i++) for (let j=0;i+j<=12;j++) {
      const u=i/12,v=j/12,w=1-u-v,x=p[a]*u+p[b]*v+p[c]*w,h=p[a+1]*u+p[b+1]*v+p[c+1]*w;
      if (Math.abs(x)<.165 && Math.abs(h-y)<.088) far=Math.max(far,dir*(p[a+2]*u+p[b+2]*v+p[c+2]*w));
    }
  }
  return far;
}
/** What stands on a body forged beforehand (forged.js), which brings its own mirrors, handles, rails and lamps: plates, the high brake
 *  lamp, a badge, wipers, the aerial, and what a few carry. own: where they go, measured on the forged shape. */
export function fitForged(S,spec,form,detail,own) {
  const near=detail==='near',[ahead,behind]=spec.place;
  if (detail==='low') { // from 110 m on: a plate is a pale spot, the light bar a bar
    for (const [y,z,dir] of [[ahead,own.plates[0]+.03,1],[behind,own.plates[1]-.03,-1]]) S.face([[-.152*dir,y-.076,z],[.152*dir,y-.076,z],[.152*dir,y+.076,z],[-.152*dir,y+.076,z]],M.plate,dir>0?LIGHT.front:0);
    if (spec.livery==='police') lightbar(S,spec,form.top,true);
    return;
  }
  // Measured on the near body. The one with fewer triangles stands up to a hand further out there, and would swallow all but a corner of it.
  const out=(y,z,dir)=>near?z:dir*Math.max(dir*z,Math.min(dir*z+.09,outermost(S,y,dir)));
  plate(S,ahead,out(ahead,own.plates[0],1)+.004,1,near);plate(S,behind,out(behind,own.plates[1],-1)-.004,-1,near);
  if (carries(spec)) { // the roof these bodies have, not the one their numbers give
    let roof=0;
    for (let v=0;v<S.count;v++) {const x=Math.abs(S.p[v*3]),z=S.p[v*3+2];if (x>.12 && x<.6 && z>spec.back[0] && z<spec.screen[1]) roof=Math.max(roof,S.p[v*3+1]);}
    luggage(S,spec,form,null,near,roof || undefined);
  }
  if (spec.livery==='police') {lightbar(S,spec,form.top,false);pushBar(S,spec);}
  if (own.stop) S.box(-.15,own.stop[0]-.012,own.stop[1]-.02,.15,own.stop[0]+.012,own.stop[1]+.03,[.1,.004,.005,0,.2,.05],LIGHT.stop);
  if (!near || !own.wind) return;
  const [wz,wy,lean,curve,bow]=own.wind,glass=(x,y,lift)=>[x,y+lift*.6,wz-(y-wy)*lean+.1*(y-wy)*(1.62-y)*curve-bow*(x/.72)**2+lift*.8,0,.62,.78];
  const half=spec.width/2;
  for (const [pivot,tip,far] of [[half*.12,half*.6,half*.06],[-half*.52,-half*.02,-half*.56]]) {
    bar(S,[glass(pivot,wy+.012,.012),glass((pivot+tip)/2,wy+.055,.026),glass(tip*.75+pivot*.25,wy+.075,.03)],.016,.01,M.black);
    bar(S,[0,.25,.5,.75,1].map(t=>glass(far+(tip-far)*t,wy+.06+.045*t,.010)),.014,.014,M.black);
  }
  const m=spec.mouth,y=m[2]+(m[3]-m[2])*.62;
  pod(S,[0,y,form.nose(0,y)-.006],[.055,Math.min(.034,(m[3]-m[2])*.36),.014],M.chrome,{n:12,rows:4,power:.9});
  if (spec.back && !spec.bed) {
    const z=spec.back[0]+.2,h=form.top(z)-.006;
    out(S,[[-.018,h,z-.1],[0,h+.055,z-.1],[0,h,z+.09]],M.paint,[[.02,h,z]]);out(S,[[.018,h,z-.1],[0,h,z+.09],[0,h+.055,z-.1]],M.paint,[[-.02,h,z]]);out(S,[[-.018,h,z-.1],[.018,h,z-.1],[0,h+.055,z-.1]],M.paint,[[0,h,z]]);
  }
}

/** What a family car may carry on its roof or behind (material.js lets a few show it). */
export const carries=spec=>!!spec.back && !spec.bed && !spec.panel && !spec.cargo && !spec.livery && !spec.spare && !spec.bus && spec.height>1.44;
function luggage(S,spec,form,onTop,near,roof=spec.height+(spec.roofRails?.04:.025)) {
  // A box: a wedge of a lid, blunt behind and drawn down to the front, on two bars. Families with a tall car have one; a sedan with a box is a rare sight.
  if (spec.height>1.56) {
    const a=spec.back[0]+.12,b=Math.min(spec.screen[1]-.12,a+1.75),y=roof+.035,n=near?[-1,-.86,-.5,0,.5,.86,1]:[-1,-.7,.7,1];
    for (const z of [a+.35,b-.45]) S.box(-spec.width*.36,y-.05,z-.03,spec.width*.36,y-.012,z+.03,M.black,LIGHT.box);
    const rows=(near?[[0,.12],[.03,.72],[.12,.96],[.35,1],[.62,.96],[.82,.74],[.94,.42],[1,.08]]:[[0,.4],[.08,.95],[.6,.96],[.9,.5],[1,.1]]).map(([t,h])=>n.map(u=>{const c=Math.min(1,h*1.6);return [u*.4*(.82+.18*c),y+.05+(.29*h)*(1-.35*Math.abs(u)**4)*(Math.abs(u)>.99?.12:1),a+(b-a)*t];}));
    const start=S.grid(rows,[.022,.023,.025,0,.34,.05],{light:LIGHT.box});
    S.smooth(start,S.count,.8);
    S.box(-.385,y-.012,a+.02,.385,y+.075,b-.08,[.03,.031,.033,0,.5,.03],LIGHT.box);
  }

  // A bicycle across the tail on a hitch rack.
  const tail=spec.rear-.17,py=spec.clear+.42,W=.335,ink=[[.42,.03,.025],[.03,.12,.3],[.05,.05,.055]][spec.length>4.7?1:spec.height>1.65?0:2],frame=[...ink,0,.3,.2];
  S.box(-.03,spec.clear+.06,tail-.12,.03,spec.clear+.12,spec.rear+.15,M.black,LIGHT.bike);
  S.box(-.72,py-.16,tail-.1,.72,py-.12,tail+.02,M.black,LIGHT.bike);S.box(-.03,spec.clear+.1,tail-.08,.03,py+.75,tail-.03,M.black,LIGHT.bike);
  const k=near?18:10,z=tail-.06;
  for (const c of [-.52,.52]) for (let i=0;i<k;i++) {
    const A=i/k*Math.PI*2,B=(i+1)/k*Math.PI*2,p=(t,r,d)=>[c+Math.cos(t)*r,py+W-.12+Math.sin(t)*r,z+d];
    for (const d of [-.02,.02]) {const q=[p(A,W,d),p(B,W,d),p(B,W-.045,d),p(A,W-.045,d)];S.face(d>0?q:q.toReversed(),M.rubber,LIGHT.bike);}
    if (near) {const q=[p(A,W,-.02),p(A,W,.02),p(B,W,.02),p(B,W,-.02)];S.face(q,M.rubber,LIGHT.bike);}
  }
  const hub=py+W-.12,rod=(x1,y1,x2,y2,w=.017,m=frame)=>{
    const l=Math.hypot(x2-x1,y2-y1),nx=-(y2-y1)/l*w,ny=(x2-x1)/l*w;
    for (const d of [-.018,.018]) {const q=[[x1+nx,y1+ny,z+d],[x1-nx,y1-ny,z+d],[x2-nx,y2-ny,z+d],[x2+nx,y2+ny,z+d]];S.face(d>0?q:q.toReversed(),m,LIGHT.bike);}
    for (const e of [-1,1]) {const q=[[x1+nx*e,y1+ny*e,z-.018],[x1+nx*e,y1+ny*e,z+.018],[x2+nx*e,y2+ny*e,z+.018],[x2+nx*e,y2+ny*e,z-.018]];S.face(e>0?q:q.toReversed(),m,LIGHT.bike);}
  };
  const crank=[-.08,hub-.03],seat=[-.2,hub+.46],head=[.34,hub+.44];
  rod(...crank,...seat);rod(...crank,...head,.02);rod(seat[0]+.03,seat[1]-.08,...head);rod(-.52,hub,...crank,.011);rod(-.52,hub,seat[0]+.02,seat[1]-.08,.01);rod(.52,hub,head[0]-.03,head[1]+.1,.014);
  rod(seat[0]-.03,seat[1]+.1,seat[0],seat[1]-.02,.012,M.black);rod(seat[0]-.15,seat[1]+.11,seat[0]+.1,seat[1]+.12,.02,M.black);rod(head[0]-.03,head[1]+.1,head[0]+.08,head[1]+.13,.014,M.black);
}

function mirrors(S,spec,form,detail) {
  if (spec.bus || spec.trailer || detail==='low') return;
  const z=(spec.panes.at(-1)?.[1] ?? 1)-.12,y=form.belt(z)+.1,x=form.wide(z,y),big=spec.tractor?1.9:spec.bed || spec.panel || spec.cargo?1.35:1,near=detail==='near';
  for (const s of [1,-1]) {
    const cx=s*(x+.115*big),cy=y+.035*big,tall=spec.tractor || spec.panel || spec.cargo?1.5:1;
    if (!near) {S.box(Math.min(s*x-s*.03,cx+s*.095*big),cy-.06*big*tall,z-.045,Math.max(s*x-s*.03,cx+s*.095*big),cy+.06*big*tall,z+.06,spec.panel || spec.tractor?M.black:M.paint);continue;}
    pod(S,[cx,cy,z],[.1*big,.066*big*tall,.085],spec.panel || spec.cargo || spec.tractor?M.black:M.paint,{n:12,rows:6,power:.55,back:.35});
    S.box(Math.min(s*(x-.05),s*(x+.07)),cy-.05,z-.015,Math.max(s*(x-.05),s*(x+.07)),cy-.015,z+.045,M.black);
    const h=.052*big*tall,w=.08*big;
    S.face([[-1,-.68],[-1,.68],[-.74,1],[.74,1],[1,.68],[1,-.68],[.74,-1],[-.74,-1]].map(([a,b])=>[cx+w*a,cy+h*b,z-.031]),M.chrome);
    // A slim repeater wrapped around the outboard shoulder of the housing.
    const strip=[[-.1,.087],[.66,.081],[.916,.063],[.985,.028]];
    for (let k=1;k<strip.length;k++) {
      const P=(j,h)=>[cx+s*.1*big*strip[j][0],cy+h,z+strip[j][1]];
      const lens=[P(k-1,-.012),P(k,-.012),P(k,.002),P(k-1,.002)];
      S.face(s>0?lens:lens.reverse(),M.lamp,s>0?LIGHT.left:LIGHT.right);
    }
  }
}

function pushBar(S,{clear,front}) {
  for (const x of [-.32,.32]) S.box(x-.03,clear+.12,front-.02,x+.03,clear+.62,front+.07,M.black);
  S.box(-.5,clear+.28,front+.02,.5,clear+.34,front+.08,M.black);S.box(-.5,clear+.5,front+.02,.5,clear+.56,front+.08,M.black);
}

function lightbar(S,spec,top,low) {
  const z=spec.livery==='police'?-.1:spec.screen[1]-.25,y=top(z)-.01,w=spec.width*.3;
  S.box(-w,y+.03,z-.14,w,y+.1,z+.14,M.black);
  if (!low) for (const s of [1,-1]) S.box(s*w*.8-.03,y-.02,z-.06,s*w*.8+.03,y+.04,z+.06,M.black);
  lamp(S,w*.12,y+.045,z-.15,w+.02,y+.11,z+.15,[.02,.04,.5,0,.15,.05],LIGHT.beaconA);
  lamp(S,-w-.02,y+.045,z-.15,-w*.12,y+.11,z+.15,[.5,.01,.015,0,.15,.05],LIGHT.beaconB);
}

// Paintable ribbon and contrasting pinstripe. The same silhouette survives
// every LOD, while corner posts and hardware remain near details.
function freightSides(S,x,rear,front,y,h) {
  for (const s of [-1,1]) {
    const band=(height,size,mat)=>{
      const start=rear+.055,end=front-.055,turn=start+(end-start)*.66;
      const p=(z,d)=>[s*(x+.009),height+d,z];
      for (const [a,b,lo,hi] of [[start,turn,0,0],[turn,turn+.7,0,.35],[turn+.7,end,.35,.35]]) {
        const pts=[p(b,hi),p(a,lo),p(a,lo+size),p(b,hi+size)];
        S.face(s>0?pts:pts.reverse(),mat);
      }
    };
    const mid=y+(h-y)*.39;
    band(mid,.28,[.16,.25,.32,.68,.48,.06]);
    band(mid-.086,.044,M.white);
  }
}

/** A box on a frame behind a cab. */
export function boxBody(S,spec,detail) {
  const near=detail==='near',[z0,z1,w,h]=spec.cargo,amb=spec.box==='ambulance',y0=amb?.5:1.02,x=w/2,b=near?.03:0,c=M.boxWhite,stripe=[.5,.03,.03,0,.45,.05];
  S.box(-x,y0,z0,x,h,z1,amb?c:[.83,.85,.86,.36,.48,.07]);
  if (!amb) freightSides(S,x,z0,z1,y0,h);
  const ax=spec.axles[1],r=spec.radius+.09;
  if (amb) for (const sx of [1,-1]) {
    const f=(a,b0,d,e,m,l=0,lift=.004)=>S.face(sx>0?[[x+lift,b0,d],[x+lift,b0,a],[x+lift,e,a],[x+lift,e,d]]:[[-x-lift,b0,a],[-x-lift,b0,d],[-x-lift,e,d],[-x-lift,e,a]],m,l);
    f(z0+.02,1.05,z1-.02,1.32,stripe);
    f(ax-r,.5,ax+r,r*1.6,M.under,0,.006);
    if (near) {
      f(z1-1.05,.6,z1-.35,h-.5,[.7,.7,.7,0,.35,.1],0,.005);f(z1-.95,1.6,z1-.45,h-.62,M.glass,0,.008);
      f(z0+.3,1.7,z0+1.5,1.95,[.12,.2,.45,0,.4,0],0,.006);
      for (const z of [z0+.25,z1-.25]) f(z-.12,h-.26,z+.12,h-.14,[.5,.01,.015,0,.15,.05],LIGHT.beaconB,.02);
    }
  }
  if (!amb && near) {
    for (const sx of [-x,x]) for (const z of [z0,z1]) S.box(sx-b,y0,z-b,sx+b,h+b*.6,z+b,M.alloy);
    for (const z of [z0,z1]) S.box(-x-b,h-b,z-b,x+b,h+b,z+b,M.alloy);
    for (const sx of [-x,x]) {S.box(sx-b,h-b,z0,sx+b,h+b,z1,M.alloy);S.box(sx-b,y0-b,z0,sx+b,y0+b,z1,M.alloy);}
    for (let k=1;k<9;k++) {const y=y0+(h-y0)*k/9;S.box(-x+.06,y-.006,z0-.012,x-.06,y+.006,z0,M.alloy,0,'Z');}
    for (const sx of [-1,1]) for (let k=0;k<3;k++) S.box(sx*x-(sx>0?0:.012),y0+.02,z0+.3+k*1.4,sx*x+(sx>0?.012:0),y0+.08,z0+.42+k*1.4,M.amber,LIGHT.marker);
  }
  rearLamps(S,x,amb?.78:y0-.15,z0,detail);
  if (near && amb) {
    S.face([[-.02,.7,z0-.004],[-x+.15,.7,z0-.004],[-x+.15,h-.35,z0-.004],[-.02,h-.35,z0-.004]],[.7,.7,.7,0,.35,.1]);
    S.face([[x-.15,.7,z0-.004],[.02,.7,z0-.004],[.02,h-.35,z0-.004],[x-.15,h-.35,z0-.004]],[.7,.7,.7,0,.35,.1]);
    for (const s of [1,-1]) S.face([[s>0?.75:-.25,1.7,z0-.008],[s>0?.25:-.75,1.7,z0-.008],[s>0?.25:-.75,2.25,z0-.008],[s>0?.75:-.25,2.25,z0-.008]],M.glass);
  }
  if (amb) S.box(-x,.42,z0-.28,x,.5,z0,M.alloy);
  S.box(-x*.5,.62,z0+.05,x*.5,y0,z1+.1,M.under);
  if (!amb) {
    S.box(-x*.95,.5,z0-.1,x*.95,.6,z0,M.black);
    if (detail!=='low') for (const s of [1,-1]) S.box(s*.52-.04,.55,z0-.03,s*.52+.04,1.02,z0+.04,M.black);
    for (const sx of [-1,1]) S.box(sx*x*.62-.16,.5,-1.5,sx*x*.62+.16,.95,-.6,M.under);
  }
}
function rearLamps(S,x,y,z0,detail) {
  if (detail!=='low') {
    S.box(-x+.04,y-.09,z0-.005,x-.04,y+.09,z0+.07,M.black);
    plate(S,y,z0-.012,-1,detail==='near');
  }
  for (const sx of [-1,1]) {
    const f=(a,b,lo,hi,m,l,d)=>S.face([[b,lo,z0-d],[a,lo,z0-d],[a,hi,z0-d],[b,hi,z0-d]],m,l);
    f(sx*(x-.18)-.12,sx*(x-.18)+.12,y-.06,y+.08,M.red,LIGHT.tail,.012);
    if (detail==='near') {f(sx*(x-.44)-.1,sx*(x-.44)+.1,y-.05,y+.06,M.amber,sx>0?LIGHT.left:LIGHT.right,.012);f(sx*(x-.66)-.06,sx*(x-.66)+.06,y-.05,y+.06,M.white,LIGHT.reverse,.012);}
  }
}

/** A cylinder along z: n sides, capped. */
function tube(S,cx,cy,z0,z1,r,m,n=12) {
  const ring=z=>Array.from({length:n+1},(_,k)=>{const a=k/n*Math.PI*2;return [cx+Math.cos(a)*r,cy+Math.sin(a)*r,z];});
  const start=S.grid([ring(z0),ring(z1)],m);
  S.smooth(start,S.count,.6);
  for (const [z,d] of [[z0,-1],[z1,1]]) {const pts=ring(z).slice(0,n);S.face(d>0?pts:pts.toReversed(),m);}
}
/** A sheet bent round a wheel, both faces, from angle a0 to a1 (0 = straight ahead), x0..x1 across. */
function arch(S,x0,x1,z,y,r,a0,a1,n,m) {
  for (let k=0;k<n;k++) {
    const A=a0+(a1-a0)*k/n,B=a0+(a1-a0)*(k+1)/n,q=[[x0,y+Math.sin(A)*r,z+Math.cos(A)*r],[x1,y+Math.sin(A)*r,z+Math.cos(A)*r],[x1,y+Math.sin(B)*r,z+Math.cos(B)*r],[x0,y+Math.sin(B)*r,z+Math.cos(B)*r]];
    out(S,q,m,[[(x0+x1)/2,y,z]]);out(S,q,m,[[(x0+x1)/2,y+Math.sin((A+B)/2)*r*3,z+Math.cos((A+B)/2)*r*3]]);
  }
}

function optic(S,x,y,z,r,side,m,light=0,n=10) {
  S.face(Array.from({length:n},(_,i)=>{
    const a=2*Math.PI*i/n;
    return [x+side*r*Math.cos(a),y+r*Math.sin(a),z];
  }),m,light);
}

/** Under and behind a tractor's cab: rails, fifth wheel, tanks, steps, fenders, flaps, stacks; a classic's own front fenders and lamps. */
export function frames(S,spec,detail) {
  const near=detail==='near',low=detail==='low',e=spec.end,ax=spec.axles[1],R=spec.radius,form=formOf(spec),n=near?8:4;
  for (const s of [1,-1]) S.box(s*.43-.05,.72,e+.05,s*.43+.05,.98,spec.axles[0]-.7,M.under);
  S.box(-.6,.62,e+.05,.6,.92,e+.15,M.black);
  const stack=Math.max(form.top(spec.rear)+.35,3.7); // exhaust stacks, at every tier: they are the rig's tallest
  for (const s of [1,-1]) S.box(s*1.08-.08,1.0,spec.rear-.26,s*1.08+.08,stack,spec.rear-.1,M.chrome);
  if (!low) {
    // Fifth wheel: a plate on two brackets, open at the back for the kingpin.
    S.box(-.45,1.04,spec.hitch-.38,.45,1.12,spec.hitch+.42,M.dark);
    S.box(-.12,1.041,spec.hitch-.4,.12,1.121,spec.hitch-.05,M.under);
    for (const s of [1,-1]) S.box(s*.36-.05,.96,spec.hitch-.3,s*.36+.05,1.05,spec.hitch+.3,M.black);
    for (const s of [1,-1]) {
      tube(S,s*.9,.8,.02,1.38,.3,M.chrome,near?16:8); // fuel tank
      if (near) for (const z of [.25,1.15]) tube(S,s*.9,.8,z,z+.06,.312,M.black,16);
      for (const y of [.55,.86]) S.box(s>0?.95:-1.22,y-.03,1.5,s>0?1.22:-.95,y+.03,1.86,M.alloy); // steps
      S.box(s>0?.9:-1.0,.5,1.48,s>0?1.0:-.9,1.12,1.52,M.black);
      for (const z of [ax+.65,ax-.65]) arch(S,s>0?.72:-1.24,s>0?1.24:-.72,z,R,R+.07,Math.PI*.12,Math.PI*.88,near?6:3,M.black); // quarter fenders
      S.face(s>0?[[.74,.22,e+.12],[1.22,.22,e+.12],[1.22,.98,e+.12],[.74,.98,e+.12]]:[[-.74,.22,e+.12],[-.74,.98,e+.12],[-1.22,.98,e+.12],[-1.22,.22,e+.12]],M.rubber); // mud flaps
      S.face(s>0?[[.74,.22,e+.12],[.74,.98,e+.12],[1.22,.98,e+.12],[1.22,.22,e+.12]]:[[-.74,.22,e+.12],[-1.22,.22,e+.12],[-1.22,.98,e+.12],[-.74,.98,e+.12]],M.rubber);
      S.box(s>0?.74:-1.22,.95,e+.1,s>0?1.22:-.74,1.0,e+.25,M.dark);
      if (near) S.box(s*1.08-.09,stack-.04,spec.rear-.27,s*1.08+.09,stack,spec.rear-.09,M.dark);
    }
    if (spec.classic) for (const s of [1,-1]) { // fenders that stand clear of the hood, a lamp on each
      const a=spec.axles[0],x0=s>0?spec.hood[1]-.03:-1.25,x1=s>0?1.25:-spec.hood[1]+.03;
      arch(S,x0,x1,a,R,R+.13,Math.PI*.04,Math.PI*.96,n,M.paint);
      arch(S,x0,x1,a,R,R+.19,Math.PI*.04,Math.PI*.96,n,M.paint);
      for (let k=0;k<n;k++) { // the fender's outer edge
        const A=Math.PI*(.04+.92*k/n),B=Math.PI*(.04+.92*(k+1)/n),xe=s*1.25,p=(t,r)=>[xe,R+Math.sin(t)*r,a+Math.cos(t)*r];
        out(S,[p(A,R+.13),p(B,R+.13),p(B,R+.19),p(A,R+.19)],M.paint,[[0,R,a]]);
      }
      const x=s*.97,z=a+.66;
      S.box(x-.185,1.135,a+.45,x+.185,1.345,z,M.chrome);
      S.face([[x-.172,1.15,z+.002],[x+.172,1.15,z+.002],[x+.172,1.33,z+.002],[x-.172,1.33,z+.002]],M.gloss);
      for (const dx of [-.083,.083]) {
        if (near) optic(S,x+dx,1.24,z+.004,.077,1,M.chrome);
        optic(S,x+dx,1.24,z+.007,.059,1,M.lamp,LIGHT.head,near?10:6);
      }
      S.box(s>0?.86:-1.08,1.15,a+.4,s>0?1.08:-.86,1.33,a+.5,M.chrome);
      S.box(s>0?1.05:-1.15,1.0,a+.42,s>0?1.15:-1.05,1.06,a+.52,M.amber,s>0?LIGHT.left:LIGHT.right);
      const side=s*1.158;
      const repeater=[[side,1.2,a+.62],[side,1.2,a+.5],[side,1.255,a+.5],[side,1.255,a+.62]];
      S.face(s>0?repeater:repeater.reverse(),M.amber,LIGHT.marker);
    }
    if (spec.classic) S.box(-1.12,form.top(1.6)-.05,1.58,1.12,form.top(1.6)+.01,1.86,M.paint); // sun visor
  }
  // A rolled steel bumper has separate highlight and shadow edges. The
  // flat central face is brushed, with dark tow pockets and end rubbers.
  const nose=spec.front+.07;
  S.box(-1.15,.42,nose-.37,1.15,.86,nose,[.28,.30,.32,0,.39,.74]);
  if (!low) {
    S.box(-1.151,.81,nose-.05,1.151,.855,nose+.014,M.chrome);
    S.box(-1.11,.421,nose-.05,1.11,.469,nose+.006,M.dark);
    plate(S,.64,nose+.014,1,near);
    for (const s of [-1,1]) {
      const x=.46*s,end=.99*s;
      S.box(x-.136,.579,nose-.018,x+.136,.697,nose+.007,M.under);
      S.box(end-.092,.493,nose-.03,end+.092,.793,nose+.024,M.rubber);
      if (near) for (const off of [-.16,.16]) optic(S,x+off,.64,nose+.01,.019,1,M.chrome,0,6);
    }
  }
  rearLamps(S,1.05,.84,e+.15,detail);
  if (near && spec.classic) {
    // Upright radiator slats and a stainless surround, just ahead of the hood skin.
    const z=spec.front+.018;
    S.box(-.6,.88,z-.023,.6,1.96,z-.012,M.under);
    for (let i=-6;i<=6;i++) {
      const x=.094*i;
      S.box(x-.014,.87,z-.05,x+.014,1.96,z,M.alloy);
    }
    for (const y of [.88,1.96]) S.box(-.61,y-.03,z-.05,.61,y+.03,z+.003,M.chrome);
  }
  if (!low) {
    const z=spec.classic?1.6:.55,y=form.top(z)+.015;
    for (const x of [-.89,-.2,0,.2,.89]) {
      if (near) S.box(x-.052,y-.025,z-.13,x+.052,y+.048,z+.045,M.dark);
      optic(S,x,y+.018,z+.05,.034,1,M.amber,LIGHT.marker,6);
    }
  }
}

export function trailerBody(S,spec,detail) {
  const near=detail==='near',low=detail==='low',x=spec.width/2,{rear,front,height:h}=spec,y0=1.12,box=[1,1,1,1,.45,.08];
  const start=S.count;
  S.box(-x,y0,rear,x,h,front,box);
  // A little road grime at the skirt. Interpolate over the original faces.
  for (let i=start;i<S.count;i++) if (S.p[3*i+1]===y0) {
    S.c[4*i]=.83;S.c[4*i+1]=.82;S.c[4*i+2]=.8;
  }
  freightSides(S,x,rear,front,y0,h);
  S.box(-x*.94,.94,rear+.1,x*.94,y0,front-.1,M.under);
  for (const s of [1,-1]) {
    // At distance, spend the hidden faces of each chassis beam on the
    // continuous rub rail, posts and reflective patches. No new lamps.
    S.box(s*.5-.08,.7,rear+.4,s*.5+.08,.98,spec.axles[0]+1.2,M.under,0,low?(s>0?'xyYzZ':'XyYzZ'):'');
    if (!low) continue;
    const strip=(a,b,lo,hi,m)=>{
      const u=s*(x+.03),points=[[u,lo,b],[u,lo,a],[u,hi,a],[u,hi,b]];
      S.face(s>0?points:points.reverse(),m);
    };
    strip(rear+.39,front-.39,y0,y0+.12,M.alloy);
    strip(rear,rear+.39,y0,y0+.12,M.red);
    strip(front-.39,front,y0,y0+.12,M.amber);
    strip(rear,rear+.07,y0+.12,h,M.alloy);
    strip(front-.07,front,y0+.12,h,M.alloy);
  }
  if (!low) {
    // Rails, corner posts, doors, landing legs, side skirts, bumper.
    const b=.03;
    for (const s of [1,-1]) {
      S.box(s*x-b,y0-b,rear,s*x+b,y0+.12,front,M.alloy);S.box(s*x-b,h-.1,rear,s*x+b,h+b*.5,front,M.alloy);
      for (const z of [rear,front]) S.box(s*x-b,y0,z-b,s*x+b,h,z+b,M.alloy);
      S.box(s*.75-.07,.3,4.6,s*.75+.07,1,4.74,M.dark);S.box(s*.75-.14,.24,4.52,s*.75+.14,.3,4.82,M.dark);
      S.box(s*(x-.06)-.015,.35,1.6,s*(x-.06)+.015,y0,4.3,[.5,.5,.5,1,.5,.1]);
      if (near) for (let z=rear+1.2;z<front-.5;z+=1.2) S.box(s*x-(s>0?0:.008),y0+.14,z-.02,s*x+(s>0?.008:0),h-.12,z+.02,[.9,.9,.9,1,.45,.1]);
      // Reflective tape stays dark outside a light pool. Only the clearance lights emit.
      const stripe=(z,len,y,r,m,tag=0)=>{
        const u=s*(x+(tag?.038:.033));
        const corners=[[u,y-r,z+len],[u,y-r,z],[u,y+r,z],[u,y+r,z+len]];
        S.face(s>0?corners:corners.reverse(),m,tag);
      };
      if (near) for (let z=rear+.12;z<front-.75;z+=1.12) {
        stripe(z,.31,y0+.047,.026,M.red);
        stripe(z+.31,.31,y0+.047,.026,M.white);
      }
      for (const z of [rear+.06,rear+.45,(front+rear)*.5,front-.2]) stripe(z,.105,y0+.085,.025,z<rear+1?M.red:M.amber,LIGHT.marker);
      for (const z of [rear+.06,front-.18]) stripe(z,.105,h-.048,.026,z<rear+1?M.red:M.amber,LIGHT.marker);
    }
    S.box(-.012,y0+.1,rear-.02,.012,h-.1,rear,M.black);
    for (const q of [-.75,-.35,.35,.75]) S.box(q-.02,y0+.1,rear-.045,q+.02,h-.1,rear-.015,M.alloy);
    if (near) for (const s of [-1,1]) {
      for (const y of [1.48,2.55,3.64]) S.box(s*1.15-.12,y-.035,rear-.032,s*1.15+.12,y+.035,rear,M.alloy);
      for (const x of [.35,.75]) S.box(s*x-.11,1.62,rear-.065,s*x+.11,1.665,rear-.044,M.dark);
    }
    S.box(-1.15,.45,rear,1.15,.56,rear+.08,M.chrome);
    S.box(-x,h-.115,rear-.035,x,h,rear,M.alloy);
    for (const x0 of [-x+.08,-.19,0,.19,x-.08]) optic(S,x0,h-.055,rear-.041,.039,-1,M.red,LIGHT.marker,8);
    if (near) for (let i=0;i<8;i++) {
      const a=-1.12+i*.28,z=rear-.005;
      S.face([[a,.54,z],[a+.28,.54,z],[a+.28,.478,z],[a,.478,z]],i%2?M.white:M.red);
    }
    for (const s of [1,-1]) S.box(s*.6-.04,.5,rear+.02,s*.6+.04,1,rear+.08,M.dark);
  }
  rearLamps(S,x,1.02,rear,detail);
}

/** What stands on a school bus as it is seen from afar: bumpers, the mirrors before the hood, the lamps over the glass. */
function schoolParts(S,spec,near) {
  const {front,rear,width}=spec,x=width/2,brow=spec.screen[0]-.04,h=spec.height-.32;
  S.box(-x*.92,.55,front-.12,x*.92,.8,front+.02,M.black);
  S.box(-x*.96,.55,rear-.02,x*.96,.82,rear+.12,M.black);
  for (const s of [1,-1]) {
    S.box(s>0?x-.1:-x-.08,1.75,spec.screen[0]-.12,s>0?x+.08:-x+.1,2.3,spec.screen[0]-.04,M.black);
    for (const [z0,z1] of [[brow-.1,brow],[rear-.01,rear+.1]]) S.box(s*.95-.1,h-.1,z0,s*.95+.1,h+.1,z1,M.red,s>0?LIGHT.schoolA:LIGHT.schoolB);
    if (near) S.box(s*.72-.1,h-.1,brow-.1,s*.72+.1,h+.1,brow,M.amber);
  }
}
function busParts(S,spec,near) {
  const {front,rear,height:h,width}=spec,x=width/2;
  S.box(-x*.6,h-.02,-4.2,x*.6,h+.16,-1.4,M.boxWhite); // roof units
  S.box(-x*.5,h-.02,1.6,x*.5,h+.1,3,M.boxWhite);
  S.box(-x*.96,spec.clear-.04,front-.1,x*.96,spec.clear+.24,front+.07,M.black);
  S.box(-x*.96,spec.clear-.04,rear-.07,x*.96,spec.clear+.24,rear+.1,M.black);
  for (const s of [1,-1]) {
    S.box(s>0?x-.02:-x-.22,2.35,front-.25,s>0?x+.22:-x+.02,2.4,front-.2,M.black);
    S.box(s>0?x+.12:-x-.3,1.9,front-.27,s>0?x+.3:-x-.12,2.4,front-.18,M.black);
    if (near) S.box(s*.5-.05,h-.005,front-.75,s*.5+.05,h+.05,front-.65,M.amber,LIGHT.marker);
  }
}
