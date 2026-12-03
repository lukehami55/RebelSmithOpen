// Ordinary vehicles, built procedurally from side profiles. Pure; no three.
// Frame: +z front, +y up, +x left, origin on the ground midway between the axles.
import {Shell,M,LIGHT,curve} from './shell.js';
import {buildWheel} from './wheel.js';

const D=(spec)=>({corner:.125,bow:.1,wsBow:.07,crown:.03,clear:.19,tumble:.7,beltIn:.9,sill:'black',cladding:false,roofRails:false,taper:[.15,.75,.12,.7],plates:true,...spec});

// top: the hood / belt / deck line, rear to front. glass: windscreen base z, roof front z, roof rear z, rear glass base z.
export const SPECS={
  sedan:D({length:4.86,width:1.84,height:1.45,front:2.37,rear:-2.49,axles:[1.41,-1.41],radius:.335,track:1.59,mass:1520,wheel:'five',
    top:[[-2.49,.84],[-2.4,1.0],[-2.0,1.055],[-1.5,1.05],[-.8,1.0],[.2,.965],[.95,.965],[1.5,.935],[2.0,.875],[2.24,.8],[2.33,.72],[2.37,.6]],
    glass:[1.14,.34,-.86,-1.86],sides:[[.03,.41],[.445,.79],[.815,.975]],light:[.6,.715],tail:[.74,.9]}),
  hatch:D({length:4.24,width:1.78,height:1.49,front:2.16,rear:-2.08,axles:[1.31,-1.31],radius:.325,track:1.54,mass:1290,wheel:'multi',
    top:[[-2.08,.82],[-2.02,.98],[-1.7,1.02],[-.8,.99],[.2,.96],[.98,.96],[1.45,.935],[1.82,.885],[2.04,.81],[2.12,.73],[2.16,.6]],
    glass:[1.2,.42,-1.42,-2.0],sides:[[.03,.4],[.435,.75],[.785,.965]],light:[.605,.74],tail:[.74,.955]}),
  suv:D({length:4.66,width:1.87,height:1.7,front:2.3,rear:-2.36,axles:[1.36,-1.36],radius:.362,track:1.6,mass:1720,wheel:'five',clear:.23,cladding:true,roofRails:true,
    top:[[-2.36,.92],[-2.3,1.08],[-1.9,1.13],[-.8,1.105],[.2,1.08],[.94,1.075],[1.5,1.06],[1.95,1.02],[2.17,.95],[2.26,.86],[2.3,.72]],
    glass:[1.22,.46,-1.62,-2.2],sides:[[.03,.365],[.4,.68],[.715,.965]],light:[.73,.86],tail:[.84,1.055],corner:.13}),
  pickup:D({length:5.88,width:2.02,height:1.94,front:2.78,rear:-3.1,axles:[1.83,-1.83],radius:.405,track:1.72,mass:2250,wheel:'six',clear:.33,cladding:false,bed:[-3.0,-1.18],
    top:[[-3.1,1.3],[-2.6,1.33],[-1.2,1.33],[-.4,1.28],[.5,1.25],[1.2,1.235],[1.9,1.23],[2.45,1.2],[2.66,1.13],[2.74,1.03],[2.78,.85]],
    glass:[1.42,.76,-.86,-1.08],sides:[[.04,.53],[.575,.95]],light:[.86,1.05],tail:[.92,1.28],corner:.12,tumble:.78,beltIn:.91,taper:[.1,.6,.03,.3],bow:.09,crown:.035}),
  van:D({length:5.55,width:2.02,height:2.12,front:2.62,rear:-2.93,axles:[1.68,-1.62],radius:.35,track:1.73,mass:2150,wheel:'steel',clear:.21,panel:true,
    top:[[-2.93,1.18],[-2.6,1.2],[-.8,1.2],[.6,1.19],[1.5,1.17],[2.0,1.12],[2.35,1.05],[2.52,.95],[2.59,.86],[2.62,.72]],
    glass:[2.02,1.06,-2.78,-2.88],sides:[[.015,.215]],light:[.76,.94],tail:[.95,1.45],corner:.15,tumble:.86,beltIn:.95,taper:[.16,.7,.05,.4],crown:.045}),
  truck:D({length:7.5,width:2.1,height:2.32,front:3.02,rear:-.1,axles:[2.2,-2.3],radius:.41,track:1.78,mass:4600,wheel:'steel',clear:.36,cargo:[-4.45,.62,2.42,3.28],
    top:[[-.1,1.35],[.8,1.35],[1.6,1.34],[2.1,1.28],[2.6,1.26],[2.88,1.17],[2.97,1.07],[3.02,.9]],
    glass:[2.3,1.62,.36,.24],sides:[[.05,.86]],light:[.86,1.05],tail:[.6,.8],corner:.14,tumble:.86,beltIn:.93,taper:[.12,.6,.02,.2]}),
};
export const TYPES=Object.keys(SPECS);

