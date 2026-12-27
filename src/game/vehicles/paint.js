// What is painted on each kind of vehicle: the outlines of its windows, doors, lamps, grille and trim, worked out
// from its own lines, so they follow the body they lie on. Pure; no three.
import {createSkin,round,SIZE,CH} from './skin.js';
import {formOf,SPECS,line} from './specs.js';

const lerp=(a,b,t)=>a+(b-a)*t,seq=(a,b,n)=>Array.from({length:n+1},(_,i)=>lerp(a,b,i/n));
const rect=(a,b,c,d,r=0)=>round([[a,b],[c,b],[c,d],[a,d]],r);
const arc=(x,y,r,a,b,n=10)=>seq(a,b,n).map(t=>[x+Math.cos(t)*r,y+Math.sin(t)*r]);

/** The side window opening between two stations: along the shoulder, up the pillars, under the roof. */
function opening(spec,form,z0,z1,{low=.03,high=.085,slant0=0,slant1=0}={}) {
  const n=14,bottom=[],top=[];
  for (const t of seq(0,1,n)) {
    const z=lerp(z0,z1,t),y=form.belt(z)+low,k=Math.min(form.top(z)-form.edge*.35-high,spec.height-high-form.edge*.5);
    bottom.push([z,y]);
    if (k>y+.012) top.push([lerp(z0+slant0,z1-slant1,t),Math.max(y+.012,Math.min(k,form.top(lerp(z0+slant0,z1-slant1,t))-high-form.edge*.35))]);
  }
  return [...bottom,...top.reverse()];
}

