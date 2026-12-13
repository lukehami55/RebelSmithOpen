// Builds what spans.js planned: trusses, arches, suspended and stayed decks, lift towers, timber. Members are boxes between
// two points; each tile builds those whose middle it owns.
import {MeshBuilder} from '../../core/packets.js';
import {steelOf} from './spans.js';

const TIMBER=[.23,.16,.1],CONCRETE=[.5,.48,.44],CABLE=[.3,.31,.32],ROOF=[.16,.17,.17],RED=[.3,.06,.045];

/** own(x,z); base(x,z): ground or river bed. */
export class SpanKit {
  constructor(own,base,standing={roads:[]}) {
    Object.assign(this,{own,base,standing,colliders:[],steel:new MeshBuilder('bridgeSteel',{color:true,castShadow:true})});
  }
  packets() {return [this.steel.packet()].filter(Boolean);}
  /** A member from p to q, w across and h deep. up: a direction its top faces. */
  beam(p,q,w,h,color,up=[0,1,0],capped=true) {
    if (!this.own((p[0]+q[0])/2,(p[2]+q[2])/2)) return;
    const a=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],l=Math.hypot(...a);
    if (l<.05) return;
    let s=[a[1]*up[2]-a[2]*up[1],a[2]*up[0]-a[0]*up[2],a[0]*up[1]-a[1]*up[0]],m=Math.hypot(...s);
    if (m<l*.05) {s=[1,0,0];m=1;}
    s=s.map(v=>v/m*w/2);
    let t=[s[1]*a[2]-s[2]*a[1],s[2]*a[0]-s[0]*a[2],s[0]*a[1]-s[1]*a[0]];
    m=Math.hypot(...t) || 1;
    t=t.map(v=>v/m*h/2);
    const c=(u,i,j)=>[u[0]+s[0]*i+t[0]*j,u[1]+s[1]*i+t[1]*j,u[2]+s[2]*i+t[2]*j],P=[c(p,-1,-1),c(p,1,-1),c(p,1,1),c(p,-1,1)],Q=[c(q,-1,-1),c(q,1,-1),c(q,1,1),c(q,-1,1)];
    for (let k=0;k<4;k++) {const n=(k+1)%4;this.steel.quad(P[k],Q[k],Q[n],P[n],null,color);}
    if (capped) {this.steel.quad(P[0],P[1],P[2],P[3],null,color);this.steel.quad(Q[3],Q[2],Q[1],Q[0],null,color);}
  }
  box(F,f0,f1,o0,o1,y0,y1,color,solid='metal') {
    const m=F((f0+f1)/2,(o0+o1)/2,0);
    if (!this.own(m[0],m[2])) return;
    const c=[[f0,o0],[f1,o0],[f1,o1],[f0,o1]].map(([f,o])=>F(f,o,0)),v=(k,y)=>[c[k][0],y,c[k][2]];
    for (let k=0;k<4;k++) {const n=(k+1)%4;this.steel.quad(v(k,y0),v(k,y1),v(n,y1),v(n,y0),null,color);}
    this.steel.quad(v(0,y1),v(3,y1),v(2,y1),v(1,y1),null,color);
    this.steel.quad(v(0,y0),v(1,y0),v(2,y0),v(3,y0),null,color);
    if (solid) this.colliders.push({type:'prism',kind:'pier',material:solid,y0,y1,ring:c.map(q=>[q[0],q[2]])});
  }
  post(p,r,y0,y1) {if (this.own(p[0],p[2])) this.colliders.push({type:'cylinder',kind:'pier',material:'metal',x:p[0],z:p[2],r,y0,y1});}

  /** path: {pts,length,left,right,foot,rail,id}; depth: road surface to the underside. */
  build(path,plan,depth) {
    const {pts}=path,color=path.foot?[.2,.13,.09]:steelOf(path.id,path.rail);
    const at=s=>{
      const q=Math.max(0,Math.min(path.length,s));
      let i=1;
      while (i<pts.length-1 && pts[i].s<q) i++;
      const a=pts[i-1],b=pts[i],t=(q-a.s)/(b.s-a.s || 1),dx=a.dx+(b.dx-a.dx)*t,dz=a.dz+(b.dz-a.dz)*t,l=Math.hypot(dx,dz) || 1;
      return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,y:a.y+(b.y-a.y)*t,dx:dx/l,dz:dz/l};
    };
    // o: metres to the right, h: metres above the running surface.
    const P=(s,o,h)=>{const p=at(s);return [p.x-p.dz*o,p.y+h,p.z+p.dx*o];};
    const L=-(path.left+(path.foot?.16:.55)),R=path.right+(path.foot?.16:.55),sides=[L,R];
    const frame=s=>{const p=at(s);return (f,o,y)=>[p.x+p.dx*f-p.dz*o,y,p.z+p.dz*f+p.dx*o];};
    const ctx={path,plan,depth,color,at,P,L,R,sides,frame};
    const {form}=plan;
    if (form==='truss' || form==='swing' || form==='lift') for (const [a,b] of plan.spans) this.truss(ctx,a,b,path.rail?7.6:Math.max(6.4,(R-L)*.48));
    if (form==='pony') for (const [a,b] of plan.spans) this.pony(ctx,a,b);
    if (form==='deckTruss') for (const [a,b] of plan.spans) this.deckTruss(ctx,a,b);
    if (form==='arch') for (const [a,b] of plan.spans) this.arch(ctx,a,b);
    if (form==='deckArch') for (const [a,b] of plan.spans) this.deckArch(ctx,a,b);
    if (form==='suspension') this.suspension(ctx);
    if (form==='cable') this.cable(ctx);
    if (form==='lift') this.lift(ctx);
    if (form==='bascule') this.bascule(ctx);
    if (form==='covered') this.covered(ctx);
    if (form==='trestle') this.trestle(ctx);
    if (form!=='trestle') for (const s of plan.piers) this.pier(ctx,s,form==='swing' && Math.abs(s-(plan.a+plan.b)/2)<1?2.4:1);
  }
  truss(c,a,b,H) {
    const {P,sides,color,L,R}=c,n=Math.max(4,2*Math.round((b-a)/H/2)),s=k=>a+(b-a)*k/n,w=c.path.rail?.5:.42;
    // Only typed trusses change silhouette. Reuse the same panel nodes
    // for web, chords, bracing and collision. The lower chord stays
    // inside the original girder depth even on a lenticular span.
    const rise=c.plan.chord?Math.min(H*.8,(b-a)*.066):0;
    const high=k=>H+rise*(1-((2*k-n)/(n-2))**2);
    const sag=c.plan.chord==='lens'?Math.min(.65,Math.max(0,c.depth-.55)):0;
    const low=k=>-.25-sag*4*(k/n)*(1-k/n);
    // Both ends of a brace terminate inside another member. Use the
    // hidden end faces' budget for knees beneath the portal beams.
    const brace=(p,q,d)=>this.beam(p,q,d,d,color,undefined,false);
    for (const o of sides) {
      for (let k=0;k<n;k++) {
        this.beam(P(s(k),o,low(k)),P(s(k+1),o,low(k+1)),w,.55,color);
        if (k>0 && k<n-1) this.beam(P(s(k),o,high(k)),P(s(k+1),o,high(k+1)),w,.5,color);
        // Pratt: diagonals fall toward the middle.
        if (k>0 && k<n-1) {const u=k<n/2?k:k+1,v=k<n/2?k+1:k;brace(P(s(u),o,high(u)-.1),P(s(v),o,low(v)+.15),.28);}
      }
      this.beam(P(s(0),o,-.1),P(s(1),o,H),w,.5,color);this.beam(P(s(n),o,-.1),P(s(n-1),o,H),w,.5,color);
      for (let k=1;k<n;k++) {const p=P(s(k),o,0),base=p[1]+low(k)+.05,top=p[1]+high(k);this.beam([p[0],base,p[2]],[p[0],top,p[2]],.32,.32,color);this.post(p,.22,base,top);}
    }
    // Struts and bracing overhead, a deeper portal at each end.
    for (let k=1;k<n;k++) {
      const portal=k===1 || k===n-1,h=high(k);
      this.beam(P(s(k),L,h),P(s(k),R,h),.3,portal?.7:.34,color,undefined,portal);
      this.beam(P(s(k),L,h-1.1),P(s(k),R,h-1.1),.18,.2,color,undefined,false);
      const knee=Math.min(2.5,(R-L)*.23);
      brace(P(s(k),L,h-1.1),P(s(k),L+knee,h),.16);
      brace(P(s(k),R,h-1.1),P(s(k),R-knee,h),.16);
      if (k<n-1) {brace(P(s(k),L,h),P(s(k+1),R,high(k+1)),.14);brace(P(s(k),R,h),P(s(k+1),L,high(k+1)),.14);}
      const p=P(s(k),0,h);
      if (this.own(p[0],p[2])) {const F=c.frame(s(k));this.colliders.push({type:'prism',kind:'pier',material:'metal',y0:p[1]-.3,y1:p[1]+.3,ring:[[-.2,L],[.2,L],[.2,R],[-.2,R]].map(([f,o])=>{const q=F(f,o,0);return [q[0],q[2]];})});}
    }
  }
  pony(c,a,b) {
    const {P,sides,color}=c,H=1.35,n=Math.max(4,Math.round((b-a)/1.9)),s=k=>a+(b-a)*k/n;
    for (const o of sides) for (let k=0;k<n;k++) {
      this.beam(P(s(k),o,-.32),P(s(k+1),o,-.32),.16,.2,color);
      this.beam(P(s(k),o,H),P(s(k+1),o,H),.16,.16,color);
      for (const h of [.35,.75]) this.beam(P(s(k),o,h),P(s(k+1),o,h),.05,.06,color);
      this.beam(P(s(k),o,-.3),P(s(k),o,H),.1,.1,color);
      this.beam(P(s(k%2?k:k+1),o,H-.05),P(s(k%2?k+1:k),o,-.28),.08,.08,color);
      if (k===n-1) this.beam(P(b,o,-.3),P(b,o,H),.1,.1,color);
    }
  }
  deckTruss(c,a,b) {
    const {P,sides,color,depth,L,R}=c,H=Math.min(8,(b-a)*.12),n=Math.max(4,2*Math.round((b-a)/H/2)),s=k=>a+(b-a)*k/n,t=-depth+.1;
    for (const o of sides.map(v=>v*.82)) for (let k=0;k<n;k++) {
      this.beam(P(s(k),o,t),P(s(k+1),o,t),.45,.5,color);this.beam(P(s(k),o,t-H),P(s(k+1),o,t-H),.45,.5,color);
      const left=k<n/2;
      this.beam(P(s(left?k:k+1),o,t),P(s(left?k+1:k),o,t-H),.3,.3,color);
      if (k) this.beam(P(s(k),o,t),P(s(k),o,t-H),.3,.3,color);
    }
    for (let k=0;k<=n;k+=2) {this.beam(P(s(k),L*.82,t-H),P(s(k),R*.82,t-H),.25,.3,color);this.beam(P(s(k),L*.82,t),P(s(k),R*.82,t-H),.16,.16,color);}
  }
  arch(c,a,b) {
    const {P,sides,color,L,R}=c,rise=Math.max(7,(b-a)/5.6),n=Math.max(8,Math.round((b-a)/6)),s=k=>a+(b-a)*k/n,y=k=>rise*4*(k/n)*(1-k/n);
    for (const o of sides) for (let k=0;k<n;k++) {
      this.beam(P(s(k),o,y(k)-.2),P(s(k+1),o,y(k+1)-.2),.8,1,color);
      this.beam(P(s(k),o,-.4),P(s(k+1),o,-.4),.6,.9,color);
      if (k && y(k)>1.2) {this.beam(P(s(k),o,0),P(s(k),o,y(k)),.12,.12,CABLE,undefined,false);const p=P(s(k),o,0);this.post(p,.12,p[1],p[1]+y(k));}
    }
    // A through arch has a different roof line to a truss. Join only
    // consecutive high cross ties. Hanger ends sit inside the rib and
    // deck, so their hidden caps pay for the alternating wind braces.
    for (let k=1;k<n;k++) if (y(k)>6.2) {
      this.beam(P(s(k),L,y(k)),P(s(k),R,y(k)),.5,.5,color,undefined,false);
      if (y(k+1)>6.2) this.beam(P(s(k),k%2?L:R,y(k)),P(s(k+1),k%2?R:L,y(k+1)),.18,.18,color,undefined,false);
    }
  }
  deckArch(c,a,b) {
    const {P,depth,at,path:{pts}}=c,color=CONCRETE,m=(a+b)/2,foot=Math.min(...[a,b].map(s=>pts.reduce((u,v)=>Math.abs(v.s-s)<Math.abs(u.s-s)?v:u).ground ?? at(s).y-14)),top=at(m).y-depth-.6,rise=Math.max(5,Math.min((b-a)*.42,top-foot-.5));
    const n=Math.max(8,Math.round((b-a)/5)),s=k=>a+(b-a)*k/n,drop=k=>depth+.6+rise*((2*k/n-1)**2);
    for (const o of c.sides.map(v=>v*.72)) {
      for (let k=0;k<n;k++) this.beam(P(s(k),o,-drop(k)),P(s(k+1),o,-drop(k+1)),1.5,1.2,color);
      for (let k=0;k<=n;k+=2) if (drop(k)>depth+1.6) this.beam(P(s(k),o,-depth+.1),P(s(k),o,-drop(k)),.8,.8,color);
    }
    for (let k=0;k<=n;k+=2) if (drop(k)>depth+1.6) this.beam(P(s(k),c.L*.72,-depth-.2),P(s(k),c.R*.72,-depth-.2),.8,.8,color);
  }
  tower(c,s,H,color=c.color) {
    const F=c.frame(s),p=c.at(s),low=Math.min(this.base(p.x,p.z),p.y-c.depth-2)-1.5,t=c.path.foot?.35:1.3;
    for (const o of c.sides) {const q=o+Math.sign(o)*t*.7;this.box(F,-t,t,q-t*.55,q+t*.55,low,p.y+H,color,c.path.foot?'metal':'concrete');}
    for (const h of [H-.8,Math.min(H*.5,Math.max(6.5,H*.45))]) if (h>4.8 || c.path.foot) this.box(F,-t*.6,t*.6,c.L-.2,c.R+.2,p.y+h-.5,p.y+h+(c.path.foot?.1:.9),color,null);
    this.box(F,-t*1.3,t*1.3,c.L-t*1.5,c.R+t*1.5,low,Math.max(low+1,Math.min(p.y-c.depth-.4,low+3.2)),CONCRETE,'concrete');
  }
  suspension(c) {
    const {a,b,spans:[[t0,t1]]}=c.plan,main=t1-t0,H=Math.max(c.path.foot?3.4:13,main/8.5),{P}=c,step=c.path.foot?2.5:9;
    this.tower(c,t0,H);this.tower(c,t1,H);
    const drop=s=>s<t0?.6+(H-.6)*Math.max(0,(s-a)/(t0-a || 1))**1.35:s>t1?.6+(H-.6)*Math.max(0,(b-s)/(b-t1 || 1))**1.35:1.2+(H-1.2)*((2*(s-t0)/main-1)**2);
    const n=Math.round((b-a)/step);
    for (const o of c.sides) for (let k=0;k<n;k++) {
      const u=a+(b-a)*k/n,v=a+(b-a)*(k+1)/n;
      this.beam(P(u,o,drop(u)),P(v,o,drop(v)),c.path.foot?.12:.5,c.path.foot?.12:.5,CABLE);
      if (k && drop(u)>.8) this.beam(P(u,o,-.1),P(u,o,drop(u)),c.path.foot?.03:.1,c.path.foot?.03:.1,CABLE);
      if (!c.path.foot) this.beam(P(u,o,-.7),P(v,o,-.7),.4,1.6,c.color);
    }
  }
  cable(c) {
    const {a,b,spans:[[t0,t1]]}=c.plan,H=Math.max(14,(t1-t0)/4.4),{P}=c;
    for (const t of [t0,t1]) {
      this.tower(c,t,H,[.55,.54,.51]);
      const far=t===t0?[t-a,(t1-t0)/2]:[(t1-t0)/2,b-t];
      for (const o of c.sides) for (const [i,sign] of [[0,-1],[1,1]]) for (let d=14,k=0;d<far[i]-2;d+=8,k++) this.beam(P(t,o,H-1-k*Math.min(1.1,H*.045)),P(t+sign*d,o,.2),.13,.13,[.75,.75,.72]);
    }
  }
  lift(c) {
    const {a,b}=c.plan,H=Math.max(22,Math.min(46,(b-a)*.62)),{P,L,R}=c;
    for (const [s,sign] of [[a,-1],[b,1]]) {
      const F=c.frame(s),p=c.at(s),low=this.base(p.x,p.z)-1.5;
      for (const o of c.sides) for (const f of [.4,5.4]) {const q=o+Math.sign(o)*.9;this.box(F,sign*f-.55,sign*f+.55,q-.55,q+.55,low,p.y+H,c.color);}
      for (const o of c.sides) {
        const q=o+Math.sign(o)*.9;
        for (let h=1;h<H-3;h+=6) {const u=F(sign*.4,q,p.y+h),v=F(sign*5.4,q,p.y+h+6),w=F(sign*5.4,q,p.y+h),x=F(sign*.4,q,p.y+h+6);this.beam(u,v,.25,.25,c.color);this.beam(w,x,.25,.25,c.color);this.beam(x,v,.25,.25,c.color);}
      }
      for (const h of [7.2,H*.55,H-.6]) for (const f of [.4,5.4]) this.beam(F(sign*f,L-.9,p.y+h),F(sign*f,R+.9,p.y+h),.4,.8,c.color);
      // The machinery house between the tower tops, and the counterweight below it.
      this.box(F,Math.min(sign*.2,sign*5.6),Math.max(sign*.2,sign*5.6),L-1.4,R+1.4,p.y+H-.4,p.y+H+2.6,[.4,.41,.4]);
      this.box(F,Math.min(sign*1.2,sign*4.6),Math.max(sign*1.2,sign*4.6),L+.6,R-.6,p.y+H-9,p.y+H-4.4,CONCRETE,'concrete');
      for (const o of c.sides) this.beam(F(0,o,p.y+H-.4),F(0,o,p.y+(c.path.rail?7.6:Math.max(6.4,(R-L)*.48))),.16,.16,CABLE);
    }
  }
  bascule(c) {
    const {a,b}=c.plan,{P}=c,m=(a+b)/2;
    // Two leaves: girders that deepen toward their piers, and an operator's house beside one of them.
    for (const [s,e] of [[a,m],[b,m]]) for (const o of c.sides) for (let k=0;k<6;k++) {
      const u=s+(e-s)*k/6,v=s+(e-s)*(k+1)/6,du=3.2-2.2*k/6,dv=3.2-2.2*(k+1)/6;
      this.beam(P(u,o,-du/2),P(v,o,-dv/2),.4,(du+dv)/2,c.color);
    }
    for (const s of [a,b]) {
      const F=c.frame(s),p=c.at(s),o=s===a?c.R+2.6:c.L-2.6,low=this.base(p.x,p.z)-1.5;
      this.box(F,-2,2,o-1.9,o+1.9,low,p.y+.3,CONCRETE,'concrete');
      this.box(F,-1.6,1.6,o-1.5,o+1.5,p.y+.3,p.y+4.6,[.55,.5,.42]);
      this.box(F,-1.9,1.9,o-1.8,o+1.8,p.y+4.6,p.y+5,ROOF,null);
      this.beam(F(2.4,c.L-.2,p.y+1),F(2.4,c.L-.2,p.y+6.4),.16,.16,RED);
    }
  }
  covered(c) {
    const {P,L,R}=c,b=c.path.length,n=Math.max(2,Math.round(b/4)),s=k=>b*k/n,wall=4.1,ridge=wall+(R-L)*.32,m=(L+R)/2,color=[RED,[.28,.2,.13],[.3,.27,.23]][c.path.id.length%3];
    for (let k=0;k<n;k++) {
      const u=s(k),v=s(k+1);
      for (const o of c.sides) {
        this.beam(P(u,o,1.9),P(v,o,1.9),.16,4.6,color);
        const p=P((u+v)/2,o,0);
        if (this.own(p[0],p[2])) {const A=P(u,o-.12,0),B=P(v,o-.12,0),C=P(v,o+.12,0),D=P(u,o+.12,0);this.colliders.push({type:'prism',kind:'wall',material:'wood',y0:p[1]-1,y1:p[1]+wall,ring:[A,B,C,D].map(q=>[q[0],q[2]])});}
        this.beam(P(u,o-Math.sign(o)*.16,0),P(u,o-Math.sign(o)*.16,wall),.24,.24,TIMBER);
        this.beam(P(u,o-Math.sign(o)*.2,.1),P(v,o-Math.sign(o)*.2,wall-.2),.2,.2,TIMBER);
      }
      // Roof, both faces.
      const mid=P((u+v)/2,m,0);
      if (this.own(mid[0],mid[2])) for (const o of [L-.5,R+.5]) {
        const A=P(u,o,wall-.18),B=P(v,o,wall-.18),C=P(v,m,ridge),D=P(u,m,ridge);
        const f=o>m?[A,D,C,B]:[A,B,C,D];
        this.steel.quad(...f,null,ROOF);this.steel.quad(...f.toReversed(),null,TIMBER);
      }
      this.beam(P(u,L,wall-.1),P(u,R,wall-.1),.22,.3,TIMBER);
    }
    for (const u of [0,b]) {
      const p=P(u,m,0);
      if (!this.own(p[0],p[2])) continue;
      const A=P(u,L-.1,wall-.1),B=P(u,R+.1,wall-.1),C=P(u,m,ridge-.05);
      this.steel.quad(A,B,C,C,null,color);this.steel.quad(B,A,C,C,null,color);
    }
  }
  trestle(c) {
    const n=Math.max(1,Math.round(c.path.length/(c.path.rail?5.2:6))),color=c.path.rail?TIMBER:[.28,.22,.16];
    for (let k=1;k<n;k++) {
      const s=c.path.length*k/n,p=c.at(s),F=c.frame(s);
      if (!this.own(p.x,p.z) || this.taken(p.x,p.z,2.2)) continue;
      const w=c.path.rail?1.7:Math.min(c.R-.3,4),top=p.y-c.depth,low=this.base(p.x,p.z)-.8;
      if (top-low<1.4) continue;
      const rake=Math.min(1.6,(top-low)*.14);
      this.beam(F(0,-w-.4,top-.2),F(0,w+.4,top-.2),.4,.4,color);
      for (const o of [-w,-w*.34,w*.34,w]) {const q=o+Math.sign(o)*(Math.abs(o)>w*.5?rake:rake*.3);this.beam(F(0,o,top-.3),F(0,q,low),.34,.34,color,[p.dx,0,p.dz]);}
      for (let h=low+1.2;h<top-1.6;h+=3.4) {const u=Math.min(top-.6,h+3);this.beam(F(.2,-w-rake*.5,h),F(.2,w+rake*.2,u),.12,.24,color,[p.dx,0,p.dz]);this.beam(F(-.2,w+rake*.5,h),F(-.2,-w-rake*.2,u),.12,.24,color,[p.dx,0,p.dz]);}
      this.colliders.push({type:'prism',kind:'pier',material:'wood',y0:low,y1:top,ring:[[-.3,-w-rake],[.3,-w-rake],[.3,w+rake],[-.3,w+rake]].map(([f,o])=>{const q=F(f,o,0);return [q[0],q[2]];})});
    }
  }
  taken(x,z,pad) {return this.standing.built?.(x,z) || this.standing.roads.some(o=>x>o.box[0]-o.half-pad && x<o.box[2]+o.half+pad && z>o.box[1]-o.half-pad && z<o.box[3]+o.half+pad && near(o.points,x,z)<o.half+pad);}
  /** A wall pier under a span joint; it steps aside for a street below. */
  pier(c,s0,fat=1) {
    const b=c.path.length,half=(c.path.foot?.35:.95)*fat;
    for (const d of [0,3,-3,6,-6,9,-9,12,-12]) {
      const s=Math.max(4,Math.min(b-4,s0+d)),p=c.at(s),F=c.frame(s),top=p.y-c.depth+.02,low=this.base(p.x,p.z)-1.2;
      if (top-low<2) return;
      const o0=c.path.foot?c.L:c.L*.86,o1=c.path.foot?c.R:c.R*.86;
      if ([o0,(o0+o1)/2,o1].some(o=>{const q=F(0,o,0);return this.taken(q[0],q[2],half+1);})) continue;
      this.box(F,-half,half,o0,o1,low,top,CONCRETE,'concrete');
      this.box(F,-half*1.5,half*1.5,o0-.5,o1+.5,low,Math.min(top-1,low+2.6),CONCRETE,null);
      return;
    }
  }
}
function near(points,x,z) {
  let best=Infinity;
  for (let i=1;i<points.length;i++) {
    const [ax,az]=points[i-1],dx=points[i][0]-ax,dz=points[i][1]-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz || 1)));
    best=Math.min(best,Math.hypot(x-ax-dx*t,z-az-dz*t));
  }
  return best;
}