const along=(a,b,n)=>Array.from({length:n+1},(_,i)=>a+(b-a)*i/n);

/** One body type. detail: 'near' | 'mid' | 'low'. Returns Shell (wheels included except when near). */
export function buildBody(type,detail='near') {
  const spec=SPECS[type],near=detail==='near',low=detail==='low',S=new Shell(),half=spec.width/2,{front,rear,clear}=spec;
  const R=spec.radius,Ra=R+.062;
  const [kf,rf,kr,rr]=spec.taper;
  // Half width in plan, edge rounding and lower-edge lift near the two ends.
  const ends=z=>{
    const df=front-z,dr=z-rear,e=(d,r,k)=>d<r?k*Math.pow(1-d/r,2.5):0,round=d=>d<.07?.06*(1-Math.sqrt(Math.max(0,1-(1-d/.07)**2))):0;
    return {w:half*(1-e(df,rf,kf)-e(dr,rr,kr))-round(df)-round(dr),lift:round(df)+round(dr)+e(df,.55,.1)+e(dr,.5,.09)};
  };
  const bowed=(x,z)=>z-spec.bow*(x/half)**2*Math.max(0,1-(front-z)/.9)+spec.bow*.7*(x/half)**2*Math.max(0,1-(z-rear)/.8);
  const arch=z=>{
    let y=clear+ends(z).lift;
    for (const a of spec.axles) {const d=z-a;if (!low && Math.abs(d)<Ra+1e-6) y=Math.max(y,R+Math.sqrt(Math.max(0,Ra*Ra-d*d)));}
    return y;
  };
  const top=z=>curve(spec.top,z);
  const bedAt=z=>spec.bed && z>spec.bed[0] && z<spec.bed[1];
  // ---- lower body ----
  const zs=new Set([rear,front]);
  (near?[.015,.045,.1,.2,.36,.6]:low?[.12]:[.06,.3]).forEach(d=>{zs.add(rear+d);zs.add(front-d);});
  for (const a of spec.axles) {
    if (a<rear || low) continue;
    const n=near?10:4;
    for (let k=0;k<=n;k++) zs.add(a+Ra*Math.cos(Math.PI*k/n));
    zs.add(a+Ra+.004);zs.add(a-Ra-.004);
  }
  if (spec.bed) for (const z of spec.bed) {zs.add(z);zs.add(z+.004);}
  if (near) along(rear+.6,front-.6,9).forEach(z=>{if (spec.axles.every(a=>Math.abs(z-a)>Ra+.05)) zs.add(z);});
  else if (low) for (const [z] of spec.top.filter((_,k)=>k%3===2)) zs.add(z);
  else for (const [z] of spec.top) if (spec.axles.every(a=>Math.abs(z-a)>Ra+.05)) zs.add(z);
  const stations=[...zs].sort((a,b)=>a-b).filter((z,i,l)=>i===0 || z-l[i-1]>.0025);
  const section=z=>{
    const {w}=ends(z),b=arch(z),t=top(z),belt=Math.min(t-.12,clear+.62*(t-clear)+.02),h=Math.max(.02,t-b);
    const mid=Math.max(b+.02,clear+.3*(t-clear)),cr=Math.max(b+.04,belt);
    let pts;
    if (near) pts=[[w*.965,b],[w*.992,b+Math.min(.07,h*.2)],[w,Math.max(mid,b+h*.35)],[w*.992,Math.max(cr,b+h*.6)],[w*.985,t-Math.min(.085,h*.25)],[w*.962,t-Math.min(.03,h*.1)],[w*.915,t-.004],[w*.5,t+spec.crown*.7],[w*.2,t+spec.crown*.96]];
    else if (low) pts=[[w*.97,b+.02],[w,Math.max(mid,b+h*.45)],[w*.95,t-.02],[w*.5,t+spec.crown*.7]];
    else pts=[[w*.975,b],[w,Math.max(mid,b+h*.35)],[w*.985,t-Math.min(.085,h*.25)],[w*.93,t-.006],[w*.45,t+spec.crown*.75]];
    if (bedAt(z) && !low) {
      const floor=.86,k=w*.88;
      pts=near?[...pts.slice(0,6),[w*.93,t],[k,t-.012],[k-.01,floor]]:[...pts.slice(0,3),[w*.93,t],[k,floor]];
    }
    const row=pts.map(([x,y])=>[x,y]);
    const centre=bedAt(z) && !low?.86:t+spec.crown;
    return [...row.map(([x,y])=>[x,y,bowed(x,z)]),[0,centre,z],...row.toReversed().map(([x,y])=>[-x,y,bowed(x,z)])];
  };
  const rows=stations.map(section),cols=rows[0].length,bedCols=near?7:low?9:3;
  const paintOf=(r,k)=>{
    const inner=Math.min(k,cols-1-k);
    return bedAt(stations[r]) && inner>=bedCols?M.bed:M.paint;
  };
  S.grid(rows,paintOf,{flip:true});
  for (const [r,flip] of [[0,true],[rows.length-1,false]]) { // end caps
    const row=rows[r],c=S.vertex(0,(row[0][1]+row[(cols-1)/2][1])/2,row[(cols-1)/2][2]+(flip?-.012:.012),M.paint);
    const ids=row.map(p=>S.vertex(...p,M.paint));
    for (let k=0;k<cols;k++) {const n=(k+1)%cols;if (flip) S.tri(c,ids[k],ids[n]); else S.tri(c,ids[n],ids[k]);}
  }
  const lowerEnd=S.count;
  // ---- greenhouse ----
  const [wf,rfz,rrz,rb]=spec.glass,H=spec.height,edge=H-.062,yBelt=z=>top(z)-.05;
  const ring=(t,inset=0,y=null)=>{
    const f=wf+(rfz-wf)*t-inset,r=rb+(rrz-rb)*t+inset,w=half*(spec.beltIn+(spec.tumble-spec.beltIn)*t*(.75+.25*t))-inset,c=Math.max(.05,spec.corner-inset*.3),bow=spec.wsBow*(1+t*.2);
    const side=near?5:low?1:2,arc=near?3:1,face=near?3:1,pts=[];
    const put=(x,z)=>pts.push([x,z]);
    for (let k=0;k<face;k++) {const x=(w-c)*k/face;put(x,f-bow*(x/w)**2);}
    for (let k=0;k<=arc;k++) {const a=Math.PI/2*k/arc;put(w-c+c*Math.sin(a),f-bow*((w-c)/w)**2-c+c*Math.cos(a)-bow*.3*Math.sin(a));}
    const z1=f-bow*((w-c)/w)**2-c-bow*.3,z0=r+c+bow*.4;
    for (let k=1;k<side;k++) {const u=k/side;put(w+.012*Math.sin(Math.PI*u),z1+(z0-z1)*u);}
    for (let k=0;k<=arc;k++) {const a=Math.PI/2*k/arc;put(w-c+c*Math.cos(a),z0-c*Math.sin(a));}
    for (let k=face-1;k>0;k--) {const x=(w-c)*k/face;put(x,z0-c-bow*.4*(1-(x/(w-c))**2));}
    put(0,z0-c-bow*.4);
    const all=[...pts,...pts.slice(1,-1).toReversed().map(([x,z])=>[-x,z])];
    return all.map(([x,z])=>{const b=yBelt(Math.max(rear+.05,Math.min(front-.1,z)));return [x,y ?? b+(edge-b)*t,z];});
  };
  const levels=near?[0,.25,.5,.75,.93,1]:low?[0,1]:[0,.55,1];
  const greenRows=levels.map(t=>ring(t));
  if (near) greenRows.push(ring(1,.05,H-.028),ring(1,.2,H-.004)); else greenRows.push(ring(1,.16,H-.008));
  const greenStart=S.count;
  S.grid(greenRows,M.paint,{closed:true,flip:true});
  const last=greenRows.at(-1),lastStart=S.count-last.length,mz=last.reduce((s,p)=>s+p[2],0)/last.length;
  const roofC=S.vertex(0,H+spec.crown*.35,mz,M.paint);
  for (let k=0;k<last.length;k++) S.tri(roofC,lastStart+k,lastStart+(k+1)%last.length);
  fixWinding(S,greenStart);
  fixWinding(S,0,lowerEnd);
  S.smooth(0,lowerEnd,.55);
  S.smooth(greenStart,S.count,.3);
  const shellTris=S.i.length;
  dress(S,spec,{near,low,half,top,edge,Ra,shellTris});
  // ---- underside, wells, cargo box ----
  const core=half-(near?.32:.15),underTop=Math.min(.72,top(0)-.2),back=spec.cargo?spec.cargo[0]+.3:rear+.12;
  S.box(-core,clear-.02,back+.14,core,underTop,Math.min(front-.2,spec.axles[0]+Ra),M.under,0,'Y');
  S.box(-half*.6,clear-.02,spec.axles[0],half*.6,clear+.1,front-.34,M.under,0,'Y');
  if (near) {
    for (const a of spec.axles) if (a>rear) {
      const n=8,ringPts=Array.from({length:n+1},(_,k)=>{const th=Math.PI*k/n;return [R+Ra*Math.sin(th),a+Ra*Math.cos(th)];});
      for (const sx of [1,-1]) {
        const start=S.count;
        S.grid(ringPts.map(([y,z])=>{const w=ends(z).w*.962;return [[sx*w,y,z],[sx*core,y,z]];}),M.under);
        for (let t=S.i.length-n*6;t<S.i.length;t+=3) if (sx<0) [S.i[t+1],S.i[t+2]]=[S.i[t+2],S.i[t+1]];
        for (let v=start;v<S.count;v++) {const y=S.p[v*3+1]-R,z=S.p[v*3+2]-a;S.n.splice(v*3,3,0,-y/Ra,-z/Ra);}
      }
    }
    // Floor between the sills.
    const cuts=[rear+.14,...spec.axles.filter(a=>a>rear).toSorted((a,b)=>a-b).flatMap(a=>[a-Ra,a+Ra]),front-.16];
    for (let k=0;k<cuts.length;k+=2) S.box(-half*.95,clear+.01,cuts[k],half*.95,clear+.02,cuts[k+1],M.under,0,'YxXzZ');
  }
  if (spec.cargo) cargo(S,spec,near);
  if (!near) for (const a of spec.axles) for (const sx of [1,-1]) S.append(buildWheel(spec,low?'low':'far'),[sx*(spec.track/2),R,a],sx<0);
  return S;
}