function sides(S,spec,form) {
  const {panes,axles,radius:R,clear,front,rear}=spec,Ra=R+.062,{belt}=form;
  const sill=(spec.cabFoot?line(spec.cabFoot,panes.at(-1)?.[0] ?? 0,0):clear)+.13,last=panes.length-1;
  if (spec.school) { // a row of panes; the rails are the shader's
    for (const [a,b] of panes) {S.add('side','glass',rect(a,1.8,b,2.4,.03));S.add('side','seamA',rect((a+b)/2-.03,1.8,(a+b)/2+.03,2.4,.01));}
    S.add('side','trim',rect(rear+.1,.46,axles[1]-Ra,.62,.02));S.add('side','trim',rect(axles[1]+Ra,.42,axles[0]-Ra-.3,.55,.02));
  } else if (spec.bus) {
    for (const [a,b] of panes) S.add('side','glass',rect(a,1.42,b,2.5,.05));
    S.add('side','trim',rect(panes[0][0]-.06,1.37,panes[5][1]+.06,2.56,.06));
    S.add('side','glass',rect(4.2,.62,4.86,2.5,.04));
    S.add('side','seamA',rect(4.14,.5,4.92,2.58,.04));
    if (spec.rearDoor) {const [a,b]=spec.rearDoor;S.add('side','glass',rect(a+.06,.62,b-.06,2.5,.04));S.add('side','seamB',rect(a,.5,b,2.58,.04));S.add('side','seamA',[[(a+b)/2-.008,.5],[(a+b)/2+.008,.5],[(a+b)/2+.008,2.58],[(a+b)/2-.008,2.58]]);}
    S.add('side','second',[[rear,.95],[front,.95],[front,1.2],[rear,1.2]]);
    S.add('side','trim',[[rear+.1,clear-.1],[front-.1,clear-.1],[front-.1,clear+.1],[rear+.1,clear+.1]]);
  } else {
    // One dark opening with the panes set into it: the pillars between them are the opening's own.
    if (panes.length) {
      S.add('side','trim',opening(spec,form,panes[0][0]-.035,panes[last][1]+.035,{low:.008,high:.06,slant0:spec.rearCut*.9,slant1:0}));
      if (spec.trim==='bright') { // a bright moulding round the opening, or only along its foot on older shapes
        const a=panes[0][0]-.035,b=panes[last][1]+.035,to=spec.rearCut*.9,edge=opening(spec,form,a-.05,b+.05,{low:-.04,high:.02,slant0:to});
        // Where it may be: the shader draws the line itself along the opening's edge, finer than the sheet could hold.
        S.add('side','bright',spec.old?[...seq(a-.03,b+.03,10).map(z=>[z,belt(z)-.04]),...seq(b+.03,a-.03,10).map(z=>[z,belt(z)+.025])]:edge);
      }
      panes.forEach(([a,b],k)=>S.add('side','glass',round(opening(spec,form,a,b,{slant0:k?0:spec.rearCut}),.02,2)));
    }
    S.add('side','trim',[[axles[1]>rear?axles[1]+Ra:rear+.02,clear-.12],[axles[0]-Ra,clear-.12],[axles[0]-Ra,clear+spec.sill],[axles[1]>rear?axles[1]+Ra:rear+.02,clear+spec.sill]]);
    if (spec.cladding) for (const a of axles) if (a>rear) {
      const r=Ra+spec.cladding;
      S.add('side','trim',[...arc(a,R,r,-.35,Math.PI+.35,18),...arc(a,R,Ra*.7,Math.PI+.35,-.35,18)]);
    }
    // Doors: closed outlines, the front one on one sheet and the rear one on the other.
    const zf=panes.length?panes[last][1]+.045:0,frontBottom=Math.min(zf,axles[0]-Ra-.06);
    const doorTop=(a,b)=>seq(a,b,8).map(z=>[z,Math.min(form.top(z)-.035,spec.height-.045)]);
    const door=(a,b,ab=a,bb=b)=>round([[ab,sill],[bb,sill],[b,belt(b)-.02],...doorTop(b,a).map(([z,y])=>[z,Math.max(y,belt(z)+.02)]),[a,belt(a)-.02]],[.05,.05,.02,...Array(9).fill(.0),.02],3);
    if (spec.doors===1 && panes.length) {
      const b=spec.livery==='ambulance' || spec.tractor || spec.panel || spec.cargo?panes[last][0]-.07:panes[last][0]-.045;
      S.add('side','seamA',door(b,zf,b,Math.max(b+.6,frontBottom)));
    } else if (panes.length) {
      const p=panes[last],q=panes[last-1],mid=(p[0]+q[1])/2,end=q[0]-(last>1?.045:.02),arch=axles[1]+Ra+.05;
      S.add('side','seamA',door(mid,zf,mid,Math.max(mid+.6,frontBottom)));
      // The rear door gives way to the wheel.
      const foot=Math.max(end,arch);
      S.add('side','seamB',round([[foot,sill],[mid,sill],[mid,belt(mid)],...doorTop(mid,end).map(([z,y])=>[z,Math.max(y,belt(z)+.02)]),[end,belt(end)-.06],...(foot>end+.02?arc(axles[1],R,Ra+.05,Math.PI*.36,Math.PI*.08,5).filter(([z,y])=>z>end && y>sill && y<belt(end)-.1):[])],.02,2));
    }
    if (spec.sleeper) { // a bunk window, the locker door under it, the seam where cab meets sleeper
      const [a,b]=spec.sleeper,y=belt(a)+.32;
      S.add('side','trim',rect(a+.08,y-.02,b-.08,y+.3,.05));S.add('side','glass',rect(a+.1,y,b-.1,y+.28,.04));
      S.add('side','seamB',rect(a+.04,sill+.05,b-.02,belt(a)-.12,.05));
      if (spec.classic) S.add('side','seamA',[[b+.1,sill],[b+.115,sill],[b+.115,spec.height-.02],[b+.1,spec.height-.02]]);
    }
    if (spec.panel) {
      S.add('side','seamB',rect(-1.1,sill,.2,spec.height-.16,.06));
      S.add('side','seamA',[[rear+.25,1.22],[-.9,1.22],[-.9,1.235],[rear+.25,1.235]]);
      S.add('side','second',[[rear+.12,1.28],[rear+.12,1.55],[-1.96,1.55],[-1.25,1.06],[1.82,1.06],[1.82,.93],[-1.38,.93],[-2.06,1.28]]);
    } else if (spec.bed) {
      S.add('side','second',rect(rear+.22,.99,1.56,1.105,.024));
    } else if (!spec.livery && spec.doors===2) {
      S.add('side','second',rect(-1.06,.6875,.95,.8125,.014));
    }
    if (spec.bed) { // cab and bed are two bodies
      S.add('side','seamB',[[spec.bed[1]-.02,clear],[spec.bed[1]+.012,clear],[spec.bed[1]+.012,2],[spec.bed[1]-.02,2]]);
    }
    if (!spec.cargo && !spec.tractor) {
      const z=axles[1]-.06,y=belt(z)-.17;
      S.add('side','seamA',rect(z-.16,y-.15,z,y,.03));
    }
    if (spec.livery==='police') {
      const p=panes[last],q=panes[last-1];
      S.add('side','second',[[q[0]+.1,clear+.1],[frontBottom,clear+.1],[zf,belt(zf)+.6],[q[0]-.02,belt(q[0])+.6]]);
      void p;
    }
    if (spec.livery==='ambulance') S.add('side','second',[[rear,belt(0)-.38],[front,belt(0)-.38],[front,belt(0)-.16],[rear,belt(0)-.16]]);
  }
  // Lamps wrapped round from both ends.
  const [l0,l1]=spec.light,[t0,t1]=spec.tail,long=spec.bus?.16:.4;
  if (spec.lamp) {
    const {Y,z,S:e,style,day,low}=spec.lamp;
    if (z>.02 && style!=='round') {
      const body=[[front+.1,Y[0]],[front-z*.4,lerp(Y[0],e[0],.3)],[front-z,e[0]],[front-z-.015,e[1]],[front-z*.4,lerp(Y[1],e[1],.4)],[front+.1,Y[1]]];
      S.add('side','lamp',round(body,.012));
      if (day==='top' || day==='hook') S.add('side','seamB',[[front+.1,Y[1]-.024],[front-z*.4,lerp(Y[1],e[1],.4)-.022],[front-z*.93,e[1]-.016],[front-z*.93,e[1]-.004],[front-z*.4,lerp(Y[1],e[1],.4)-.006],[front+.1,Y[1]-.006]]);
      S.add('side','amber',round([[front-z*.62,lerp(Y[0],e[0],.72)+.012],[front-z*.95,e[0]+.012],[front-z*.95,e[0]+.03],[front-z*.62,lerp(Y[0],e[0],.72)+.034]],.004));
    } else if (style==='round') S.add('side','amber',rect(front-.2,Y[0]+.02,front-.08,Y[0]+.06,.01));
    if (low) S.add('side','lamp',rect(front-.13,low[2],front+.1,low[3],.02));
    // Where the bumper's skin ends: from the lamp down to the arch.
    const a=axles[0]+Ra*.66,b=R+Ra*.76,to=Math.max(a+.02,front-z+.03);
    // The edge of the whole bumper, not a sliver of a line: the sheet holds an edge finely, a sliver only in steps.
    if (!spec.bed && !spec.cargo) S.add('side','seamA',[[front+.3,-.6],[front+.3,e[0]-.002],[to,e[0]-.002],[a,b],[a,-.6]]);
    if (!spec.cargo && !spec.bed) {S.add('side','amber',rect(front-.3,clear+.27,front-.2,clear+.295,.006));S.add('side','lamp',rect(front-.31,clear+.26,front-.19,clear+.305,.008));}
  } else if (!spec.classic) { // conventional tractors carry both lenses on the separate fenders
    S.add('side','lamp',round([[front+.1,l0],[front-.12,l0+.005],[front-long,l1-.05],[front-long-.06,l1+.02],[front+.1,l1+.005]],.015));
    S.add('side','amber',rect(front-long*.82,l1-.045,front-long*.5,l1-.01,.008));
  }
  if (spec.tails) {
    const {Y,z,S:e,column}=spec.tails;
    S.add('side','lamp',round([[rear-.1,Y[0]],[rear+z*.35,lerp(Y[0],e[0],.25)],[rear+z,e[0]],[rear+z+.015,e[1]],[rear+z*.35,lerp(Y[1],e[1],.3)],[rear-.1,Y[1]]],.014));
    if (column) S.add('side','lamp',round([[rear-.1,column[1]],[rear+.13,column[1]],[rear+.24,column[2]],[rear-.1,column[2]]],.02));
    const a=axles[1]-Ra*.72,b=R+Ra*.7,to=Math.min(a-.02,rear+z*.8); // the rear bumper's own line, from the wheel to the lamp
    if (!spec.bed && !spec.panel) S.add('side','seamA',[[rear-.3,-.6],[a,-.6],[a,b],[to,Math.min(e[0],Y[0])-.004],[rear-.3,Math.min(e[0],Y[0])-.004]]);
    if (!spec.bed && !spec.panel) {S.add('side','lamp',rect(rear+.16,clear+.27,rear+.27,clear+.3,.008));}
  } else if (!spec.cargo && !spec.tractor && !spec.bus) S.add('side','lamp',rect(rear-.1,t0,rear+.13,t1,.015));
  if (spec.slide) S.add('side','trim',[[rear+.42,belt(rear+.5)-.13],[panes[0][1],belt(panes[0][1])-.13],[panes[0][1],belt(panes[0][1])-.118],[rear+.42,belt(rear+.5)-.118]]);
  if (spec.bed) S.add('side','trim',rect(rear-.1,clear-.1,axles[1]-Ra*.9,spec.place[1]-.1,.02));
  if (spec.cladding && !spec.bumper && !spec.bed) { // a crossover's bumpers are unpainted low down, from wheel to wheel round both ends
    const y=clear+.2;
    S.add('side','trim',[[axles[0]+Ra*.7,clear-.2],[front+.1,clear-.2],[front+.1,y-.02],[axles[0]+Ra*.9,y+.05],[axles[0]+Ra*.7,y+.05]]);
    if (axles[1]>rear) S.add('side','trim',[[rear-.1,clear-.2],[axles[1]-Ra*.7,clear-.2],[axles[1]-Ra*.7,y+.1],[axles[1]-Ra*.9,y+.1],[rear-.1,y+.06]]);
  }
  if (spec.lowBumper) for (const [a,b] of [[front-.42,front+.1],[rear-.1,rear+.36]]) S.add('side','trim',rect(a,clear-.1,b,spec.lowBumper-.02,.04));
}

