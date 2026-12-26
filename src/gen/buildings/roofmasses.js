// The masses of a house, read from the survey. An outline is drawn round eaves, porch and sunroom alike, so its corners do not say where the
// tall part of a house ends and the low one begins: a plan cut at those corners gives a jumble of little roofs over what is a plain box
// with a low strip before it. Here the few roofs of the catalogue are looked for that explain the single returns, whatever the corners
// say. Every piece has its price, the outline stays covered, and nothing stands outside it.
import {solid} from './roof.js';

// What a return counts at most (m), and the prices, all in cubic metres of error: of a piece, of a square metre of outline without a roof
// and of a roof beyond the outline, of the rarer forms.
const GOOD=.06,CAP=1.5,PIECE=3.2,SMALL=2.2,BARE=1.1,BEYOND=1.6,SHED=1.2,HALF=.5,OTHER=.35;
const CELL=.9,DOTS=170,MOST=7;
// Roof forms: gables along u and v with their four hip choices, sheds rising to each side, flat.
const FORMS=[];
for (const axis of ['u','v']) for (const hip of [[false,false],[true,true],[true,false],[false,true]]) FORMS.push({type:'gable',axis,hip,rise:null,fee:hip[0]!==hip[1]?HALF:0});
for (const rise of [0,1,2,3]) FORMS.push({type:'shed',axis:rise%2?'u':'v',hip:[false,false],rise,fee:SHED});
FORMS.push({type:'flat',axis:'u',hip:[false,false],rise:null,fee:SHED});

/** Horizontal way up a form's slope at a spot of its rectangle. */
function run(f,r,u,v) {
  if (f.type==='flat') return 0;
  if (f.type==='shed') return f.rise===0?u-r[0]:f.rise===1?v-r[1]:f.rise===2?r[2]-u:r[3]-v;
  const along=f.axis==='u';
  let d=along?Math.min(v-r[1],r[3]-v):Math.min(u-r[0],r[2]-u);
  if (f.hip[0]) d=Math.min(d,along?u-r[0]:v-r[1]);
  if (f.hip[1]) d=Math.min(d,along?r[2]-u:r[3]-v);
  return d;
}
/** One return, that of the middle height, from every square of so many metres: a roof scanned twice on one side weighs the same on both. */
function evenly(dots,size) {
  const at=new Map();
  for (const q of dots) {const k=Math.floor(q[0]/size)*4096+Math.floor(q[1]/size),l=at.get(k);if (l) l.push(q);else at.set(k,[q]);}
  return [...at.values()].map(l=>l.length<3?l[0]:l.sort((a,b)=>a[2]-b[2])[l.length>>1]);
}
const inside=(r,u,v)=>u>=r[0] && u<=r[2] && v>=r[1] && v<=r[3];
/** The value in the middle of the first n, which are put in another order. */
function mid(a,n) {
  const k=n>>1;let lo=0,hi=n-1;
  while (lo<hi) {
    const x=a[(lo+hi)>>1];let i=lo,j=hi;
    while (i<=j) {while (a[i]<x) i++;while (a[j]>x) j--;if (i<=j) {const t=a[i];a[i]=a[j];a[j]=t;i++;j--;}}
    if (k<=j) hi=j;else if (k>=i) lo=i;else break;
  }
  return a[k];
}
// Where to cut is looked for with the plainest forms: a gable each way, a hipped one, a flat roof.
const PLAIN=[0,1,4,12];

/**
 * solids: the roof fitted to the wings, which also gives the outline; dots: [[u,v,height]...] in the same frame; slopes: the pitches the
 * survey shows, the commonest first; highest: of its planes, crowns of trees stand above. -> solids (parents, sides and joints set, overhangs not) or null where they explain the returns no better.
 */