/** Flip triangles of a closed shell that face its axis. */
function fixWinding(S,from,to=S.count) {
  let cx=0,cy=0,cz=0,n=0;
  for (let v=from;v<to;v++) {cx+=S.p[v*3];cy+=S.p[v*3+1];cz+=S.p[v*3+2];n++;}
  cx/=n;cy/=n;cz/=n;
  let vote=0;
  const each=f=>{for (let t=0;t<S.i.length;t+=3) if (S.i[t]>=from && S.i[t]<to) f(t);};
  each(t=>{
    const [a,b,c]=[S.i[t]*3,S.i[t+1]*3,S.i[t+2]*3],P=S.p;
    const ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2];
    vote+=(uy*vz-uz*vy)*(P[a]-cx)+(uz*vx-ux*vz)*(P[a+1]-cy)+(ux*vy-uy*vx)*(P[a+2]-cz);
  });
  if (vote<0) each(t=>{[S.i[t+1],S.i[t+2]]=[S.i[t+2],S.i[t+1]];});
}

function cargo(S,spec,near) {
  const [z0,z1,w,h]=spec.cargo,y0=1.02,x=w/2,b=near?.035:.0,c=M.boxWhite;
  S.box(-x,y0,z0,x,h,z1,c);
  if (near) {
    for (const sx of [-x,x]) for (const z of [z0,z1]) S.box(sx-b,y0,z-b,sx+b,h+b*.6,z+b,M.alloy);
    for (const z of [z0,z1]) S.box(-x-b,h-b,z-b,x+b,h+b,z+b,M.alloy);
    for (const sx of [-x,x]) {S.box(sx-b,h-b,z0,sx+b,h+b,z1,M.alloy);S.box(sx-b,y0-b,z0,sx+b,y0+b,z1,M.alloy);}
    for (let k=1;k<9;k++) {const y=y0+(h-y0)*k/9;S.box(-x+.06,y-.006,z0-.012,x-.06,y+.006,z0,M.alloy,0,'Z');} // roll-up door slats
    for (const sx of [-1,1]) {
      S.box(sx*(x-.18)-.12,y0-.22,z0-.05,sx*(x-.18)+.12,y0-.08,z0,M.red,LIGHT.tail);
      S.box(sx*(x-.46)-.1,y0-.2,z0-.045,sx*(x-.46)+.1,y0-.1,z0,M.amber,sx>0?LIGHT.left:LIGHT.right);
      for (let k=0;k<3;k++) S.box(sx*x-(sx>0?0:.012),y0+.02,z0+.3+k*1.4,sx*x+(sx>0?.012:0),y0+.08,z0+.42+k*1.4,M.amber);
    }
  }
  S.box(-x*.82,.62,z0+.05,x*.82,y0,z1+.1,M.under);
  S.box(-x*.95,.5,z0-.1,x*.95,.62,z0+.1,M.black);
  for (const sx of [-1,1]) S.box(sx*x*.62-.16,.5,-3.0,sx*x*.62+.16,.95,-1.6,M.under);
}