function above(S,spec,form) {
  const {front}=spec,half=spec.width/2,[sf,sh]=spec.screen,w=z=>form.wide(z,form.top(z));
  if (spec.bus) return;
  const A=z=>w(z)-form.edge-.015;
  // Windscreen, with its dark frame, the cowl at its foot.
  const glassZ=seq(sh+.02,sf-.02,10);
  S.add('top','trim',[...seq(sh-.005,sf+.02,10).map(z=>[z,A(z)+.02]),...seq(sf+.02,sh-.005,10).map(z=>[z,-A(z)-.02])]);
  S.add('top','glass',[...glassZ.map(z=>[z,A(z)-.015]),...glassZ.toReversed().map(z=>[z,-A(z)+.015])]);
  S.add('top','trim',round([[sf-.06,A(sf)+.02],[sf+.07,A(sf)-.03],[sf+.1,A(sf)*.5],[sf+.1,-A(sf)*.5],[sf+.07,-A(sf)+.03],[sf-.06,-A(sf)-.02]],.03));
  if (spec.back && !spec.rearPane) {
    const [bh,bf]=spec.back,list=seq(bf+.02,bh-.02,8);
    S.add('top','trim',[...seq(bf,bh,8).map(z=>[z,A(z)+.01]),...seq(bh,bf,8).map(z=>[z,-A(z)-.01])]);
    S.add('top','glass',[...list.map(z=>[z,A(z)-.02]),...list.toReversed().map(z=>[z,-A(z)+.02])]);
  }
  // The hood.
  const hw=z=>form.wide(z,form.top(z))-form.edge*.55,hf=front-(spec.tractor?.16:spec.panel || spec.cargo?.2:.15),hb=sf+.1;
  S.add('top','seamA',round([[hb,-hw(hb)*.97],[hb+.02,0],[hb,hw(hb)*.97],...seq(hb+.15,hf-.1,5).map(z=>[z,hw(z)]),[hf-.02,hw(hf)*.78],[hf,0],[hf-.02,-hw(hf)*.78],...seq(hf-.1,hb+.15,5).map(z=>[z,-hw(z)])],.04,2));
  if (spec.bed) S.add('top','trim',rect(spec.bed[0]+.06,-half*.855,spec.bed[1]-.05,half*.855,.02));
  else if (!spec.panel && !spec.cargo && !spec.tractor && spec.back) { // trunk lid, or the hinge of a hatch
    const [bh,bf]=spec.back,end=spec.rear+.03;
    if (bf-end>.3) S.add('top','seamB',round([[bf-.04,-A(bf)],[bf-.04,A(bf)],[end+.1,half*.72],[end-.1,half*.7],[end-.1,-half*.7],[end+.1,-half*.72]],.05));
    else S.add('top','seamB',[[bh+.03,-A(bh)],[bh+.03,A(bh)],[end-.2,A(bh)],[end-.2,-A(bh)]]);
  }
  if (spec.livery==='police') S.add('top','second',[[sh-.02,-half*.7],[sh-.02,half*.7],[spec.back[0],half*.7],[spec.back[0],-half*.7]]);
}

