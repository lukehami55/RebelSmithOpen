// What stands on a vehicle's shell: mirrors, wipers, handles, rails, plates, light bars, boxes, frames. Pure; no three.
import {M,LIGHT} from './shell.js';

const lamp=(S,x0,y0,z0,x1,y1,z1,m,light)=>S.box(x0,y0,z0,x1,y1,z1,m,light);
/** A bar along a path of points on a surface, wide across x or z, t thick. */
function bar(S,points,w,t,m) {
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
/** A smooth pod: an ellipsoid with flattened faces. */
function pod(S,[cx,cy,cz],[rx,ry,rz],m,{n=10,rows=5,power=.6,back=1}={}) {
  const start=S.count,sgn=Math.sign,pw=(v,e)=>sgn(v)*Math.pow(Math.abs(v),e),grid=[];
  for (let j=0;j<=rows;j++) {
    const v=-Math.PI/2+Math.PI*j/rows,row=[];
    for (let i=0;i<n;i++) {const u=i/n*Math.PI*2,c=Math.cos(v);row.push([cx+pw(Math.cos(u),power)*pw(c,power)*rx,cy+pw(Math.sin(v),power)*ry,cz+pw(Math.sin(u),power)*pw(c,power)*rz*(Math.sin(u)<0?back:1)]);}
    grid.push(row);
  }
  S.grid(grid,m,{closed:true});
  for (let t=0;t<S.i.length;t+=3) if (S.i[t]>=start) {
    const P=S.p,[a,b,c]=[S.i[t]*3,S.i[t+1]*3,S.i[t+2]*3],u=[0,1,2].map(k=>P[b+k]-P[a+k]),v=[0,1,2].map(k=>P[c+k]-P[a+k]),w=[0,1,2].map(k=>(P[a+k]+P[b+k]+P[c+k])/3-[cx,cy,cz][k]);
    if ((u[1]*v[2]-u[2]*v[1])*w[0]+(u[2]*v[0]-u[0]*v[2])*w[1]+(u[0]*v[1]-u[1]*v[0])*w[2]<0) [S.i[t+1],S.i[t+2]]=[S.i[t+2],S.i[t+1]];
  }
  S.smooth(start,S.count,.2);
}

const plate=(S,y,z,dir)=>{
  const w=.152,h=.076,f=(x,v,d)=>[x,v,z+dir*d];
  const quad=(a,b,c,e,d,m)=>S.face(dir>0?[f(a,b,d),f(c,b,d),f(c,e,d),f(a,e,d)]:[f(c,b,d),f(a,b,d),f(a,e,d),f(c,e,d)],m);
  quad(-w,y-h,w,y+h,.004,M.plate);
  quad(-w*.82,y-h*.42,w*.82,y+h*.5,.006,[.06,.1,.22,0,.5,0]);
  quad(-w*.6,y+h*.66,w*.6,y+h*.86,.006,[.3,.05,.06,0,.5,0]);
};

export function fittings(S,spec,form,detail) {
  const near=detail==='near',low=detail==='low',{half,top,belt,wide}=form,{front,rear,clear,screen:[sf]}=spec;
  const onTop=(x,z,lift=0)=>{ // a point on the upper surface and its normal, as x,y,z,nx,ny,nz
    const y=(u,w)=>{const T=top(w),e=Math.max(.1,wide(w,T-form.edge)-form.edge);return T-spec.crown*Math.min(1.2,(u/e)**2);};
    const bow=w=>w-spec.bow*(x/half)**2*Math.max(0,1-(front-w)/1.5),d=.02,dy=(y(x,z+d)-y(x,z-d))/(2*d),dx=(y(x+d,z)-y(x-d,z))/(2*d),l=Math.hypot(1,dx,dy),n=[-dx/l,1/l,-dy/l];
    return [x+n[0]*lift,y(x,z)+n[1]*lift,bow(z)+n[2]*lift,...n];
  };
  mirrors(S,spec,form,detail);
  if (spec.lightbar) lightbar(S,spec,top,low);
  if (spec.bus) {busParts(S,spec,near);return;}
  if (spec.livery==='police' && !low) { // push bar
    for (const x of [-.32,.32]) S.box(x-.03,clear+.12,front-.02,x+.03,clear+.62,front+.07,M.black);
    S.box(-.5,clear+.28,front+.02,.5,clear+.34,front+.08,M.black);S.box(-.5,clear+.5,front+.02,.5,clear+.56,front+.08,M.black);
  }
  if (!spec.tractor && !low) { // plates go as far as the middle tier: they are what one sees change otherwise
    plate(S,clear+.24,front+.004,1);
    if (!spec.cargo) plate(S,spec.bed?spec.tail[0]-.24:spec.panel?clear+.51:Math.max(clear+.32,spec.tail[0]-.15)+.06,rear-.006,-1);
  }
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
    const y=belt(z)-.085,x=form.ends(z).w*.99;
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
  const gy=(spec.light[0]+spec.light[1])/2-.01;
  pod(S,[0,gy,front+.004],[.055,.034,.014],M.chrome,{n:12,rows:4,power:.9});
  if (spec.back && !spec.bed) pod(S,[0,(spec.tail[0]+spec.tail[1])/2+.02,rear-.005],[.045,.03,.012],M.chrome,{n:12,rows:4,power:.9});
  // Exhaust.
  if (!spec.panel && !spec.cargo && !spec.tractor) S.box(half*.52,clear+.0,rear+.0,half*.66,clear+.055,rear+.2,M.dark);
  if (spec.bed) {
    S.box(-half*.9,clear+.03,rear-.1,half*.9,clear+.19,rear+.06,M.chrome);
    S.box(-.2,clear+.02,rear-.11,.2,clear+.2,rear-.09,M.black);
    S.box(-.17,spec.height*.64,rear-.004,.17,spec.height*.64+.05,rear+.02,M.black);
  }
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
    S.face([[cx-w,cy-h,z-.034],[cx-w,cy+h,z-.034],[cx+w,cy+h,z-.034],[cx+w,cy-h,z-.034]],M.chrome);
  }
}