/** Glass, lamps, grille, seams, handles, mirrors and plates laid onto the shell. */
function dress(S,spec,{near,low,half,top,belt,edge,ring,shellTris,Ra}) {
  const {front,rear,clear,glass:[wf,rfz,rrz,rb]}=spec,H=spec.height,limit=shellTris,o=(extra={})=>({limit,...extra,...(near?null:{lift:(extra.lift ?? .004)+(low?.03:.014),nu:Math.max(extra.nu ?? 1,low?2:4),nv:Math.max(extra.nv ?? 1,low?1:2)})});
  const q=(a,b)=>near?a:b;
  const botT=.1,yAt=(t,z)=>{const b=top(z)-.05;return b+(edge-b)*t;};
  const zf=t=>wf+(rfz-wf)*t,zr=t=>rb+(rrz-rb)*t;
  const wAt=t=>half*(spec.beltIn+(spec.tumble-spec.beltIn)*t*(.75+.25*t));
  // Glass follows the greenhouse surface exactly: across the front and rear, along the sides.
  const at=(side,t,u)=>{
    const f=zf(t),r=zr(t),w=wAt(t),c=Math.max(.05,spec.corner),bow=spec.wsBow*(1+t*.2);
    let x,z;
    if (side==='f') {x=u*(w-c*.75);z=f-bow*(x/w)**2-(Math.abs(x)>w-c?(Math.abs(x)-w+c)**2/(2*c):0);}
    else if (side==='r') {x=-u*(w-c*.8);z=r+bow*.4*Math.min(1.2,(x/(w-c))**2)+(Math.abs(x)>w-c?(Math.abs(x)-w+c)**2/(2*c):0);}
    else {
      const z1=f-bow*((w-c)/w)**2-c-bow*.3,z0=r+c+bow*.4;
      z=z1+(z0-z1)*u;x=w+.012*Math.sin(Math.PI*Math.max(0,Math.min(1,u)));
    }
    const b=top(Math.max(rear+.05,Math.min(front-.1,z)))-.05;
    return [x,b+(edge-b)*t,z];
  };
  const pane=(side,t0,t1,u0,u1,m,lift,nu,nv)=>{
    const ids=[];
    for (let j=0;j<=nv;j++) for (let i=0;i<=nu;i++) {
      const t=t0+(t1-t0)*j/nv,u=u0+(u1-u0)*i/nu,p=at(side,t,u),e=.004,a=at(side,t,u+e),b=at(side,t+e,u);
      const ux=a[0]-p[0],uy=a[1]-p[1],uz=a[2]-p[2],vx=b[0]-p[0],vy=b[1]-p[1],vz=b[2]-p[2];
      let n=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx];
      const l=Math.hypot(...n) || 1,want=side==='f'?n[2]:side==='r'?-n[2]:n[0],k=(want<0?-1:1)/l;
      n=n.map(v=>v*k);
      ids.push({p:p.map((v,q)=>v+n[q]*lift),n});
    }
    const put=mirror=>{
      const base=ids.map(({p,n})=>S.vertex(mirror?-p[0]:p[0],p[1],p[2],m,0,[mirror?-n[0]:n[0],n[1],n[2]]));
      for (let j=0;j<nv;j++) for (let i=0;i<nu;i++) {
        const a=base[j*(nu+1)+i],b=base[j*(nu+1)+i+1],c=base[(j+1)*(nu+1)+i+1],d=base[(j+1)*(nu+1)+i];
        const P=S.p,ux=P[b*3]-P[a*3],uy=P[b*3+1]-P[a*3+1],uz=P[b*3+2]-P[a*3+2],vx=P[c*3]-P[a*3],vy=P[c*3+1]-P[a*3+1],vz=P[c*3+2]-P[a*3+2];
        const dot=(uy*vz-uz*vy)*S.n[a*3]+(uz*vx-ux*vz)*S.n[a*3+1]+(ux*vy-uy*vx)*S.n[a*3+2];
        if (dot>0) S.quad(a,b,c,d); else S.quad(a,d,c,b);
      }
    };
    put(false);
    if (side==='l') put(true);
  };
  const nv=q(4,1);
  if (!low) pane('f',.1,.955,-1,1,M.gloss,near?.004:.016,q(8,3),nv);
  pane('f',.15,.93,-.955,.955,M.glass,near?.008:.024,q(8,3),nv);
  if (!spec.panel && !spec.cargo) {
    if (!low) pane('r',.1,.95,-.98,.98,M.gloss,near?.004:.016,q(8,3),nv);
    pane('r',.15,.92,-.92,.92,M.glass,low?.02:.008,q(8,2),nv);
  }
  spec.sides.forEach(([a,b])=>{
    if (!low) pane('l',.1,.94,a-.012,b+.012,M.gloss,.004,q(4,1),nv);
    pane('l',.135,.905,a,b,M.glass,low?.02:.012,q(4,1),nv);
  });
  const sideZ=(u,t=.1)=>at('l',t,u)[2];
  // Front: grille, intake, lamps, plate.
  const [l0,l1]=spec.light,bx=half*.9;
  const gy0=l0-.04,gy1=l1-.015,gx=half*.5;
  S.patch('f',[[-gx*.86,gy0-.1],[gx*.86,gy0-.1],[gx,gy1],[-gx,gy1]],M.black,o({nu:q(8,2),nv:q(3,1),lift:.008}));
  if (near) for (let k=0;k<4;k++) {const y=gy0-.07+(gy1-gy0+.04)*k/3;S.patch('f',[[-gx*.84,y],[gx*.84,y],[gx*.84,y+.012],[-gx*.84,y+.012]],spec.cladding || spec.bed?M.chrome:M.dark,o({nu:8,nv:1,lift:.014}));}
  if (near) S.patch('f',[[-.055,gy1-.1],[.055,gy1-.1],[.055,gy1-.03],[-.055,gy1-.03]],M.chrome,o({nu:1,nv:1,lift:.02}));
  if (!low) S.patch('f',[[-bx*.62,clear+.07],[bx*.62,clear+.07],[bx*.7,clear+.19],[-bx*.7,clear+.19]],M.black,o({nu:q(6,1),nv:1,lift:.005}));
  S.both('f',[[half*.5,l0],[half*.93,l0+.02],[half*.93,l1+.02],[half*.53,l1]],low?M.lamp:M.lampDark,o({nu:q(8,low?1:2),nv:q(3,1),lift:.008,light:low?LIGHT.head:0}));
  if (!low) S.both('l',[[front-.06,l0+.01],[front-.46,l1-.05],[front-.5,l1+.03],[front-.06,l1+.015]],M.lampDark,o({nu:q(5,1),nv:q(2,1),lift:.008}));
  if (!low) S.both('f',[[half*.56,l0+.025],[half*.74,l0+.025],[half*.74,l1-.02],[half*.58,l1-.02]],M.lamp,o({nu:q(4,1),nv:q(2,1),lift:.018,light:LIGHT.head}));
  if (near) {
    S.both('f',[[half*.77,l0+.03],[half*.87,l0+.035],[half*.87,l1-.015],[half*.77,l1-.02]],M.lamp,o({nu:3,nv:2,lift:.018,light:LIGHT.head}));
    S.both('f',[[half*.55,l1-.012],[half*.9,l1+.006],[half*.9,l1+.016],[half*.55,l1-.002]],M.white,o({nu:6,nv:1,lift:.02,light:LIGHT.head}));
    S.both('l',[[front-.28,l0+.03],[front-.4,l0+.045],[front-.42,l1-.01],[front-.28,l1-.01]],M.amber,o({nu:2,nv:1,lift:.011,light:LIGHT.left,lightRight:LIGHT.right}));
    S.both('f',[[half*.7,clear+.09],[half*.82,clear+.1],[half*.82,clear+.16],[half*.71,clear+.16]],M.lamp,o({nu:1,nv:1,lift:.01}));
    S.patch('f',[[-.16,clear+.2],[.16,clear+.2],[.16,clear+.29],[-.16,clear+.29]],M.plate,o({nu:1,nv:1,lift:.016}));
    S.patch('f',[[-.14,clear+.22],[.14,clear+.22],[.14,clear+.268],[-.14,clear+.268]],[.05,.09,.2,0,.5,0],o({nu:1,nv:1,lift:.018}));
  }
  // Rear: lamps, plate, bumper insert, exhaust.
  const [t0,t1]=spec.tail;
  if (!spec.cargo) {
    const tall=t1-t0>.2;
    S.both('r',[[half*(tall?.74:.5),t0],[half*.97,t0+.01],[half*.97,t1],[half*(tall?.78:.55),t1-.01]],M.red,o({nu:q(7,1),nv:q(3,1),lift:.014,light:LIGHT.tail}));
    if (!low) S.both('l',[[rear+.05,t0+.01],[rear+(tall?.14:.36),t0+.05],[rear+(tall?.16:.32),t1-.02],[rear+.05,t1-.005]],M.red,o({nu:q(4,1),nv:2,lift:.012,light:LIGHT.tail}));
    if (near) {
      S.both('r',[[half*.79,t0+.02],[half*.92,t0+.025],[half*.92,t0+.055],[half*.79,t0+.05]],M.amber,o({nu:5,nv:1,lift:.024,light:LIGHT.left,lightRight:LIGHT.right}));
      S.both('r',[[half*(tall?.79:.58),t0+.02],[half*(tall?.92:.72),t0+(tall?.07:.02)],[half*(tall?.92:.72),t0+(tall?.11:.055)],[half*(tall?.79:.58),t0+(tall?.11:.055)]].map(([x,y])=>tall?[x,y+.05]:[x,y]),M.white,o({nu:5,nv:2,lift:.024,light:LIGHT.reverse}));
      const py=spec.bed?t0-.2:Math.max(clear+.3,t0-.12);
      S.patch('r',[[-.16,py],[.16,py],[.16,py+.11],[-.16,py+.11]],M.plate,o({nu:1,nv:1,lift:.014}));
      S.patch('r',[[-.14,py+.028],[.14,py+.028],[.14,py+.08],[-.14,py+.08]],[.05,.09,.2,0,.5,0],o({nu:1,nv:1,lift:.016}));
      S.line('r',[-half*.8,t0-.14],[half*.8,t0-.14],.012,M.black,o());
      if (!tall) S.patch('r',[[-half*.5,t0+.03],[half*.5,t0+.03],[half*.5,t0+.06],[-half*.5,t0+.06]],M.chrome,o({nu:4,nv:1,lift:.008}));
    }
    S.patch('r',[[-half*.8,clear+.03],[half*.8,clear+.03],[half*.86,clear+(spec.bed?.22:.16)],[-half*.86,clear+(spec.bed?.22:.16)]],spec.bed?M.chrome:M.black,o({nu:q(6,1),nv:1,lift:.005}));
  }
  // Sills and arches.
  const [a0,a1]=spec.axles[1]>rear?[spec.axles[1]+Ra+.02,spec.axles[0]-Ra-.02]:[rear+.05,spec.axles[0]-Ra-.02];
  const sillH=spec.cladding?.15:.075;
  S.both('l',[[a1,clear+.012],[a0,clear+.012],[a0,clear+sillH],[a1,clear+sillH]],M.black,o({nu:q(4,1),nv:1,lift:.005}));
  if (near) {
    for (const a of spec.axles) if (a>rear) {
      const R=spec.radius,w0=Ra+.004,w1=Ra+(spec.cladding?.075:.022),segs=10;
      for (let k=0;k<segs;k++) {
        const A=Math.PI*(.06+.88*k/segs),B=Math.PI*(.06+.88*(k+1)/segs);
        const at=(th,r)=>[a+Math.cos(th)*r,R+Math.sin(th)*r];
        S.both('l',[at(A,w0),at(B,w0),at(B,w1),at(A,w1)],spec.cladding?M.black:M.paint,o({nu:1,nv:1,lift:spec.cladding?.012:.01}));
      }
    }
    doors(S,spec,o,{top,yAt,botT,clear,sideZ});
    S.line('t',[-half*.86,wf+.1],[half*.86,wf+.1],.02,M.black,o()); // cowl
    if (!spec.panel) {const hz=front-.22;S.line('t',[-half*.72,hz],[half*.72,hz],.012,M.black,o());}
    for (const sx of [1,-1]) S.line('t',[sx*half*.8,wf+.06],[sx*half*.66,front-.26],.01,M.black,o());
    // Wipers.
    for (const x of [-.36,.18]) S.patch('f',[[x-.32,yAt(.11,wf)],[x+.32,yAt(.13,wf)],[x+.32,yAt(.145,wf)],[x-.32,yAt(.125,wf)]],M.black,o({nu:3,nv:1,lift:.014}));
  }
  if (!low) mirrors(S,spec,{near,yAt,wAt,z:sideZ(spec.sides[0][0])-.06});
  if (low) for (const a of spec.axles) if (a>rear) {const r=spec.radius*.97;S.both('l',[[a-r*.6,.0+clear+.03],[a+r*.6,clear+.03],[a+r*.5,r*1.75],[a-r*.5,r*1.75]],M.rubber,o({nu:1,nv:1,lift:.006}));}
  if (near && spec.roofRails) for (const sx of [-1,1]) {
    const x=sx*half*spec.tumble*.88,y=H-.02;
    S.box(x-.016,y,rrz+.2,x+.016,y+.035,rfz-.15,M.dark,0,'y');
  }
  if (near && !spec.cargo) { // shark-fin antenna
    const z=rrz+.3,hit=S.ray([0,9,z],[0,-1,0],shellTris),y=hit?9-hit.t-.004:H;
    S.face([[-.018,y,z-.1],[0,y+.055,z-.1],[0,y,z+.09]],M.gloss);S.face([[.018,y,z-.1],[0,y,z+.09],[0,y+.055,z-.1]],M.gloss);S.face([[-.018,y,z-.1],[.018,y,z-.1],[0,y+.055,z-.1]],M.gloss);
  }
}