function face(S,spec,form) {
  const half=spec.width/2,{clear,front}=spec,[l0,l1]=spec.light,[sf,sh]=spec.screen,w=z=>form.wide(z,form.top(z))-form.edge;
  const trap=(x0,y0,x1,y1,r=.03)=>round([[-x0,y0],[x0,y0],[x1,y1],[-x1,y1]],r);
  if (spec.school) {
    S.add('front','glass',trap(half*.92,1.8,half*.88,2.4,.05));
    S.add('front','trim',trap(half*.34,.9,half*.36,1.36,.04));S.add('front','bright',trap(half*.31,.95,half*.33,1.31,.03));
    S.add('front','lamp',rect(half*.5,l0,half*.76,l1,.02));S.add('front','bright',rect(half*.52,l0+.02,half*.74,l1-.02,.02));
    return;
  }
  if (spec.bus) {
    S.add('front','trim',trap(half*.93,1.22,half*.9,2.62,.1));
    S.add('front','glass',trap(half*.89,1.28,half*.86,2.42,.08));
    S.add('front','trim',trap(half*.66,2.45,half*.66,2.64,.02));S.add('front','lamp',trap(half*.62,2.48,half*.62,2.61,.015));S.add('front','amber',trap(half*.62,2.48,half*.62,2.61,.015)); // destination sign
    S.add('front','lamp',round([[half*.6,l0],[half*.95,l0+.02],[half*.95,l1],[half*.64,l1]],.03));
    for (const x of [.69,.82]) S.add('front','bright',arc(half*x,(l0+l1)/2,.062,0,6.283,12));
    S.add('front','amber',rect(half*.89,l0+.03,half*.94,l1-.02,.02));
    S.add('front','trim',trap(half*.9,clear-.1,half*.92,clear+.2,.04));
    return;
  }
  // Windscreen again for the steep ones.
  const H=z=>form.top(z);
  if (spec.classic) { // the nose is the radiator: all grille, the lamps stand on the fenders
    const hx=spec.hood[1];
    S.add('front','trim',[[-w(sf)-.01,H(sf)-.02],[w(sf)+.01,H(sf)-.02],[w(sh)+.01,H(sh)+.01],[-w(sh)-.01,H(sh)+.01]]);
    for (const s of [1,-1]) S.add('front','glass',round([[s*.04,H(sf)+.03],[s*(w(sf)-.04),H(sf)+.03],[s*(w(sh)-.05),H(sh)-.03],[s*.04,H(sh)-.03]].map(([x,y])=>[Math.abs(x),y]),.03));
    S.add('front','bright',trap(hx*.97,clear+.4,hx*.97,form.top(front)-.06,.04));
    S.add('front','trim',trap(hx*.84,clear+.5,hx*.84,form.top(front)-.16,.03));
    return;
  }
  S.add('front','trim',[[-w(sf)-.01,H(sf)-.02],[w(sf)+.01,H(sf)-.02],[w(sh)+.01,H(sh)+.01],[-w(sh)-.01,H(sh)+.01]]);
  S.add('front','glass',round([[-w(sf)+.02,H(sf)+.015],[w(sf)-.02,H(sf)+.015],[w(sh)-.03,H(sh)-.02],[-w(sh)+.03,H(sh)-.02]],.04));
  const {lamp,mouth,intake,gap}=spec,X=half*1.02;
  if (!lamp) { // the aero tractor: lamps in the hood's corners beside a tall grille
    const gx=half*.6,x0=gx+.035,mid=(l0+l1)/2,big=Math.min(.05,(l1-l0)*.36),g0=l0-.16,g1=l1-.01;
    S.add('front','lamp',round([[x0,l0+.005],[X,l0+.005],[X,l1+.005],[x0+.04,l1-.005]],.02));
    for (const x of [x0+.1,x0+.1+big*2.5]) if (x+big<half*.97) S.add('front','bright',arc(x,mid-.004,big,0,6.283,14));
    S.add('front','amber',round([[half*.875,l0+.02],[half*.955,l0+.022],[half*.955,l1-.035],[half*.89,l1-.035]],.01));
    S.add('front','trim',trap(gx*.86,g0,gx,g1,.035));
    S.add('front','bright',[trap(gx*.89,g0-.022,gx*1.03,g1+.016,.04),trap(gx*.84,g0+.012,gx*.97,g1-.016,.03)]);
    S.add('front','trim',trap(half*.5,clear+.07,half*.56,Math.min(g0-.07,clear+.17),.03));
    S.add('front','trim',trap(half*1.05,clear-.2,half*1.05,clear+.025,.02));
    return;
  }
  // The day lamp is marked in the second seam's channel, which only a lamp reads as light.
  const {style,day,x:lx,y:ly,Y:lY}=lamp,x0=half*lx,ym=(ly[0]+ly[1])/2,tall=ly[1]-ly[0];
  if (style==='round') {
    const r=tall/2,cx=x0+r+.02;
    S.add('front','lamp',arc(cx,ym,r,0,6.283,22));
    S.add('front','bright',[arc(cx,ym,r+.014,0,6.283,22),arc(cx,ym,r+.002,0,6.283,22)]);
    S.add('front','bright',arc(cx,ym,r*.52,0,6.283,16));
    S.add('front','seamB',[arc(cx,ym,r*.95,.25,2.9,14),arc(cx,ym,r*.76,2.9,.25,14)].flat());
    S.add('front','amber',arc(cx+r+.07,ym-.035,.034,0,6.283,10));S.add('front','lamp',arc(cx+r+.07,ym-.035,.036,0,6.283,10));
  } else {
    const foot=t=>lerp(ly[0],lY[0],t),head=t=>lerp(ly[1],lY[1],t),at=(t,v)=>[lerp(x0,X,t),lerp(foot(t),head(t),v)];
    S.add('front','lamp',round([at(0,0),at(.45,-.02),at(1,0),at(1,1),at(.45,1.02),at(.05,1)],.014));
    const W=X-x0;
    if (style==='reflector') { // clear glass over a big bowl and a small one
      const r=Math.min(tall*.4,.058);
      S.add('front','bright',arc(x0+W*.36,ym+.002,r,0,6.283,14));S.add('front','bright',arc(x0+W*.36+r*2.15,lerp(ym,(lY[0]+lY[1])/2,.4),r*.82,0,6.283,12));
      S.add('front','amber',round([at(.74,.12),at(.9,.12),at(.9,.8),at(.78,.8)],.01));
    } else if (style==='square') { // two lit blocks one over the other
      for (const [a,b] of [[.12,.42],[.52,.84]]) S.add('front','bright',round([at(.2,a),at(.62,a),at(.62,b),at(.2,b)],.012));
      S.add('front','amber',round([at(.7,.08),at(.86,.08),at(.86,.62),at(.7,.62)],.008));
    } else if (style==='slim') { // small lenses deep in a dark case
      const r=Math.max(.017,Math.min(.026,tall*.3));
      for (const t of [.3,.48,.64]) S.add('front','bright',arc(...at(t,.46),r,0,6.283,10));
      S.add('front','amber',round([at(.76,.1),at(.9,.1),at(.9,.34),at(.76,.34)],.004));
    }
    if (day==='top' || day==='hook') S.add('front','seamB',[at(.03,.99),at(1,.97),at(1,.78),at(.05,.8)]);
    if (day==='foot' || day==='hook') S.add('front','seamB',day==='foot'?[at(.02,.03),at(.72,.03),at(.7,.2),at(.04,.2)]:[at(.0,.05),at(.1,.05),at(.12,.97),at(.02,.97)]);
  }
  if (lamp.low) { // the main lamps in the bumper, under the day strip
    const [a,b,y0,y1]=lamp.low;
    S.add('front','lamp',rect(half*a,y0,half*b,y1,.03));
    for (const t of [.3,.7]) S.add('front','bright',arc(half*lerp(a,b,t),(y0+y1)/2,(y1-y0)*.27,0,6.283,12));
  }
  // The mouth, what it breathes through lower down, pockets at the corners, a lip that is never painted.
  const g0=mouth[2],g1=mouth[3],m0=half*mouth[0],m1=half*mouth[1];
  {
    S.add('front','trim',trap(m0,g0,m1,g1,Math.min(.05,(g1-g0)*.35)));
    if (spec.grille==='chrome') S.add('front','bright',[trap(m0+.022,g0-.02,m1+.026,g1+.018,.05),trap(m0+.002,g0+.002,m1+.002,g1-.002,.035)]);
    else if (spec.trim==='bright') S.add('front','bright',[trap(m0+.008,g0-.01,m1+.01,g1+.002,.05),trap(m0,g0,m1,g1+.02,.05)]);
  }
  if (intake) S.add('front','trim',trap(half*intake[0],intake[2],half*intake[1],intake[3],.03));
  const foot=clear+.15; // where the painted nose ends: nothing below it, and pockets keep a hand's breadth of paint under them
  if (gap) {
    const [a,b,g,h]=gap,y0=Math.max(g,foot+.05),y1=Math.max(h,y0+.1);
    S.add('front','trim',round([[half*a,y0],[half*b,y0+.01],[half*(b+.02),y1],[half*(a+.05),y1-.02]],.025));
    if (y1-y0>.12) {S.add('front','lamp',rect(half*lerp(a,b,.3),lerp(y0,y1,.4),half*lerp(a,b,.78),lerp(y0,y1,.62),.012));S.add('front','bright',rect(half*lerp(a,b,.36),lerp(y0,y1,.45),half*lerp(a,b,.72),lerp(y0,y1,.57),.008));}
  } else if (!spec.tractor && !spec.bumper && !lamp?.low) {S.add('front','trim',rect(half*.8-.075,foot+.035,half*.8+.075,foot+.135,.03));S.add('front','lamp',arc(half*.8,foot+.085,.034,0,6.283,12));S.add('front','bright',arc(half*.8,foot+.085,.026,0,6.283,10));}
  if (spec.bumper) {
    const [b0,b1]=spec.bumper;
    S.add('front',spec.grille==='chrome'?'bright':'trim',trap(half*1.05,b0,half*1.05,b1,.03));
    if (intake) S.add('front','trim',trap(half*intake[0],intake[2],half*intake[1],intake[3],.02));
  }
  if (spec.lowBumper) S.add('front','trim',trap(half*1.05,clear-.2,half*1.05,spec.lowBumper,.04));
  S.add('front','trim',trap(half*1.05,clear-.2,half*1.05,clear+(spec.cladding?.09:.035),.02));
  if (spec.cladding && !spec.bumper) S.add('front','trim',round([[half*.93,clear],[half*1.05,clear],[half*1.05,spec.radius+.3],[half*.985,spec.radius+.26]],.02));
  if (spec.cladding && !spec.bumper) { // the dark chin: up to the intake in the middle, a step down under the painted corners
    const y=intake?intake[3]+.012:clear+.24,x=half*(intake?intake[1]:.6);
    S.add('front','trim',round([[-half*1.05,clear-.2],[half*1.05,clear-.2],[half*1.05,clear+.18],[half*.8,clear+.17],[x+.03,y],[-x-.03,y],[-half*.8,clear+.17],[-half*1.05,clear+.18]],.02));
  }
  if (spec.skid || spec.cladding>.04 && !spec.bumper) S.add('front','bright',round([[-half*.5,clear+.03],[half*.5,clear+.03],[half*.6,clear+.105],[half*.56,clear+.115],[half*.46,clear+.06],[-half*.46,clear+.06],[-half*.56,clear+.115],[-half*.6,clear+.105]],.008));
  void front;
}