export function massRoof(solids,wings,dots,slopes,highest=99) {
  const rects=wings.filter(s=>s.walls && !s.decor).map(s=>s.rect);
  if (solids.some(s=>s.rot) || wings.some(s=>s.rot) || !rects.length) return null;
  const box=[0,1,2,3].map(k=>Math[k<2?'min':'max'](...rects.map(r=>r[k]))),nu=Math.ceil((box[2]-box[0])/CELL),nv=Math.ceil((box[3]-box[1])/CELL);
  if (nu*nv>4000) return null;
  // The outline as cells.
  const cells=[];
  for (let j=0;j<nv;j++) for (let i=0;i<nu;i++) {const u=box[0]+(i+.5)*(box[2]-box[0])/nu,v=box[1]+(j+.5)*(box[3]-box[1])/nv;cells.push([u,v,rects.some(r=>inside(r,u,v))?1:0]);}
  const cell=(box[2]-box[0])*(box[3]-box[1])/(nu*nv),area=cells.reduce((a,c)=>a+c[2],0)*cell,all=dots.filter(([u,v,y])=>y<highest+.8 && rects.some(r=>inside(r,u,v)));
  if (all.length<20 || all.length<area*.1) return null;
  const D=evenly(all,Math.max(.8,Math.sqrt(area/DOTS))),n=D.length,w=area/n,pitches=slopes.slice(0,3);
  const price=(p,main)=>{const a=(p.r[2]-p.r[0])*(p.r[3]-p.r[1]);return PIECE+(a<9?SMALL:0)+FORMS[p.f].fee+(p.s!==main && FORMS[p.f].type!=='flat'?OTHER:0);};
  const main=pitches[0],height=(p,u,v)=>p.e+p.s*run(FORMS[p.f],p.r,u,v);
  /** What a set of pieces leaves for one more: heights at the returns and the cells covered. */
  const under=pieces=>{
    const top=new Float64Array(n).fill(-1),cover=new Uint8Array(cells.length);
    for (const p of pieces) {
      for (let i=0;i<n;i++) if (inside(p.r,D[i][0],D[i][1])) top[i]=Math.max(top[i],height(p,D[i][0],D[i][1]));
      for (let i=0;i<cells.length;i++) if (inside(p.r,cells[i][0],cells[i][1])) cover[i]=1;
    }
    return {top,cover,fee:pieces.reduce((a,p)=>a+price(p,main),0)};
  };
  // Bare ground where the outline is drawn too wide is no fault.
  const miss=(y,t)=>t<0?(y<2?.1:CAP*.7):Math.min(CAP,Math.abs(y-t));
  /** Cells left bare or roofed beyond the outline, with rectangles added. */
  const ground=(base,...rs)=>{let a=0;for (let i=0;i<cells.length;i++) {const c=cells[i],on=base.cover[i] || rs.some(r=>inside(r,c[0],c[1]));if (c[2]?!on:on) a+=c[2]?BARE:BEYOND;}return a*cell;};
  // Two ridges side by side over one another are one roof drawn twice.
  const twice=pieces=>{
    let fee=0;
    for (let i=0;i<pieces.length;i++) for (let j=i+1;j<pieces.length;j++) {
      const a=pieces[i],b=pieces[j],F=FORMS[a.f],G=FORMS[b.f];
      if (F.type!=='gable' || G.type!=='gable' || F.axis!==G.axis || Math.abs(a.e-b.e)>1.2) continue;
      const both=Math.max(0,Math.min(a.r[2],b.r[2])-Math.max(a.r[0],b.r[0]))*Math.max(0,Math.min(a.r[3],b.r[3])-Math.max(a.r[1],b.r[1])),k=F.axis==='u'?1:0,apart=Math.abs(a.r[k]+a.r[k+2]-b.r[k]-b.r[k+2])/2;
      if (both>3 && apart>.25) fee+=5;
    }
    return fee;
  };
  const total=pieces=>{const b=under(pieces);b.fee+=twice(pieces);let e=0;for (let i=0;i<n;i++) e+=miss(D[i][2],b.top[i]);return e*w+b.fee+ground(b);};
  /** Share of the returns that lie well off a set of pieces. */
  const off=pieces=>{const b=under(pieces);let e=0;for (let i=0;i<n;i++) if (Math.abs(D[i][2]-b.top[i])>.45) e++;return e/n;};
  /** Best roof over one rectangle given the others: {e (error of the returns in it), p}. forms: which to try. */
  const best=(r,base,forms=null,pitch=pitches)=>{
    const U=[],V=[],Y=[],T=[];
    for (let i=0;i<n;i++) if (inside(r,D[i][0],D[i][1])) {U.push(D[i][0]);V.push(D[i][1]);Y.push(D[i][2]);T.push(base.top[i]);}
    const m=U.length;
    if (m<4) return null;
    let out=null;const d=new Float64Array(m),q=new Float64Array(m);
    for (let f=0;f<FORMS.length;f++) {
      if (forms && !forms.includes(f)) continue;
      const F=FORMS[f];
      for (let i=0;i<m;i++) d[i]=run(F,r,U[i],V[i]);
      for (const s of F.type==='flat'?[0]:pitch) {
        // The eave that suits the returns no other piece accounts for.
        let c=0;for (let i=0;i<m;i++) if (T[i]<Y[i]-.25) q[c++]=Y[i]-s*d[i];
        if (c<3) for (c=0;c<m;c++) q[c]=Y[c]-s*d[c];
        const eave=Math.max(2,mid(q,c));let e=0;
        for (let i=0;i<m;i++) e+=miss(Y[i],Math.max(T[i],eave+s*d[i]));
        // A crown over the roof has returns at every height: no roof goes through most of them.
        let on=0;for (let i=0;i<c;i++) if (Math.abs(q[i]-eave)<.4) on++;
        if (on<c*.5) e+=6/w;
        const p={r,f,s,e:eave};e=e*w+price(p,main);
        if (!out || e<out.e-1e-9) out={e,p};
      }
    }
    return out;
  };
  /** The returns of a rectangle as they stand without one more piece. */
  const without=(r,base)=>{let e=0;for (let i=0;i<n;i++) if (inside(r,D[i][0],D[i][1])) e+=miss(D[i][2],base.top[i]);return e*w;};
  const edges=[0,1].map(k=>[...new Set(rects.flatMap(r=>[r[k],r[k+2]]).map(v=>+v.toFixed(2)))]);
  let P=solids.filter(s=>s.walls && !s.decor && !s.dormer).map(s=>({r:s.rect.map((v,k)=>k<2?Math.max(v,box[k]):Math.min(v,box[k])),f:Math.max(0,FORMS.findIndex(f=>f.type===s.type && (f.type==='flat' || (f.type==='shed'?f.rise===s.rise:f.axis===s.axis && f.hip[0]===Boolean(s.hip?.[0]) && f.hip[1]===Boolean(s.hip?.[1]))))),s:s.type==='flat'?0:s.slope,e:s.eave}));
  const first=total(P);
  if (off(P)<GOOD) return null;

  const settle=pieces=>{
    for (let pass=0;pass<3;pass++) {
      let moved=false;
      for (let i=0;i<pieces.length;i++) {
        const base=under(pieces.filter((_,j)=>j!==i));let p=pieces[i];
        // Cells are counted only where the returns alone do not say no.
        const score=(q,free,most=Infinity)=>{const b=best(q.r,base,free?null:[q.f],free?pitches:[q.s]),k=b && b.e-without(q.r,base);return b && k<most?{k:k+ground(base,q.r),p:b.p}:null;};
        let now=score(p,true);
        if (!now) continue;
        {let e=0;for (let j=0;j<n;j++) if (inside(p.r,D[j][0],D[j][1])) e+=miss(D[j][2],Math.max(base.top[j],height(p,D[j][0],D[j][1])));const k=e*w+price(p,main)-without(p.r,base)+ground(base,p.r);if (now.k<k-.3) {p=now.p;moved=true;} else now={k,p};}
        // Its edges, by steps and to the lines of the outline.
        for (let k=0;k<4;k++) {
          const tries=[-2.4,-1.2,-.6,-.3,.3,.6,1.2,2.4].map(d=>p.r[k]+d).concat(edges[k%2].filter(e=>Math.abs(e-p.r[k])<3));let pick=null;
          for (const e of tries) {
            const r=p.r.slice();r[k]=e;
            if (r[2]-r[0]<1.3 || r[3]-r[1]<1.3 || e<box[k%2]-.01 || e>box[k%2+2]+.01 || Math.abs(e-p.r[k])<.02) continue;
            const c=score({...p,r},false,(pick ?? now).k-.12);
            if (c && c.k<(pick ?? now).k-.12) pick=c;
          }
          if (pick) {now=pick;p=pick.p;moved=true;}
        }
        pieces[i]=p;
      }
      if (!moved) break;
    }
    return pieces;
  };
  /** One change of the set that wins most: a cut, a piece more, one less, two made one. */
  const change=pieces=>{
    let win={e:total(pieces)-.6,to:null};
    const offer=to=>{const e=total(to);if (e<win.e) win={e,to};};
    for (let i=0;i<pieces.length;i++) {
      const rest=pieces.filter((_,j)=>j!==i),base=under(rest),p=pieces[i];
      if (rest.length) offer(rest);
      if (pieces.length>=MOST) continue;
      // A roof that fits its returns needs no cut.
      let sum=0,m=0;for (let j=0;j<n;j++) if (inside(p.r,D[j][0],D[j][1])) {m++;sum+=miss(D[j][2],Math.max(base.top[j],height(p,D[j][0],D[j][1])));}
      if (sum*w>PIECE+1.5 && sum>m*.13) for (const k of [0,1]) {
        const len=p.r[k+2]-p.r[k];let cut=null;
        const at=(e,forms,pitch)=>{
          if (e<p.r[k]+1.2 || e>p.r[k+2]-1.2) return;
          const a=p.r.slice(),b=p.r.slice();a[k+2]=e;b[k]=e;
          const x=best(a,base,forms,pitch),y=x && best(b,base,forms,pitch);
          if (y && (!cut || x.e+y.e<cut.e)) cut={e:x.e+y.e,at:e,to:[x.p,y.p]};
        };
        for (let e=p.r[k]+1.3;e<=p.r[k+2]-1.2;e+=Math.max(.9,len/16)) at(e,PLAIN,[main]);
        if (cut) {const c=cut.at;cut=null;for (const d of [-.45,0,.45]) at(c+d,null,pitches);if (cut) offer([...rest,...cut.to]);}
      }
      for (let j=i+1;j<pieces.length;j++) {
        const q=pieces[j],r=[0,1,2,3].map(k=>Math[k<2?'min':'max'](p.r[k],q.r[k])),others=pieces.filter((_,m)=>m!==i && m!==j),one=best(r,under(others));
        if (one) offer([...others,one.p]);
      }
    }
    if (pieces.length<MOST) {
      // Returns well above the roof, in patches: a piece over each.
      const base=under(pieces),left=[];
      for (let i=0;i<n;i++) if (D[i][2]>base.top[i]+.45) left.push(D[i]);
      const near=Math.max(1.3,Math.sqrt(w)*2.1);
      while (left.length>5) {
        const patch=[left.pop()];
        for (let a=0;a<patch.length;a++) for (let b=left.length-1;b>=0;b--) if (Math.hypot(left[b][0]-patch[a][0],left[b][1]-patch[a][1])<near) patch.push(...left.splice(b,1));
        if (patch.length*w<4) continue;
        const at=(k,f)=>patch.map(q=>q[k]).sort((a,b)=>a-b)[Math.floor(f*(patch.length-1))],r=[at(0,.04)-.3,at(1,.04)-.3,at(0,.96)+.3,at(1,.96)+.3].map((v,k)=>k<2?Math.max(v,box[k]):Math.min(v,box[k]));
        const one=r[2]-r[0]>1.3 && r[3]-r[1]>1.3 && best(r,base);
        if (one) offer([...pieces,one.p]);
      }
    }
    return win.to;
  };
  const solve=start=>{
    let pieces=settle(start.slice()),e=total(pieces);
    for (let turn=0;turn<7;turn++) {
      const to=change(pieces);
      if (!to) break;
      const next=settle(to.slice()),f=total(next);
      if (f>e-.4) break;
      pieces=next;e=f;
    }
    return {pieces,e};
  };
  // From the wings, and from one roof over everything.
  let got=solve(P);
  const whole=best(box,under([]));
  if (whole && P.length>1 && off(got.pieces)>GOOD) {const b=solve([whole.p]);if (b.e<got.e) got=b;}
  if (got.e>first*.94 || !got.pieces.length) return null;
  // Walls stand on the lines of the outline where they are near them: doors and drives were laid to those.
  for (const p of got.pieces) for (let k=0;k<4;k++) {
    const line=edges[k%2].reduce((a,e)=>Math.abs(e-p.r[k])<Math.abs(a-p.r[k])?e:a),was=p.r;
    if (Math.abs(line-was[k])>.62 || line===was[k] || Math.abs(line-was[(k+2)%4])<1.2) continue;
    p.r=was.slice();p.r[k]=line;
    if (total(got.pieces)>got.e+2.5) p.r=was;
  }
  return relate(got.pieces,first,got.e);
}