function doors(S,spec,o,{top,yAt,botT,clear,sideZ}) {
  const seam=(z,z2=z)=>S.line('l',[z,clear+.11],[z2,yAt(botT,z2)],.011,M.black,o());
  const handle=(z,y)=>S.both('l',[[z+.11,y],[z-.11,y],[z-.11,y+.034],[z+.11,y+.034]],M.paint,o({nu:2,nv:1,lift:.02}));
  const s=spec.sides.map(([a,b])=>[sideZ(a),sideZ(b)]),y=z=>top(z)-.14;
  const z0=s[0][0]-.06;
  S.door={z0:s.length>1?(s[0][1]+s[1][0])/2:s[0][1]-.06,z1:z0,y0:clear+.11,y1:spec.height-.075};
  seam(z0);
  if (s.length>1) {
    seam((s[0][1]+s[1][0])/2);
    const last=s[1][1]-.04,arch=spec.axles[1]+spec.radius+.09;
    S.line('l',[Math.max(last,arch),clear+.11],[Math.max(last,arch),spec.radius+.12],.011,M.black,o());
    S.line('l',[Math.max(last,arch),spec.radius+.12],[last,yAt(botT,last)],.011,M.black,o());
    handle(s[0][1]+.2,y(s[0][1]));handle(last+.22,y(last));
    S.line('l',[z0,clear+.11],[Math.max(last,arch),clear+.11],.01,M.black,o());
  } else {
    seam(s[0][1]-.06);handle(s[0][1]+.14,y(s[0][1]));
    if (spec.panel) { // cargo van: sliding door and rear doors
      seam(s[0][1]-1.25);handle(s[0][1]-.16,y(0));
      S.line('l',[s[0][1]-.1,top(0)-.02],[spec.rear+.3,top(-1)-.02],.022,M.black,o());
      S.line('r',[0,clear+.2],[0,spec.height-.16],.014,M.black,o());
      S.patch('r',[[.1,1.32],[.66,1.32],[.6,1.86],[.1,1.86]],M.glass,o({nu:3,nv:2,lift:.006}));
      S.patch('r',[[-.66,1.32],[-.1,1.32],[-.1,1.86],[-.6,1.86]],M.glass,o({nu:3,nv:2,lift:.006}));
    }
  }
  if (spec.bed) S.line('r',[-.86,.92],[.86,.92],.014,M.black,o());
  // Fuel door.
  const fz=spec.axles[1]-.12;
  if (fz-.5>spec.rear && !spec.cargo) {
    const fy=top(fz)-.2;
    for (const [p,q] of [[[fz,fy],[fz-.16,fy]],[[fz,fy-.14],[fz-.16,fy-.14]],[[fz,fy],[fz,fy-.14]],[[fz-.16,fy],[fz-.16,fy-.14]]]) S.line('l',p,q,.007,M.black,o({nu:1}));
  }
}