function tail(S,spec,form) {
  const half=spec.width/2,{clear,rear}=spec,[t0,t1]=spec.tail;
  if (spec.cargo || spec.tractor) return;
  const tall=t1-t0>.2,trap=(x0,y0,x1,y1,r=.03)=>round([[-x0,y0],[x0,y0],[x1,y1],[-x1,y1]],r);
  if (spec.back && !spec.rearPane) {
    const [bh,bf]=spec.back,w=z=>form.wide(z,form.top(z))-form.edge;
    if (spec.bed) {
      S.add('rear','trim',round([[-w(bf)+.02,form.belt(-.9)+.1],[w(bf)-.02,form.belt(-.9)+.1],[w(bh)-.05,spec.height-.13],[-w(bh)+.05,spec.height-.13]],.05));
      S.add('rear','glass',round([[-w(bf)+.05,form.belt(-.9)+.13],[w(bf)-.05,form.belt(-.9)+.13],[w(bh)-.08,spec.height-.16],[-w(bh)+.08,spec.height-.16]],.05));
    } else {
      // The same outline as from above, so that the pane's edge runs on where one view takes over from the other.
      const pane=(a,b,by,up)=>{const r=seq(a,b,8).map(z=>[w(z)-by,form.top(z)]);r[0][1]-=up;r[8][1]+=up;return round([...r,...r.toReversed().map(([x,y])=>[-x,y])],.04);};
      S.add('rear','trim',pane(bf,bh,.005,.01));S.add('rear','glass',pane(bf+.02,bh-.02,.035,0));
    }
  }
  if (spec.tails) {
    const {x,y,Y,bar,bars,column}=spec.tails,a=half*x,X=half*1.03,at=(t,v)=>[lerp(a,X,t),lerp(lerp(y[0],Y[0],t),lerp(y[1],Y[1],t),v)];
    if (bars) for (let k=0;k<bars;k++) {const w=(X-a)/bars;S.add('rear','lamp',round([[a+k*w+.012,Y[0]],[a+(k+1)*w-.012,Y[0]],[a+(k+1)*w-.004,Y[1]],[a+k*w+.02,Y[1]]],.012));}
    else S.add('rear','lamp',round([at(0,0),at(1,0),at(1,1),at(0,1)],.016));
    if (column) S.add('rear','lamp',round([[half*column[0],column[1]],[X,column[1]],[X,column[2]],[half*(column[0]+.02),column[2]]],.02));
    if (bar) S.add('rear','lamp',[[-a,y[1]-.03],[a,y[1]-.03],[a,y[1]-.008],[-a,y[1]-.008]]);
    if (bars) S.add('rear','bright',rect(a+.03,lerp(Y[0],Y[1],.12),a+(X-a)/bars-.03,lerp(Y[0],Y[1],.34),.006));
    else if (t1-t0>.2 && !column) {S.add('rear','amber',round([at(.12,.1),at(.8,.1),at(.8,.3),at(.12,.3)],.01));S.add('rear','bright',round([at(.12,.36),at(.8,.36),at(.8,.52),at(.12,.52)],.01));}
    else {S.add('rear','bright',round([at(.06,.12),at(.34,.12),at(.34,.42),at(.08,.42)],.008));S.add('rear','amber',round([at(.42,.12),at(.72,.12),at(.72,.4),at(.42,.4)],.008));}
  } else {
    const x0=half*(tall?.76:.5);
    S.add('rear','lamp',round([[x0,t0],[half*1.03,t0],[half*1.03,t1],[x0+(tall?.02:.05),t1]],.02));
    S.add('rear','amber',rect(Math.max(x0+.03,half*.8),lerp(t0,t1,.12),half*.95,lerp(t0,t1,.32),.01));
    S.add('rear','bright',rect(x0+.03,lerp(t0,t1,tall?.42:.14),tall?half*.94:half*.72,lerp(t0,t1,tall?.6:.42),.01));
  }
  if (spec.school) {
    S.add('rear','glass',trap(half*.3,1.78,half*.29,2.36,.04));
    for (const s of [1,-1]) {void s;S.add('rear','glass',rect(half*.42,1.78,half*.74,2.3,.04));}
    return;
  }
  if (spec.bus) {
    S.add('rear','trim',trap(half*.8,.55,half*.8,1.3,.04));
    S.add('rear','glass',trap(half*.75,1.75,half*.72,2.5,.08));
    return;
  }
  const py=spec.place[1],hatch=spec.stern.find(p=>p[1]>=.03 && p[0]>.5)?.[0] ?? t0-.1,skirt=spec.lowBumper ?? clear+(spec.cladding && !spec.bumper && !spec.bed?.26:spec.belly ? spec.belly-clear : .1);
  if (spec.bed) S.add('rear','trim',trap(half*1.05,clear-.2,half*1.05,py-.02,.01)); // nothing painted under its bumper
  if (!spec.bed) S.add('rear','trim',rect(-.21,py-.1,.21,py+.115,.025)); // the plate sits in a dark hollow
  S.add('rear','trim',trap(half*1.05,clear-.2,half*1.05,skirt,.03));
  if (spec.skid) S.add('rear','bright',round([[-half*.42,clear+.05],[half*.42,clear+.05],[half*.48,clear+.13],[-half*.48,clear+.13]],.02));
  if (spec.bumper && !spec.bed) S.add('rear','trim',trap(half*1.05,spec.bumper[0],half*1.05,spec.bumper[1],.03));
  if (spec.cladding && !spec.bumper) S.add('rear','trim',round([[half*.93,clear],[half*1.05,clear],[half*1.05,spec.radius+.3],[half*.985,spec.radius+.26]],.02));
  if (!spec.bed && !spec.panel) for (const y of [Math.max(skirt+.05,clear+.195)]) {S.add('rear','lamp',rect(half*.62,y,half*.82,y+.028,.008));}
  if (spec.panel) {
    S.add('rear','seamA',rect(0,clear+.2,half*.88,spec.height-.16,.06));
    S.add('rear','trim',rect(.1,1.3,half*.72,1.86,.06));S.add('rear','glass',rect(.12,1.32,half*.7,1.84,.05));
    S.add('rear','bright',[[.02,1.02],[.05,1.02],[.05,1.2],[.02,1.2]]);
  } else if (spec.bed) S.add('rear','seamA',trap(half*.79,t0-.12,half*.79,spec.height,.03));
  else if (spec.rearPane) { // a side-hung door behind the spare wheel
    const [a,y0,b,y1]=spec.rearPane;
    S.add('rear','trim',trap(half*a+.03,y0-.03,half*b+.03,y1+.03,.05));S.add('rear','glass',trap(half*a,y0,half*b,y1,.04));
    S.add('rear','seamA',trap(half*.8,hatch+.02,half*.78,spec.height-.07,.04));
  } else { // lid or hatch: up from the bumper, in by the lamps
    const lid=spec.tails?half*spec.tails.x:half*.72;
    S.add('rear','seamA',round([[-half*.8,hatch],[half*.8,hatch],[Math.max(lid,half*.5)+(tall?-.02:.0),t0],[tall?lid-.02:lid,t1+.02],[half*.74,Math.max(t1+.1,spec.height-.06)],[-half*.74,Math.max(t1+.1,spec.height-.06)],[-(tall?lid-.02:lid),t1+.02],[-(Math.max(lid,half*.5)+(tall?-.02:.0)),t0]],.03));
  }
  void rear;
}