/**
 * A low roof that runs on under a taller one ends at its wall, and one whose ridge is lost in there is a lean-to: the half that is never
 * seen would leave its rakes on the side of the house.
 */
function clear(pieces) {
  const at=(p,u,v)=>p.e+p.s*run(FORMS[p.f],p.r,u,v);
  for (const p of pieces) for (const h of pieces) {
    if (h===p) continue;
    const o=[Math.max(p.r[0],h.r[0]),Math.max(p.r[1],h.r[1]),Math.min(p.r[2],h.r[2]),Math.min(p.r[3],h.r[3])];
    if (o[2]-o[0]<.12 || o[3]-o[1]<.12) continue;
    let under=true;
    for (const a of [.05,.5,.95]) for (const b of [.05,.5,.95]) {const u=o[0]+(o[2]-o[0])*a,v=o[1]+(o[3]-o[1])*b;if (at(p,u,v)>at(h,u,v)-.15) under=false;}
    if (!under) continue;
    for (const k of [0,1]) {
      if (o[1-k]>p.r[1-k]+.2 || o[3-k]<p.r[3-k]-.2) continue;
      const high=o[k+2]>p.r[k+2]-.02,low=o[k]<p.r[k]+.02;
      if (high===low) continue;
      const F=FORMS[p.f],wall=high?o[k]:o[k+2],deep=high?wall-p.r[k]:p.r[k+2]-wall,ridge=(p.r[k+2]-p.r[k])/2;
      if (deep<.8) break;
      if (F.type==='gable' && (F.axis==='u')===(k===1)) {
        if (deep>ridge+.9) break;
        const top=p.s*Math.min(ridge,deep);
        p.f=FORMS.findIndex(f=>f.rise===(high?k:k+2));p.s=top/deep;
      } else if (F.type==='shed' && F.rise%2===k && F.rise!==(high?k:k+2)) p.e+=p.s*(p.r[k+2]-p.r[k]-deep);
      p.r=p.r.slice();p.r[high?k+2:k]=wall+(high?.02:-.02);
      break;
    }
  }
  return pieces;
}
/** Pieces as solids that know the mass they lean on: the one of the greatest volume first. */
function relate(pieces,before,after) {
  const vol=p=>(p.r[2]-p.r[0])*(p.r[3]-p.r[1])*(p.e+p.s*Math.min(p.r[2]-p.r[0],p.r[3]-p.r[1])/4-1);
  const L=clear(pieces).slice().sort((a,b)=>vol(b)-vol(a)),out=[];
  // Eaves of one height are one height.
  L.forEach((p,i)=>{const q=L.slice(0,i).find(q=>Math.abs(q.e-p.e)<.26);if (q) p.e=q.e;});
  L.forEach((p,i)=>{
    const F=FORMS[p.f],s={rect:p.r.slice(),eave:p.e,slope:p.s,type:F.type,axis:F.axis,hip:F.hip.slice(),rise:F.rise,rot:0,storeys:1,joins:[]};
    if (!i) {out.push({...s,main:true});return;}
    // The mass it touches longest.
    let host=0,most=-1,side=0;
    for (let j=0;j<i;j++) {
      const q=out[j].rect,ou=Math.min(p.r[2],q[2])-Math.max(p.r[0],q[0]),ov=Math.min(p.r[3],q[3])-Math.max(p.r[1],q[1]);
      if (ou<-.35 || ov<-.35) continue;
      const beyond=[p.r[2]-q[2],p.r[3]-q[3],q[0]-p.r[0],q[1]-p.r[1]],d=beyond.indexOf(Math.max(...beyond)),touch=d%2?ou:ov;
      if (touch>most) {most=touch;host=j;side=d;}
    }
    const h=out[host],back=(side+2)%4,k=side%2,shared=most>(h.rect[3-k]-h.rect[1-k])*.8 && Math.abs(most-(p.r[3-k]-p.r[1-k]))<.5,level=shared && Math.abs(h.eave-p.e)<.3;
    // No roof falls toward the taller mass it leans on.
    if (F.type==='gable' && (F.axis==='u')===(k===0)) s.hip[back===0 || back===1?1:0]=false;
    if (level) {s.joins=[back];h.joins=[...h.joins,side];}
    out.push({...s,main:false,parent:host,side,buried:level?null:back});
  });
  return Object.assign(out.map(s=>solid({...s,hipped:s.hip[0] || s.hip[1]})),{before,after});
}