function lightbar(S,spec,top,low) {
  const z=spec.livery==='police'?-.1:spec.screen[1]-.25,y=top(z)-.01,w=spec.width*.3;
  S.box(-w,y+.03,z-.14,w,y+.1,z+.14,M.black);
  if (!low) for (const s of [1,-1]) S.box(s*w*.8-.03,y-.02,z-.06,s*w*.8+.03,y+.04,z+.06,M.black);
  lamp(S,w*.12,y+.045,z-.15,w+.02,y+.11,z+.15,[.02,.04,.5,0,.15,.05],LIGHT.beaconA);
  lamp(S,-w-.02,y+.045,z-.15,-w*.12,y+.11,z+.15,[.5,.01,.015,0,.15,.05],LIGHT.beaconB);
}

/** A box on a frame behind a cab. */
export function boxBody(S,spec,detail) {
  const near=detail==='near',[z0,z1,w,h]=spec.cargo,amb=spec.box==='ambulance',y0=amb?.5:1.02,x=w/2,b=near?.03:0,c=M.boxWhite,stripe=[.5,.03,.03,0,.45,.05];
  S.box(-x,y0,z0,x,h,z1,c);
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
    for (const sx of [-1,1]) S.box(sx*x*.62-.16,.5,-1.5,sx*x*.62+.16,.95,-.6,M.under);
  }
}
function rearLamps(S,x,y,z0,detail) {
  for (const sx of [-1,1]) {
    const f=(a,b,lo,hi,m,l,d)=>S.face([[b,lo,z0-d],[a,lo,z0-d],[a,hi,z0-d],[b,hi,z0-d]],m,l);
    f(sx*(x-.18)-.12,sx*(x-.18)+.12,y-.06,y+.08,M.red,LIGHT.tail,.012);
    if (detail==='near') {f(sx*(x-.44)-.1,sx*(x-.44)+.1,y-.05,y+.06,M.amber,sx>0?LIGHT.left:LIGHT.right,.012);f(sx*(x-.66)-.06,sx*(x-.66)+.06,y-.05,y+.06,M.white,LIGHT.reverse,.012);}
  }
}