/** {data, layout} for a kind of vehicle. */
export function skinOf(type) {
  const spec=SPECS[type],form=formOf(spec),S=createSkin(spec);
  if (spec.trailer) return S;
  sides(S,spec,form);above(S,spec,form);face(S,spec,form);tail(S,spec,form);
  return S;
}

/** For previews without the vehicle shader: the skin read at each vertex into its colour (coarse, but windows and lamps show). */
export function bakeSkin(shell,type) {
  const {data}=skinOf(type),n=SIZE*SIZE*4,col={glass:[.012,.016,.02],trim:[.016,.016,.017],lamp:[.6,.6,.62],red:[.3,.008,.01],amber:[.62,.2,.02],bright:[.62,.64,.66]};
  for (let v=0;v<shell.count;v++) {
    const u=shell.u[v*2],w=shell.u[v*2+1];
    if (!(u>=0)) continue;
    const o=(Math.min(SIZE-1,Math.floor(w*SIZE))*SIZE+Math.min(SIZE-1,Math.floor(u*SIZE)))*4,at=(k)=>data[(k>3?n:0)+o+(k&3)]>128;
    const c=at(CH.lamp)?at(CH.amber)?col.amber:shell.p[v*3+2]>0?col.lamp:col.red:at(CH.glass)?col.glass:at(CH.trim)?col.trim:at(CH.bright)?col.bright:null;
    if (c) shell.c.splice(v*4,4,c[0],c[1],c[2],0);
  }
  return shell;
}