function mirrors(S,spec,{near,yAt,wAt,z}) {
  const y=yAt(.16,z)+.04,x=wAt(.12)+.02,big=spec.bed || spec.panel || spec.cargo?1.35:1;
  if (!near) {
    for (const s of [1,-1]) {const a=s*x,b=s*(x+.19*big);S.box(Math.min(a,b),y-.02,z-.05,Math.max(a,b),y+.12*big,z+.06,M.paint);}
    return;
  }
  for (const s of [1,-1]) {
    const start=S.count,cx=s*(x+.115*big),cy=y+.06*big,rows=[];
    const m=spec.panel || spec.cargo?M.black:M.paint;
    for (let j=0;j<=5;j++) {
      const v=-Math.PI/2+Math.PI*j/5,row=[];
      for (let i=0;i<8;i++) {
        const u=i/8*Math.PI*2,sx=Math.sign(Math.cos(u))*Math.pow(Math.abs(Math.cos(u)),.4),sz=Math.sign(Math.sin(u))*Math.pow(Math.abs(Math.sin(u)),.6);
        row.push([cx+s*sx*Math.pow(Math.cos(v),.6)*.1*big,cy+Math.sign(Math.sin(v))*Math.pow(Math.abs(Math.sin(v)),.75)*.066*big,z+sz*Math.cos(v)*(Math.sin(u)>0?.085:.03)]);
      }
      rows.push(row);
    }
    S.grid(rows,m,{closed:true,flip:true});
    fixWinding(S,start);
    S.smooth(start,S.count,.2);
    S.box(Math.min(s*x-s*.05,s*(x+.06)),cy-.07,z-.02,Math.max(s*x-s*.05,s*(x+.06)),cy-.03,z+.04,M.black);
    S.face([[cx-.08*big,cy-.052*big,z-.034],[cx-.08*big,cy+.052*big,z-.034],[cx+.08*big,cy+.052*big,z-.034],[cx+.08*big,cy-.052*big,z-.034]],M.chrome);
  }
}