/** Behind a tractor's cab: rails, fifth wheel, tanks, fenders, stacks. */
export function frames(S,spec,detail) {
  const near=detail==='near',low=detail==='low',e=spec.end,ax=spec.axles[1],R=spec.radius;
  for (const s of [1,-1]) S.box(s*.43-.05,.72,e,s*.43+.05,.98,spec.rear+.3,M.under);
  S.box(-.48,.75,e,.48,.9,e+.08,M.black);
  if (!low) {
    S.box(-.42,.98,spec.hitch-.42,.42,1.12,spec.hitch+.35,M.dark); // fifth wheel
    for (const s of [1,-1]) {
      S.box(s>0?.62:-1.18,.55,.0,s>0?1.18:-.62,1.1,1.45,M.chrome); // tank
      S.box(s>0?.62:-1.2,1.1,-.05,s>0?1.2:-.62,1.14,1.5,M.dark);
      for (const z of [ax+.65,ax-.65]) { // quarter fenders
        const x0=s>0?.72:-1.24,x1=s>0?1.24:-.72,r=R+.07;
        for (let k=0;k<(near?6:3);k++) {const n=near?6:3,A=Math.PI*(.12+.76*k/n),B=Math.PI*(.12+.76*(k+1)/n);const q=[[x0,R+Math.sin(A)*r,z+Math.cos(A)*r],[x1,R+Math.sin(A)*r,z+Math.cos(A)*r],[x1,R+Math.sin(B)*r,z+Math.cos(B)*r],[x0,R+Math.sin(B)*r,z+Math.cos(B)*r]];out(S,q,M.black,[[(x0+x1)/2,R,z]]);out(S,q,M.black,[[(x0+x1)/2,R*3,z+Math.cos((A+B)/2)*r*3]]);}
      }
      S.box(s*1.02-.07,1.1,spec.rear-.2,s*1.02+.07,3.7,spec.rear-.06,M.chrome); // stacks
    }
    S.box(-1.15,.5,e-.01,1.15,.62,e+.03,M.black);
  }
  S.box(-1.15,.42,3.5,1.15,.8,spec.front+.06,M.chrome);
  rearLamps(S,1.05,.84,e,detail);
  if (near) for (let k=-2;k<=2;k++) S.box(k*.42-.05,3.86,.62,k*.42+.05,3.93,.72,M.amber,LIGHT.marker);
}

export function trailerBody(S,spec,detail) {
  const near=detail==='near',low=detail==='low',x=spec.width/2,{rear,front,height:h}=spec,y0=1.12,box=[1,1,1,1,.45,.08];
  S.box(-x,y0,rear,x,h,front,box);
  S.box(-x*.94,.94,rear+.1,x*.94,y0,front-.1,M.under);
  for (const s of [1,-1]) S.box(s*.5-.08,.7,rear+.4,s*.5+.08,.98,spec.axles[0]+1.2,M.under);
  if (!low) {
    // Rails, corner posts, doors, landing legs, side skirts, bumper.
    const b=.03;
    for (const s of [1,-1]) {
      S.box(s*x-b,y0-b,rear,s*x+b,y0+.12,front,M.alloy);S.box(s*x-b,h-.1,rear,s*x+b,h+b*.5,front,M.alloy);
      for (const z of [rear,front]) S.box(s*x-b,y0,z-b,s*x+b,h,z+b,M.alloy);
      S.box(s*.75-.07,.3,4.6,s*.75+.07,1,4.74,M.dark);S.box(s*.75-.14,.24,4.52,s*.75+.14,.3,4.82,M.dark);
      S.box(s*(x-.06)-.015,.35,1.6,s*(x-.06)+.015,y0,4.3,[.5,.5,.5,1,.5,.1]);
      if (near) for (let z=rear+1.2;z<front-.5;z+=1.2) S.box(s*x-(s>0?0:.008),y0+.14,z-.02,s*x+(s>0?.008:0),h-.12,z+.02,[.9,.9,.9,1,.45,.1]);
      for (let z=rear+.1;z<front;z+=3.3) S.box(s*x-(s>0?0:.04),y0+.02,z,s*x+(s>0?.04:0),y0+.08,z+.1,z>front-1?M.amber:M.red,LIGHT.marker);
    }
    S.box(-.012,y0+.1,rear-.02,.012,h-.1,rear,M.black);
    for (const q of [-.75,-.35,.35,.75]) S.box(q-.02,y0+.1,rear-.045,q+.02,h-.1,rear-.015,M.alloy);
    S.box(-1.15,.45,rear,1.15,.56,rear+.08,M.chrome);
    for (const s of [1,-1]) S.box(s*.6-.04,.5,rear+.02,s*.6+.04,1,rear+.08,M.dark);
  }
  rearLamps(S,x,1.02,rear,detail);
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
