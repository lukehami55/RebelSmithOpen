import{S as pt,M as pe,L as vt,f as xn,t as wn,a as yn,c as kn,d as Mn,p as wa,m as An,e as zn}from"./motorcycle-DmJ5SEfg.js";import{f as Tt,S as Jt,l as Ro,T as fa,p as Rn}from"./specs-BYVJg54u.js";import{w as $t,L as Ba,f as ea,m as it,M as Cn,G as ca,g as Co,V as ft,q as Qe,u as Pn,e as Ln,k as Ta,p as Da,j as ua,au as On,x as Sa,aW as ho,aX as In,P as Po,I as da,S as En,a as Lo,aY as Dn,Q as Nn,E as Bn,D as Tn,B as kt}from"./three.core-0wE2x8gy.js";import{s as Sn}from"./shares-BBWNBqlx.js";import{c as St,s as Nt,h as tt,e as Mt,d as ya}from"./math-Bz02kmtk.js";import{e as nt}from"./environment-D4-J356g.js";import{A as _n}from"./add-light-CEolC35i.js";import{W as Un,a as Wn,c as Fn}from"./wear-Bf5rALqt.js";import{a as Gn,l as jn,s as Vn}from"./local-sky-9qG_oAPD.js";import{S as qn}from"./packets-Bw0wcdxO.js";import{d as Ht,p as Hn,s as Kn,i as Kt,b as uo,f as Yn}from"./cascades-DAG6m_Jo.js";import{m as Xn,l as Zn}from"./moving-BY2FG84L.js";import{H as Qn,O as Jn}from"./sun-CgRAK1LC.js";import{t as $n}from"./casters-BYVTthXg.js";function ei(t,o,i){return o.rank??=t.id,t.kin={family:o,own:i},t}const mo=t=>t.kin?t.kin.family.rank:t.id;function Ls(t,o){return t.groupOrder-o.groupOrder||t.renderOrder-o.renderOrder||mo(t.material)-mo(o.material)||t.material.id-o.material.id||t.materialVariant-o.materialVariant||t.z-o.z||t.id-o.id}const Yt={five:[5,.36,.3],six:[6,.4,.34],multi:[10,.34,.3],steel:[8,.62,.7],cap:[7,.5,.62],split:[10,.2,.19]},ra={cast:[.52,.53,.55,0,.32,.78],cap:[.33,.335,.345,0,.42,.5],split:[.42,.43,.44,0,.24,.85]};function Oo(t,o="near",i=1){const a=new pt,n=t.radius,f=n*.31,c=n*.67,s=f*(i*2-1);if(o!=="near"){const b=o==="least",z=o==="low"||b,T=b?6:z?8:12,N=(ce,Y,O)=>[ce,Math.sin((Y+.5)/T*Math.PI*2)*O,Math.cos((Y+.5)/T*Math.PI*2)*O],B=(ce,Y)=>Array.from({length:T},(O,W)=>N(ce,W,Y)),le=[.14,.145,.15,0,.45,.5],Z=B(f,n*.985),re=B(-s,n*.985);z&&at(a,Z,pe.rubber),(!z||i>1)&&at(a,re,pe.rubber,[-1,0,0]);const U=a.count;for(let ce=0;ce<T;ce++){const[,Y,O]=Z[ce],W=Y/(n*.985),G=O/(n*.985);a.vertex(-s,Y,O,pe.rubber,0,[0,W,G]),a.vertex(f,Y,O,pe.rubber,0,[.6,.8*W,.8*G]),z||a.vertex(f*.96,c*W,c*G,pe.rubber,0,[1,0,0])}const ee=z?2:3;for(let ce=b?2:0;ce<T;ce++){const Y=U+ce*ee,O=U+(ce+1)%T*ee;a.quad(Y,Y+1,O+1,O),z||a.quad(Y+1,Y+2,O+2,O+1)}const q=ra[t.wheel]??ra.cast,[he,te,ue]=Yt[t.wheel]??Yt.five,ae=(te+ue)/2;if(!z&&t.wheel!=="steel"&&t.wheel!=="freight"){const ce=f*.96,Y=[pe.dark,q],O=Y.map(G=>a.vertex(ce,0,0,G,0,[1,0,0])),W=Math.PI/he;for(let G=0;G<he*2;G++){const me=G%2,ne=me?1-ae:ae,de=(G-ne)*W,be=(G+ne)*W,ge=Y[1-me];a.tri(O[1-me],a.vertex(ce,Math.sin(be)*c,Math.cos(be)*c,ge,0,[1,0,0]),a.vertex(ce,Math.sin(de)*c,Math.cos(de)*c,ge,0,[1,0,0]))}}else at(a,B(f*(z?1.02:.96),c),le);return a}const l=30,m=Array.from({length:l},(b,z)=>[Math.sin(z/l*Math.PI*2),Math.cos(z/l*Math.PI*2)]);function p(b){for(let z=0;z<b.length;z++){const[T,N,B,le,Z]=b[z],re=Math.hypot(B,le),U=a.count;for(const[ee,q]of m)a.vertex(T*f,ee*N,q*N,Z,0,[B/re,le*ee/re,le*q/re]);if(z)for(let ee=0;ee<l;ee++){const q=U+ee,he=U+(ee+1)%l;a.quad(q-l,q,he,he-l)}}}const g=[.024,.024,.025,0,.73,0];p([[-1,c*1.02,-1,-.08,pe.rubber],[-1.04,n*.86,-1,.13,pe.rubber],[-.82,n*.985,-.28,1,pe.rubber],[0,n,0,1,pe.rubber],[.82,n*.985,.28,1,pe.rubber],[1.04,n*.86,1,.14,g],[.98,c*1.06,1,-.23,g],[.86,c,.42,-1,pe.under]]);const[C,h,x]=Yt[t.wheel]??Yt.five,w=t.wheel==="steel",v=w?[.3,.3,.31,0,.5,.5]:ra[t.wheel]??ra.cast;if(p([[.86,c,1,.12,w?v:pe.chrome],[.82,c*.93,.68,-.74,v],[-.2,c*.9,.05,-1,pe.dark]]),At(a,-f*.1,c*.92,14,pe.dark),t.wheel==="freight"){const b=(T,N,B)=>[T*f,c*N*Math.sin(B),c*N*Math.cos(B)],z=[.29,.305,.32,0,.37,.71];At(a,f*.54,c*.52,20,z),At(a,f*.59,c*.25,12,pe.dark),At(a,f*.64,c*.19,10,v);for(let T=0;T<10;T++){const N=Math.PI/10,B=2*N*T,le=[b(.535,.51,B-N),b(.535,.51,B+N),b(.83,.96,B+N),b(.83,.96,B-N)],Z=[b(.62,.61,B-.13),b(.62,.61,B+.13),b(.73,.8,B+.11),b(.73,.8,B-.11)];for(let re=0;re<4;re++){const U=(re+1)%4;at(a,[le[re],le[U],Z[U],Z[re]],z)}at(a,[b(.58,.33,B-.14),b(.58,.33,B+.14),b(.62,.43,B+.11),b(.62,.43,B-.11)],pe.dark)}return a}At(a,f*.1,c*.5,12,[.2,.2,.21,0,.4,.8]);const M=Math.PI*2/C,A=v.map((b,z)=>z<3?b*.42:b),P=v.map((b,z)=>z<3?b*.16:b),V=(b,z,T)=>[T*f,Math.sin(z)*b*c,Math.cos(z)*b*c];function j(b){for(let z=1;z<b.length;z++){const T=b[z-1],N=b[z],B=(T[1]+N[1])/2,le=[1,0,0],Z=(re,U,ee)=>V(re[0],re[1]+U*re[2]/re[0],re[3]+ee);at(a,[Z(T,-.62,0),Z(T,.62,0),Z(N,.62,0),Z(N,-.62,0)],v,le);for(const re of[1,-1]){const U=[.4,Math.sin(B+re*1.57),Math.cos(B+re*1.57)];at(a,[Z(T,re*.62,0),Z(T,re,-.09),Z(N,re,-.09),Z(N,re*.62,0)],A,U),at(a,[Z(T,re,-.09),Z(T,re*1.05,-.42),Z(N,re*1.05,-.42),Z(N,re,-.09)],P,[0,U[1],U[2]])}}}const L=b=>b*M/2;for(let b=0;b<C;b++){const z=b*M;if(t.wheel==="five"||!Yt[t.wheel]){j([[.2,z,.13,.7],[.5,z,.085,.7]]);for(const T of[1,-1])j([[.46,z+T*.075,.05,.7],[.74,z+T*.2,.048,.74],[.95,z+T*.27,.06,.86]])}else if(t.wheel==="split"){const T=(b>>1)*M*2+(b%2?.62:0)*M;j([[.2,T,.045,.7],[.6,T,.042,.71],[.95,T+(b%2?.05:-.05),.05,.86]])}else j(w?[[.3,z,L(.2),.66],[.62,z,L(.3),.8],[.94,z,L(.62),.72]]:[[.2,z,Math.min(.12,L(h)*.3),.7],[.58,z,L(h)*.36,.69],[.95,z,L(x)*.72,.86]])}At(a,f*.71,c*.27,14,v);for(let b=0;b<5;b++){const z=(b+.5)*Math.PI*.4,T=V(.185,z,.722);at(a,Array.from({length:6},(N,B)=>[T[0],T[1]+Math.sin(B*1.047)*c*.042,T[2]+Math.cos(B*1.047)*c*.042]),pe.dark)}return At(a,f*.745,c*.125,12,w?pe.dark:pe.gloss),a}function at(t,o,i,a=[1,0,0]){const[n,f,c]=o,s=f.map((p,g)=>p-n[g]),l=c.map((p,g)=>p-n[g]),m=[s[1]*l[2]-s[2]*l[1],s[2]*l[0]-s[0]*l[2],s[0]*l[1]-s[1]*l[0]];t.face(m[0]*a[0]+m[1]*a[1]+m[2]*a[2]<0?o.toReversed():o,i)}function At(t,o,i,a,n){at(t,Array.from({length:a},(f,c)=>[o,Math.sin(c/a*Math.PI*2)*i,Math.cos(c/a*Math.PI*2)*i]),n)}const Se=384,ti={seamA:0,seamB:1,glass:2,trim:3,lamp:4,amber:5,bright:6,second:7},zt=.05,Io=[[2,2,382,128],[2,134,382,204],[2,210,188,382],[196,210,382,382]];function Eo(t){const o=t.rear-zt,i=t.front+zt,a=t.height+zt,n=t.width/2+zt,f=[[o,0,i,a],[o,-zt,i,n],[-zt,0,n,a],[-zt,0,n,a]];return{reach:Math.max(.04,(i-o)/380*2.6),range:f}}function ai(t,o,i,a,n,f){const[c,s,l,m]=t.range[o],[p,g,C,h]=Io[o],x=o<2?i:n,w=o===1?n:a;return f[0]=(p+(x-c)/(l-c)*(C-p))/Se,f[1]=(g+(w-s)/(m-s)*(h-g))/Se,f}function Me(t,o,i=3){const a=[],n=t.length;return t.forEach((f,c)=>{const s=t[(c+n-1)%n],l=t[(c+1)%n],m=Math.hypot(s[0]-f[0],s[1]-f[1]),p=Math.hypot(l[0]-f[0],l[1]-f[1]),g=Math.min(typeof o=="number"?o:o[c],m*.48,p*.48);if(g<.002){a.push(f);return}const C=[f[0]+(s[0]-f[0])/m*g,f[1]+(s[1]-f[1])/m*g],h=[f[0]+(l[0]-f[0])/p*g,f[1]+(l[1]-f[1])/p*g];for(let x=0;x<=i;x++){const w=x/i,v=1-w;a.push([C[0]*v*v+f[0]*2*v*w+h[0]*w*w,C[1]*v*v+f[1]*2*v*w+h[1]*w*w])}}),a}function oi(t){const o=Eo(t),i=o.reach,a=new Uint8Array(Se*Se*8),n={side:0,top:1,front:2,rear:3};function f(s,l,m){const p=typeof m[0][0]=="number"?[m]:m,g=p.flat(),C=n[s],[h,x,w,v]=o.range[C],[M,A,P,V]=Io[C],j=(w-h)/(P-M),L=(v-x)/(V-A),b=g.length;let z=1/0,T=1/0,N=-1/0,B=-1/0;for(const[ne,de]of g)z=Math.min(z,ne),T=Math.min(T,de),N=Math.max(N,ne),B=Math.max(B,de);const le=Math.max(M-2,Math.floor(M+(z-i-h)/j)),Z=Math.min(P+1,Math.ceil(M+(N+i-h)/j)),re=Math.max(A-2,Math.floor(A+(T-i-x)/L)),U=Math.min(V+1,Math.ceil(A+(B+i-x)/L)),ee=l>3?Se*Se*4:0,q=l&3,he=new Float64Array(b),te=new Float64Array(b),ue=new Float64Array(b),ae=new Float64Array(b),ce=new Float64Array(b),Y=new Int32Array(b);let O=0;for(const ne of p)ne.forEach((de,be)=>{he[O+be]=de[0],te[O+be]=de[1],Y[O+be]=O+(be+ne.length-1)%ne.length}),O+=ne.length;for(let ne=0;ne<b;ne++){const de=Y[ne];ue[ne]=he[de]-he[ne],ae[ne]=te[de]-te[ne],ce[ne]=1/(ue[ne]*ue[ne]+ae[ne]*ae[ne]||1e-12)}const W=Z-le+1,G=new Float64Array(Math.max(0,W)),me=new Uint8Array(Math.max(0,W)+1);for(let ne=re;ne<=U;ne++){const de=x+(ne+.5-A)*L;G.fill(i*i*1.01),me.fill(0);for(let ge=0;ge<b;ge++){const F=Y[ge],$=he[ge],Q=te[ge],se=ue[ge],H=ae[ge],ve=Q+H;if(Q>de!=te[F]>de){const De=se*(de-Q)/H+$;let je=Math.max(0,Math.min(W,Math.ceil((De-h)/j+M-.5)-le));me[je]^=1}const Oe=Math.min(Q,ve),Ie=Math.max(Q,ve);if(de<Oe-i||de>Ie+i)continue;let Re=0,dt=1;if(Ie-Oe>1e-9){const De=(de-i-Q)/H,je=(de+i-Q)/H;Re=Math.max(0,Math.min(De,je)),dt=Math.min(1,Math.max(De,je))}const Ye=$+se*Re,_t=$+se*dt,Ut=Math.max(0,Math.floor((Math.min(Ye,_t)-i-h)/j+M-.5)-le),Wt=Math.min(W-1,Math.ceil((Math.max(Ye,_t)+i-h)/j+M-.5)-le);for(let De=Ut;De<=Wt;De++){const je=h+(De+le+.5-M)*j-$,Ft=de-Q;let ct=(je*se+Ft*H)*ce[ge];ct=ct<0?0:ct>1?1:ct;const Gt=je-se*ct,ht=Ft-H*ct,bt=Gt*Gt+ht*ht;bt<G[De]&&(G[De]=bt)}}let be=0;for(let ge=0;ge<=W;ge++)be^=me[ge];for(let ge=le;ge<=Z;ge++){be^=me[ge-le];const F=be===1,$=Math.sqrt(G[ge-le])*(F?1:-1),Q=ee+(ne*Se+ge)*4+q,se=Math.max(1,Math.min(255,Math.round(128+$/i*127)));(l<2?!a[Q]||Math.abs(se-128)<Math.abs(a[Q]-128)||F&&a[Q]<128:se>a[Q])&&(a[Q]=se)}}}return{data:a,layout:o,add:(s,l,m)=>{const p=ti[l];if(f(s,p,m),s!=="side"){const g=s==="top"?([C,h])=>[C,-h]:([C,h])=>[-C,h];f(s,p,typeof m[0][0]=="number"?m.map(g):m.map(C=>C.map(g)))}}}}const ni="cars-r13.bin",ii="cars-r13-sides.webp",si="cars-r13-coats.webp",_a=Object.keys(pe),Do=_a.length,ri=Do+1,li=14,No=15,fi=21,di={paint:[-1.1,0],black:[-1.1,1],glass:[-1.2,.2],mesh:[-1.28,0],slats:[-1.28,1],lampDark:[-1.36,0],lamp:[-1.36,0],red:[-1.44,1]};let Ua=null,ka=null,Bo=null,To=null;function ci(t){const o=new DataView(t);if(o.getUint32(0,!1)!==1381188145)throw new Error("not a file of forged bodies");const i=o.getUint32(4,!0),a=JSON.parse(new TextDecoder().decode(new Uint8Array(t,8,i))),n=8+i;return Ua={buffer:t,at:n,head:a}}function So(t="assets/game/"){if(ka||typeof document>"u")return ka??Promise.resolve();const o=a=>fetch(new URL(t+a,document.baseURI)).then(n=>{if(!n.ok)throw new Error(n.status);return n}),i=a=>o(a).then(n=>n.blob()).then(n=>createImageBitmap(n,{premultiplyAlpha:"none",colorSpaceConversion:"none"}));return ka=Promise.all([o(ni).then(a=>a.arrayBuffer()).then(ci),i(ii).then(a=>{Bo=a}),i(si).then(a=>{To=a})]).catch(a=>{console.warn(`forged bodies: ${a.message}`)})}const hi=()=>Bo,ui=()=>To,mi={police:"cuvl"},Wa=t=>Ua?.head[mi[t]??t]??null;function gi(t,o,i,a){const n=_a.indexOf("red"),f=[[9,-9],[9,-9]],c=p=>[t[p*3+1],Math.abs(t[p*3])+t[p*3+2]];for(let p=0;p<a;p++)o[p]===n&&(i[p]===vt.tail||i[p]===No)&&c(p).forEach((g,C)=>{f[C]=[Math.min(f[C][0],g),Math.max(f[C][1],g)]});const s=f[0][1]-f[0][0]>.8*(f[1][1]-f[1][0])?0:1,[l,m]=f[s];return p=>Math.max(0,Math.min(1,(c(p)[s]-l)/Math.max(.01,m-l)))}function vi(t,o){const i=Wa(t),a=i?.[o];if(!a)return null;const{buffer:n,at:f}=Ua,c=a.v,s=new Int16Array(n,f+a.p,c*3),l=new Int8Array(n,f+a.n,c*3),m=new Uint8Array(n,f+a.k,c),p=new Uint8Array(n,f+a.l,c),g=new Uint16Array(n,f+a.i,a.t*3),C=new pt,h=new Float64Array(c*3);C.skinned=!0;for(let v=0;v<3;v++)for(let M=0,A=0;M<c;M++)A=A+s[v*c+M]<<16>>16,h[M*3+v]=A*a.q;const x=new Int32Array(c),w=gi(h,m,p,c);for(const v of i.whole?[1]:[1,-1]){for(let M=0;M<c;M++){const A=h[M*3],P=l[M];if(v<0&&A<1e-4&&P===0){x[M]=M;continue}const V=m[M],j=V===Do?"mesh":V===ri?"slats":null,L=j??_a[V];let b=p[M];const z=L==="black"&&o==="near"?null:di[L],T=Math.hypot(P,l[c+M],l[2*c+M])||1;let N=z?z[0]:-1,B=z?z[1]:-1;L==="glass"&&Math.abs(P)<.6*T&&(B=.6),L==="lamp"&&(b===vt.head?B=i.bowl&&o==="near"?2:.3:b===fi?B=.7:b===li?B=1:N=B=-1),L==="red"&&(b===vt.tail&&o==="near"&&!i.whole?B=1:b===vt.tail||b===No?B=.45*w(M):N=B=-1),N<-1.32&&(b=0),L==="amber"&&i.bowl&&o==="near"&&h[M*3+2]>0&&(N=-1.36,B=3),v<0&&(b===vt.left||b===vt.right)&&(b=vt.left+vt.right-b),x[M]=C.vertex(v*A,h[M*3+1],h[M*3+2],j?pe.gloss:L==="bed"&&i.livery||pe[L],b,[v*P/T,l[c+M]/T,l[2*c+M]/T]),C.u[x[M]*2]=N,C.u[x[M]*2+1]=B}for(let M=0;M<g.length;M+=3)C.i.push(x[g[M]],x[g[M+(v>0?1:2)]],x[g[M+(v>0?2:1)]])}return C}function _o(t,o="near"){const i=Jt[t],a=o==="near",n=o==="far",f=o==="low"||n,c=vi(t,o),s=c??new pt;if(n&&(o="low"),c)xn(s,i,Tt(i),o,Wa(t));else if(i.trailer)wn(s,i,o);else{s.skinned=!0,pi(s,i,a,f,n);const l=Tt(i);yn(s,i,l,o),i.cargo&&kn(s,i,o),i.tractor&&Mn(s,i,o)}if(s.compact(),!a){const l=n&&!i.tractor&&!i.trailer?"least":f?"low":"far",m=[];for(const[p,g,C,h]of Fa(i)){const x=m[+h]??=Oo(i,l,h?1.9:1);s.append(x,[p,g,C]),s.append(x,[-p,g,C],!0)}}return s}function Fa(t){const o=t.radius,i=t.track/2,a=[[i,o,t.axles[0],!!t.trailer],[i,o,t.axles[1],!!(t.tractor||t.trailer||t.bus||t.cargo)]];return(t.tractor||t.tandem)&&(a[1][2]=t.axles[1]+.65,a.push([i,o,t.axles[1]-.65,!0])),a}function pi(t,o,i,a,n=!1){const f=Tt(o),{half:c,ends:s,top:l,belt:m,wide:p,flank:g,along:C,over:h}=f,{front:x,rear:w,clear:v}=o,M=o.radius,A=M+.062,P=o.axles.filter(O=>O>w),V=i?[0,.07,.17,.34,.52,.66,.755,.83,.93]:a?n?[0]:[0,.55]:[0,.17,.755],j=O=>{let W=o.cabFoot?Ro(o.cabFoot,O,0):v+s(O).lift;if(!a)for(const G of P){const me=O-G;Math.abs(me)<A+1e-6&&(W=Math.max(W,M+Math.sqrt(Math.max(0,A*A-me*me))))}return Math.min(W,m(O)-.08)},L=!!(o.bus||o.tractor),b=n?.55:1,z=O=>o.bed&&!a&&O>o.bed[0]&&O<o.bed[1],T=new Set([w,x]);if((i?[.012,.035,.07,.13,.22]:n?[]:a?[.1]:[.035,.14]).forEach(O=>{T.add(w+O),T.add(x-O)}),!a)for(const O of P){const W=i?12:6;for(let G=0;G<=W;G++)T.add(O+A*Math.cos(Math.PI*G/W));T.add(O+A+.004),T.add(O-A-.004)}if(o.bed)for(const O of o.bed)T.add(O),T.add(O+.004);const N=O=>[...T].every(W=>Math.abs(W-O)>(i?.03:.06));for(const[O]of o.top)(a||i||N(O))&&T.add(O);if(i){const O=o.top.map(W=>W[0]);for(let W=1;W<O.length;W++){const G=O[W]-O[W-1],me=Math.ceil(G/.26);for(let ne=1;ne<me;ne++)T.add(O[W-1]+G*ne/me)}}let B=[...T].sort((O,W)=>O-W).filter((O,W,G)=>W===0||O-G[W-1]>.0025);if(a){const O=[B[0]];for(let W=1;W<B.length-1;W++){const G=O.at(-1),me=B[W+1],ne=B[W],de=(ne-G)/(me-G);Math.abs(l(G)+(l(me)-l(G))*de-l(ne))>(n?.05:.035)&&O.push(ne)}if(O.push(B.at(-1)),o.back&&!o.livery&&(o.bed||o.panes.length>=2)){const W=B.reduce((me,ne)=>l(ne)>l(me)?ne:me),G=[B[0],W,B.at(-1)];for(;G.length<O.length;){let me=-1,ne=0,de=0;for(let be=1;be<G.length;be++){const ge=G[be-1],F=G[be],$=l(ge),Q=(l(F)-$)/(F-ge);for(const se of B)if(se>ge&&se<F){const H=Math.abs(l(se)-$-Q*(se-ge));H>me&&(me=H,ne=se,de=be)}}if(!de)break;G.splice(de,0,ne)}B=G}else B=O}const le=B.map(O=>{const W=l(O),G=m(O),me=j(O),ne=Math.max(.02,W-G),de=Math.min(o.edge,ne*.8),be=W-de,ge=s(O).w,F=V.map((H,ve)=>{const Oe=Math.max(me,Math.min(G-.004*(V.length-ve),v+H*(G-v)));return[ge-g(O,n&&!ve?me+.05:Oe),Oe]});if(L)for(const H of F)H[0]=ge*(H[1]-me<.05?.965:H[1]>G-.05?.985:1);const $=H=>p(O,H);if(F.push([$(G),G]),z(O))F.push(...i?[[ge*.955,W-.03],[ge*.94,W],[ge*.87,W],[ge*.86,W-.015],[ge*.855,.86],[ge*.6,.86],[ge*.3,.86]]:[[ge*.95,W],[ge*.87,W],[ge*.855,.86]]),F.push([0,.86]);else{const H=$(be)-de,ve=Ie=>h(Ie,O);if(i)for(const Ie of[.35,.72,1]){const Re=G+(be-G)*Ie;F.push([$(Re),Re])}else a||F.push([$(be),be]);const Oe=de-o.crown*.4;i?F.push([H+de*.707,Math.min(ve(H)-.001,be+Math.max(.004,Oe)*.66)],[H,ve(H)],[H*.72,ve(H*.72)],[H*.5,ve(H*.5)],[0,W]):a?F.push([H+de*.35,ve(H)-de*.2],[0,W]):F.push([H+de*.3,ve(H)-de*.12],[H*.55,ve(H*.55)],[0,W])}const Q=([H,ve],Oe)=>[H*Oe,ve,C(H*b,ve,O),O,ve,H];return[...F.map(H=>Q(H,1)),...F.slice(0,-1).toReversed().map(H=>Q(H,-1))]}),Z=le[0].length,re=t.count,U=pe.paint;t.grid(le,U);const ee=(Z+1)/2,q=i?o.classic?6:10:n?1:a?2:4,he=[];for(const O of[0,le.length-1]){const W=le[O],G=B[O],me=[];for(let ne=0;ne<ee;ne++){const[de,be]=W[ne];me.push(Array.from({length:q+1},(ge,F)=>{const $=de*(1-2*F/q);return[$,be,C($*b,be,G),G,be,Math.abs($)]}))}t.grid(me,U,{flip:O!==0}),he.push(me[0])}if(bi(t,re),t.smooth(re,t.count,i?.5:.4),t.dress(Eo(o),0,ai,void 0,o.mouth?[o.mouth[3]+.03,o.tails?Math.max(o.tails.y[1],o.tails.Y[1])+.02:0]:null),q>1)for(const O of he){const[W,G]=O,me=O[q],ne=(G[2]-W[2])*(me[0]-W[0])-(G[0]-W[0])*(me[2]-W[2])<0;t.face((ne?O:O.toReversed()).map(de=>de.slice(0,3)),pe.under)}const te=t.count,ue=le[0].length;le.forEach((O,W)=>{const G=B[W],me=P.find(be=>Math.abs(G-be)<=A+.005),ne=me===void 0?0:(me-G)/A,de=-Math.sqrt(Math.max(0,1-ne*ne));for(const be of[O[0],O[ue-1]]){const ge=Math.sign(be[0]);i&&ge<0&&t.vertex(be[0]+.038,be[1]+.012,be[2],pe.under,0,[0,de,ne]),t.vertex(be[0],be[1],be[2],i&&me!==void 0?pe.rubber:pe.under,0,[0,de,ne]),i&&ge>0&&t.vertex(be[0]-.038,be[1]+.012,be[2],pe.under,0,[0,de,ne])}});const ae=i?4:2;for(let O=0;O<le.length-1;O++)for(let W=0;W<ae-1;W++){const G=te+O*ae+W;t.quad(G,G+ae,G+ae+1,G+1)}const ce=o.track/2-(i?.16:.12),Y=Math.max(...P.map(()=>M+A-.02),v+.2);if(!a)for(const O of P)t.box(-ce,v-.03,O-A-.02,ce,Y,O+A+.02,pe.under,0,"Y");t.box(-c*.72,v-.04,Math.max(w+.25,(P.at(-1)??w)+A),c*.72,v+.05,(P[0]??x)-A,pe.under,0,"Y")}function bi(t,o){let i=0;const a=t.p,n=[];for(let f=0;f<t.i.length;f+=3)if(t.i[f]>=o){const[c,s,l]=[t.i[f]*3,t.i[f+1]*3,t.i[f+2]*3];n.push(f),i+=a[c]*(a[s+1]*a[l+2]-a[s+2]*a[l+1])+a[c+1]*(a[s+2]*a[l]-a[s]*a[l+2])+a[c+2]*(a[s]*a[l+1]-a[s+1]*a[l])}if(i<0)for(const f of n)[t.i[f+1],t.i[f+2]]=[t.i[f+2],t.i[f+1]]}function Os(t,o,i){const{qx:a,qy:n,qz:f,qw:c}=t,{spec:s,attach:l,staticLen:m,free:p}=o,g=1-2*(a*a+f*f);if(!(g<.5))for(let C=0;C<4;C++){const h=t.wheels[C],x=s.wheels[C];if(!h.contact||!h.known||i>>C&1)continue;const w=l-h.len,v=t.x-h.px+(1-2*(n*n+f*f))*x.x+2*(a*n-f*c)*w+2*(a*f+n*c)*x.z,M=t.z-h.pz+2*(a*f-n*c)*x.x+2*(n*f+a*c)*w+(1-2*(a*a+n*n))*x.z,A=t.y+2*(a*n+f*c)*x.x+2*(n*f-a*c)*x.z,P=h.ny>.94?St(-(v*h.nx+M*h.nz)/h.ny,-.045,.045):0;h.len=St(l+(A-h.py-s.radius-P)/g,m-s.travel-.12,p)}}function xi(t){const a=new Uint8Array(8192*t.length*4);t.forEach((f,c)=>{const s=f.front-f.end,l=(f.front+f.end)/2,m=Fa(f),p=(f.rearInset??0)/s,g=f.trailer?.36:.7-.16*St(((f.clear??.2)-.16)/.3,0,1);for(let C=0;C<128;C++)for(let h=0;h<64;h++){const x=Math.abs((h+.5)/64-.5)*1.5,w=(.5-(C+.5)/128)*1.16,v=x*f.width,M=l+w*s,A=Math.hypot(Math.max(0,x-.29)/.4,Math.max(0,w-.37,-w+p-.37)/.2);let P=(1-Nt(0,1,A))*g;f.motorcycle&&(P*=.68*(1-Nt(.05,.34,x)));for(const[V,j,L,b]of m){const z=b?Math.abs(v-V+j*.32)/.9:Math.abs(v-V)/.55,T=(z*z+(M-L)**2)/(j*j),N=1-Nt(.06,.64,T);P+=(1-P)*(.7*N+.28*(1-Nt(.12,1.68,T)))}a[((c*128+C)*64+h)*4+3]=Math.round((1-(1-P)**1.75)*255)}});const n=new $t(a,64,128*t.length);return n.magFilter=n.minFilter=Ba,n.needsUpdate=!0,n}const wi=`uniform sampler2D localHeights;uniform vec4 localBox; // what stands about the eye, as heights on a grid (render/local-sky.js)
vec2 skyline=vec2(-1.); // how high it stands that way (rise over run), and whether that is leaves; below nought: not known, aroundOf makes it up
/** The real street that way: three looks at the grid, near, middling and far. */
vec2 skylineOf(vec3 p,vec3 w) {
  vec2 uv=(p.xz-localBox.xz)*localBox.w,edge=abs(uv-.5);
  if (localBox.w==0. || vDist>48. || max(edge.x,edge.y)>.36) return vec2(-1.);
  vec2 on=w.xz/max(.05,length(w.xz)),top=vec2(.05,.6);float run=5.;
  for (int i=0;i<3;i++) {
    vec4 t=textureLod(localHeights,uv+on*(run*localBox.w),1.+float(i)*1.1);
    float rise=(t.r*255./max(.002,t.a)+localBox.y-p.y)/run*smoothstep(.12,.6,t.a);
    if (rise>top.x) top=vec2(rise,t.b/max(.002,t.a));
    run*=2.1;
  }
  return top;
}
/** What stands about a car, seen from it: sky over a line of trees and roofs, the lit street below the eye. slide: moves it on as the car drives. */
vec3 aroundOf(vec3 w,vec3 sky,vec3 lit,float slide) {
  float a=atan(w.x,w.z)+slide,cell=a*3.1,k=floor(cell),h1=fract(sin(k*12.99)*437.58),h2=fract(sin(k*39.35)*217.41);
  // A pane far off shows one spot of it: a house now and a tree the next moment would flicker as the car drives. From there it is the mean of both.
  float near=1.-smoothstep(16.,48.,vDist);h1=mix(.5,h1,near);
  float crown=.13+near*(.05*sin(a*5.+1.3)+.028*sin(a*13.)+.016*sin(a*31.+.7)),roof=.07+.12*h1,house=mix(.5,step(.45,h2),near);
  if (skyline.x>=0.) {
    // Where the street is known its own roofs and crowns stand here, with the made-up twigs and gables on their edge.
    float up=skyline.x/sqrt(1.+skyline.x*skyline.x),real=1.-smoothstep(34.,48.,vDist);house=mix(house,1.-smoothstep(.3,.7,skyline.y),real);
    crown=mix(crown,up*(1.+.16*sin(a*13.)+.09*sin(a*31.+.7)),real);roof=mix(roof,up,real);
  }
  float line=mix(crown,roof,house),soft=mix(.03,.008,house);
  vec3 stand=lit*mix(vec3(.034,.043,.025)*(.8+.3*near*sin(a*47.+w.y*60.)),mix(vec3(.13,.085,.066),vec3(.25,.24,.215),h1)*(.85+near*(.4*step(.5,fract(cell*2.7))*step(fract(w.y*17.),.5)-.1)),house);
  {
    float fine=near*(1.-smoothstep(9.,34.,vDist)*.6),up=w.y/max(.2,sqrt(1.-w.y*w.y)),wide=smoothstep(.30,.36,abs(fract(a*4.3)-.5)),high=smoothstep(.24,.30,abs(fract(up*6.5+.2)-.5));
    vec3 panes=mix(lit*.022,sky*.34,step(.62,fract(sin(floor(a*4.3)*12.7+floor(up*6.5+.2)*37.1)*91.7)))*.8;
    float clump=.5+.5*sin(a*17.+3.*sin(up*9.+a*5.))*sin(up*23.+2.6*sin(a*11.));
    stand=mix(stand,mix(stand*(.45+1.5*clump*clump),mix(panes,stand,max(wide,high)),house),fine);
  }
  vec3 floor_=lit*mix(.5,1.,smoothstep(-.12,-.45,w.y))*(1.-.45*near*smoothstep(.1,.5,sin(a*9.+2.*sin(w.y*21.))))*mix(vec3(.1,.102,.098),vec3(.15,.15,.145),smoothstep(-.02,-.4,w.y)); // asphalt; towards the horizon it is what stands and parks there
  // Sky shows through the tops of the trees, in flecks.
  float fleck=near*(1.-house)*smoothstep(.55,.75,.5+.5*sin(a*61.+4.*sin(w.y*37.))*sin(w.y*83.+3.*sin(a*29.)))*smoothstep(line*.4,line*.95,w.y);
  return mix(mix(floor_,stand,smoothstep(-.03,.0,w.y)),sky,max(fleck,smoothstep(line-soft,line+soft,w.y)));
}
/** How much metal is in a paint: silver and the greys are full of flake, most colours have some, plain white and black hardly any. */
float flakeOf(vec3 c) {
  float hi=max(c.r,max(c.g,c.b)),lo=min(c.r,min(c.g,c.b));
  // The painted shells of parked cars far off have one mixture for all (parked-shell.js): by then they are alike.
  return mix(mix(.24,mix(.10,.62,smoothstep(.012,.05,hi)*(1.-smoothstep(.6,.72,lo))),1.-smoothstep(.12,.4,(hi-lo)/max(hi,.02))),.2,smoothstep(60.,105.,vDist));
}
/** What a painted panel mirrors: the street about the car as aroundOf has it, the car's own shadow lying on the ground beside it. soft: 0 the lacquer, 1 the paint under it. */
vec3 mirrorOf(vec3 to,vec3 sky,vec3 dome,vec3 sunny,vec3 sun,float slide,float soft) {
  float shade=0.;
  if (to.y<-.01 && sun.y>.02) { // where the look meets the ground, and whether the car stands between that and the sun
    vec3 l=to*vFacing,s=sun*vFacing;float t=min(9.,max(.05,vAt.y+.02)/-to.y),reach=uCabinA.x*1.12;vec2 g=vAt.xz+l.xz*t,h=s.xz/max(.12,s.y);
    float side=sign(h.x)*g.x,back=clamp((-reach-side)/max(.05,abs(h.x)),0.,3.);
    shade=(side<-reach?1.-smoothstep(1.1,1.6,back):side<reach?1.:0.)*(1.-smoothstep(2.2,3.4,abs(g.y+h.y*back)));
    shade=max(shade,.75*(1.-smoothstep(0.,.55,abs(g.x)-reach)));
  }
  vec3 lit=dome+sunny,at=aroundOf(to,sky,lit,slide);
  if (to.y<0.) at=mix(at,dome*.055,shade*smoothstep(0.,-.05,to.y));
  if (soft<=0.) return at;
  float line=skyline.x<0.?.16:skyline.x/sqrt(1.+skyline.x*skyline.x);
  vec3 low=mix(lit*mix(vec3(.12,.122,.118),vec3(.17),smoothstep(-.02,-.5,to.y)),dome*.06,shade*.8),mid=lit*vec3(.075,.075,.062);
  return mix(at,mix(mix(low,mid,smoothstep(-.16,.03,to.y)),sky,smoothstep(max(0.,line-.2),line+.2,to.y)),soft);
}
#if NUM_RECT_AREA_LIGHTS > 9
/** The same by night: a row of street lamps, lit panes under them, as bright as the light there is about here says. */
vec3 nightOf(vec3 w,vec3 about,float slide) {
  float near=1.-smoothstep(16.,48.,vDist);
  if (near<=0. || w.y<-.04) return vec3(0.);
  float a=atan(w.x,w.z)+slide,cell=a*2.2,k=floor(cell),h=fract(sin(k*12.99)*437.58),b=a*7.,j=floor(b),g=fract(sin(j*39.35)*217.41);
  vec2 off=vec2((fract(cell)-.5)/2.2*sqrt(max(.05,1.-w.y*w.y)),w.y-.2-.3*h);
  float lamp=exp(-dot(off,off)*2200.)+.05*exp(-dot(off,off)*160.),pane=step(.6,g)*smoothstep(.40,.34,abs(fract(b)-.5))*smoothstep(-.04,0.,w.y)*smoothstep(.15,.13,w.y);
  return about*.3183*near*(lamp*70.*vec3(1.,.86,.66)+pane*(2.+5.*fract(g*17.))*vec3(1.,.9,.74));
}
#endif
`,yi=`
uniform sampler2D uSkin0,uSkin1;
#ifndef INTERIOR
uniform sampler2D uSide;uniform vec4 uSideAt;
#endif
vec3 sideLean=vec3(0.);float sideOn=0.; // which way the surface faces, in the car's own axes, where that is not the mesh's to say
uniform vec4 uBowl;
uniform float uReach;
uniform vec4 uGrille,uLow,uCabinA,uCabinB;
uniform vec3 uSecond,uSeat;
uniform vec4 uArch,uHood,uCrease,uGrip,uPerM;uniform vec3 uRidge;uniform vec2 uFlank;
varying vec2 vSkin;varying vec3 vEye;varying float vWho;
#ifdef INTERIOR
/** How far the skin's picture shifts for what lies so many metres behind the sheet. */
vec2 inwards(float deep) {
  vec3 d=normalize(vAt-vEye);
  return deep*(vSkin.y<.34?vec2(d.z,d.y)/max(.4,abs(d.x))*uPerM.zw:vec2(d.x*sign(vAt.x),d.y)/max(.4,abs(d.z))*uPerM.xy);
}
#endif
float skinRise=0.; // how far the sheet stands out here, metres: read by the light alone (relief)
float skinGlass,skinLamp;vec3 skinGlow;
vec3 paintDome=vec3(-1.),paintSunny,paintSun;float paintSlide,paneOwn=0.;
bool serviceOf(vec3 p) {return p.b>.4 && p.r<.7 && p.b-p.r>.035;} // the light blues and greys of fleet.js fleetPaint, not a white car
float edgeOf(float d,float px) {return smoothstep(-px,px,d);}
float slab(vec3 o,vec3 i,vec3 lo,vec3 hi,inout vec3 n) {
  vec3 a=(lo-o)*i,b=(hi-o)*i,t0=min(a,b),t1=max(a,b);
  float n0=max(max(t0.x,t0.y),t0.z),f=min(min(t1.x,t1.y),t1.z);
  if (f<n0 || n0<.0) return 1e3;
  n=step(vec3(n0),t0)*-sign(i);
  return n0;
}
// How much light a pane lets by: clear at the front seats, privacy glass behind them on tall bodies, film on some others.
float paneOf(float z,float who) {
  float film=fract(abs(who)*23.7),behind=1.-smoothstep(uSeat.z-.22,uSeat.z-.16,z);
  if (uCabinB.w<.5) return .62;
  float front=film<.1?.36:.74,rear=uCabinB.w>1.5?.2:film<.2?.26:.6;
  return mix(front,rear,behind);
}
${wi}float egg(vec3 p,vec3 d,vec3 at,vec3 s,out vec3 m) {
  vec3 o=(p-at)*s,e=d*s;float A=dot(e,e),B=dot(o,e),D=B*B-A*(dot(o,o)-1.);
  if (D<0.) return 1e3;
  float g=(-B-sqrt(D))/A;
  m=normalize((o+e*g)*s);
  return g>0.?g:1e3;
}
float limb(vec3 p,vec3 d,vec3 a,vec3 b,float r,out vec3 m) {
  vec3 ba=b-a,oa=p-a;float bb=dot(ba,ba),bd=dot(ba,d),bo=dot(ba,oa),A=bb-bd*bd,B=bb*dot(d,oa)-bo*bd,C=bb*dot(oa,oa)-bo*bo-r*r*bb,h=B*B-A*C;
  if (h<0.) return 1e3;
  float t=(-B-sqrt(h))/A,y=bo+t*bd;
  if (y<0. || y>bb) { // the round ends
    vec3 c=y<0.?oa:p-b;B=dot(d,c);h=B*B-dot(c,c)+r*r;
    if (h<0.) return 1e3;
    t=-B-sqrt(h);y=y<0.?0.:bb;
  }
  m=(oa+t*d-ba*y/bb)/r;
  return t>0.?t:1e3;
}
// What lies behind a pane: position and direction in the vehicle's frame, a seed, and the light there is.
vec3 cabinOf(vec3 p,vec3 d,float who,vec3 sky,vec3 lit,float slide) {
  bool works=uCabinB.y<1.5 && uCabinB.w>.5; // a delivery van or a truck: a wall close behind the seats, no panes past the doors
  vec3 i=1./(d+vec3(1e-5)),lo=vec3(-uCabinA.x,uCabinA.y,works?max(uCabinB.x,uSeat.z-.55):uCabinB.x),hi=vec3(uCabinA.x,uCabinA.z,uCabinA.w),n=vec3(0.),q;
  vec3 b1=(lo-p)*i,b2=(hi-p)*i,bm=max(b1,b2);
  float far=max(0.,min(min(bm.x,bm.y),bm.z)),seed=fract(abs(who)*7.13),t=far;
  vec3 at=p+d*far,e=vec3(0.);
  // The far wall: door cards and floor are dark, above the shoulder there is a window again.
  float fabric=seed<.62?.04:seed<.82?.09:.16;
  vec3 cloth=vec3(fabric)*(seed>.8?vec3(1.15,1.,.82):vec3(1.));
  float belt=uCabinB.z;
  vec3 c=cloth*.6;
  bool side=far>=bm.x-1e-4,top=far>=bm.y-1e-4;
  if (top && d.y>0.) c=vec3(.09,.088,.083);
  else if (top) c=vec3(.016);
  else if (works && !side && d.z<0.) c=vec3(.11,.11,.108);
  else if (at.y>belt+.03 && at.y<uCabinA.z-.06) {
    float post=side?smoothstep(.03,.05,abs(fract((at.z-uCabinB.x)/1.05)-.5)*1.05):1.;
    c=aroundOf(vFacing*d,sky,lit,slide)*post*paneOf(at.z,who);
    e=vec3(post);
  }
  // Dash, seats, wheel, whoever drives.
  vec3 hn;float h;
  #define THING(L,H,C) h=slab(p,i,L,H,hn);if (h<t) {t=h;n=hn;c=(C)*(.55+.45*n.y+.12*n.x);e=vec3(0.);}
  float front=uCabinA.w,seat=uSeat.y-.66,x0=uSeat.x,w=min(.25,uCabinA.x*.4);
  THING(vec3(-uCabinA.x,uCabinA.y,uSeat.z+.52),vec3(uCabinA.x,uCabinB.z-.015,front+1.4),vec3(.022))
  float z0=uSeat.z-.14;
  // Backs and head rests are cushions: a roll across the top takes the box's corners away.
  vec3 pad;
  #define ROLL(A,B,R) h=limb(p,d,A,B,R,pad);if (h<t) {t=h;n=pad;c=cloth*(.5+.42*pad.y+.12*abs(pad.x)+.1*pad.z);e=vec3(0.);}
  vec3 c0=c,e0=e; // seats and people fade in as a car comes near
  for (int r=0;r<3;r++) {
    if (float(r)>=uCabinB.y || vDist>95.) break;
    float z=z0-float(r)*.86;
    if (r==0) {
      for (int k=-1;k<2;k+=2) {
        float x=float(k)*x0;
        THING(vec3(x-w,uCabinA.y,z-.05),vec3(x+w,seat,z+.48),cloth)
        THING(vec3(x-w*.92,seat,z-.16),vec3(x+w*.92,seat+.44,z),cloth)
        ROLL(vec3(x-w*.92+.1,seat+.45,z-.08),vec3(x+w*.92-.1,seat+.45,z-.08),.1)
        ROLL(vec3(x-.065,seat+.665,z-.09),vec3(x+.065,seat+.665,z-.09),.082)
      }
    } else {
      THING(vec3(-uCabinA.x*.92,uCabinA.y,z-.05),vec3(uCabinA.x*.92,seat,z+.45),cloth)
      THING(vec3(-uCabinA.x*.9,seat,z-.16),vec3(uCabinA.x*.9,seat+.42,z),cloth)
      ROLL(vec3(-uCabinA.x*.9+.1,seat+.43,z-.08),vec3(uCabinA.x*.9-.1,seat+.43,z-.08),.1)
      if (vDist<45.) for (int k=-1;k<2;k+=2) {float x=float(k)*x0;ROLL(vec3(x-.06,seat+.6,z-.09),vec3(x+.06,seat+.6,z-.09),.07)}
    }
  }
  float shown=1.-smoothstep(68.,95.,vDist);c=mix(c0,c,shown);e=mix(e0,e,shown);
  // Steering wheel: a ring in a leaning plane.
  vec3 wc=uSeat+vec3(0.,-.29,.43),wn=normalize(vec3(0.,.42,-.9));
  float wt=dot(wc-p,wn)/dot(d,wn);
  if (wt>0. && wt<t) {vec3 v=p+d*wt-wc;float rr=length(v);if (abs(rr-.18)<.018 || rr<.05 || rr<.18 && abs(v.x)<.02 && v.y<.0) {t=wt;c=vec3(.016);e=vec3(0.);}}
  c0=c;e0=e;
  if (who>.0 && vDist<70.) {
    for (int k=0;k<2;k++) {
      if (k==1 && fract(who*3.71)>.3) break;
      float x=k==0?x0:-x0;
      float own=fract(who*5.3+float(k)*.37),g;
      vec3 m,skin=mix(vec3(.3,.17,.115),vec3(.06,.032,.021),own*own),cloth_=mix(vec3(.018,.02,.026),vec3(.2,.2,.21),pow(fract(who*17.3+float(k)*.31),3.));
      cloth_*=mix(vec3(1.),vec3(1.1,.95,.85)*vec3(fract(who*11.7)<.5?1.:.8),.5);
      #define PART(G,C) g=G;if (g<t) {t=g;c=(C)*(.3+.34*m.y+.3*abs(m.x)+.24*max(0.,m.z));e=vec3(0.);}
      float lean=(fract(who*41.3+float(k)*.7)-.5)*.06;
      vec3 head=vec3(x+lean,seat+.665,z0+.13);
      PART(egg(p,d,head,vec3(13.2,8.9,10.6),m),m.y>.5 || m.z<-.05 && m.y>-.45?vec3(.022,.016,.012):skin)
      PART(limb(p,d,vec3(x+lean*.7,seat+.44,z0+.06),head-vec3(0.,.05,.02),.056,m),skin*.7)
      PART(egg(p,d,vec3(x,seat+.4,z0+.08),vec3(4.7,8.2,8.6),m),cloth_)
      PART(egg(p,d,vec3(x,seat+.2,z0+.09),vec3(5.7,3.7,7.4),m),cloth_)
      if (k==0 && vDist<22.) for (int a=-1;a<2;a+=2) { // arms to the wheel
        float s=float(a);vec3 elbow=vec3(x+s*.25,seat+.16,z0+.27),hand=uSeat+vec3(s*.15,-.24+.05*s,.4);
        PART(limb(p,d,vec3(x+s*.185,seat+.4,z0+.08),elbow,.05,m),cloth_)
        PART(limb(p,d,elbow,hand,.036,m),fract(who*29.)<.5?skin:cloth_)
      }
    }
  }
  shown=1.-smoothstep(50.,70.,vDist);c=mix(c0,c,shown);e=mix(e0,e,shown);
  // A cabin is a cave with holes: by the windscreen some of the day, behind the front seats little of it.
  vec3 hitAt=p+d*t;
  float day=mix(uCabinB.w>1.5?.09:.19,.36,smoothstep(uSeat.z-.55,uSeat.z+.1,hitAt.z))+.3*smoothstep(uSeat.z+.5,uSeat.z+.8,hitAt.z);
  vec3 light=(sky*.6+lit*.45)*day*.62;
  return mix(c*light,c,e)*paneOf(p.z,who);
}
`,ki=`
skinGlass=0.;skinLamp=0.;skinGlow=vec3(0.);
if (vSkin.x< -1.5) {
  diffuseColor.rgb=plateFace(vec2(-2.-vSkin.x,vSkin.y),floor(vPlateSeed+.5)/4096.,fwidth(vSkin.x));bodyRough=.45;bodyMetal=0.;
} else if (vSkin.x< -1.05) { // a forged body (forged.js): its panels, lamps and glass are shapes, here is only what they are made of
  float px=clamp(length(fwidth(vAt))*.55,.0011,.05);
  if (vSkin.x> -1.15) { // lacquer, the same as on the painted skins
    bodyRough=mix(.19,.35,age*age);bodyMetal=flakeOf(vPaint)*mix(1.,.7,age);
    vec3 bx=dFdx(vNormal),by=dFdy(vNormal);float bend=sqrt(max(dot(bx,bx),dot(by,by)))/max(length(vec2(length(dFdx(vAt)),length(dFdy(vAt)))),1e-4),fold=smoothstep(70.,190.,bend);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.32,.314,.29),age*age*.09)*(1.-.88*fold);bodyRough=mix(bodyRough,.9,fold);bodyMetal*=1.-fold;
    #ifndef INTERIOR
    // Fewer triangles than the shape has: how the flank leans, its shut lines, mouldings and the edge of the arches come from a picture of the near body.
    if (uSideAt.y>0. && abs(vAt.x)<uSideAt.w+.03) {
      vec3 flat_=normalize(inverseTransformDirection(normalize(vNormal),viewMatrix)*vFacing);float up=vAt.y/2.048;
      float on=smoothstep(.5,.75,flat_.x*sign(vAt.x))*smoothstep(1.,.96,up)*(1.-smoothstep(.0,.05,max(max(vWear.x,vWear.y),vWear.z)));
      if (on>0.) {
        vec3 seen=texture2D(uSide,vec2((vAt.z-uSideAt.z)/6.144+.5,(uSideAt.x+1.-clamp(up,.008,.992))/uSideAt.y)).rgb;
        sideLean=vec3(0.,seen.rg*2.-1.);sideLean.x=sign(vAt.x)*sqrt(max(.04,1.-dot(sideLean.yz,sideLean.yz)));sideOn=on;
        seen.b=mix(1.,seen.b,on);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.014),mix(vPaint,vec3(.32,.314,.29),age*age*.09),seen.b),on);bodyRough=mix(.85,bodyRough,seen.b);bodyMetal*=seen.b;
      }
    } else if (uSideAt.y<0. && abs(vAt.x)<uSideAt.w+.05) {
      // A box-shaped vehicle: all that is on it comes from pictures of the near body, each side of it from its own; its roof takes the colour of the edge it meets.
      vec3 lean=normalize(inverseTransformDirection(normalize(vNormal),viewMatrix)*vFacing),gx=dFdx(vAt),gy=dFdy(vAt);
      // The hood is one sheet falling forward: by its few triangles it would be part roof, part front, with a star of creases between.
      bool hood=lean.y>.5 && vAt.z>uHood.x+.04,roof=hood || lean.y>.93,flank=roof || abs(lean.x)>abs(lean.z);float ahead=step(0.,vAt.z);
      if (hood) {sideOn=1.;sideLean=normalize(vec3(vAt.x*.22,1.,.2));}
      vec2 along=flank?vec2(vAt.z-uSideAt.z,vAt.y-(hood?.12:roof?.07:0.)):vAt.xy,size=vec2(1280.,-uSideAt.y*288.);
      along=clamp(along/.024+vec2(flank?264.:56.,0.),vec2(1.5),vec2(flank?526.5:110.5,142.5));
      vec2 at=vec2(along.x+(flank?528.*step(vAt.x,0.):1168.-112.*ahead),uSideAt.x*288.+144.-along.y)/size;
      vec2 ga=(flank?vec2(gx.z,-gx.y):vec2(gx.x,-gx.y))/.024/size,gb=(flank?vec2(gy.z,-gy.y):vec2(gy.x,-gy.y))/.024/size;
      vec4 coat=textureGrad(uSide,at,ga,gb),more=textureGrad(uSide,at+vec2(0.,144./size.y),ga,gb);
      vec3 dusty=mix(vec3(1.),vec3(.8,.79,.75),age*age*.3);
      diffuseColor.rgb=pow(coat.rgb,vec3(2.2))*dusty+mix(vPaint,vec3(.32,.314,.29),age*age*.09)*coat.a;
      bodyRough=mix(.55,bodyRough,coat.a);bodyMetal*=coat.a;
      if (!roof) {
        sideOn=1.;vec2 n=more.rg*2.-1.;float rest=sqrt(max(.04,1.-dot(n,n)));sideLean=flank?vec3(sign(vAt.x)*rest,n.g,n.r):vec3(n.r,n.g,(ahead*2.-1.)*rest);
        if (more.b>.5 && more.a<.3) {skinGlass=1.;diffuseColor.rgb=vec3(.085);bodyRough=.055+age*age*.05;bodyMetal=1.;}
        else if (more.a>.3) { // a lamp: its colour rides in the glass channel (0 red, .4 amber, .9 white), and what burns is told by that and by where it is
          float kind=more.b/more.a,low=smoothstep(.4,.85,vLamp.x);skinLamp=1.;bodyRough=.12;
          skinGlow+=more.a*(kind>.65?(vAt.z>0.?vec3(1.,.95,.88)*(2.6*vLamp.x*low+.5*smoothstep(.06,.3,vLamp.x)):vec3(1.,.97,.92)*2.2*vReverse)
            :vAt.y>1.9 || flank?vec3(1.,.3*step(.2,kind),.01)*.8*low
            :kind>.2?vec3(1.,.3,.01)*1.7*(vAt.x>0.?vLamp.z:vLamp.w):vec3(1.,.008,.006)*(vTail.x+vTail.y));
        }
      }
    }
    #endif
    if (serviceOf(vPaint) && uSecond.r<0. && abs(vAt.x)>.6) { // a firm's own van or pickup: its stripe where the painted skins have theirs
      float up=clamp((-1.38-vAt.z)/.7,0.,1.),pale=step(vPaint.r,.45),band=-1.;
      if (uSecond.r== -2.) band=min(mix(mix(.065,.135,up),.067,pale)-abs(vAt.y-mix(mix(.995,1.415,up),.96,pale)),min(vAt.z+2.78,1.8-vAt.z));
      else if (uHood.w>.5) band=min(.0575-abs(vAt.y-1.0475),min(vAt.z+uHood.z-.22,1.56-vAt.z));
      if (uSecond.r> -2. || vPaint.r<.62) diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.025,.115,.185),vec3(.83,.85,.8),pale*step(uSecond.r,-2.)),edgeOf(band,px));
    }
    if (uSecond.r>.6) { // a patrol car: its doors and its roof in the other colour, along the seams of the body it is made from
      float doors=min(min(1.085-vAt.z,vAt.z+.97+.26*smoothstep(.58,1.08,vAt.y)),uCrease.x+.17+uCrease.y*vAt.z-vAt.y),roof=vAt.y-1.63;
      diffuseColor.rgb=mix(diffuseColor.rgb,uSecond,max(edgeOf(doors,px)*step(.6,abs(vAt.x)),edgeOf(roof,px)));
    }
    if (vPaint.r>.81 && vPaint.g>.3 && vPaint.b<.04 && uSecond.b<.3 && abs(vAt.x)>.6) { // a taxi's checks along the doors
      float band=edgeOf(min(.0625-abs(vAt.y-floor(uCrease.x*8.-1.)/8.),min(uSeat.z+.75-vAt.z,vAt.z-uSeat.z+1.3)),px),tile=mod(floor(vAt.z*16.)+floor(vAt.y*16.),2.);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.014),band*mix(tile,.5,smoothstep(.008,.03,px)));
    }
  } else if (vSkin.x> -1.24) {
    skinGlass=1.;
    diffuseColor.rgb=vec3(.085);bodyRough=.055+age*age*.05;bodyMetal=1.;
  } else if (vSkin.x> -1.32) { // a grille: a mesh, or thin slats
    float k;
    if (vSkin.y<.5) {vec2 m=vAt.xy/vec2(.046,.034);m=abs(fract(vec2(m.x+m.y,m.x-m.y))-.5)*2.;k=mix(smoothstep(.60-px*25.,.60+px*25.,max(m.x,m.y)),.36,clamp(px/.02,0.,1.));}
    else k=mix(smoothstep(.45-px*40.,.45+px*40.,abs(fract(vAt.y/.038)-.5)*2.),.5,clamp(px/.014,0.,1.));
    diffuseColor.rgb=mix(vec3(.003),vec3(.030,.031,.033),k);bodyRough=mix(.85,.3,k);
    skinRise+=.005*k*clamp(1.5-px/.0016,0.,1.);
  } else if (vSkin.x> -1.4) { // head lamps: a dark case with stepped fins, lenses in it, a strip that burns by day
    skinLamp=1.;bodyRough=.09;bodyMetal=0.;
    float crisp=1.-smoothstep(.002,.008,px),fin=mix(.4,smoothstep(.25,.75,abs(fract(vAt.y*62.+vAt.z*20.)-.5)*2.),crisp);
    if (vSkin.y>1.5) {
      // Before about 2010: a clear cover with a silvered bowl behind it (uBowl: its middle, how wide it is, half the housing's height), found along the
      // line of sight, so that it turns as one walks by; and an amber corner of cut plastic. Both throw the light about in flutes.
      vec3 lean=normalize(inverseTransformDirection(normalize(vNormal),viewMatrix)*vFacing),into=normalize(vAt-vEye);float fine=1.-smoothstep(.0012,.005,px);
      if (vSkin.y>2.5) {
        vec2 cut=vec2(sin(vAt.x*330.+vAt.z*330.),sin(vAt.y*330.));
        sideLean=normalize(lean+vec3(cut.x*.28,cut.y*.24,0.)*fine);sideOn=1.;
        diffuseColor.rgb=vec3(.46,.135,.010)*(.72+.28*mix(0.,cut.x*cut.y,fine)+.3*max(0.,lean.y));bodyMetal=.3;bodyRough=.13;
      } else {
        const float DEEP=.075;vec2 mid=vec2(uBowl.x*sign(vAt.x),uBowl.y),q=vAt.xy;float r2=0.;
        for (int k=0;k<3;k++) {r2=min(1.,dot(q-mid,q-mid)/(uBowl.z*uBowl.z));q=vAt.xy+into.xy*min(DEEP*(1.-r2)/max(-into.z,.2),.16);}
        vec2 g=(q-mid)/uBowl.z;float r=length(g),wall=smoothstep(uBowl.w*.92,uBowl.w*1.02,abs(q.y-mid.y)),lip=smoothstep(.93,1.,r);
        sideLean=normalize(vec3(-2.*DEEP/uBowl.z*g*(1.-lip),1.)+vec3(sin(vAt.x*420.)*.2*fine,wall*(q.y>mid.y?-1.2:1.2),0.));sideOn=1.;
        float bulb=smoothstep(.2+px*4.,.2-px*4.,r),ring=smoothstep(.3,.24,r)*(1.-bulb);
        diffuseColor.rgb=mix(mix(vec3(.62,.63,.65),vec3(.16,.165,.17),max(wall,lip*.8)),mix(vec3(.05),vec3(.7,.72,.74),bulb),max(bulb,ring));
        bodyMetal=mix(.85,.1,max(bulb,ring));bodyRough=mix(.13,.3,wall);
        float low=vLamp.x*smoothstep(.4,.85,vLamp.x);
        skinGlow+=vec3(1.,.93,.82)*low*(1.-.75*wall)*(.7+1.1*(1.-r2)+7.*exp(-r*r*16.));
      }
    }
    else if (vSkin.y<.25) {
      // The far bodies have no strip and no lenses cut into the case: there all of it shines and burns, as bright as those are together.
      float whole=smoothstep(106.,130.,vDist);
      diffuseColor.rgb=mix(mix(vec3(.012),vec3(.075,.077,.082),fin),vec3(.24,.25,.265),whole);bodyMetal=.4*whole;bodyRough=mix(.09,.24,whole);
      skinGlow+=whole*(vec3(.95,.98,1.)*.7*smoothstep(.06,.3,vLamp.x)*mix(1.,.3,smoothstep(.5,.9,vLamp.x))+vec3(1.,.93,.82)*.8*vLamp.x*smoothstep(.4,.85,vLamp.x));
    }
    else if (vSkin.y<.75) { // a lens: .3 at its rim, .7 in its middle; a ball of dark glass in a bright cup
      float r=clamp((.7-vSkin.y)/.4,0.,1.),w=max(fwidth(r),.02),cup=smoothstep(.66-w,.66+w,r);
      diffuseColor.rgb=mix(vec3(.05,.058,.07)+vec3(.12,.14,.17)*smoothstep(.1,.6,r),vec3(.42,.44,.46)*(1.-.45*smoothstep(.9,1.,r)),cup);bodyMetal=mix(.45,.8,cup);bodyRough=mix(.05,.16,cup);
      skinGlow+=vec3(1.,.93,.82)*(1.+7.*exp(-r*r*3.))*vLamp.x*smoothstep(.4,.85,vLamp.x);
    } else {
      diffuseColor.rgb=vec3(.52,.53,.54);
      skinGlow+=vec3(.95,.98,1.)*7.*smoothstep(.06,.3,vLamp.x)*mix(1.,.3,smoothstep(.5,.9,vLamp.x));
    }
  } else { // tail lamps: a bright guide round the edge, a darker fluted field in it
    skinLamp=1.;bodyRough=.1;bodyMetal=.04;
    // Unlit it is dark red glass over a cut reflector. The guide and a shimmer of the field burn with the low beams, the brake in its own half alone.
    float crisp=1.-smoothstep(.002,.009,px),along=vSkin.y/.45,w=max(fwidth(along),.02),guide=step(.5,vSkin.y);
    vec2 cut=abs(fract(vec2(abs(vAt.x)-vAt.z,vAt.y)*42.)-.5)*2.;
    float facet=mix(.5,.22+.78*(1.-max(cut.x,cut.y))+.25*step(cut.x,cut.y)*(1.-cut.y),crisp),wall=(1.-smoothstep(.0,.03+w,abs(along-.5)))*(1.-guide),brake=smoothstep(.5-w,.5+w,along)*(1.-guide);
    diffuseColor.rgb=mix(vec3(.085,.0025,.0035)*(.3+1.1*facet)*(1.+.25*brake)*(1.-.7*wall),vec3(.17,.007,.009),guide);
    skinGlow+=vec3(1.,.008,.006)*(vTail.x*mix(mix(.42,.10+.12*facet,crisp),1.25,guide)+vTail.y*(brake*(.45+.8*facet)+.05+.1*guide))*(1.-.8*wall);
  }
} else if (vSkin.x>=0.) {
  // Stable per instance across all four tiers. Older paint scatters the
  // highlight and loses saturation, with a matching haze on the glass.
  bodyRough=mix(.19,.35,age*age); // lacquer keeps its gloss for ten years and more: cars that matt look like clay
  bodyMetal=flakeOf(vPaint)*mix(1.,.7,age);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.32,.314,.29),age*age*.09);
  vec4 s0=(texture2D(uSkin0,vSkin)*255.-128.)/127.*uReach,s1=(texture2D(uSkin1,vSkin)*255.-128.)/127.*uReach;
  float px=clamp(length(fwidth(vAt))*.55,.0011,uReach*.45);
  bool ahead=vAt.z>0.;
  float marking=edgeOf(s1.a,px);
  if (uSecond.b>.3 && vPaint.r>.7 && vPaint.b<.03) { // a bus in school yellow: three black rails along the side, not the town's band
    float rail=max(edgeOf(.03-abs(vAt.y-1.27),px),max(edgeOf(.03-abs(vAt.y-.95),px),edgeOf(.024-abs(vAt.y-.62),px)));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012),rail*step(.6,abs(vAt.x)));
  } else if (uSecond.r>=0.) diffuseColor.rgb=mix(diffuseColor.rgb,uSecond,marking);
  else if (uSecond.r== -2.) {
    // Service blue keeps the swept stripe. Teal vans get a straight belt,
    // silver ones blank cargo doors. Private vans can also have a solid rear.
    bool service=serviceOf(vPaint);
    if (vSkin.y<.34 && service) {
      if (vPaint.r<.45) {
        float band=min(.067-abs(vAt.y-.96),min(vAt.z+2.78,1.79-vAt.z));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.83,.85,.8),edgeOf(band,px));
      } else if (vPaint.r<.62) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.025,.115,.185),marking);
    } else if (vSkin.y>.54 && vSkin.x>.5 && vAt.y>1.2 && (service?vPaint.r>.62:fract(age*7.)<.46)) {
      s0.ba=vec2(-uReach);
    }
  }
  else if (marking>0.) {
    if (vPaint.r>.81 && vPaint.g>.3 && vPaint.b<.04) {
      float tile=mod(floor(vAt.z*16.)+floor(vAt.y*16.),2.);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.014),marking*mix(tile,.5,smoothstep(.008,.03,px)));
    } else if (serviceOf(vPaint) && uHood.w>.5) {
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.025,.115,.185),marking);
    }
  }
  // Shut lines: a dark groove with the panel's edge rolling into it.
  float da=abs(s0.r),db=abs(s0.g),g=min(da,db),hw=.0032,groove=(1.-smoothstep(hw,hw+px,g))*min(1.,hw*2.4/px);
  diffuseColor.rgb*=1.-.3*(1.-smoothstep(.0,.013,g))*min(1.,.02/px);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.006),groove*.94);
  bodyRough=mix(bodyRough,.8,groove);bodyMetal*=1.-groove;
  // The shape pressed into the sheet, near the camera only: what the light runs along. The mesh stays as it is.
  float rel=0.;
  #ifdef INTERIOR
  rel=1.-smoothstep(15.,27.,vDist);
  if (rel>0.) {
    bool flankView=vSkin.y<.34,topView=!flankView && vSkin.y<.54;
    float fine=clamp(1.4-px/.0032,0.,1.),soft=px*2.;
    skinRise-=.0042*(1.-smoothstep(.0,.0105+soft,g))*fine; // both panels roll into the gap
    skinRise-=.0035*smoothstep(-.006-soft,.005+soft,s0.b)*fine;  // glass sits in its rubber
    skinRise-=.0032*(1.-smoothstep(.0,.005+soft,abs(s1.r)))*fine; // the gap about a lamp
    if (flankView) {
      vec2 q=(vSkin-uFlank)/uPerM.zw; // where the skin was drawn: the sheet about the wheel is drawn out a little from there
      vec2 a=vec2(q.x-(q.x>0.?uArch.x:uArch.y),q.y-uArch.z);
      float d=length(a)-uArch.w,up=smoothstep(-.12,.05,a.y);
      if (vAt.z>0. || uArch.y>-50.) skinRise+=(.0065*(1.-smoothstep(.012-soft,.03+soft,d))+.015*(1.-smoothstep(.02,.16,d)))*up; // a rolled lip on a swelling
      // The shoulder: a sharp line one looks along, drawn in below the windows; lower down the door is scooped above the sill.
      float along=smoothstep(uCrease.w-.03,uCrease.w+.3,uHood.y-vAt.z)*smoothstep(-.03,.3,vAt.z+uHood.z),y=vAt.y-uCrease.x-uCrease.y*vAt.z;
      float away=smoothstep(.0,.13,d);
      float round_=sqrt(y*y+soft*soft+.000009);
      skinRise+=uCrease.z*1.25*exp((y-round_)*4.5-(y+round_)*15.)*along*mix(.35,1.,away);
      float low=vAt.y-uGrip.w-.05*vAt.z*sign(uCrease.y+.001);
      skinRise-=.013*exp(-low*low*130.)*(low<0.?1.:exp(-low*5.))*away*along;
      // A cup behind each handle.
      for (int k=0;k<2;k++) {
        float z=k==0?uGrip.x:uGrip.y;if (z<-50.) continue;
        vec2 h=vec2(vAt.z-z,vAt.y-uGrip.z-uCrease.y*(z-uGrip.x))*vec2(9.5,24.);
        float e=length(h);
        skinRise-=.013*(1.-smoothstep(.45,1.,e))*fine;
        diffuseColor.rgb*=1.-.42*(1.-smoothstep(.5,1.02,e));
      }
    } else if (topView && vAt.z>uHood.x+.05) {
      // The hood: raised between two lines that draw together towards the grille, and rolling off at its sides.
      float t=clamp((vAt.z-uHood.x)/(uHood.y-uHood.x),0.,1.),x=abs(vAt.x)-mix(uRidge.x,uRidge.y,t);
      skinRise+=uRidge.z*(1.-smoothstep(-.03,.085,x))*smoothstep(1.02,.8,t);
    }
    skinRise*=mix(1.,.0,edgeOf(s0.b-.03,px));

  }
  #endif
  if (vSkin.y>.54 && vAt.y<uCrease.x) {
    skinRise-=.012*smoothstep(-.003-px,.016+px,s0.a)*rel; // the mouth and the plate's hollow are set in
  }
  if (vAt.z>0. && vAt.y<uCrease.x && uGrille.w>.5 && uLow.w>.5) { // by place on the car, not by sheet, so it runs on across the corner
    // Today's nose is folded: a bar stands out under the mouth, a fin runs from the lamp down to the corner, and the sheet falls away behind it.
    float bar=(vAt.y-uGrille.x+.085)/.075,x=abs(vAt.x)/uGrille.z,fin=x-mix(.86,.66,clamp((vAt.y-uGrille.x+.3)/.42,0.,1.)),low=smoothstep(uCrease.x-.12,uCrease.x-.3,vAt.y);
    skinRise+=(.016*exp(-bar*bar)*(1.-smoothstep(.55,.72,x))*smoothstep(uHood.y-.45,uHood.y-.25,vAt.z)+.020*(fin<0.?exp(fin*9.):exp(-fin*24.))*low)*rel;
  }
  float trim=edgeOf(s0.a,px),glass=edgeOf(s0.b,px),lamp=edgeOf(s1.r,px),amber=edgeOf(s1.g,px),bright=vSkin.y<.34?edgeOf(min(s1.b,.0065-abs(s0.a-.0035)),px)*min(1.,.0095/px):edgeOf(s1.b,px);
  if (uSecond.r== -3. && !ahead && vSkin.y>.34) {
    // A high-sill hatch with a black tailgate garnish or a narrower chrome
    // strip, following the tail lamps without covering either light mask.
    float finish=fract(age*11.);
    if (finish<.4) {
      glass*=edgeOf(vAt.z-uSecond.b-.075,px);
      trim=max(trim,edgeOf(min(.075-abs(vAt.y-uSecond.g+.067),uGrille.z*.78-abs(vAt.x)),px));
    } else if (finish>.72 && lamp==0.) {
      bright=max(bright,edgeOf(min(.018-abs(vAt.y-uSecond.g+.042),uGrille.z*.48-abs(vAt.x)),px));
    }
  }
  vec3 tc=vec3(.013+.018*age);float tr=.48+.27*age,tm=0.;
  if (vSkin.y>.54 && vSkin.x<.49 && uGrille.w>.5) { // the grille's own bars
    float in_=step(uGrille.x,vAt.y)*step(vAt.y,uGrille.y),f=px/.052,k;
    // A shallow grille has finer bars.
    float pitch=uGrille.y-uGrille.x<.15?.03:.052,bars=abs(fract((vAt.y-uGrille.x)/pitch)-.5)*2.;f=px/pitch;
    if (uGrille.w<2.5 && uGrille.w>1.5) {vec2 m=vec2(vAt.x,vAt.y)/.034;m=abs(fract(vec2(m.x+m.y,m.x-m.y))-.5)*2.;k=smoothstep(.62-px*25.,.62+px*25.,max(m.x,m.y));k=mix(k,.35,clamp(px/.02,0.,1.));}
    else k=mix(smoothstep(.52-f*2.,.52+f*2.,bars),.42,clamp(f*1.6-.4,0.,1.));
    vec3 bar=uGrille.w>2.5?vec3(.42):vec3(.045);
    // Lower down, thin slats across the intake under it.
    float low=step(uLow.x,vAt.y)*step(vAt.y,uLow.y)*step(abs(vAt.x),uLow.z)*(1.-in_),slat=abs(fract((vAt.y-uLow.x)/.034)-.5)*2.;
    k=mix(k,mix(smoothstep(.6-px*40.,.6+px*40.,slat),.3,clamp(px/.012,0.,1.)),low);in_=max(in_,low);
    tc=mix(vec3(.004),mix(bar,vec3(.03),low),k*in_);tr=mix(.8,uGrille.w>2.5?.25:.35,k*in_);tm=uGrille.w>2.5?k*in_*.8*(1.-low):0.;
    skinRise+=.0035*k*in_*trim*rel*clamp(1.5-px/.0016,0.,1.);
  }
  diffuseColor.rgb=mix(diffuseColor.rgb,tc,trim);bodyRough=mix(bodyRough,tr,trim);bodyMetal=mix(bodyMetal,tm,trim);
  float chrome=bright*(1.-lamp);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.6,.62,.64),chrome);bodyRough=mix(bodyRough,.2,chrome);bodyMetal=mix(bodyMetal,.92,chrome);
  // Lamps.
  float lampB=s1.b,lampR=s1.r,dayG=s0.g,lit=bright,wall=1.;vec2 facing=vec2(0.);
  #ifdef INTERIOR
  if (rel>0. && lamp>0.) { // bulbs and bowls stand in the depth of the housing, behind the clear cover
    vec2 in_=inwards(1.);
    vec4 far=(textureLod(uSkin1,vSkin+in_*(ahead?.05:.016),0.)*255.-128.)/127.*uReach;
    float up=(textureLod(uSkin1,vSkin+in_*.05+vec2(0.,.0026),0.).b*255.-128.)/127.*uReach-far.b,out_=(textureLod(uSkin1,vSkin+in_*.05+vec2(.0026,0.),0.).b*255.-128.)/127.*uReach-far.b;
    dayG=mix(dayG,(textureLod(uSkin0,vSkin+in_*.012,0.).g*255.-128.)/127.*uReach,rel);
    lampR=mix(lampR,far.r,rel);wall=mix(1.,smoothstep(-.012,.02,far.r),rel);
    if (ahead && vSkin.y>.54) {lampB=mix(lampB,far.b,rel);lit=edgeOf(lampB,px);facing=normalize(vec2(out_,up)+1e-5)*rel;}
  }
  #endif
  float bulb=lit*lamp,ring=smoothstep(.0,.022,lampB),turnOn=vAt.x>0.?vLamp.z:vLamp.w;
  // Today: small lenses in a dark case and a strip that burns by day. Before about 2010: clear glass over silvered bowls.
  float older=step(uLow.w,-.5),strip=ahead && uLow.w>.5?edgeOf(dayG,px)*lamp:0.,bowl=older*(.7+.16*sin(vAt.x*430.)*(1.-smoothstep(.001,.004,px))+.5*(vAt.y-uGrille.y+.04));
  vec3 lens=ahead?mix(mix(vec3(.028,.029,.032),vec3(.16,.167,.177)*bowl,older),vec3(.5,.52,.55),bulb*(.35+.65*ring)):vec3(.15,.005,.006);
  #ifdef INTERIOR
  if (ahead && lamp>0. && rel>0.) {
    // Modern: a black case with stepped fins, a chromed ring about each round lens. Older: silvered bowls, fluted, brightest where they turn to the sky.
    float fin=smoothstep(.25,.75,abs(fract(vAt.y*62.+vAt.z*20.)-.5)*2.),rimB=1.-smoothstep(.0025,.0055,abs(lampB-.002));
    vec3 case_=mix(mix(vec3(.014),vec3(.055,.056,.06),fin)*wall+vec3(.035)*(1.-wall),vec3(.2,.21,.22)*(.55+.6*fin)*mix(.5,1.,wall),older);
    vec3 ball=mix(vec3(.05,.058,.07)+vec3(.42,.46,.5)*smoothstep(.1,.9,-facing.y)*(1.-ring*.7)+.2*pow(ring,4.),vec3(.34,.35,.36)+vec3(.42)*smoothstep(-.6,.9,facing.y)*(1.-.6*ring),older);
    lens=mix(lens,mix(mix(case_,ball,bulb),vec3(.62,.64,.66),rimB*(.4+.5*step(older,.5))),rel);
  }
  #endif
  lens=mix(lens,vec3(.46,.47,.48),strip*.8);
  float rearLight=1.;
  if (!ahead && lamp>0.) {
    // The existing signed distance follows both the back and wraparound
    // faces. Keep a dark gasket outside a narrow light guide. Subpixel
    // lenses converge to the original signal strength at distance.
    float nearLens=1.-smoothstep(.009,.028,px);
    float rim=smoothstep(.003-px,.013+px,lampR);
    float guide=1.-smoothstep(.004,.013+px,abs(lampR-.021));
    if (uSecond.r== -3.) {
      // Pair the hatch garnish with a horizontal guide or tightly inset
      // perimeter. Only redistribute light inside the common signal mask.
      float finish=fract(age*11.);
      if (finish<.4) guide=1.-smoothstep(.008,.022+px,abs(vAt.y-uSecond.g+.045));
      else if (finish>.72) guide=1.-smoothstep(.004,.013+px,abs(lampR-.014));
    }
    float flute=(1.-smoothstep(.002,.009,px))*(abs(fract(vAt.y*46.)-.5)-.25);
    lens*=mix(.87,(.42+.48*rim+.16*guide+flute),nearLens);
    rearLight=mix(1.,(.14+.49*rim+.61*guide)*(1.+flute),nearLens);
  }
  lens=mix(lens,ahead?lens:vec3(.6,.6,.62),bulb*(ahead?0.:1.));
  diffuseColor.rgb=mix(diffuseColor.rgb,lens,lamp);
  bodyRough=mix(bodyRough,.1,lamp);bodyMetal=mix(bodyMetal,ahead?max(.25*bulb,.4*older):.04,lamp);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.17,.02),amber*lamp);
  float beam=uLow.w>.5?vLamp.x*smoothstep(.4,.85,vLamp.x):vLamp.x;
  skinGlow+=vec3(.95,.98,1.)*strip*7.*smoothstep(.06,.3,vLamp.x)*mix(1.,.3,smoothstep(.5,.9,vLamp.x));
  skinGlow+=ahead?vec3(1.,.93,.82)*5.*beam*bulb*(.25+.75*ring)+vec3(1.,.93,.82)*.12*beam*lamp*step(.34,vSkin.y):vec3(1.,.008,.006)*(vTail.x+vTail.y)*lamp*(1.-bulb)*(1.-amber)*rearLight;
  skinGlow+=ahead?vec3(0.):vec3(1.,.97,.92)*2.2*vReverse*bulb;
  skinGlow=mix(skinGlow,vec3(1.,.3,.01)*(1.7*turnOn+(vSkin.y<.34?.4*vLamp.x*smoothstep(.4,.85,vLamp.x):0.)),amber*lamp);
  skinGlass=glass;skinLamp=lamp;
  if (glass>.001) {
    // Two faces of glass throw back a tenth of what stands before them; what is seen through them is added below (SKIN_EMISSIVE).
    vec3 pane=vec3(.085);
    diffuseColor.rgb=mix(diffuseColor.rgb,pane,glass);bodyRough=mix(bodyRough,.055+age*age*.05,glass);bodyMetal=mix(bodyMetal,1.,glass);
  }
}
`,Mi=`
#if defined(USE_ENVMAP) && defined(ENVMAP_TYPE_CUBE_UV)
{ // The clear lacquer over the paint: a sharp, thin mirror of the sky, strongest where one looks along the panel. Dirt, dents and snow dull it.
  float coat=vBody.a*(1.-skinGlass)*(1.-skinLamp)*(1.-smoothstep(.37,.58,roughnessFactor))*(1.-smoothstep(45.,80.,vDist));
  if (coat>.01 || vBody.a*(1.-skinGlass)*(1.-skinLamp)>.01 && vDist<150.) {
    vec3 v=normalize(vViewPosition);float f=1.-clamp(dot(normal,v),0.,1.);f=(.045+.85*f*f*f*f*f)*coat;
    vec3 to=inverseTransformDirection(reflect(-v,normal),viewMatrix);
    diffuseColor.rgb*=1.-f;
    // Low down a panel does not see the bright rim of the sky but what stands along the street.
    vec3 seen=textureCubeUV(envMap,envMapRotation*to,.09).rgb*envMapIntensity;
    #if NUM_RECT_AREA_LIGHTS > 9
    if (streetLit()) {streetLight(vec3(0.),-vViewPosition,normal);vec3 here=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;seen=streetSeen(seen,reflect(-v,normal),.05)+nightOf(to,streetAbout.rgb,(here.x+here.z)*.031);}
    else
    #endif
    {
      vec3 dome=textureCubeUV(envMap,envMapRotation*vec3(0.,1.,0.),1.).rgb*envMapIntensity,sunny=vec3(0.),sun=vec3(0.),here=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
      #if NUM_DIR_LIGHTS > 0
      sun=inverseTransformDirection(directionalLights[0].direction,viewMatrix);sunny=directionalLights[0].color*max(0.,sun.y)*.318;
      #endif
      float slide=(here.x+here.z)*.031;skyline=skylineOf(here,to);seen=mirrorOf(to,seen,dome,sunny,sun,slide,0.);
      paintDome=dome;paintSunny=sunny;paintSun=sun;paintSlide=slide;
    }
    totalEmissiveRadiance+=seen*f;
  }
}
#endif
#if defined(USE_ENVMAP) && defined(ENVMAP_TYPE_CUBE_UV)
if (skinGlass>.001) {
  // A pane gives two pictures at once: what it mirrors, and the cabin and the street beyond through it.
  float whole=skinGlass*(1.-smoothstep(.2,.5,wearBurn(vWear.w)));
  vec3 v=normalize(vViewPosition),away=reflect(-v,normal),to=inverseTransformDirection(away,viewMatrix),w=inverseTransformDirection(-v,viewMatrix),d=normalize(w*vFacing);
  vec3 here=cameraPosition+w*length(vViewPosition);float slide=(here.x+here.z)*.031;
  vec3 dome=textureCubeUV(envMap,envMapRotation*vec3(0.,1.,0.),1.).rgb*envMapIntensity,lit=dome;
  #if NUM_DIR_LIGHTS > 0
  lit+=directionalLights[0].color*max(0.,inverseTransformDirection(directionalLights[0].direction,viewMatrix).y)*.318;
  #endif
  vec3 clear=textureCubeUV(envMap,envMapRotation*to,.05).rgb*envMapIntensity;skyline=skylineOf(here,to);vec3 seen=aroundOf(to,clear,lit,slide);skyline.x=-1.;
  #if NUM_RECT_AREA_LIGHTS > 9
  bool night=streetLit();if (night) {streetLight(vec3(0.),-vViewPosition,normal);seen=nightOf(to,streetAbout.rgb,slide);}
  #endif
  vec3 share=EnvironmentBRDF(normal,v,vec3(.085),1.,.055);
  vec3 through=textureCubeUV(envMap,envMapRotation*normalize(w+vec3(0.,.2,0.)),.4).rgb*envMapIntensity;
  vec3 room=cabinOf(vAt+d*.01,d,vWho,through,lit,slide+1.7);
  #if NUM_RECT_AREA_LIGHTS > 9
  if (!night)
  #endif
  paneOwn=whole; // the standard light would lay the open sky over the pane: it is kept out (material.js), what stands there is in here
  totalEmissiveRadiance+=(seen*share+room*(1.-share))*whole;
}
#endif
`,Is=t=>-.52*Math.tanh(t*6);function Ai(t,o){const i=new pt,a=[.027,.045,.067],n=[.014,.019,.023],f=[.026,.029,.034],c=[.126,.045,.035],s=[.012,.014,.017],l=[[.085,-.22,-.29,.072,.072,a],[.06,-.084,-.135,.059,.052,a],[.052,-.068,-.119,.062,.053,a],[.045,-.055,-.108,.049,.045,n],[.038,-.035,-.083,.047,.041,n],[.035,-.032,-.08,.046,.04,c],[.032,-.027,-.075,.043,.038,f],[.024,.002,-.041,.04,.047,f],[.018,.027,-.012,.039,.05,f],[.017,.034,.012,.031,.046,s],[.011,.035,.024,.019,.039,s],[.01,.035,.026,0,0,s]],[m,p]=l,g=[],C=15;for(let x=0;x<C;x++){const w=x/(C-1),v=A=>m[A]+(p[A]-m[A])*w,M=(8e-4*Math.sin(x*2.05+.6)+6e-4*Math.sin(x*3.7))*(.3+.7*w)+1e-6;g.push([v(0),v(1),v(2),v(3),v(4),a.map(A=>A*(1+M*90)),M])}l.splice(0,2,...g);const h=18;i.grid(l.map(([x,w,v,M,A,,P=0],V)=>Array.from({length:h},(j,L)=>{const b=L*Math.PI*2/h,z=P?P*(.35+1.15*Math.cos(b-V*2.4-.5))+.0016*Math.sin(b*2-V*1.3):0;return[x+(M+z)*Math.cos(b),w+(A+z)*Math.sin(b),v+(P?.005*Math.sin(b+.6)+.004*Math.sin(b*2+V*.8):0)]})),x=>l[x][5],{closed:!0}),i.smooth();for(let x=0;x<4;x++){const w=.066-x*.021;wa(i,[-.009,w,.018],[.027-x*.0015,.011,.015],f,{n:7,rows:4})}wa(i,[-.013,.045,-.024],[.018,.032,.019],f,{n:8,rows:5}),wa(i,[-.024,.065,-.012],[.014,.022,.017],f,{n:8,rows:4});for(const x of[-1,1])t.append(i,[x*(o-.005),0,0],x<0)}function Ga(t){const o=Tt(t),[i,a]=t.screen,n=o.belt(t.panes.at(-1)[0]),f=t.bus?2.42:o.top(a)-.075,c=t.bus?1.28:o.top(i),s=c+(f-c)*(t.bus?.49:.56),l=t.width*(t.bus?.275:.212),m=Math.min(a-.135,Math.max(i-1,t.panes.at(-1)[0]+.085));return{x:l,y:s,z:m,belt:n,high:f,low:c,foot:i,head:a}}function go(t,o){const i=new ea;i.setAttribute("position",new it(t.p,3)),i.setAttribute("normal",new it(t.n,3)),i.setAttribute("color",new it(t.c.filter((n,f)=>f%4!==3),3)),i.setIndex(t.i);const a=new Cn(i,o);return a.receiveShadow=!0,a}function Es(t,o,i){const a=new ca,n=new pt,f=new pt,c=new Co({vertexColors:!0,roughness:.66,metalness:.08});c.onBeforeCompile=ae=>{ae.fragmentShader=ae.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
totalEmissiveRadiance += vColor.rgb * .7 * step(.5,max(vColor.r,vColor.b));`)};const{x:s,y:l,z:m}=i,p=t.width/2-.095,{foot:g,head:C,high:h,low:x}=Ga(o),w=m+.58,v=l-.25,M=Math.min(v-.005,x-t.cg-.02),A=g-t.cgz,P=[.075,.087,.098],V=[.021,.024,.029],j=[.52,.74,.79],L=[1,.135,.025],b=(ae,ce,Y,O,W,G)=>n.face([[ae+Y,ce-O,W],[ae-Y,ce-O,W],[ae-Y,ce+O,W],[ae+Y,ce+O,W]],G);n.box(-p,M-.36,w,p,M,Math.max(A+.08,w+.14),V),b(0,M-.075,p,.008,w-.002,P),b(0,M-.063,p,.0016,w-.003,[.25,.18,.125]);for(let ae=0;ae<18;ae++){const ce=-p+(ae+.5)*p/9;n.box(ce-.026,M,w+.1,ce+.026,M+.003,w+.132,pe.under)}for(let ae=0;ae<4;ae++)b(0,M-.11-ae*.016,.15,.004,w-.005,pe.black);const z=C-t.cgz,T=h-t.cg+.04;n.box(-p,T,z-.12,p,T+.08,z+.035,pe.black);for(const ae of[-1,1]){const ce=ae*p,Y=ae*p*o.tumble,O=[[ce,M,A],[ce-ae*.075,M,A],[Y-ae*.06,T,z],[Y,T,z]];n.face(ae===1?O:O.reverse(),V)}const N=w-.03,B=v-.015;n.box(s-.226,Math.min(M-.1,B-.08),N,s+.226,B+.084,w+.21,pe.black),n.box(s-.235,B+.075,N-.032,s+.235,B+.092,w+.21,P);const le=[];for(const ae of[-1,1]){const ce=s+ae*.102,Y=(O,W,G=N-.003)=>[ce+O*Math.sin(W),B+O*Math.cos(W),G];b(ce,B,.096,.074,N-.001,pe.under);for(let O=0;O<=16;O++){const W=-2.2+O*.275,G=W+(O%4?.068:.098);n.face([Y(.07,W),Y(.07,G),Y(O%4?.059:.048,G),Y(O%4?.059:.048,W)],O>13?L:j)}le.push({index:n.count,cx:ce}),n.face([Y(.007,-Math.PI/2,N-.006),Y(.054,0,N-.006),Y(.007,Math.PI/2,N-.006)],L)}const Z=o.bus||o.tractor?.194:.168,re=Array.from({length:9},(ae,ce)=>Array.from({length:32},(Y,O)=>{const W=O*Math.PI/16,G=ce*Math.PI/4,me=Z+.016*Math.cos(G);return[me*Math.cos(W),me*Math.sin(W),.016*Math.sin(G)]}));f.grid(re,V,{closed:!0}),f.smooth(),f.box(-.066,-.05,-.024,.066,.05,.02,V),f.box(-Z,-.019,-.01,Z,.011,.01,P),f.box(-.019,-Z,-.01,.019,-.045,.01,P),f.box(-.026,-.005,-.026,.026,.005,-.024,pe.alloy);const U=f.i.length;Ai(f,Z);const ee=f.i.length,q=go(n,c),he=go(f,c),te=new ca;te.position.set(s,l-.32,m+.43),te.rotation.x=.32,te.add(he),a.add(q,te);const ue=q.geometry.attributes.position;return{group:a,wheel:he,setHands(ae){he.geometry.setDrawRange(0,ae?ee:U)},read(ae,ce){for(let Y=0;Y<2;Y++){const{index:O,cx:W}=le[Y],G=-2.2+4.4*St(Y?ce/t.engine.redline:ae/65,0,1),me=Math.sin(G),ne=Math.cos(G);ue.setXYZ(O,W-.007*ne,B+.007*me,N-.006),ue.setXYZ(O+1,W+.054*me,B+.054*ne,N-.006),ue.setXYZ(O+2,W+.007*ne,B-.007*me,N-.006)}ue.clearUpdateRanges(),ue.addUpdateRange(le[0].index*3,(n.count-le[0].index)*3),ue.needsUpdate=!0},dispose(){q.geometry.dispose(),he.geometry.dispose(),c.dispose()}}}const zi="ALARAZCACOCTDCDEFLGAIAIDILINKSKYLAMAMDMEMIMNMOMSMTNCNDNENHNJNMNVNYOHOKORPARISCSDTNTXUTVAVTWAWIWVWY",Ri="V893t29L5Y60a34V164t31L5Y60a34V164t31L5Y60a34V156t39L5Y60a34V156t39L5Y60a34V41U115t39L5Y60a35V39U117t38L6Y59a35V157t37L6Y59a36V42U95T19t37L7Y58a36V41U95T21t36L9Y56a36V30u9U96T22t36L10Y55a36V27u9U98T23t36L12Y53a36V23u10U101T23t36L13Y52a36V23u10U100T24t36L13Y52a37V22u11U98T26j5t30L13Y52a37V22u16U93T26j6t16j14L12Y52n37V20u22U89T26j6t6jt3j21L10Y53n36V20u25U86T27j37L11YL2Y49n36V20u25U4uU80T28j37L14Y49n38V18u25U3u9U69c3T29j36L16Y48n38V18u26Uu6U73c3T28j37L17Y12w35n38V18u33U54g10s9c3T28j36L20Y10w35n38V18u32U54g11s9c3T28j35L21Y3L6Yw35n38V21u29U53g12s9c3T28j35L31w35n38V22u28U51g14s7c5T28j36L30w35n38V24u25U51g15s7c5T28j36L30w35n38V25u24U51g15s6c6T28j36L30w35n38V26u23U52g14s6c6T27j37L30w35n37K12V8K7u23U50g17s4c7T27j37L30w35n37K27u24U36g30s4c7T26j38L30w35n38K26u24U36g30s4c8T25j38L30w35b28n9K27u25U36g29s3c34j38L30w35b36nK28u24U35g30R9cR27j38L30w35b38K29M6u15U35g30R39j37L30w35b38K30M20U32kg32R39j37L30w35b39K30M18U31k3g32R40D21f30q15w35b39K30M17U28h3k27g9F8l2R30D21f30q15w35b40K28M16N12Uh20k28g7F9l3R29D21f30q15w35b40K27M15N14h21k28g7F9l3R29D21f30q15w35b40K25M17N14h21k29dg5F9l5R27D21f30q15w35b41K24M17N14h21k28d4g3F5g5l31D21f30q25E35b31K24M17N14h21k28d5g42D22f30q25E35b31K23M18N14h21k27d6g42D22f30q25E35b32W20KM19N14h21k28d5g42D22f30q25E35b32W21M19N14h21k29d46D22f30q25E35b33W19M20N14h20vk29d48D20f30q25E35O34W19M19N14h20vk27d50D20f30q25E35O35W19M18N14h20v7S18H2d52D19f30q25E35O35W20M17N14h19v8S2v6S10Hd53D19f30q25E35O36W20M16N14h16v16r2vrS9H2d52D19f30q25E35O37W19M16N14Ph14v17r5S8H4d50D20f29q25E35O37W22M13N14P3h10v17r9S6H4d51D20f28q25E35O37W22M13N11P8h8v16r10S6H56D21f26q25E35O37W22M13N11P14hv16r10S8H56D21f25q25E35O37W21M13N10P16v14r14S64D21f24q25E35O37W22M11N8PNP17v13r17S63D22f22q25E35O37W24M9N2PN2PNP21v11r20S2r60D22f21q25E35O37W25M7P30v10r82D24f19q25E35O37W26M6P31v8r84D24f18q25E35O37W26M5P30r3v4r87D25f17q25E35O37W26MP33r96D26f15C25e30i42W27P31r99D26f14C25e30i42W27P29r101D27f13C25e30p5i37W26o5Po33Z92D29f11C25e30p15i27B23W2o39Z94D29f7CfC26e30p15i27B22W3o36Z98D29f6C28e30p15i27B24o35Z101D29f5C28e30p15i28B23o33Z104D30f3C28e30p15i28B22o31Z108D30f2C28e30p15i28B22o30Z110D30fC28e30p15i28B21o29Z8m9Z95D31C28e30p15i28B20X11A13J12m12Z95D31C27e30p15i28B19X12A13J11m19Z89D31C27e30p16i27B19X12A13J13m18Z93D27C26e30p19i24B18X13A14J13m19Z86D31C27e30p22ipi19B18X13A14J14m19Z86D29C28e30p27i3pi5pi2pi3B17X14A14J15m19Z95D19C28e30p42iB17X14A14J16m112D20C28e30p45B14X15A14J17m106D24C29e30p45B14X14A16J17m116D14C28e30p45B14X14A16J18m109D21C27e30p45Q14X14A16J19m114D13C29e30p45Q15X13A16J19m115D12C29e30p45Q15X13A17J19m128C27e30p45Q15X13A17J19m131C24e30p45Q15X13A17J20m133C21e12p63Q14X14A16J157C18e12p64Q12X15A16J161C14e13p63Q11X16A17J163C11e15p62Q10X16A17J190p61Q10X16A17J191p60Q19X7A4I13J193p58Q19X7A5I14J13I179p56Q20X7A5I26JI180p55Q21X6A5I207p55Q40I199p55Q41I199p54Q42I199p59Q46I190p64Q41I191p64Q39I206p90I205p89I206p88I206p88I207p86I209p85I210p85I210p84I210p85I209p85I210p85I210p84I210p85I210p85I212p83I215p79I2136",Ci="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz",Na=294,Uo=126;let Xt=null;function Pi(){if(Xt)return Xt;Xt=new Uint8Array(Na*Uo);let t=0;for(const[,o,i]of Ri.matchAll(/([A-Za-z])(\d*)/g)){const a=i?+i:1;Xt.fill(Ci.indexOf(o),t,t+a),t+=a}return Xt}function Wo(t,o){if(t>51&&o<-129)return"AK";if(t<23&&o<-154)return"HI";const i=Math.floor((o+125)*5),a=Math.floor((49.6-t)*5);if(!(i>=0&&a>=0&&i<Na&&a<Uo))return"";const n=Pi()[a*Na+i];return zi.slice(n*2,n*2+2)}const Li=new Set("AK AL AR AZ DE FL GA IN KS KY LA MI MS NC NM OH OK PA SC TN UT WV".split(" ")),Et=[.72,.74,.75],Oi=[[Et,[.012,.03,.16],[.03,.09,.36],0],[Et,[.012,.03,.16],[.045,.17,.42],1],[Et,[.012,.05,.03],[.02,.12,.06],2],[Et,[.02,.02,.022],[.32,.03,.03],1],[[.5,.62,.72],[.01,.03,.12],[.62,.68,.7],2],[[.74,.5,.09],[.01,.018,.05],[.012,.03,.12],1],[[.7,.66,.46],[.02,.02,.022],[.6,.28,.06],2],[Et,[.02,.02,.022],[.04,.2,.12],3]],Ii={AZ:6,NM:5,NY:0,NJ:6,MN:4,CO:2,VT:2,NH:2,WA:4,OR:4,UT:6,NV:4,CA:0,TX:7,FL:2,GA:0,OH:1,IN:1,MI:1,IL:4,WI:3,IA:4,MO:1,PA:1,VA:0,MD:3,NC:3,SC:4,TN:4,KY:4,AL:6,MS:6,LA:0,AR:1,OK:4,KS:4,NE:0,SD:4,ND:4,MT:4,ID:3,WY:6,DE:5,CT:4,RI:4,MA:3,ME:4,WV:1,DC:1,AK:5,HI:4},Ei=t=>Oi[Ii[t]??0],Di=t=>!Li.has(t),Ct={uLetters:{value:null},uPlateGround:{value:new Qe(...Et,1)},uPlateInk:{value:new Qe(.012,.03,.16,0)},uPlateBand:{value:new ft(.03,.09,.36)}};let vo="";function Ni(t,o){const i=Wo(t,o);if(i===vo)return;vo=i;const[a,n,f,c]=Ei(i);Ct.uPlateGround.value.set(...a,Di(i)?1:0),Ct.uPlateInk.value.set(...n,c),Ct.uPlateBand.value.set(...f)}function Bi(){if(Ct.uLetters.value)return Ct.uLetters.value;let t;if(typeof document>"u")t=new $t(new Uint8Array([90,90,90,255]),1,1);else{const o=document.createElement("canvas"),i=o.getContext("2d"),a=32,n=64;o.width=a*8,o.height=n*4,i.fillStyle="#000",i.fillRect(0,0,o.width,o.height),i.fillStyle="#fff",i.textAlign="center",i.textBaseline="middle",i.font='700 58px "Arial Narrow","Roboto Condensed","Liberation Sans Narrow",Arial,sans-serif',[..."0123456789ABCDEFGHJKLMNPRSTVWXYZ"].forEach((f,c)=>{i.save(),i.translate((c%8+.5)*a,(Math.floor(c/8)+.53)*n),i.scale(Math.min(1,(a-6)/i.measureText(f).width),1),i.fillText(f,0,0),i.restore()}),t=new Pn(o),t.anisotropy=4}return t.needsUpdate=!0,Ct.uLetters.value=t}const Ti=`
uniform sampler2D uLetters;uniform vec4 uPlateGround,uPlateInk;uniform vec3 uPlateBand;
varying float vPlateSeed;
vec3 plateFace(vec2 p,float seed,float px) {
  // One car in nine is from somewhere else.
  float far=step(.89,fract(seed*7.31));
  vec3 ground=mix(uPlateGround.rgb,mix(vec3(.72,.74,.75),vec3(.55,.64,.7),step(.5,fract(seed*3.7))),far),ink=mix(uPlateInk.rgb,vec3(.02,.03,.09),far),band=mix(uPlateBand,vec3(.03,.16,.1),far);
  float where=mix(uPlateInk.w,1.,far),top=step(.5,where)*step(.5,abs(where-2.)),foot=step(1.5,where);
  float e=max(px*2.,.004);
  vec3 c=mix(ground,band,.8*top*smoothstep(.8-e,.8+e,p.y));
  c=mix(c,band,.7*foot*(1.-smoothstep(.17-e,.17+e,p.y)));
  // The state's name and a line of small print, too small to be read: marks of the right size.
  float name_=step(abs(p.x-.5),.19)*step(abs(p.y-.895),.035)*step(.3,fract(p.x*23.)),print_=step(abs(p.x-.5),.15)*step(abs(p.y-.09),.022)*step(.36,fract(p.x*37.));
  c=mix(c,mix(ink,vec3(.72),top*.9),name_*.8);c=mix(c,mix(ink,vec3(.72),foot*.8),print_*.7);
  // Month and year stickers in the upper corners.
  vec2 s=vec2(abs(p.x-.5)-.4,p.y-.87);
  c=mix(c,mix(vec3(.6,.05,.03),vec3(.05,.2,.5),step(.5,fract(seed*13.1))),step(abs(s.x),.045)*step(abs(s.y),.07)*step(.45,fract(seed*5.7)));
  // Seven characters: three letters and four figures, or the other way about.
  float x=(p.x-.07)/.86*7.,k=floor(x),y=(p.y-.23)/.5;
  if (x>0. && x<7. && y>0. && y<1.) {
    bool lead=fract(seed*2.17)<.6;
    float h=fract(sin(seed*91.7+k*37.3)*4375.85),n=(lead?k<3.:k>3.5)?10.+floor(h*21.99):floor(h*9.99);
    vec2 uv=(vec2(mod(n,8.),3.-floor(n/8.))+vec2(clamp((fract(x)-.5)*.94+.5,.02,.98),clamp(y*.92+.04,.02,.98)))/vec2(8.,4.);
    float lod=log2(max(1.,px*7./.86*32.));
    c=mix(c,ink,textureLod(uLetters,uv,lod).r);
  }
  // Four bolts, a pressed edge.
  vec2 b=vec2(abs(p.x-.5)-.41,abs(p.y-.5)-.36);
  c=mix(c,vec3(.3),1.-smoothstep(.016,.02+e,length(b*vec2(2.,1.))));
  return c;
}
`,Si=Gn.has("flecks"),_i=(Qn*2-Jn)/2+.1,Fo=20,po=(t,o,i)=>t?t.getX(i)<-1.15&&t.getX(i)>-1.24:!!o&&o.getX(i)===19;function Ui(t,o,i){const a=t.attributes.position,n=t.attributes.aSkin,f=t.attributes.aSurf,c=t.index.array,s=a.count,l=!o.bus&&(o.bed||o.panel||o.livery||(o.tall??o.height)>1.6);let m=1/0;for(let v=0;v<s;v++)po(n,f,v)&&(m=Math.min(m,a.getY(v)));const p=[],g=[],C=[],h=new Map;for(let v=0;v<s;v++)p.push(a.getX(v),a.getY(v),a.getZ(v)),g.push(po(n,f,v)?l?.5+(a.getZ(v)-i):1:0);const x=v=>(h.has(v)||(h.set(v,p.length/3),p.push(p[v*3]*.97,p[v*3+1]-.045,p[v*3+2]),g.push(g[v]+Fo)),h.get(v));for(let v=0;v<c.length;v+=3){const M=c[v],A=c[v+1],P=c[v+2];C.push(M,A,P),Math.min(g[M],g[A],g[P])<.5&&Math.min(p[M*3+1],p[A*3+1],p[P*3+1])>m-.02&&C.push(x(M),x(P),x(A))}const w=new ea;return w.setAttribute("position",new it(p,3)),w.setAttribute("aPane",new it(g,1)),w.setIndex(C),w}function Ds(t){return t.setAttribute("aPane",new it(new Float32Array(t.attributes.position.count).fill(8),1)),t}let Ot=null;function Go(){return Ot||(Ot=new On,Ot.onBeforeCompile=t=>{t.vertexShader=`attribute float aPane;varying float vPane,vUp;flat varying float vDisc;
`+t.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
vPane=aPane;vDisc=${Si?"step(projectionMatrix[0][0],.012)":"0."};
{
  // How far up the ray from the ground the car stands on; 0 in every map but the finest of the high level (84 m wide).
  mat3 turned=mat3(modelMatrix);
  #ifdef USE_INSTANCING
    turned=turned*mat3(instanceMatrix);
  #endif
  vUp=step(.012,projectionMatrix[0][0])*step(projectionMatrix[0][0],.025)*(turned*transformed).y/max(.02,viewMatrix[1].z);
}`),t.fragmentShader=`varying float vPane,vUp;flat varying float vDisc;
`+t.fragmentShader.replace("#include <clipping_planes_fragment>",`#include <clipping_planes_fragment>
{
  bool near=vPane>12.;float v=near?vPane-${Fo}.:vPane;
  if (vUp>${_i.toFixed(2)} && (near || v>.5 && v<6.)) discard;
  ivec2 at=ivec2(gl_FragCoord.xy);
  if (v>.5 && (vDisc<.5?at.x%3:at.x%2+at.y%2*2)!=0) discard;
}`)},Ot.customProgramCacheKey=()=>"panes",Ot)}function Ns(t){const o=[],i=[],a=[],n=new ft,f=t.children.filter(l=>l.isMesh&&!l.isInstancedMesh&&l.castShadow);if(!f.length)return null;for(const l of f){const m=l.geometry.attributes.position,p=l.geometry.attributes.aPane,g=l.geometry.index,C=o.length/3,h=(l.material.shadowSide??l.material.side)===Ln;l.updateMatrix();for(let v=0;v<m.count;v++)n.fromBufferAttribute(m,v).applyMatrix4(l.matrix),o.push(n.x,n.y,n.z),i.push(p?p.getX(v):0);const x=g?g.count:m.count,w=v=>C+(g?g.getX(v):v);for(let v=0;v<x;v+=3){const M=w(v),A=w(v+1),P=w(v+2);a.push(M,A,P),h&&a.push(M,P,A)}l.castShadow=!1}const c=new ea;c.setAttribute("position",new it(o,3)),c.setAttribute("aPane",new it(i,1)),c.setIndex(a);const s=new Ta(c,new Da({colorWrite:!1,depthWrite:!1}),1);return s.setMatrixAt(0,new ua),s.name="caster",s.castShadow=!0,s.frustumCulled=!1,s.customDepthMaterial=Go(),s.onBeforeRender=()=>{s.count=0},s.onAfterRender=()=>{s.count=1},s.blank=()=>!0,s.raycast=()=>{},t.add(s),s}function Wi(){const o=new Uint8Array(131072);for(let a=0;a<8;a++)for(let n=0;n<64;n++)for(let f=0;f<64;f++){const c=(f+.5)/64,s=(n+.5)/64,l=Math.abs(2*c-1),m=(s-.5)*2;let p=0,g=0,C=0,h=255;if(a===1||a===2)l<.925&&s>.06&&s<.92&&(h=0,a===2||Math.abs(c-.53)>.023&&Math.abs(c-.21)>.015?(p=6+s*8,g=10+s*10,C=14+s*13):p=g=C=3);else if(a===3||a===4)s<.12&&(h=58),a===3&&l<.49&&s>.22&&s<.75&&(p=g=C=s>.67?58:5,h=0),l>.56&&l<.96&&s>.56&&s<.86&&(p=a===3?147:113,g=a===3?153:3,C=a===3?153:2,h=0),l<.18&&s>.28&&s<.48&&(p=g=C=129,h=0);else if(a===5){const w=l*l+m*m;h=0,p=g=C=w<.36?w<.21?43:83:4}else a===6?l<.85&&s>.06&&s<.94&&(p=g=C=6,h=16):a===7&&c>.6&&c<.94&&s>.1&&s<.9&&(p=11,g=15,C=23,h=0);const x=4*((a>>2)*4*64*64+n*4*64+a%4*64+f);o[x]=p,o[x+1]=g,o[x+2]=C,o[x+3]=h}const i=new $t(o,256,128);return i.magFilter=Ba,i.minFilter=Sa,i.generateMipmaps=!0,i.needsUpdate=!0,i}function Fi(t,o){const i=[],a=[],n=[],f=[],c=[];function s(N,B,le,Z,re,U,ee){const q=i.length/3,he=N===1||N===2,te=(B+1)%3,ue=(B+2)%3,ae=(re[te]-Z[te])*(U[ue]-Z[ue])-(re[ue]-Z[ue])*(U[te]-Z[te]);if(!(Math.abs(ae)<1e-6)){for(const[ce,Y,O]of[[Z,0,0],[re,1,0],[U,1,1],[ee,0,1]])i.push(...ce),a.push((N%4+.035+.93*Y)/4,((N>>2)+.035+.93*O)/2),c.push(0,0,0,0),f.push(he?19:95,he?80:20,0);ae*le>0?n.push(q,q+1,q+2,q,q+2,q+3):n.push(q,q+2,q+1,q,q+3,q+2)}}const l=(o.cargo?.[2]??o.width)/2,m=o.tall,p=o.end,g=o.front,C=t.startsWith("pickup"),h=!o.back,x=Math.max(p+.025,o.back?.[1]??p+.04),w=o.screen[0],v=o.back?.[0]??x,M=o.screen[1],A=l*(h?.97:.82),P=Math.min(m*.81,Math.max(m*.5,o.belt?.find(N=>N[0]>=0)?.[1]??m*.65)),V=Math.min(.23,o.radius*.55),j=P*.88,L=[p,x,w,g],b=[P*.95,P,P,j];for(const N of[-1,1]){const B=l*N,le=A*N;for(let Z=0;Z<3;Z++)s(0,0,N,[B,V,L[Z]],[B,V,L[Z+1]],[B,b[Z+1],L[Z+1]],[B,b[Z],L[Z]]);s(h?7:1,0,N,[B,P,x],[B,P,w],[le,m,M],[le,m,v]);for(const Z of o.axles.slice(0,2)){const re=o.radius,U=B*1.009;s(5,0,N,[U,0,Z-re],[U,0,Z+re],[U,2*re,Z+re],[U,2*re,Z-re])}}const z=(N,B,le,Z,re,U,ee,q,he)=>s(N,B,le,[-Z,re,U],[Z,re,U],[ee,q,he],[-ee,q,he]);z(4,2,-1,l,V,p,l,b[0],p),z(3,2,1,l,V,g,l,j,g),z(0,1,-1,l,V,p,l,V,g),z(C?6:0,1,1,l,b[0],p,l,P,x),z(0,1,1,l,P,w,l,j,g),z(h?0:2,2,-1,l,P,x,A,m,v),z(2,2,1,l,P,w,A,m,M),z(0,1,1,A,m,v,A,m,M);const T=new ea;return T.setAttribute("position",new it(i,3)),T.setAttribute("uv",new it(a,2)),T.setAttribute("aColor",new ho(c,4,!0)),T.setAttribute("aSurf",new ho(f,3)),T.setAttribute("aEdge",new In(new Int8Array(a.length),2,!0)),T.setIndex(n),T.computeVertexNormals(),T}const Ma=1600;function Gi(t){const o=new Po(1,1),i=new da(new Float32Array(Ma*4),4);o.setAttribute("aLook",i);const a=new En({transparent:!0,depthWrite:!1,..._n,uniforms:{uPx:{value:1/900},uVeil:nt.uVeil},vertexShader:`attribute vec4 aLook;uniform float uPx;uniform vec2 uVeil;varying vec2 vQ;varying vec4 vLook;
      void main(){vQ=uv*2.-1.;vLook=aLook;vec4 c=viewMatrix*vec4(instanceMatrix[3].xyz,1.);float d=-c.z;
      // Pulled toward the eye so the body's own front never hides its lamp; at least 2.4 pixels across.
      c.xyz*=1.-1.2/max(d,2.);float s=max(.32,d*2.4*uPx/projectionMatrix[1][1]);vLook.a*=max(.35,.32*.32/(s*s))*exp(-d*uVeil.y);
      c.xy+=position.xy*s*2.;gl_Position=projectionMatrix*c;}`,fragmentShader:`varying vec2 vQ;varying vec4 vLook;void main(){float r=dot(vQ,vQ);if(r>1.)discard;gl_FragColor=vec4(vLook.rgb*vLook.a*exp(-r*3.2),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`});a.uniforms.uPx.value=1/900;const n=new Ta(o,a,Ma);Object.assign(n,{frustumCulled:!1,count:0,visible:!1,renderOrder:5,name:"far lamps"}),t.add(n);const f=new ua;let c=0,s=0;return{begin(l,m){c=0,s=Math.min(1,Math.max(0,(nt.uNight.value-.25)/.5)),a.uniforms.uPx.value=1/Math.max(300,m??900)},push(l,m,p,g){if(s<=0||m<140||c>Ma-4)return;const C=l.lamps[0],h=l.lamps[0]*.35+l.lamps[1];if(C<.02&&h<.05)return;const x=Math.min(1,(m-140)/80)*s,w=l.spec,v=Math.sin(l.yaw),M=Math.cos(l.yaw),A=Math.cos(l.yaw),P=p-l.x,V=g-l.z,j=Math.hypot(P,V)||1,L=(P*v+V*M)/j,b=w.width*.36,[z,T,N,B]=w.glow??[b,(w.light[0]+w.light[1])/2,b,(w.tail[0]+w.tail[1])/2];for(let le=0;le<(w.motorcycle?1:2);le++){const Z=w.motorcycle?0:le?-1:1;L>.05&&C>.02&&(f.makeTranslation(l.x+A*Z*z+v*(w.front+.05),l.y+T,l.z-v*Z*z+M*(w.front+.05)),n.setMatrixAt(c,f),i.setXYZW(c,1.25,1.12,.92,x*C*(.25+L*L*1.6)),c++),L<-.05&&h>.05&&(f.makeTranslation(l.x+A*Z*N+v*(w.end-.05),l.y+B,l.z-v*Z*N+M*(w.end-.05)),n.setMatrixAt(c,f),i.setXYZW(c,1.1,.02,.012,x*h*(.3+L*L)*.9),c++)}},end(){n.count=c,n.visible=c>0,c&&(n.instanceMatrix.clearUpdateRanges(),n.instanceMatrix.addUpdateRange(0,c*16),n.instanceMatrix.needsUpdate=!0,i.clearUpdateRanges(),i.addUpdateRange(0,c*4),i.needsUpdate=!0)},dispose(){t.remove(n),o.dispose(),a.dispose()}}}const Le=(t,o,i)=>t+(o-t)*i,Fe=(t,o,i)=>Array.from({length:i+1},(a,n)=>Le(t,o,n/i)),ye=(t,o,i,a,n=0)=>Me([[t,o],[i,o],[i,a],[t,a]],n),Be=(t,o,i,a,n,f=10)=>Fe(a,n,f).map(c=>[t+Math.cos(c)*i,o+Math.sin(c)*i]);function Aa(t,o,i,a,{low:n=.03,high:f=.085,slant0:c=0,slant1:s=0}={}){const m=[],p=[];for(const g of Fe(0,1,14)){const C=Le(i,a,g),h=o.belt(C)+n,x=Math.min(o.top(C)-o.edge*.35-f,t.height-f-o.edge*.5);m.push([C,h]),x>h+.012&&p.push([Le(i+c,a-s,g),Math.max(h+.012,Math.min(x,o.top(Le(i+c,a-s,g))-f-o.edge*.35))])}return[...m,...p.reverse()]}function ji(t,o,i){const{panes:a,axles:n,radius:f,clear:c,front:s,rear:l}=o,m=f+.062,{belt:p}=i,g=(o.cabFoot?Ro(o.cabFoot,a.at(-1)?.[0]??0,0):c)+.13,C=a.length-1;if(o.school){for(const[A,P]of a)t.add("side","glass",ye(A,1.8,P,2.4,.03)),t.add("side","seamA",ye((A+P)/2-.03,1.8,(A+P)/2+.03,2.4,.01));t.add("side","trim",ye(l+.1,.46,n[1]-m,.62,.02)),t.add("side","trim",ye(n[1]+m,.42,n[0]-m-.3,.55,.02))}else if(o.bus){for(const[A,P]of a)t.add("side","glass",ye(A,1.42,P,2.5,.05));if(t.add("side","trim",ye(a[0][0]-.06,1.37,a[5][1]+.06,2.56,.06)),t.add("side","glass",ye(4.2,.62,4.86,2.5,.04)),t.add("side","seamA",ye(4.14,.5,4.92,2.58,.04)),o.rearDoor){const[A,P]=o.rearDoor;t.add("side","glass",ye(A+.06,.62,P-.06,2.5,.04)),t.add("side","seamB",ye(A,.5,P,2.58,.04)),t.add("side","seamA",[[(A+P)/2-.008,.5],[(A+P)/2+.008,.5],[(A+P)/2+.008,2.58],[(A+P)/2-.008,2.58]])}t.add("side","second",[[l,.95],[s,.95],[s,1.2],[l,1.2]]),t.add("side","trim",[[l+.1,c-.1],[s-.1,c-.1],[s-.1,c+.1],[l+.1,c+.1]])}else{if(a.length){if(t.add("side","trim",Aa(o,i,a[0][0]-.035,a[C][1]+.035,{low:.008,high:.06,slant0:o.rearCut*.9,slant1:0})),o.trim==="bright"){const L=a[0][0]-.035,b=a[C][1]+.035,z=o.rearCut*.9,T=Aa(o,i,L-.05,b+.05,{low:-.04,high:.02,slant0:z});t.add("side","bright",o.old?[...Fe(L-.03,b+.03,10).map(N=>[N,p(N)-.04]),...Fe(b+.03,L-.03,10).map(N=>[N,p(N)+.025])]:T)}a.forEach(([L,b],z)=>t.add("side","glass",Me(Aa(o,i,L,b,{slant0:z?0:o.rearCut}),.02,2)))}if(t.add("side","trim",[[n[1]>l?n[1]+m:l+.02,c-.12],[n[0]-m,c-.12],[n[0]-m,c+o.sill],[n[1]>l?n[1]+m:l+.02,c+o.sill]]),o.cladding){for(const L of n)if(L>l){const b=m+o.cladding;t.add("side","trim",[...Be(L,f,b,-.35,Math.PI+.35,18),...Be(L,f,m*.7,Math.PI+.35,-.35,18)])}}const A=a.length?a[C][1]+.045:0,P=Math.min(A,n[0]-m-.06),V=(L,b)=>Fe(L,b,8).map(z=>[z,Math.min(i.top(z)-.035,o.height-.045)]),j=(L,b,z=L,T=b)=>Me([[z,g],[T,g],[b,p(b)-.02],...V(b,L).map(([N,B])=>[N,Math.max(B,p(N)+.02)]),[L,p(L)-.02]],[.05,.05,.02,...Array(9).fill(0),.02],3);if(o.doors===1&&a.length){const L=o.livery==="ambulance"||o.tractor||o.panel||o.cargo?a[C][0]-.07:a[C][0]-.045;t.add("side","seamA",j(L,A,L,Math.max(L+.6,P)))}else if(a.length){const L=a[C],b=a[C-1],z=(L[0]+b[1])/2,T=b[0]-(C>1?.045:.02),N=n[1]+m+.05;t.add("side","seamA",j(z,A,z,Math.max(z+.6,P)));const B=Math.max(T,N);t.add("side","seamB",Me([[B,g],[z,g],[z,p(z)],...V(z,T).map(([le,Z])=>[le,Math.max(Z,p(le)+.02)]),[T,p(T)-.06],...B>T+.02?Be(n[1],f,m+.05,Math.PI*.36,Math.PI*.08,5).filter(([le,Z])=>le>T&&Z>g&&Z<p(T)-.1):[]],.02,2))}if(o.sleeper){const[L,b]=o.sleeper,z=p(L)+.32;t.add("side","trim",ye(L+.08,z-.02,b-.08,z+.3,.05)),t.add("side","glass",ye(L+.1,z,b-.1,z+.28,.04)),t.add("side","seamB",ye(L+.04,g+.05,b-.02,p(L)-.12,.05)),o.classic&&t.add("side","seamA",[[b+.1,g],[b+.115,g],[b+.115,o.height-.02],[b+.1,o.height-.02]])}if(o.panel?(t.add("side","seamB",ye(-1.1,g,.2,o.height-.16,.06)),t.add("side","seamA",[[l+.25,1.22],[-.9,1.22],[-.9,1.235],[l+.25,1.235]]),t.add("side","second",[[l+.12,1.28],[l+.12,1.55],[-1.96,1.55],[-1.25,1.06],[1.82,1.06],[1.82,.93],[-1.38,.93],[-2.06,1.28]])):o.bed?t.add("side","second",ye(l+.22,.99,1.56,1.105,.024)):!o.livery&&o.doors===2&&t.add("side","second",ye(-1.06,.6875,.95,.8125,.014)),o.bed&&t.add("side","seamB",[[o.bed[1]-.02,c],[o.bed[1]+.012,c],[o.bed[1]+.012,2],[o.bed[1]-.02,2]]),!o.cargo&&!o.tractor){const L=n[1]-.06,b=p(L)-.17;t.add("side","seamA",ye(L-.16,b-.15,L,b,.03))}if(o.livery==="police"){a[C];const L=a[C-1];t.add("side","second",[[L[0]+.1,c+.1],[P,c+.1],[A,p(A)+.6],[L[0]-.02,p(L[0])+.6]])}o.livery==="ambulance"&&t.add("side","second",[[l,p(0)-.38],[s,p(0)-.38],[s,p(0)-.16],[l,p(0)-.16]])}const[h,x]=o.light,[w,v]=o.tail,M=o.bus?.16:.4;if(o.lamp){const{Y:A,z:P,S:V,style:j,day:L,low:b}=o.lamp;if(P>.02&&j!=="round"){const B=[[s+.1,A[0]],[s-P*.4,Le(A[0],V[0],.3)],[s-P,V[0]],[s-P-.015,V[1]],[s-P*.4,Le(A[1],V[1],.4)],[s+.1,A[1]]];t.add("side","lamp",Me(B,.012)),(L==="top"||L==="hook")&&t.add("side","seamB",[[s+.1,A[1]-.024],[s-P*.4,Le(A[1],V[1],.4)-.022],[s-P*.93,V[1]-.016],[s-P*.93,V[1]-.004],[s-P*.4,Le(A[1],V[1],.4)-.006],[s+.1,A[1]-.006]]),t.add("side","amber",Me([[s-P*.62,Le(A[0],V[0],.72)+.012],[s-P*.95,V[0]+.012],[s-P*.95,V[0]+.03],[s-P*.62,Le(A[0],V[0],.72)+.034]],.004))}else j==="round"&&t.add("side","amber",ye(s-.2,A[0]+.02,s-.08,A[0]+.06,.01));b&&t.add("side","lamp",ye(s-.13,b[2],s+.1,b[3],.02));const z=n[0]+m*.66,T=f+m*.76,N=Math.max(z+.02,s-P+.03);!o.bed&&!o.cargo&&t.add("side","seamA",[[s+.3,-.6],[s+.3,V[0]-.002],[N,V[0]-.002],[z,T],[z,-.6]]),!o.cargo&&!o.bed&&(t.add("side","amber",ye(s-.3,c+.27,s-.2,c+.295,.006)),t.add("side","lamp",ye(s-.31,c+.26,s-.19,c+.305,.008)))}else o.classic||(t.add("side","lamp",Me([[s+.1,h],[s-.12,h+.005],[s-M,x-.05],[s-M-.06,x+.02],[s+.1,x+.005]],.015)),t.add("side","amber",ye(s-M*.82,x-.045,s-M*.5,x-.01,.008)));if(o.tails){const{Y:A,z:P,S:V,column:j}=o.tails;t.add("side","lamp",Me([[l-.1,A[0]],[l+P*.35,Le(A[0],V[0],.25)],[l+P,V[0]],[l+P+.015,V[1]],[l+P*.35,Le(A[1],V[1],.3)],[l-.1,A[1]]],.014)),j&&t.add("side","lamp",Me([[l-.1,j[1]],[l+.13,j[1]],[l+.24,j[2]],[l-.1,j[2]]],.02));const L=n[1]-m*.72,b=f+m*.7,z=Math.min(L-.02,l+P*.8);!o.bed&&!o.panel&&t.add("side","seamA",[[l-.3,-.6],[L,-.6],[L,b],[z,Math.min(V[0],A[0])-.004],[l-.3,Math.min(V[0],A[0])-.004]]),!o.bed&&!o.panel&&t.add("side","lamp",ye(l+.16,c+.27,l+.27,c+.3,.008))}else!o.cargo&&!o.tractor&&!o.bus&&t.add("side","lamp",ye(l-.1,w,l+.13,v,.015));if(o.slide&&t.add("side","trim",[[l+.42,p(l+.5)-.13],[a[0][1],p(a[0][1])-.13],[a[0][1],p(a[0][1])-.118],[l+.42,p(l+.5)-.118]]),o.bed&&t.add("side","trim",ye(l-.1,c-.1,n[1]-m*.9,o.place[1]-.1,.02)),o.cladding&&!o.bumper&&!o.bed){const A=c+.2;t.add("side","trim",[[n[0]+m*.7,c-.2],[s+.1,c-.2],[s+.1,A-.02],[n[0]+m*.9,A+.05],[n[0]+m*.7,A+.05]]),n[1]>l&&t.add("side","trim",[[l-.1,c-.2],[n[1]-m*.7,c-.2],[n[1]-m*.7,A+.1],[n[1]-m*.9,A+.1],[l-.1,A+.06]])}if(o.lowBumper)for(const[A,P]of[[s-.42,s+.1],[l-.1,l+.36]])t.add("side","trim",ye(A,c-.1,P,o.lowBumper-.02,.04))}function Vi(t,o,i){const{front:a}=o,n=o.width/2,[f,c]=o.screen,s=h=>i.wide(h,i.top(h));if(o.bus)return;const l=h=>s(h)-i.edge-.015,m=Fe(c+.02,f-.02,10);if(t.add("top","trim",[...Fe(c-.005,f+.02,10).map(h=>[h,l(h)+.02]),...Fe(f+.02,c-.005,10).map(h=>[h,-l(h)-.02])]),t.add("top","glass",[...m.map(h=>[h,l(h)-.015]),...m.toReversed().map(h=>[h,-l(h)+.015])]),t.add("top","trim",Me([[f-.06,l(f)+.02],[f+.07,l(f)-.03],[f+.1,l(f)*.5],[f+.1,-l(f)*.5],[f+.07,-l(f)+.03],[f-.06,-l(f)-.02]],.03)),o.back&&!o.rearPane){const[h,x]=o.back,w=Fe(x+.02,h-.02,8);t.add("top","trim",[...Fe(x,h,8).map(v=>[v,l(v)+.01]),...Fe(h,x,8).map(v=>[v,-l(v)-.01])]),t.add("top","glass",[...w.map(v=>[v,l(v)-.02]),...w.toReversed().map(v=>[v,-l(v)+.02])])}const p=h=>i.wide(h,i.top(h))-i.edge*.55,g=a-(o.tractor?.16:o.panel||o.cargo?.2:.15),C=f+.1;if(t.add("top","seamA",Me([[C,-p(C)*.97],[C+.02,0],[C,p(C)*.97],...Fe(C+.15,g-.1,5).map(h=>[h,p(h)]),[g-.02,p(g)*.78],[g,0],[g-.02,-p(g)*.78],...Fe(g-.1,C+.15,5).map(h=>[h,-p(h)])],.04,2)),o.bed)t.add("top","trim",ye(o.bed[0]+.06,-n*.855,o.bed[1]-.05,n*.855,.02));else if(!o.panel&&!o.cargo&&!o.tractor&&o.back){const[h,x]=o.back,w=o.rear+.03;x-w>.3?t.add("top","seamB",Me([[x-.04,-l(x)],[x-.04,l(x)],[w+.1,n*.72],[w-.1,n*.7],[w-.1,-n*.7],[w+.1,-n*.72]],.05)):t.add("top","seamB",[[h+.03,-l(h)],[h+.03,l(h)],[w-.2,l(h)],[w-.2,-l(h)]])}o.livery==="police"&&t.add("top","second",[[c-.02,-n*.7],[c-.02,n*.7],[o.back[0],n*.7],[o.back[0],-n*.7]])}function qi(t,o,i){const a=o.width/2,{clear:n,front:f}=o,[c,s]=o.light,[l,m]=o.screen,p=U=>i.wide(U,i.top(U))-i.edge,g=(U,ee,q,he,te=.03)=>Me([[-U,ee],[U,ee],[q,he],[-q,he]],te);if(o.school){t.add("front","glass",g(a*.92,1.8,a*.88,2.4,.05)),t.add("front","trim",g(a*.34,.9,a*.36,1.36,.04)),t.add("front","bright",g(a*.31,.95,a*.33,1.31,.03)),t.add("front","lamp",ye(a*.5,c,a*.76,s,.02)),t.add("front","bright",ye(a*.52,c+.02,a*.74,s-.02,.02));return}if(o.bus){t.add("front","trim",g(a*.93,1.22,a*.9,2.62,.1)),t.add("front","glass",g(a*.89,1.28,a*.86,2.42,.08)),t.add("front","trim",g(a*.66,2.45,a*.66,2.64,.02)),t.add("front","lamp",g(a*.62,2.48,a*.62,2.61,.015)),t.add("front","amber",g(a*.62,2.48,a*.62,2.61,.015)),t.add("front","lamp",Me([[a*.6,c],[a*.95,c+.02],[a*.95,s],[a*.64,s]],.03));for(const U of[.69,.82])t.add("front","bright",Be(a*U,(c+s)/2,.062,0,6.283,12));t.add("front","amber",ye(a*.89,c+.03,a*.94,s-.02,.02)),t.add("front","trim",g(a*.9,n-.1,a*.92,n+.2,.04));return}const C=U=>i.top(U);if(o.classic){const U=o.hood[1];t.add("front","trim",[[-p(l)-.01,C(l)-.02],[p(l)+.01,C(l)-.02],[p(m)+.01,C(m)+.01],[-p(m)-.01,C(m)+.01]]);for(const ee of[1,-1])t.add("front","glass",Me([[ee*.04,C(l)+.03],[ee*(p(l)-.04),C(l)+.03],[ee*(p(m)-.05),C(m)-.03],[ee*.04,C(m)-.03]].map(([q,he])=>[Math.abs(q),he]),.03));t.add("front","bright",g(U*.97,n+.4,U*.97,i.top(f)-.06,.04)),t.add("front","trim",g(U*.84,n+.5,U*.84,i.top(f)-.16,.03));return}t.add("front","trim",[[-p(l)-.01,C(l)-.02],[p(l)+.01,C(l)-.02],[p(m)+.01,C(m)+.01],[-p(m)-.01,C(m)+.01]]),t.add("front","glass",Me([[-p(l)+.02,C(l)+.015],[p(l)-.02,C(l)+.015],[p(m)-.03,C(m)-.02],[-p(m)+.03,C(m)-.02]],.04));const{lamp:h,mouth:x,intake:w,gap:v}=o,M=a*1.02;if(!h){const U=a*.6,ee=U+.035,q=(c+s)/2,he=Math.min(.05,(s-c)*.36),te=c-.16,ue=s-.01;t.add("front","lamp",Me([[ee,c+.005],[M,c+.005],[M,s+.005],[ee+.04,s-.005]],.02));for(const ae of[ee+.1,ee+.1+he*2.5])ae+he<a*.97&&t.add("front","bright",Be(ae,q-.004,he,0,6.283,14));t.add("front","amber",Me([[a*.875,c+.02],[a*.955,c+.022],[a*.955,s-.035],[a*.89,s-.035]],.01)),t.add("front","trim",g(U*.86,te,U,ue,.035)),t.add("front","bright",[g(U*.89,te-.022,U*1.03,ue+.016,.04),g(U*.84,te+.012,U*.97,ue-.016,.03)]),t.add("front","trim",g(a*.5,n+.07,a*.56,Math.min(te-.07,n+.17),.03)),t.add("front","trim",g(a*1.05,n-.2,a*1.05,n+.025,.02));return}const{style:A,day:P,x:V,y:j,Y:L}=h,b=a*V,z=(j[0]+j[1])/2,T=j[1]-j[0];if(A==="round"){const U=T/2,ee=b+U+.02;t.add("front","lamp",Be(ee,z,U,0,6.283,22)),t.add("front","bright",[Be(ee,z,U+.014,0,6.283,22),Be(ee,z,U+.002,0,6.283,22)]),t.add("front","bright",Be(ee,z,U*.52,0,6.283,16)),t.add("front","seamB",[Be(ee,z,U*.95,.25,2.9,14),Be(ee,z,U*.76,2.9,.25,14)].flat()),t.add("front","amber",Be(ee+U+.07,z-.035,.034,0,6.283,10)),t.add("front","lamp",Be(ee+U+.07,z-.035,.036,0,6.283,10))}else{const U=te=>Le(j[0],L[0],te),ee=te=>Le(j[1],L[1],te),q=(te,ue)=>[Le(b,M,te),Le(U(te),ee(te),ue)];t.add("front","lamp",Me([q(0,0),q(.45,-.02),q(1,0),q(1,1),q(.45,1.02),q(.05,1)],.014));const he=M-b;if(A==="reflector"){const te=Math.min(T*.4,.058);t.add("front","bright",Be(b+he*.36,z+.002,te,0,6.283,14)),t.add("front","bright",Be(b+he*.36+te*2.15,Le(z,(L[0]+L[1])/2,.4),te*.82,0,6.283,12)),t.add("front","amber",Me([q(.74,.12),q(.9,.12),q(.9,.8),q(.78,.8)],.01))}else if(A==="square"){for(const[te,ue]of[[.12,.42],[.52,.84]])t.add("front","bright",Me([q(.2,te),q(.62,te),q(.62,ue),q(.2,ue)],.012));t.add("front","amber",Me([q(.7,.08),q(.86,.08),q(.86,.62),q(.7,.62)],.008))}else if(A==="slim"){const te=Math.max(.017,Math.min(.026,T*.3));for(const ue of[.3,.48,.64])t.add("front","bright",Be(...q(ue,.46),te,0,6.283,10));t.add("front","amber",Me([q(.76,.1),q(.9,.1),q(.9,.34),q(.76,.34)],.004))}(P==="top"||P==="hook")&&t.add("front","seamB",[q(.03,.99),q(1,.97),q(1,.78),q(.05,.8)]),(P==="foot"||P==="hook")&&t.add("front","seamB",P==="foot"?[q(.02,.03),q(.72,.03),q(.7,.2),q(.04,.2)]:[q(0,.05),q(.1,.05),q(.12,.97),q(.02,.97)])}if(h.low){const[U,ee,q,he]=h.low;t.add("front","lamp",ye(a*U,q,a*ee,he,.03));for(const te of[.3,.7])t.add("front","bright",Be(a*Le(U,ee,te),(q+he)/2,(he-q)*.27,0,6.283,12))}const N=x[2],B=x[3],le=a*x[0],Z=a*x[1];t.add("front","trim",g(le,N,Z,B,Math.min(.05,(B-N)*.35))),o.grille==="chrome"?t.add("front","bright",[g(le+.022,N-.02,Z+.026,B+.018,.05),g(le+.002,N+.002,Z+.002,B-.002,.035)]):o.trim==="bright"&&t.add("front","bright",[g(le+.008,N-.01,Z+.01,B+.002,.05),g(le,N,Z,B+.02,.05)]),w&&t.add("front","trim",g(a*w[0],w[2],a*w[1],w[3],.03));const re=n+.15;if(v){const[U,ee,q,he]=v,te=Math.max(q,re+.05),ue=Math.max(he,te+.1);t.add("front","trim",Me([[a*U,te],[a*ee,te+.01],[a*(ee+.02),ue],[a*(U+.05),ue-.02]],.025)),ue-te>.12&&(t.add("front","lamp",ye(a*Le(U,ee,.3),Le(te,ue,.4),a*Le(U,ee,.78),Le(te,ue,.62),.012)),t.add("front","bright",ye(a*Le(U,ee,.36),Le(te,ue,.45),a*Le(U,ee,.72),Le(te,ue,.57),.008)))}else!o.tractor&&!o.bumper&&!h?.low&&(t.add("front","trim",ye(a*.8-.075,re+.035,a*.8+.075,re+.135,.03)),t.add("front","lamp",Be(a*.8,re+.085,.034,0,6.283,12)),t.add("front","bright",Be(a*.8,re+.085,.026,0,6.283,10)));if(o.bumper){const[U,ee]=o.bumper;t.add("front",o.grille==="chrome"?"bright":"trim",g(a*1.05,U,a*1.05,ee,.03)),w&&t.add("front","trim",g(a*w[0],w[2],a*w[1],w[3],.02))}if(o.lowBumper&&t.add("front","trim",g(a*1.05,n-.2,a*1.05,o.lowBumper,.04)),t.add("front","trim",g(a*1.05,n-.2,a*1.05,n+(o.cladding?.09:.035),.02)),o.cladding&&!o.bumper&&t.add("front","trim",Me([[a*.93,n],[a*1.05,n],[a*1.05,o.radius+.3],[a*.985,o.radius+.26]],.02)),o.cladding&&!o.bumper){const U=w?w[3]+.012:n+.24,ee=a*(w?w[1]:.6);t.add("front","trim",Me([[-a*1.05,n-.2],[a*1.05,n-.2],[a*1.05,n+.18],[a*.8,n+.17],[ee+.03,U],[-ee-.03,U],[-a*.8,n+.17],[-a*1.05,n+.18]],.02))}(o.skid||o.cladding>.04&&!o.bumper)&&t.add("front","bright",Me([[-a*.5,n+.03],[a*.5,n+.03],[a*.6,n+.105],[a*.56,n+.115],[a*.46,n+.06],[-a*.46,n+.06],[-a*.56,n+.115],[-a*.6,n+.105]],.008))}function Hi(t,o,i){const a=o.width/2,{clear:n,rear:f}=o,[c,s]=o.tail;if(o.cargo||o.tractor)return;const l=s-c>.2,m=(h,x,w,v,M=.03)=>Me([[-h,x],[h,x],[w,v],[-w,v]],M);if(o.back&&!o.rearPane){const[h,x]=o.back,w=v=>i.wide(v,i.top(v))-i.edge;if(o.bed)t.add("rear","trim",Me([[-w(x)+.02,i.belt(-.9)+.1],[w(x)-.02,i.belt(-.9)+.1],[w(h)-.05,o.height-.13],[-w(h)+.05,o.height-.13]],.05)),t.add("rear","glass",Me([[-w(x)+.05,i.belt(-.9)+.13],[w(x)-.05,i.belt(-.9)+.13],[w(h)-.08,o.height-.16],[-w(h)+.08,o.height-.16]],.05));else{const v=(M,A,P,V)=>{const j=Fe(M,A,8).map(L=>[w(L)-P,i.top(L)]);return j[0][1]-=V,j[8][1]+=V,Me([...j,...j.toReversed().map(([L,b])=>[-L,b])],.04)};t.add("rear","trim",v(x,h,.005,.01)),t.add("rear","glass",v(x+.02,h-.02,.035,0))}}if(o.tails){const{x:h,y:x,Y:w,bar:v,bars:M,column:A}=o.tails,P=a*h,V=a*1.03,j=(L,b)=>[Le(P,V,L),Le(Le(x[0],w[0],L),Le(x[1],w[1],L),b)];if(M)for(let L=0;L<M;L++){const b=(V-P)/M;t.add("rear","lamp",Me([[P+L*b+.012,w[0]],[P+(L+1)*b-.012,w[0]],[P+(L+1)*b-.004,w[1]],[P+L*b+.02,w[1]]],.012))}else t.add("rear","lamp",Me([j(0,0),j(1,0),j(1,1),j(0,1)],.016));A&&t.add("rear","lamp",Me([[a*A[0],A[1]],[V,A[1]],[V,A[2]],[a*(A[0]+.02),A[2]]],.02)),v&&t.add("rear","lamp",[[-P,x[1]-.03],[P,x[1]-.03],[P,x[1]-.008],[-P,x[1]-.008]]),M?t.add("rear","bright",ye(P+.03,Le(w[0],w[1],.12),P+(V-P)/M-.03,Le(w[0],w[1],.34),.006)):s-c>.2&&!A?(t.add("rear","amber",Me([j(.12,.1),j(.8,.1),j(.8,.3),j(.12,.3)],.01)),t.add("rear","bright",Me([j(.12,.36),j(.8,.36),j(.8,.52),j(.12,.52)],.01))):(t.add("rear","bright",Me([j(.06,.12),j(.34,.12),j(.34,.42),j(.08,.42)],.008)),t.add("rear","amber",Me([j(.42,.12),j(.72,.12),j(.72,.4),j(.42,.4)],.008)))}else{const h=a*(l?.76:.5);t.add("rear","lamp",Me([[h,c],[a*1.03,c],[a*1.03,s],[h+(l?.02:.05),s]],.02)),t.add("rear","amber",ye(Math.max(h+.03,a*.8),Le(c,s,.12),a*.95,Le(c,s,.32),.01)),t.add("rear","bright",ye(h+.03,Le(c,s,l?.42:.14),l?a*.94:a*.72,Le(c,s,l?.6:.42),.01))}if(o.school){t.add("rear","glass",m(a*.3,1.78,a*.29,2.36,.04));for(const h of[1,-1])t.add("rear","glass",ye(a*.42,1.78,a*.74,2.3,.04));return}if(o.bus){t.add("rear","trim",m(a*.8,.55,a*.8,1.3,.04)),t.add("rear","glass",m(a*.75,1.75,a*.72,2.5,.08));return}const p=o.place[1],g=o.stern.find(h=>h[1]>=.03&&h[0]>.5)?.[0]??c-.1,C=o.lowBumper??n+(o.cladding&&!o.bumper&&!o.bed?.26:o.belly?o.belly-n:.1);if(o.bed&&t.add("rear","trim",m(a*1.05,n-.2,a*1.05,p-.02,.01)),o.bed||t.add("rear","trim",ye(-.21,p-.1,.21,p+.115,.025)),t.add("rear","trim",m(a*1.05,n-.2,a*1.05,C,.03)),o.skid&&t.add("rear","bright",Me([[-a*.42,n+.05],[a*.42,n+.05],[a*.48,n+.13],[-a*.48,n+.13]],.02)),o.bumper&&!o.bed&&t.add("rear","trim",m(a*1.05,o.bumper[0],a*1.05,o.bumper[1],.03)),o.cladding&&!o.bumper&&t.add("rear","trim",Me([[a*.93,n],[a*1.05,n],[a*1.05,o.radius+.3],[a*.985,o.radius+.26]],.02)),!o.bed&&!o.panel)for(const h of[Math.max(C+.05,n+.195)])t.add("rear","lamp",ye(a*.62,h,a*.82,h+.028,.008));if(o.panel)t.add("rear","seamA",ye(0,n+.2,a*.88,o.height-.16,.06)),t.add("rear","trim",ye(.1,1.3,a*.72,1.86,.06)),t.add("rear","glass",ye(.12,1.32,a*.7,1.84,.05)),t.add("rear","bright",[[.02,1.02],[.05,1.02],[.05,1.2],[.02,1.2]]);else if(o.bed)t.add("rear","seamA",m(a*.79,c-.12,a*.79,o.height,.03));else if(o.rearPane){const[h,x,w,v]=o.rearPane;t.add("rear","trim",m(a*h+.03,x-.03,a*w+.03,v+.03,.05)),t.add("rear","glass",m(a*h,x,a*w,v,.04)),t.add("rear","seamA",m(a*.8,g+.02,a*.78,o.height-.07,.04))}else{const h=o.tails?a*o.tails.x:a*.72;t.add("rear","seamA",Me([[-a*.8,g],[a*.8,g],[Math.max(h,a*.5)+(l?-.02:0),c],[l?h-.02:h,s+.02],[a*.74,Math.max(s+.1,o.height-.06)],[-a*.74,Math.max(s+.1,o.height-.06)],[-(l?h-.02:h),s+.02],[-(Math.max(h,a*.5)+(l?-.02:0)),c]],.03))}}function Ki(t){const o=Jt[t],i=Tt(o),a=oi(o);return o.trailer||(ji(a,o,i),Vi(a,o,i),qi(a,o,i),Hi(a,o,i)),a}const Yi=`
attribute vec2 aSkin;
vec3 bikeRotate(vec3 v,vec3 axis,float a) {
  float s=sin(a),c=cos(a);
  return c*v+s*cross(axis,v)+(1.-c)*dot(axis,v)*axis;
}
`,Xi=`
  vec3 bikePoint=position;
  float joint=aSkin.x,weight=aSkin.y;
  float steer=aWear.y;
  if (joint==1. || joint==2.) {
    vec3 hub=vec3(0.,.315,joint==1.?-.735:.735),axis=vec3(1.,0.,0.);
    bikePoint=hub+bikeRotate(position-hub,axis,aWear.x);
    objectNormal=bikeRotate(objectNormal,axis,aWear.x);
  }
  if (joint>=2. && joint<=4.) {
    vec3 hub=vec3(0.,.315,.735),axis=vec3(0.,.9486833,-.31622777);
    float turn=steer*(joint==4.?weight:1.);
    bikePoint=hub+bikeRotate(bikePoint-hub,axis,turn);
    objectNormal=bikeRotate(objectNormal,axis,turn);
  }
  if (joint==5.) {
    vec3 knee=vec3(.062*sign(position.x),-.12,-.15);
    vec3 boot=vec3(.086*sign(position.x),-.216,.016);
    bikePoint+=max(0.,aWear.z)*(weight<=1.?weight*knee:mix(knee,boot,weight-1.));
  }
  if (joint==6.) {
    vec3 neck=vec3(0.,1.4,.05),axis=vec3(0.,1.,0.);
    bikePoint=neck+bikeRotate(position-neck,axis,steer*.85);
    objectNormal=bikeRotate(objectNormal,axis,steer*.85);
  }
  if (joint>=4. && aWear.z<0.) bikePoint=vec3(0.);
`,za=new Map,jo=new $t(new Uint8Array([128,128,255,255]),1,1);jo.needsUpdate=!0;function Zi(t){if(!za.has(t)){const o=new Dn(t);o.flipY=!1,o.generateMipmaps=!0,o.minFilter=Sa,o.anisotropy=4,o.needsUpdate=!0,za.set(t,o)}return za.get(t)}function Qi(t){const o=Jt[t],{data:i,layout:a}=Ki(t),n=Se*Se*4,f=L=>{const b=new $t(i.subarray(L*n,(L+1)*n),Se,Se);return b.magFilter=Ba,b.minFilter=Sa,b.generateMipmaps=!0,b.anisotropy=4,b.needsUpdate=!0,b},[c,s]=o.light,l=o.width/2,m=o.bed||o.cargo||o.tractor,p={none:0,bars:1,mesh:2,chrome:3}[o.grille]??1,g=Ga(o),C=$i.has(t),{mouth:h,intake:x,tails:w,lamp:v}=o,M=w&&w.y[1]-w.y[0]<.2?(w.y[0]+w.y[1])/2+.067:o.tail[1],A=es[o.livery]??(o.panel?[-2,0,0]:C?[-3,M,o.back[1]]:[-1,0,0]),P={value:jo},V={value:new Qe},j={value:new Qe(0,0,1,1)};return So().then(()=>{const L=Wa(t);L?.bowl&&j.value.fromArray(L.bowl);const b=L?.coat&&ui(),z=b?L.coat:L?.side,T=b||hi();!z||!T||(P.value=Zi(T),V.value.set(z[0],b?-b.height/288:T.height/128,z[1],z[2]))}),{uSide:P,uSideAt:V,uBowl:j,uSkin0:{value:f(0)},uSkin1:{value:f(1)},uReach:{value:a.reach},uSecond:{value:new ft(...A)},uGrille:{value:new Qe(h?h[2]:c-(m?.16:.1),h?h[3]:s-.01,l,o.bus?0:p)},...Ji(o,a),uLow:{value:new Qe(x?x[2]:0,x?x[3]:0,x?l*Math.max(x[0],x[1])+.01:0,v?.day?1:o.old?-1:0)},uSeat:{value:new ft(g.x,g.y,g.z)},uCabinA:{value:new Qe(l*.89,Math.max(o.clear+.08,g.y-1.1),g.high+.04,g.foot)},uCabinB:{value:new Qe(o.back?o.back[0]*.4+o.back[1]*.6:o.rear+.075,o.bus||o.cargo||o.panel||o.tractor?1:o.seats,g.belt,o.bus?0:o.bed||o.panel||o.livery||o.tall>1.6?2:1)},uArm:{value:new Lo(...o.arm??[0,0])},dispose(){this.uSkin0.value.dispose(),this.uSkin1.value.dispose()}}}function Ji(t,o){const i=Tt(t),[a,n]=t.axles,f=t.width/2,[c]=t.screen,s=t.panel||t.cargo||t.bus||t.tractor,l=(i.belt(a-.1)-i.belt(n+.2))/(a-n-.3),m=t.old,p=t.bed||t.spare,g=t.panes,C=g.length&&t.doors?g.at(-1)[0]+.06+(s?-.02:0):-99,h=g.length>1&&t.doors===2?g.at(-2)[0]+(g.length>2?.08:.22):-99,x=(...j)=>({value:j.length>3?new Qe(...j):new ft(...j)}),w=(j,L)=>{const[b,z,T,N]=o.range[j];return L/Se/(T-b)},[v,M,A,P]=o.range[0],V={value:new Lo((2-v/(A-v)*380)/Se,(2-M/(P-M)*126)/Se)};return{uArch:x(a,n>t.rear?n:-99,t.radius,t.radius+.062+(t.cladding||0)),uFlank:V,uHood:x(c,t.front,-t.rear,p?1:0),uRidge:x(f*(p?.62:m?.66:.6),f*(p?.58:m?.5:.36),s?0:p?.014:m?.0045:.0095),uCrease:x(i.belt(0)-(s?.12:p?.1:.115),l,s?.002:m?.0045:p?.006:.0085,t.light&&t.lamp?Math.max(.1,t.lamp.z*.7):.2),uGrip:x(C,h,(C>-99?i.belt(C):1)-.085,t.clear+(i.belt(0)-t.clear)*.3),uPerM:x(w(2,186),172/Se/(P-M),w(0,380),126/Se/(P-M))}}const $i=new Set(["hatch","suv","minivan","cuvs","cuvm","cuvl"]),es={police:[.72,.73,.74],ambulance:[.5,.03,.03],bus:[.03,.12,.32]};function Zt(t,o,{wheel:i=!1,skin:a=null,inside:n=!1,motorcycle:f=!1,family:c=null,parked:s=o,atlas:l=null}={}){const m=new Co({roughness:1,metalness:1,envMapIntensity:1});m.defines={...m.defines,...i?{WHEEL:1}:{},...a?{SKIN:1}:{},...a&&n?{INTERIOR:1}:{}},a&&(m.userData.slowLink=!0),l&&(m.map=l,m.defines.PARK_ATLAS=1);const p={value:new Qe(...s)},g={value:new Qe(...o)},{dispose:C,...h}=a??{};return c&&a&&ei(m,c,h),m.onBeforeCompile=x=>{Object.assign(x.uniforms,t,Ct,{uBand:g,uStanding:p,uNight:nt.uNight,uFilm:nt.uWet,uShower:nt.uRain,uSalt:nt.uSnow}),Object.assign(x.uniforms,h,jn),x.vertexShader=x.vertexShader.replace("#include <common>",`#include <common>
      attribute vec4 aColor;attribute vec3 aSurf;attribute vec4 aPaint;attribute vec4 aLights;attribute vec4 aWear;attribute vec2 aEdge;
      uniform vec3 uViewer;uniform float uTime;
      varying vec4 vBody;varying vec3 vPaint;varying vec2 vSurf;varying vec3 vGlow;varying float vDist;varying vec4 vWear;varying vec3 vAt;varying vec2 vEdge;varying float vStand;
      #ifdef SKIN
      attribute vec2 aSkin;varying vec2 vSkin;varying vec3 vEye;varying float vWho;varying vec4 vLamp;varying float vReverse;varying mat3 vFacing;varying vec2 vTail;
      uniform vec2 uArm;uniform vec4 uPlateGround;varying float vPlateSeed; // whole steps, the same at every corner: 'flat' would cost a geometry shader for every car on Direct3D
      #endif
      uniform float uNight;
      ${Un}`).replace("#include <begin_vertex>",`#include <begin_vertex>
      vBody=aColor;vPaint=aPaint.rgb;vSurf=aSurf.xy/255.;vWear=aWear;vAt=position;vEdge=aEdge;
      #ifndef WHEEL
      transformed=wearCrush(transformed,aEdge,aWear);
      #endif
      vec3 centre=instanceMatrix[3].xyz;
      #ifdef WHEEL
      if (aPaint.w<0.) {centre=aWear.xyz;vWear.xyz=vec3(0.);}
      #endif
      vDist=distance((modelMatrix*vec4(centre,1.)).xyz,uViewer);
      vStand=aPaint.w<0.?aPaint.w:floor(aPaint.w)/256.;
      float kind=aSurf.z,blink=smoothstep(-.25,.25,sin(uTime*8.6));
      // Optional work fittings share the lamp tag channel and body draw.
      if (kind>8.5 && kind<9.5) {
        if (fract(abs(vStand))<.55) transformed=vec3(0.);
        kind=0.;
      }
      // A box on the roof, a bicycle behind: on the few whose number comes up.
      if (kind>11.5 && kind<14.5) {
        float own=floor(fract(abs(vStand))*256.+.5);
        if (kind<12.5?mod(own,17.)!=5.:mod(own,41.)!=9.) transformed=vec3(0.);
        kind=0.;
      }
      #ifdef SKIN
      if (kind>10.5 && kind<11.5) { // the front plate, where the state has one
        if (uPlateGround.w<.5) transformed=vec3(0.);
        kind=0.;
      }
      // By paint and age, which stay with a car: the same letters parked and taken.
      vPlateSeed=floor(4096.*fract(sin(dot(aPaint.rgb,vec3(127.1,311.7,74.7))+(aPaint.w<0.?floor((-aPaint.w-1.)*256.+.5):floor(aPaint.w))*1.713)*43758.547));
      #endif
      float left=step(aLights.z,-.5)*step(-2.5,aLights.z)+step(1.5,aLights.z)*step(aLights.z,2.5),right=step(.5,aLights.z)*step(aLights.z,2.5);
      #ifdef SKIN
      float out_=clamp(aLights.z*2.-5.,0.,1.); // a school bus that stands: its arm swings out as this goes from 0 to 1
      if (kind>17.5) {vec2 rel=transformed.xz-uArm;float a=out_*1.5708;transformed.xz=uArm+vec2(rel.x*cos(a)-rel.y*sin(a),rel.x*sin(a)+rel.y*cos(a));}
      #endif
      float flash=step(2.5,aLights.z),beat=step(.0,sin(uTime*11.)*sin(uTime*37.));
      // Tail lamps burn with the low beams, not with day lamps. By day a brake lamp has the sun to beat.
      vec2 rear=vec2(smoothstep(.45,.9,aLights.x)*(.3+.35*(1.-uNight)),aLights.y*(1.15+.75*(1.-uNight)));
      vGlow=kind<.5?vec3(0.):kind<1.5?vec3(1.,.93,.82)*5.*aLights.x:kind<2.5?vec3(1.,.008,.006)*(rear.x+rear.y):
        kind<3.5?vec3(1.,.3,.01)*1.7*blink*left:kind<4.5?vec3(1.,.3,.01)*1.7*blink*right:kind<5.5?vec3(1.,.97,.92)*2.2*aLights.w:
        kind<6.5?aColor.rgb*vec3(1.,.5,.3)*.9*aLights.x:kind<7.5?vec3(.02,.1,1.)*6.*flash*beat:kind<8.5?vec3(1.,.01,.02)*5.*flash*(1.-beat):vec3(1.,.008,.006)*1.25*rear.y;
      #ifdef SKIN
      if (kind>14.5) vGlow=kind>17.5 && kind<18.5?vec3(0.):vec3(1.,.012,.006)*(3.+3.*(1.-uNight))*step(.02,out_)*smoothstep(-.15,.15,sin(uTime*6.6)*(mod(kind,2.)<.5 && kind<17.5 || kind>18.5 && kind<19.5?1.:-1.));
      vSkin=aSkin;vWho=aPaint.w<0.?aPaint.w:fract(aPaint.w)*2.;vLamp=vec4(aLights.x,aLights.y,blink*left,blink*right);vReverse=aLights.w;vTail=rear;
      vFacing=mat3(modelMatrix)*mat3(instanceMatrix);vEye=(uViewer-(modelMatrix*instanceMatrix)[3].xyz)*vFacing;
      #endif`),a&&(x.vertexShader=x.vertexShader.replace("#include <beginnormal_vertex>",`#include <beginnormal_vertex>
      if (aSurf.z>17.5) {float a=clamp(aLights.z*2.-5.,0.,1.)*1.5708;objectNormal.xz=vec2(objectNormal.x*cos(a)-objectNormal.z*sin(a),objectNormal.x*sin(a)+objectNormal.z*cos(a));}`)),f&&(x.vertexShader=x.vertexShader.replace("#include <common>",`#include <common>
`+Yi).replace("#include <beginnormal_vertex>",`#include <beginnormal_vertex>
`+Xi).replace("transformed=wearCrush(transformed,aEdge,aWear);","transformed=bikePoint;vWear.xyz=vec3(0.);")),x.fragmentShader=x.fragmentShader.replace("#include <common>",`#include <common>
      uniform vec4 uBand,uStanding;uniform float uNight,uFilm,uShower,uSalt;
      varying vec4 vBody;varying vec3 vPaint;varying vec2 vSurf;varying vec3 vGlow;varying float vDist;varying vec4 vWear;varying vec3 vAt;varying vec2 vEdge;varying float vStand;float seasonCar=0.;
      #ifdef SKIN
      varying vec4 vLamp;varying float vReverse;varying mat3 vFacing;varying vec2 vTail;
      ${yi}
      ${Ti}
      #endif
      ${Wn}`).replace("#include <clipping_planes_fragment>",`#include <clipping_planes_fragment>
      float dither=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      vec4 lodBand=vStand<0.?uStanding:uBand;
      if (dither>=clamp((vDist-lodBand.x)/(lodBand.y-lodBand.x),0.,1.) || dither<clamp((vDist-lodBand.z)/(lodBand.w-lodBand.z),0.,1.)) discard;`).replace("#include <color_fragment>",`vec3 base=vBody.rgb*vBody.rgb;
      #ifdef PARK_ATLAS
      // The map chunk has read the atlas. Its alpha carries the paint weight.
      if (vMapUv.y>.5 && vMapUv.x>.25 && vMapUv.x<.5 && length(vMapUv*vec2(4.,2.)-vec2(1.5,1.5))>.465) discard;
      diffuseColor=vec4(diffuseColor.rgb+vPaint*diffuseColor.a,1.);
      #else
      diffuseColor.rgb=mix(base,vPaint*base,vBody.a);
      #endif
      float bodyRough=vSurf.x,bodyMetal=vSurf.y;
      float age=floor((vStand<0.?-vStand-1.:vStand)*256.+.5)/256.,film=max(uFilm,uShower*.7);
      #ifdef WHEEL
      // Spokes smear into a disc before they can strobe.
      float rim=1.-smoothstep(.6,.69,length(vAt.yz));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.108,.112),rim*vWear.x);
      bodyRough=mix(bodyRough,.55,rim*vWear.x);bodyMetal*=1.-.6*rim*vWear.x;
      float rubber=1.-rim,alloy=rim*step(.3,bodyMetal)*smoothstep(.05,.2,base.g)*(1.-vWear.x);
      diffuseColor.rgb*=1.+.55*alloy;bodyMetal=mix(bodyMetal,.42,alloy);bodyRough=mix(bodyRough,.3,alloy);
      { // Near by: grooves and sipes in the tread, ribs and moulded letters on the wall, the steel of the disc behind the spokes.
        float rr=length(vAt.yz),turn=atan(vAt.y,vAt.z),pw=max(fwidth(rr),fwidth(vAt.x)),still=(1.-vWear.x)*(1.-smoothstep(12.,24.,vDist));
        if (still>0.) {
          float crisp=clamp(1.3-pw/.012,0.,1.)*still,tread=smoothstep(.972,.99,rr);
          float ring=smoothstep(.02+pw,.02-pw,abs(abs(vAt.x)-.09))+smoothstep(.013+pw,.013-pw,abs(abs(vAt.x)-.19));
          float cut=smoothstep(.36,.42,abs(fract(turn*11.14+abs(vAt.x)*2.6)-.5))*step(.105,abs(vAt.x))*.75;
          float groove=max(min(ring,1.),cut)*tread;
          diffuseColor.rgb*=1.-.72*groove*crisp;
          float wall=(1.-tread)*step(.72,rr)*step(.2,abs(vAt.x));
          float letters=step(.795,rr)*step(rr,.875)*step(.42,fract(turn*1.2732))*step(.3,fract(turn*13.4))*step(.25,fract(sin(floor(turn*26.8)*78.2)*43.7));
          float rib=smoothstep(.006+pw,.006-pw,abs(rr-.925))+smoothstep(.004+pw,.004-pw,abs(rr-.75));
          diffuseColor.rgb+=vec3(.022)*wall*crisp*min(1.,letters+rib);
          bodyRough=mix(bodyRough,.62,wall*crisp*min(1.,letters+rib));
          if (rr<.6 && vAt.x<.02) { // the disc: turned steel, its hat and vents
            float vent=smoothstep(.035,.02,abs(fract(turn*3.82+rr*3.)-.5)*rr)*step(.36,rr);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.265,.26)*(.8+.2*sin(rr*190.)*clamp(1.-pw/.01,0.,1.))*(rr<.3?.35:1.)*(1.-.4*vent),still*step(rr,.57));
            bodyRough=mix(bodyRough,.38,still);bodyMetal=mix(bodyMetal,.75,still);
          }
        }
      }
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.078,.069),rubber*(.22+.3*age)*(.6+.4*smoothstep(.95,.99,length(vAt.yz))));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.088,.074),rim*(.05+.2*age)*(1.-.7*film));
      diffuseColor.rgb*=1.-.32*film*rubber;
      bodyRough=mix(bodyRough,.41,rubber*film);
      if (vWear.w>.001) {float m=0.;wearSurface(vAt*.4,vec2(0.),vec4(0.,0.,0.,vWear.w),false,diffuseColor.rgb,bodyRough,m);}
      #else
      bool pane=vBody.a<.01 && vSurf.x<.09 && vBody.r<.2;
      #ifdef SKIN
      ${ki}
      pane=pane || skinGlass>.5 || skinLamp>.5;
      #endif
      seasonCar=step(vStand,-.5)*(.6+.4*fract(-vStand*7.));
      if (!pane && vDist<90.) {
        // Road spray gathers on sills and rear panels. Salt dries pale,
        // while fresh rain darkens dirt and sharpens paint reflections.
        float closeUp=1.-smoothstep(48.,90.,vDist);
        float line=.48+.30*age+.19*max(0.,-vEdge.x);
        float dust=(.28+.72*age)*(1.-smoothstep(line-.34,line+.28,vAt.y));
        if (dust>.001) {
          float band=sin(vAt.z*6.+age*33.+vAt.x*4.)*.12;
          dust=min(.85,dust*closeUp*(.42+band+.13*uSalt)*mix(1.4,.8,smoothstep(.2,.5,vAt.y))*(1.+.7*smoothstep(.12,.5,dot(diffuseColor.rgb,vec3(.333))))); // it shows most on a light car
          vec3 soil=mix(vec3(.15,.125,.1),vec3(.34,.32,.28),uSalt)*(1.-.5*film);
          diffuseColor.rgb=mix(diffuseColor.rgb,soil,dust);
          bodyRough=mix(bodyRough,.82,dust);
          bodyMetal*=1.-dust;
        }
        bodyRough=mix(bodyRough,.19,film*closeUp*.34);
      }
      if (dot(vWear,vWear)>1e-6) wearSurface(vAt,vEdge,vWear,pane,diffuseColor.rgb,bodyRough,bodyMetal);
      // Far off a whole mirror housing is one spot on the screen: there it spreads the sun instead of flashing as it passes its image.
      bodyRough=max(bodyRough,(pane?.17:bodyMetal>.5?.5:.2)*smoothstep(35.,110.,vDist));
      #endif`).replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
      #ifdef INTERIOR
      if (vDist<27.) { // the relief worked out with the skin turns the light, the mesh stays as it is
        vec3 at=-vViewPosition,ax=dFdx(at),ay=dFdy(at),r1=cross(ay,normal),r2=cross(normal,ax);
        float det=dot(ax,r1),hx=dFdx(skinRise),hy=dFdy(skinRise);
        vec3 lean=sign(det)*(hx*r1+hy*r2)/max(abs(det),1e-9);
        float steep=length(lean);
        normal=normalize(normal-lean*(1.-smoothstep(.9,2.2,steep)));
      }
      #endif
      #ifdef SKIN
      if (sideOn>0.) { // two that look away from each other have no middle: there the mesh's own stays, or one pixel of NaN would black out the bloom
        vec3 turned=mix(normal,normalize((viewMatrix*vec4(vFacing*sideLean,0.)).xyz),sideOn);
        if (dot(turned,turned)>.01) normal=normalize(turned);
      }
      #endif`).replace("#include <lights_fragment_end>",`#include <lights_fragment_end>
reflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(mix(80.,2.5,smoothstep(20.,90.,vDist))));`).replace("#include <lights_fragment_maps>",`#include <lights_fragment_maps>
      {
        float up=inverseTransformDirection(normal,viewMatrix).y;
        #ifdef WHEEL
        // Behind the spokes it is a cave, and what looks up of a tyre has the arch over it.
        float hid=1.-(1.-.68*rim*(1.-smoothstep(-.04,.19,vAt.x)))*(1.-.6*rubber*smoothstep(0.,.7,up));irradiance*=1.-hid;radiance*=1.-hid;
        #else
        // Upright sheet metal looks half at the ground, and the ground beside a car is dark: under a grey sky the shoulder is bright, the
        // door half of it, the sill a fifth. In sunshine the ground throws light back up. The light of the sky comes by the probe: irradiance.
        float low=1.-smoothstep(.15,1.,vAt.y),dull=1.;
        #if NUM_DIR_LIGHTS > 0
        dull=1.-.45*smoothstep(.2,1.5,dot(directionalLights[0].color,vec3(.333)));
        #endif
        irradiance*=mix(1.,mix(.58,.31,low),(1.-smoothstep(-.05,.62,up))*dull);
        #endif
      }
      #if defined(SKIN) && defined(USE_ENVMAP) && defined(ENVMAP_TYPE_CUBE_UV)
      radiance*=1.-paneOwn;iblIrradiance*=1.-paneOwn;
      if (paintDome.r>=0.) { // the paint under the lacquer sees the same street, blurred
        vec3 to=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix);
        radiance=mix(radiance,mirrorOf(to,radiance,paintDome,paintSunny,paintSun,paintSlide,1.),1.-smoothstep(90.,150.,vDist));
      }
      #endif`).replace("#include <roughnessmap_fragment>","float roughnessFactor=bodyRough;").replace("#include <metalnessmap_fragment>","float metalnessFactor=bodyMetal;").replace("#include <emissivemap_fragment>",`totalEmissiveRadiance=vGlow;
      #ifdef SKIN
      totalEmissiveRadiance+=skinGlow;
      #endif
      totalEmissiveRadiance*=(1.-smoothstep(.2,.5,wearBurn(vWear.w)))*(1.+uNight*.8);
      #ifdef SKIN
      ${Mi}
      #endif`)},i||Vn(m,"car"),m.customProgramCacheKey=()=>"game-vehicle-32"+(l?"p":"")+(i?"w":"")+(a?"s":"")+(a&&n?"i":"")+(f?"m":""),m}function ts(t){const o=_o(t,"near"),i=Jt[t],a=i.width/2,n=as(i),f=new pt,c=new pt,s=[a*.97,n.y0,n.z1],l=h=>[...o.p.slice(h*3,h*3+3),...o.n.slice(h*3,h*3+3),...o.c.slice(h*4,h*4+4),...o.s.slice(h*3,h*3+3),...o.u.slice(h*2,h*2+2)],m=[[0,a*.5,1],[2,n.z0,1],[2,n.z1,-1],[1,n.y0,1],[1,n.y1,-1]],p=(h,x,w)=>{const v=x.map(M=>h.vertex(M[0]-w[0],M[1]-w[1],M[2]-w[2],[M[6],M[7],M[8],M[9],M[10],M[11]],M[12],[M[3],M[4],M[5]]));v.forEach((M,A)=>{h.u[M*2]=x[A][13],h.u[M*2+1]=x[A][14]});for(let M=1;M<v.length-1;M++)h.tri(v[0],v[M],v[M+1])};for(let h=0;h<o.i.length;h+=3){const x=[0,1,2].map(A=>l(o.i[h+A])),w=x.every(A=>A[6]<.0135&&A[10]>.9);let v=w?null:x;const M=[];for(const[A,P,V]of m){if(!v)break;const j=v.map(z=>(z[A]-P)*V);if(j.every(z=>z>=0))continue;if(j.every(z=>z<=0)){M.push(v),v=null;break}const L=[],b=[];for(let z=0;z<v.length;z++){const T=v[z],N=v[(z+1)%v.length],B=j[z],le=j[(z+1)%v.length];if((B>=0?L:b).push(T),B>=0!=le>=0){const Z=B/(B-le),re=T.map((U,ee)=>ee===12?U:U+(N[ee]-U)*Z);L.push(re),b.push(re)}}b.length>2&&M.push(b),v=L.length>2?L:null}w&&p(f,x,[0,0,0]);for(const A of M)p(f,A,[0,0,0]);v&&p(c,v,s)}const g=n.z1-n.z0,C=.42;return c.box(-.09,.02,-g+.05,-.06,C,-.05,pe.dark),c.box(-.15,C*.55,-g+.2,-.09,C*.68,-.3,pe.black),os(f,i,n),{body:f,door:c,hinge:s}}function as(t){const{panes:o}=t,i=o.at(-1)??[-.2,.9],a=t.doors===1,n=t.livery==="ambulance"||t.tractor||t.panel||t.cargo;return{z0:a?i[0]-(n?.07:.045):o.length>1?(i[0]+o.at(-2)[1])/2:i[0]-.06,z1:i[1]+.045,y0:t.clear+.13,y1:Math.min(t.height-.05,t.tractor?3:9)}}function os(t,o,i){const a=o.width/2,n=o.clear+.06,f=n+.3,c=a-.16,s=(i.z0+i.z1)/2-.18;t.box(-c,n,i.z0-.5,c,n+.02,i.z1+.1,pe.bed),t.box(-c-.04,n,i.z0-.4,-c,f+.42,i.z1,pe.dark);for(const l of[a*.42,-a*.42])t.box(l-.25,n,s-.26,l+.25,f,s+.26,pe.black),t.box(l-.25,f,s-.36,l+.25,f+.6,s-.24,pe.black),t.box(l-.13,f+.62,s-.36,l+.13,f+.78,s-.27,pe.black);t.box(-c,f+.1,i.z1-.22,c,f+.36,i.z1+.04,pe.dark),t.box(a*.42-.19,f+.28,i.z1-.34,a*.42+.19,f+.3,i.z1-.3,pe.gloss),t.box(a*.42-.19,f+.05,i.z1-.34,a*.42+.19,f+.07,i.z1-.3,pe.gloss);for(const l of[-1,1])t.box(a*.42+l*.18-.012,f+.05,i.z1-.34,a*.42+l*.18+.012,f+.3,i.z1-.3,pe.gloss);t.box(-c,n,i.z0-.55,c,f+.3,i.z0-.45,pe.bed)}const _e={...Jt,motorcycle:An},Qt=[...fa,"motorcycle"],ja={near:[-2,-1,36,46],mid:[36,46,110,135],low:[110,135,190,220],far:[190,220,520,600]},ns={near:[-2,-1,24,26],mid:[24,26,90,110],low:[90,110,190,220],far:ja.far},is={sedan:"sedan",sedann:"sedan",coupe:"sedan",hatch:"hatch",cuvs:"cuvm",cuvm:"cuvm",cuvl:"cuvm",suv:"suv",boxy:"suv",minivan:"suv",pickup:"pickup",pickupn:"pickup",van:"van",truck:"truck"},ss=Object.keys(ja),It=90,Ra=[[[.74,.75,.76],24],[[.012,.012,.014],18],[[.09,.095,.1],17],[[.52,.53,.54],13],[[.02,.045,.14],8],[[.24,.012,.014],8],[[.035,.1,.17],3],[[.03,.07,.05],2.5],[[.14,.1,.07],2],[[.42,.36,.26],2],[[.3,.06,.015],1.5],[[.06,.02,.03],1.5]];function Bs(t){let o=t()*Ra.reduce((i,a)=>i+a[1],0);for(const[i,a]of Ra)if((o-=a)<=0)return i;return Ra[0][0]}const bo=[[.65,.68,.7],[.085,.19,.29],[.47,.5,.51],[.34,.044,.028],[.77,.75,.68],[.055,.18,.16],[.23,.27,.31]],xo=[[.57,.68,.75],[.32,.57,.66],[.66,.69,.71]],rs=[.92,.46,.014],wo=[[.02,.15,.055],[.72,.73,.72],[.02,.075,.24],[.035,.21,.05],[.5,.13,.012],[.3,.32,.33]];function ls(t,o,i,a){if(t==="garbage")return wo[Math.floor(a*wo.length)];if(t==="trailer")return bo[Math.floor(a*bo.length)];if((t==="sedan"||t==="sedann"||t==="minivan")&&a<i)return rs;if(t==="van"||t==="pickup"||t==="pickupn"||t==="truck"){const n=t[0]==="p"?.16:t==="van"?.52:.62;if(a<n)return xo[Math.floor(a/n*xo.length)]}return o}function fs(t,o){const i=["pickup","pickupn","van","truck","semi","rig","trailer","bus","schoolbus","garbage"].includes(t),a=t==="ambulance"||t==="police",n=(o*17+.31)%1;return Math.floor(255*(i?Math.sqrt(n):a?n*.48:n*n))}const ha=t=>t.fixed?t.who:t.finish+t.who*.5;function la(t,o=null){const i=new ea,a=t.arrays(),n=new Int8Array(a.position.length/3*2);if(o)for(let f=0;f<n.length/2;f++){const c=a.position[f*3],s=a.position[f*3+2],l=o.end;n[f*2]=Math.round(St(s>0?s/o.front:-s/l,-1,1)*127),n[f*2+1]=Math.round(St(c/(o.width/2),-1,1)*127)}return i.setAttribute("aEdge",new kt(n,2,!0)),i.setAttribute("position",new kt(a.position,3)),i.setAttribute("normal",new kt(a.normal,3,!0)),i.setAttribute("aColor",new kt(a.color,4,!0)),i.setAttribute("aSkin",new kt(a.uv,2)),i.setAttribute("aSurf",new kt(a.surf,3,!1)),i.setIndex(new kt(a.index,1)),i}let Vo=0;function Ca(t){for(let o=1;o<t.length;o++){const i=t[o],a=i.at;if(t[o-1].at<=a)continue;let n=o-1;for(;n>=0&&t[n].at>a;)t[n+1]=t[n],n--;t[n+1]=i}}function yo(t){for(let o=1;o<t.length;o++){const i=t[o],a=i[0];if(t[o-1][0]<=a)continue;let n=o-1;for(;n>=0&&t[n][0]>a;)t[n+1]=t[n],n--;t[n+1]=i}}function We(t,o,i,a,{paint:n=!0,castShadow:f=!1,receiveShadow:c=!0,persist:s=!1,inMap:l=null}={}){let m=null,p=0,g=0,C=null,h=null,x=null,w=null;const v=[],M=new Map;let A=0,P=0,V=0,j=0,L=null,b=null,z=null,T=null;const N=[],B=F=>{if(F<=j)return;const $=Math.max(64,F*2),Q=(se,H)=>{const ve=new Float32Array($*H);return se&&ve.set(se),ve};L=Q(L,16),n&&(b=Q(b,4),z=Q(z,4),T=Q(T,4)),j=$},le={counts:[0,0,0],at:[],room:Dt-6},Z=F=>{const $=m,Q=o.clone();if(n&&(Q.setAttribute("aPaint",new da(new Float32Array(F*4),4)),Q.setAttribute("aLights",new da(new Float32Array(F*4),4)),Q.setAttribute("aWear",new da(new Float32Array(F*4),4))),m=new Ta(Q,i,F),m.instanceMatrix.setUsage(Tn),m.frustumCulled=!1,m.castShadow=f,m.receiveShadow=c,m.count=0,m.visible=!1,m.name="fleet",f&&(m.customDepthMaterial=Go(),Hn(m,()=>le,l),Kn(m)),f&&!n){let se=0;m.onBeforeRender=()=>{se=m.count,m.count=0},m.onAfterRender=()=>{m.count=se},m.blank=()=>!0}if(p=F,$){if(m.instanceMatrix.array.set($.instanceMatrix.array),n)for(const se of["aPaint","aLights","aWear"])Q.attributes[se].array.set($.geometry.attributes[se].array);m.count=$.count,t.remove($),$.dispose(),$.geometry.dispose()}t.add(m),C=m.instanceMatrix.array,n&&(h=Q.attributes.aPaint.array,x=Q.attributes.aLights.array,w=Q.attributes.aWear.array)};Z(a);const re=F=>{if(s)B(F);else for(;F>p;)m.count=g,Z(p*2)},U=[],ee=[],q=[],he=[];let te=0,ue=0;const ae=(F,$)=>{$<=0||(te&&F<=U[te-1]&&F+$>=U[te-2]?(U[te-2]=Math.min(U[te-2],F),U[te-1]=Math.max(U[te-1],F+$)):(U[te++]=F,U[te++]=F+$))},ce=(F,$)=>{for(let Q=F;Q<F+$;Q++)C.fill(0,Q*16,Q*16+16),C[Q*16+13]=-1e5,C[Q*16+15]=1;ae(F,$)},Y=(F,$)=>{const Q=F.b.n;C.copyWithin($*16,F.at*16,(F.at+Q)*16),n&&(h.copyWithin($*4,F.at*4,(F.at+Q)*4),x.copyWithin($*4,F.at*4,(F.at+Q)*4),w.copyWithin($*4,F.at*4,(F.at+Q)*4)),ae($,Q),F.at=$},O=(F,$)=>{const Q=q.pop()??[0,0];Q[0]=F,Q[1]=$,N.push(Q)},W=F=>{const $=N[F];for(let Q=F;Q<N.length-1;Q++)N[Q]=N[Q+1];N.pop(),q.push($)},G=()=>{for(let F=0;F<N.length-1;)N[F][0]+N[F][1]===N[F+1][0]?(N[F][1]+=N[F+1][1],W(F+1)):F++},me=()=>{for(;N.length&&N[N.length-1][0]+N[N.length-1][1]===V;){const F=N.pop();V=F[0],q.push(F)}},ne=(F,$,Q)=>{for(let se=0,H=V*Q,ve=g*Q;se<ve;se++)if(F[H+se]!==$[se])return!1;return!0},de=(F,$,Q)=>{for(let se=0,H=V*Q,ve=g*Q;se<ve;se++)F[H+se]=$[se]},be=(F,$)=>{F.clearUpdateRanges(),F.addUpdateRange(0,g*$),F.needsUpdate=!0},ge=(F,$)=>{F.clearUpdateRanges();for(let Q=0;Q<te;Q+=2)U[Q]<P&&F.addUpdateRange(U[Q]*$,(Math.min(U[Q+1],P)-U[Q])*$);F.needsUpdate=!0};return{sorting:le,begin(){g=0,A++},push(F,$,Q=$.wear){re(g+1);const se=s?L:C,H=s?b:h,ve=s?z:x,Oe=s?T:w,Ie=g*16;for(let Re=0;Re<16;Re++)se[Ie+Re]=F[Re];if(n){const Re=g*4,dt=$.paint,Ye=$.lamps;H[Re]=dt[0],H[Re+1]=dt[1],H[Re+2]=dt[2],H[Re+3]=ha($),ve[Re]=Ye[0],ve[Re+1]=Ye[1],ve[Re+2]=Ye[2],ve[Re+3]=Ye[3],Oe[Re]=Q[0],Oe[Re+1]=Q[1],Oe[Re+2]=Q[2],Oe[Re+3]=Q[3]}g++},keep(F){let $=M.get(F);$||($=he.pop()??{b:null,at:-1,f:0},$.b=F,$.at=-1,M.set(F,$),v.push($)),$.f=A},end(){if(!s){if(m.count=g,m.visible=g>0,!g)return;be(m.instanceMatrix,16),n&&(be(m.geometry.attributes.aPaint,4),be(m.geometry.attributes.aLights,4),be(m.geometry.attributes.aWear,4));return}te=0,ue=0;let F=0;for(let se=0;se<v.length;se++){const H=v[se];if(H.f===A){H.at<0?ee[ue++]=H:v[F++]=H;continue}M.delete(H.b),H.at>=0&&(ce(H.at,H.b.n),O(H.at,H.b.n)),H.b=null,he.push(H)}v.length=F;let $=0;for(let se=0;se<N.length;se++)$+=N[se][1];if($>Math.max(16,V/8)){Ca(v);let se=0;for(let H=0;H<v.length;H++){const ve=v[H];ve.at!==se&&Y(ve,se),se+=ve.b.n}for(;N.length;)q.push(N.pop());V=se}for(let se=0;se<ue;se++){const H=ee[se],ve=H.b.n;let Oe=0;for(;Oe<N.length&&N[Oe][1]<ve;)Oe++;if(Oe<N.length){const Ie=N[Oe];H.at=Ie[0],Ie[1]===ve?W(Oe):(Ie[0]+=ve,Ie[1]-=ve)}else H.at=V,V+=ve;for(;V+g>p;)m.count=Math.min(P,p),Z(p*2);C.set(H.b.m,H.at*16),n&&(h.set(H.b.paint,H.at*4),x.set(H.b.lights,H.at*4),w.set(H.b.wear,H.at*4)),ae(H.at,ve),v.push(H),ee[se]=null}yo(N),G(),Ca(v),me();for(let se=0;se<12&&N.length&&v.length;se++){const H=N[0];let ve=null;for(let Re=v.length-1;Re>=0&&v[Re].at>H[0];Re--)if(v[Re].b.n<=H[1]){ve=v[Re];break}if(!ve)break;const Oe=ve.at,Ie=ve.b.n;Y(ve,H[0]),H[1]===Ie?W(0):(H[0]+=Ie,H[1]-=Ie),ce(Oe,Ie),O(Oe,Ie),yo(N),G(),Ca(v),me()}for(;V+g>p;)m.count=Math.min(P,p),Z(p*2);g&&!(ne(C,L,16)&&(!n||ne(h,b,4)&&ne(x,z,4)&&ne(w,T,4)))&&(de(C,L,16),n&&(de(h,b,4),de(x,z,4),de(w,T,4)),ae(V,g)),P=V+g,m.count=P,m.visible=P>0;let Q=!1;for(let se=0;se<te;se+=2)U[se]<P&&(Q=!0,Vo+=Math.min(U[se+1],P)-U[se]);Q&&(ge(m.instanceMatrix,16),n&&(ge(m.geometry.attributes.aPaint,4),ge(m.geometry.attributes.aLights,4),ge(m.geometry.attributes.aWear,4)))},get count(){return s?P:g},get mesh(){return m},fillAll(F){re(g+F.n);const $=s?L:C,Q=s?b:h,se=s?z:x,H=s?T:w;$.set(F.m,g*16),n&&(Q.set(F.paint,g*4),se.set(F.lights,g*4),H.set(F.wear,g*4)),g+=F.n},fill(F){re(g+F.length/16),(s?L:C).set(F,g*16),g+=F.length/16},dispose(){t.remove(m),m.dispose(),m.geometry.dispose(),o.dispose()}}}function ds(t,o){const i={},a=[],n=[],f=new Set;let c=1/0;for(const s of t)if(!s.hidden){if(!s.under){(i[s.type]??=[]).push(s);continue}f.add(s.garage),s.y-(o.get(s.garage)?.y0??s.y)>1?(n.push(s),c=Math.min(c,s.y)):a.push(s)}for(const s in i){const l=i[s],m=l.length,p={n:m,m:new Float32Array(m*16),paint:new Float32Array(m*4),lights:new Float32Array(m*4),wear:new Float32Array(m*4)};l.forEach((g,C)=>{p.m.set(g.matrix,C*16);const h=g.paint;p.paint.set([h[0],h[1],h[2],ha(g)],C*4),p.lights.set(g.lamps,C*4),p.wear.set(g.wear,C*4)}),i[s]=p}return{by:i,covered:a,up:n,low:c,ids:f}}const gt=3,Dt=26,Pa={cuvs:"cuvm",cuvl:"cuvm",boxy:"suv",sedann:"sedan",coupe:"sedan",pickupn:"pickup"},ko={cuvm:"cuvs",cuvl:"cuvs",boxy:"suv",sedann:"sedan",coupe:"sedan",pickupn:"pickup"};function cs(t,o=null){const i={};for(const a of t)!a.hidden&&!o?.(a)&&(i[a.type]??=[]).push(a);for(const a in i){const n=i[a],f=new Float32Array(n.length*16);n.forEach((c,s)=>f.set(c.matrix,s*16)),i[a]=f}return i}const ot=new ua,Rt=new Nn,La=new Bn(0,0,0,"YXZ"),Oa=new ft,Mo=new ft(1,1,1),Bt=new ua,hs=new ft,us=new Map(Qt.map((t,o)=>[_e[t],o+1]));function Ia(t){const o=t.spec;return ot.fromArray(t.contactMatrix??t.matrix),Bt.makeScale(o.width*1.5,us.get(o),(o.front-o.end)*1.16),Bt.setPosition(0,.015,(o.front+o.end)/2),ot.multiply(Bt).elements}const ms={2:[.95,.95,.95,.95,.95,.92,.85,.7,.58,.55,.55,.55,.55,.55,.55,.58,.65,.75,.85,.9,.92,.94,.95,.95],3:[.92,.92,.92,.92,.92,.9,.85,.75,.65,.62,.62,.62,.62,.62,.62,.65,.7,.78,.85,.88,.9,.91,.92,.92],4:[.05,.05,.05,.05,.05,.08,.25,.6,.88,.92,.92,.9,.85,.88,.9,.88,.75,.45,.22,.14,.1,.08,.06,.05],5:[.05,.04,.04,.04,.04,.05,.1,.2,.35,.5,.65,.75,.82,.8,.75,.75,.78,.82,.78,.65,.48,.3,.15,.08],6:[.3,.28,.26,.25,.25,.27,.35,.55,.78,.9,.94,.96,.97,.96,.95,.93,.9,.86,.84,.8,.72,.6,.46,.36],7:[.98,.98,.98,.98,.98,.97,.95,.92,.89,.87,.86,.86,.86,.86,.86,.87,.89,.92,.94,.96,.97,.98,.98,.98]},Ao=(t,o)=>{const i=ms[t.park];if(!i)return!0;const a=(Math.floor(o)%24+24)%24,n=o-Math.floor(o);return t.chance<i[a]*(1-n)+i[(a+1)%24]*n};let zo=12;function Ea(t,o,i,a=2.2,n=0,f=.07*t){return t<=0||i<1?!1:o>0?.15+(o-.15)*t/i>3.2+1.75+.07*t:a+(o-a)*t/i<n-f}function Ts(t,{scale:o=1,cull:i=()=>!1}={}){const a=$n(new ca);a.name="Vehicles",a.matrixAutoUpdate=!1,t.add(a);const n=new ca;n.matrixAutoUpdate=!1,a.add(n);const f={uViewer:{value:new ft},uTime:{value:0}},c=(e,r)=>Object.fromEntries(Object.entries(e).map(([d,k])=>[d,k.map((u,y)=>d==="far"&&y>1||u<0?u:u*r)])),s=c(ns,Math.min(1,o)),l=c(ja,o),m=[s.near[3],s.mid[0],s.mid[3],s.low[0],s.low[3],s.far[0],s.far[3],It],p=Object.fromEntries(fa.filter(e=>!_e[e].trailer).map(e=>[e,Qi(e)])),g=Object.fromEntries(Object.entries(l).map(([e,r])=>[e,Zt(f,r,{parked:s[e]})])),C={},h={},x=(e,r)=>p[e]||e==="motorcycle"?C[e+r]??=Zt(f,l[r],{parked:s[r],skin:p[e],inside:r==="near",motorcycle:e==="motorcycle",family:e==="motorcycle"?null:h[r]??={}}):g[r];for(const e in s)for(const r of Qt)r!=="motorcycle"&&!(e==="far"&&Pa[r])&&x(r,e);for(const e in s)x("motorcycle",e);const w=Zt(f,l.near,{wheel:!0,parked:s.near}),v=new Da({colorWrite:!1,depthWrite:!1}),M={},A={},P=[],V=[],j=[],L=[];let b=!1,z=typeof document>"u";const T=So().then(()=>{z=!0}),N=typeof location>"u"||new URLSearchParams(location.search).get("prime")!=="0",B={},le=Wi(),Z={low:Zt(f,s.low,{atlas:le}),far:Zt(f,s.far,{atlas:le})};function re(){b=!0;const e={paint:!1,castShadow:!0,receiveShadow:!1,persist:!0},r={persist:!0},d=(R,S)=>{const I=_e[S];return Ui(R,I,I.panes?.length?Ga(I).z-.19:-99).scale(.95,.965,.975).translate(0,.02,0)};function k(R,S,I,E){const D=d(S,R),J=d(I,R),_={low:We(a,S,E?Z.low:x(R,"low"),64,r),far:!E&&Pa[R]?null:We(a,I,E?Z.far:x(R,"far"),128,r),shadow:We(a,D,v,32,{...e,inMap:K=>K===0}),shades:[0,1,2,gt].map(K=>We(a,J,v,64,{...e,inMap:xe=>K===gt||xe>=1&&xe>=K})),shadowOld:We(a,D,v,8,{...e,persist:!1}),shadeOld:We(a,J,v,8,{...e,persist:!1}),run:E?null:We(n,D,v,16,{...e,persist:!1,inMap:K=>K<2}),runs:E||ko[R]?null:We(n,J,v,32,{...e,persist:!1,inMap:K=>K>0}),cast:[[],[],[],[]],blocks:[[],[],[],[]],castN:[0,0,0,0],blockN:[0,0,0,0]};return P.push(_),V.push([_.low,_.far,_.shadow,..._.shades,_.run,_.runs,_.shadowOld,_.shadeOld].filter(Boolean)),_}const u={};for(const R of Qt){const S=D=>la(R==="motorcycle"?zn(D):_o(R,D),_e[R]),I=B[R]=k(R,S("low"),S("far"),!1);I.near=We(a,S("near"),x(R,"near"),24,r),I.mid=We(a,S("mid"),x(R,"mid"),48,r),V.at(-1).push(I.near,I.mid);const E=is[R];if(E){if(!u[E]){const D=Fi(E,_e[E]);u[E]=k(E,D,D.clone(),!0)}M[R]={...u[E],near:I.near,mid:I.mid}}else M[R]=I}for(const R in B){const S=B[R];S.far??=B[Pa[R]].far,S.runs??=B[ko[R]].runs}const y={};Bi();for(const R of fa)for(const S of _e[R].wheels??[_e[R].wheel])y[S]??=R;for(const R of Object.keys(y)){const S=Oo({..._e[y[R]],wheel:R,radius:1});A[R]=We(a,la(S),w,96,{persist:!0})}j.push(...Object.values(A))}const U=new Da({map:xi(Qt.map(e=>_e[e])),transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-2});U.onBeforeCompile=e=>{e.uniforms.uViewer=f.uViewer,e.vertexShader=e.vertexShader.replace("#include <uv_vertex>",`#include <uv_vertex>
      vMapUv.y=(vMapUv.y+floor(length(instanceMatrix[1].xyz)+.5)-1.)/${Qt.length}.;`),e.vertexShader=e.vertexShader.replace("#include <common>",`#include <common>
uniform vec3 uViewer;varying float vDist;`).replace("#include <begin_vertex>",`#include <begin_vertex>
vDist=distance((modelMatrix*instanceMatrix)[3].xyz,uViewer);`),e.fragmentShader=e.fragmentShader.replace("#include <common>",`#include <common>
varying float vDist;`).replace("#include <alphamap_fragment>",`diffuseColor.a*=1.-smoothstep(${It*.55},${It-4}.,vDist);`)},U.customProgramCacheKey=()=>"game-contact";const ee=Gi(a),q=We(a,new Po(1,1).rotateX(-Math.PI/2),U,96,{paint:!1,receiveShadow:!1,persist:!0}),he=new Set,te=new Set,ue=new Map,ae=new Map,ce=new Set,Y={covered:1,shade:1,keep:!0,shutKept:!0,shadeKept:!0,liveKept:!0,sight:!1,cellCasts:!0},O={liveMade:0,shutKept:0,coveredKept:0,coveredLive:0,loose:0,picMade:0,deepMade:0,deepKept:0,live:0,written:0,why:{}},W=.5,G=32;function me(e,r=!1){const d=r?"deck":"grid";if(e[d]?.v===e.v)return e[d];const k=e.x0-4,u=e.z0-4,y=Math.ceil((e.x1-e.x0+8)/W)+1,R=Math.ceil((e.z1-e.z0+8)/W)+1,S=new Uint8Array(y*R),I=new Map;for(const J of e.cars){const _=Math.round((J.yaw%Math.PI+Math.PI)%Math.PI/(Math.PI/90))%90;I.has(_)||I.set(_,[]),I.get(_).push(J)}const E=new Set,D=[];for(const J of[...I.keys()].sort((_,K)=>I.get(K).length-I.get(_).length||_-K)){if(E.has(J))continue;const _=[J,(J+1)%90,(J+89)%90].filter(K=>I.has(K)&&!E.has(K));for(const K of _)E.add(K);D.push(_)}for(const J of D){const _=J.reduce((X,Ce)=>I.get(Ce).length>I.get(X).length?Ce:X,J[0]),K=_*Math.PI/90,xe=Math.sin(K),ke=Math.cos(K),ie=ke,Pe=-xe,ze=J.flatMap(X=>I.get(X)).map(X=>(X.along=[ie,Pe],{u:X.x*ie+X.z*Pe,v:X.x*xe+X.z*ke})).sort((X,Ce)=>X.v-Ce.v),fe=[];for(const X of ze){const Ce=fe.at(-1);Ce&&X.v-Ce.first<.8?(Ce.us.push(X.u),Ce.sum+=X.v):fe.push({us:[X.u],sum:X.v,first:X.v})}const oe=fe.map(X=>{X.v=X.sum/X.us.length,X.us.sort((Ee,Ne)=>Ee-Ne);const Ce=[[X.us[0],X.us[0]]];for(const Ee of X.us){const Ne=Ce.at(-1);Ee-Ne[1]<=20?Ne[1]=Ee:Ce.push([Ee,Ee])}return Ce}),Ae=[];fe.forEach((X,Ce)=>{for(const[Ee,Ne]of oe[Ce])Ae.push([Ee-1.2,Ne+1.2,X.v-2.4,X.v+2.4]);for(let Ee=Ce+1;Ee<Math.min(fe.length,r?1/0:Ce+2);Ee++){const Ne=fe[Ee];if(Ne.v-X.v>14)break;if(Ne.v-X.v>(r?0:8))for(const[Ke,Ue]of oe[Ce])for(const[Ge,lt]of oe[Ee]){const et=Math.max(Ke,Ge)-1.2,co=Math.min(Ue,lt)+1.2;co>et&&Ae.push([et,co,X.v,Ne.v])}}});const we=(X,Ce,Ee)=>{const Ne=Ce*ie+Ee*Pe,Ke=Ce*xe+Ee*ke;return Ne>=X[0]&&Ne<=X[1]&&Ke>=X[2]&&Ke<=X[3]};for(const X of Ae){let Ce=1/0,Ee=-1/0,Ne=1/0,Ke=-1/0;for(const[Ue,Ge]of[[X[0],X[2]],[X[1],X[2]],[X[0],X[3]],[X[1],X[3]]]){const lt=Ue*ie+Ge*xe,et=Ue*Pe+Ge*ke;Ce=Math.min(Ce,lt),Ee=Math.max(Ee,lt),Ne=Math.min(Ne,et),Ke=Math.max(Ke,et)}for(let Ue=Math.max(0,Math.floor((Ne-u)/W));Ue<=Math.min(R-1,Math.floor((Ke-u)/W));Ue++)for(let Ge=Math.max(0,Math.floor((Ce-k)/W));Ge<=Math.min(y-1,Math.floor((Ee-k)/W));Ge++){const lt=k+Ge*W,et=u+Ue*W;we(X,lt,et)&&we(X,lt+W,et)&&we(X,lt,et+W)&&we(X,lt+W,et+W)&&(S[Ue*y+Ge]=1)}}}e[d]={v:e.v,x0:k,z0:u,nx:y,nz:R,cells:S};for(const J of e.cars)J[r?"deckInset":"inset"]=null;return e[d]}const ne=[0,0];function de(e,r,d,k=!1){const u=k?"deckInset":"inset";if(e[u]?.[d]>=0)return e[u][d];if(ne[+k]<=0)return null;const y=me(r,k),R=d*2*Math.PI/G,S=Math.cos(R),I=Math.sin(R);e[u]??=new Float32Array(G).fill(-1);let E=0;for(;E<200;E+=W){const D=Math.floor((e.x+S*E-y.x0)/W),J=Math.floor((e.z+I*E-y.z0)/W);if(D<0||J<0||D>=y.nx||J>=y.nz||!y.cells[J*y.nx+D])break}return ne[+k]-=E/W+1,e[u][d]=E}function be(e,r,d,k){const u=ae.get(e.garage);if(!u)return!1;const y=r-e.x,R=k-e.z,S=tt(y,R);if(S<1)return!1;const I=(Math.atan2(R,y)/(2*Math.PI/G)+G)%G,E=Math.floor(I)%G,D=de(e,u,E),J=D===null?null:de(e,u,(E+1)%G);if(J===null)return!1;const _=Math.min(D,J)*.98,K=e.along?Math.abs(y*e.along[0]+R*e.along[1])/S:1;return Ea(_,d-e.y,S,e.spec.tall??e.spec.height,e.y-u.y0>1?1:0,.07*K*_)}function ge(e,r,d,k,u,y=u){const R=ae.get(e.garage);if(!R)return 2;const S=r-e.x,I=k-e.z,E=tt(S,I);if(E<1)return 0;const D=(Math.atan2(I,S)/(2*Math.PI/G)+G)%G,J=Math.floor(D)%G,_=de(e,R,J),K=_===null?null:de(e,R,(J+1)%G);if(K===null)return-1;const xe=Math.min(_,K)*.98,ke=e.along?Math.abs(S*e.along[0]+I*e.along[1])/E:1,ie=d-e.y,Pe=e.spec.tall??e.spec.height,ze=e.y-R.y0>1?1:0,fe=Ea(xe,ie,E,Pe,ze,.07*ke*xe)?1:0;if(xe<=0||Math.abs(ie)<=y||E<=2*u)return fe;const oe=u/(E-u)/(2*Math.PI/G),Ae=D-Math.floor(D);if(Math.min(Ae,1-Ae)<=oe)return fe;const we=ie>0?.15+(ie-.15)*xe/E-(4.95+.07*xe):Pe+(ie-Pe)*xe/E-(ze-.07*ke*xe),X=xe/(E-u)*y+(Math.abs(ie>0?ie-.15:ie-Pe)+y)*xe/(E*(E-u))*u+(ie>0?0:.07*xe/(E-u)*u);return fe+(Math.abs(we)>X*1.05?2:0)}const F=[8,4,2,1];function $(e,r,d,k){if(!Y.shutKept)return be(e,r,d,k);const u=e.kept,y=ae.get(e.garage);if(u&&u.b===y&&u.v===y?.v&&(u.x-r)**2+(u.z-k)**2<u.m*u.m&&Math.abs(u.y-d)<u.ym)return O.shutKept++,u.a;if(e.kept=null,!y)return!1;const R=r-e.x,S=k-e.z,I=tt(R,S);if(I<1)return!1;const E=(Math.atan2(S,R)/(2*Math.PI/G)+G)%G,D=Math.floor(E)%G,J=de(e,y,D),_=J===null?null:de(e,y,(D+1)%G);if(_===null)return!1;const K=Math.min(J,_)*.98,xe=e.along?Math.abs(R*e.along[0]+S*e.along[1])/I:1,ke=d-e.y,ie=e.spec.tall??e.spec.height,Pe=e.y-y.y0>1?1:0,ze=Ea(K,ke,I,ie,Pe,.07*xe*K);if(K<=0)return ze;const fe=E-Math.floor(E),oe=Math.min(fe,1-fe),Ae=ke>0?.15+(ke-.15)*K/I-(4.95+.07*K):ie+(ke-ie)*K/I-(Pe-.07*xe*K);for(const we of F){const X=Math.min(we,ut);if(Math.abs(ke)<=X||I<=2*we||oe<=we/(I-we)/(2*Math.PI/G))continue;const Ce=K/(I-we)*X+(Math.abs(ke>0?ke-.15:ke-ie)+X)*K/(I*(I-we))*we+(ke>0?0:.07*K/(I-we)*we);if(Math.abs(Ae)>Ce*1.05)return e.kept={x:r,y:d,z:k,m:we,ym:X,a:ze,b:y,v:y.v},ze}return ze}function Q(e){if(!e.under)return!1;const r=ae.get(e.garage),d=uo(),k=Yn();if(!r||!k)return!1;if(e.darkAt===d&&e.darkOf===r.v)return e.dark;const u=tt(k.x,k.z),y=(Math.atan2(k.z,k.x)/(2*Math.PI/G)+G)%G,R=Math.floor(y)%G,S=de(e,r,R,!0),I=S===null?null:de(e,r,(R+1)%G,!0);if(I===null)return null;const E=e.spec,D=Math.min(S,I)*.98,J=tt(Math.max(E.front,-E.end),E.width/2);if(r.rampOf!==r.v){const _=new Set;for(const K of r.cars)_.add(Math.round((K.y-r.y0)*10));r.ramp=_.size>12,r.rampOf=r.v}return e.darkAt=d,e.darkOf=r.v,e.dark=k.y>.02&&.15+(D-J)*k.y/Math.max(u,.001)>3.2+(r.ramp?3.5:0)+.07*D}function se(e){for(let r=0;r<e.length;r++){const d=e[r];if(ae.get(d[0])!==d[1]||d[1].v!==d[2])return!1}return!0}function H(e){for(let r=0;r<e.length;r++){const d=e[r],k=d[0];if(ae.get(k.id)!==k||k.v!==d[1])return!1}return!0}const ve=e=>Y.shade===2?e.under:Y.shade===1&&Q(e)===!0;function Oe(e){const r=Y.shade,d=(e.blocks??={})[r],k=uo();if(d&&(r!==1||d.v===k&&!d.pending&&se(d.gs)))return d.by;let u=0;const y=new Map,R=cs(e.list,r===1?S=>{if(!S.under)return!1;const I=ae.get(S.garage);I&&y.set(S.garage,[S.garage,I,I.v]);const E=Q(S);return E===null&&u++,E===!0}:r===2?S=>S.under:null);for(const S in R)R[S]={n:R[S].length/16,m:R[S]};return e.blocks[r]={by:R,v:k,pending:u,gs:[...y.values()]},R}const Ie=new Map,Re=new Float32Array(4);function dt(e){if(!Ie.has(e)){const{body:r,door:d,hinge:k}=ts(e);Ie.set(e,{body:We(a,la(r,_e[e]),x(e,"near"),2),door:We(a,la(d),x(e,"near"),2),hinge:k}),L.push(Ie.get(e))}return Ie.get(e)}function Ye(e){if(e.q?Rt.set(e.q[0],e.q[1],e.q[2],e.q[3]):Rt.setFromEuler(La.set(e.pitch||0,e.yaw||0,e.roll||0)),ot.compose(Oa.set(e.x,e.y,e.z),Rt,Mo),ot.toArray(e.matrix),e.spec.motorcycle){Rt.setFromEuler(La.set(e.pitch,e.yaw,0)),ot.compose(Oa.set(e.x,e.y,e.z),Rt,Mo).toArray(e.contactMatrix??=new Float32Array(16));const r=e.riderPose??=new Float32Array(4);r[0]=e.wheelAngle,r[1]=e.steer,r[2]=e.vacant||e.wrecked?-1:1-Nt(.25,2.1,Math.abs(e.spin)*e.spec.radius),r[3]=e.wear[3]}}const _t={};function Ut({type:e="sedan",x:r=0,y:d=0,z:k=0,yaw:u=0,pitch:y=0,roll:R=0,paint:S=[.5,.5,.5],fixed:I=!1,cabs:E=0,basePaint:D=null,finish:J=0,rim:_=null}){if(_e[e]||(e="sedan"),!D){const xe=I?Math.abs(Math.sin(r*43.71+k*17.83)*8191)%1:(_t[e]=(_t[e]??0)+1)*.61803398875%1;S=ls(e,S,E,xe),J=fs(e,xe);const{wheels:ke,wheel:ie}=_e[e];_=ke?ke[Math.floor(xe*7919)%ke.length]:ie}const K={type:e,rim:_??_e[e].wheel,spec:_e[e],x:r,y:d,z:k,yaw:u,pitch:y,roll:R,paint:S,fixed:I,finish:J,matrix:new Float32Array(16),lamps:[0,0,0,0],lights:{head:0,brake:0,turn:0,reverse:0},wear:new Float32Array(4),spin:0,lost:0,door:0,hubs:null,q:null,wheelAngle:0,steer:0,hidden:!1,who:I?-1-J/256:0,char:0,basePaint:S,cell:null,parked:!1,park:0,chance:0,garage:0,under:!1,home:null,owner:null,airborne:!1,contactMatrix:null,riderPose:null,wheelPoses:null,lit:0};return Ye(K),he.add(K),te.add(K),K}function Wt(e){if(e.garage){const d=ae.get(e.garage);d&&(d.cars.delete(e),d.v++,--d.n||ae.delete(e.garage)),e.garage=0}const r=e.cell;if(r){const d=r.list.indexOf(e);d>=0&&(r.list.splice(d,1),r.blocks=r.draw=r.pic=null,je++),r.list.length||ue.delete(r.key),e.cell=null}return te.delete(e),he.delete(e)}const De=48;let je=0;function Ft(e){const r=Math.floor(e.x/De),d=Math.floor(e.z/De),k=`${r},${d}`;let u=ue.get(k);u||ue.set(k,u={key:k,x:(r+.5)*De,y:e.y,z:(d+.5)*De,y0:e.y,y1:e.y,r:0,list:[]}),u.y0=Math.min(u.y0,e.y),u.y1=Math.max(u.y1,e.y),u.y=(u.y0+u.y1)/2,u.r=tt(De*.7072+4,(u.y1-u.y0)/2+2),u.list.push(e),u.blocks=u.draw=u.pic=null,e.cell=u,te.delete(e),je++}function ct(e,r,d,k,u=!1){for(let y=Math.floor((r-d)/De);y<=Math.floor((r+d)/De);y++)for(let R=Math.floor((e-d)/De);R<=Math.floor((e+d)/De);R++){const S=ue.get(`${R},${y}`);if(S)for(const I of S.list)I.fixed&&I.hidden===u&&(I.x-e)**2+(I.z-r)**2<d*d&&k(I)}}const Gt=e=>{const r=e.spec;fo.stood?.(e.x,e.y+(r.tall??r.height)/2,e.z,Math.hypot(r.front-r.end,r.width)/2+1)},ht=new Set,bt=(e,r)=>`${Math.round(e*4)},${Math.round(r*4)}`;function qo(e){if(!e.parked)return e;ht.add(bt(e.x,e.z)),Gt(e);const r=Ut({...e,fixed:!1});return r.wear.set(e.wear),r.home=[e.x,e.z],r.steer=e.steer,Wt(e),r}function Ho(e){Gt(e),ht.delete(bt(e.x,e.z)),he.add(e),Ft(e)}const Va=new Map;function qa(e,r=null){const{spec:d}=e,k=A[e.rim],u=e.matrix;e.fixed?(Re[0]=u[12],Re[1]=u[13],Re[2]=u[14]):Re[1]=Re[2]=0,Re[3]=e.wear[3];let y=Va.get(d);y||Va.set(d,y=Fa(d));for(let R=0;R<y.length*2;R++){const S=R<4?R:R-2,I=e.wheelPoses?.[S];if(e.lost>>S&1)continue;const E=y[R>>1],D=E[0],J=E[1],_=E[2],K=E[3],xe=R%2?-1:1,ke=I?.angle??e.wheelAngle,ie=I?.steer??(R<2&&!d.trailer?e.steer:0);e.fixed||(Re[0]=Nt(16,42,Math.abs(I?.spin??e.spin))),Rt.setFromEuler(La.set(xe>0?ke:-ke,ie+(xe>0?0:Math.PI),0,"YXZ"));for(let Pe=0;Pe<(K?2:1);Pe++)Bt.compose(Oa.set(xe*(D-Pe*J*.64),e.hubs?.[S]??J,_),Rt,hs.setScalar(J)),ot.fromArray(u).multiply(Bt),r?r(k,ot.elements,e,Re):k.push(ot.elements,e,Re)}}const Te=8,ut=1,ma=.1,Ko=Math.cos(ma),Ha=2;let jt=0;const Yo=(e,r)=>e===r||!!e&&!!r&&e[3]===r[3]&&e[4]===r[4]&&e[0]*r[0]+e[1]*r[1]+e[2]*r[2]>=Ko;let ga=0,mt=0,Je=0,Ve=0,$e=0,Ka=0,ta=null,xt=null,aa=null,oa=null;const Ya=new Map,wt=[],Vt=[],va=[],Xe=[],Pt=[0,0,0,0],Xo=new Uint8Array(0),Zo=[],pa=()=>{ga++,mt=0,Je=0,Ve=0},qe=(e,r)=>{let d=Ya.get(e);d||Ya.set(e,d={list:e,a:[],n:0,stamp:0}),d.stamp!==ga&&(d.stamp=ga,d.n=0,wt[mt++]=d),d.a[d.n++]=r},Xa=(e,r)=>{if(!r||e.n!==r.length)return!1;for(let d=0;d<e.n;d++)if(e.a[d]!==r[d])return!1;return!0},ba=()=>{for(let e=0;e<mt;e++){const r=wt[e];for(let d=0;d<r.n;d++)r.a[d]=null;r.n=0,wt[e]=null}for(let e=0;e<Je;e++)Vt[e]=null;for(let e=0;e<Ve;e++)Xe[e]=null;mt=Je=Ve=0},Za=e=>{for(let r=0;r<Je;r++)if(Vt[r]===e)return;Vt[Je]=e,va[Je++]=e.v},Qa=e=>{if(e&&e.length===Je){let d=0;for(;d<Je&&e[d][0]===Vt[d]&&e[d][1]===va[d];)d++;if(d===Je)return e}const r=[];for(let d=0;d<Je;d++)r.push([Vt[d],va[d]]);return r},Ja=e=>{const r=e??new Map;r.clear();for(let d=0;d<Ve;d+=2)r.set(Xe[d],Xe[d+1]);return r},Qo=e=>{if(e<=Ka)return;const r=Math.max(64,e*2),d=(k,u)=>{const y=new Float32Array(r*u);return k&&y.set(k),y};ta=d(ta,16),xt=d(xt,4),aa=d(aa,4),oa=d(oa,4),Ka=r},xa=(e,r,d)=>{Qo($e+1),ta.set(e,$e*16);const k=r.paint,u=$e*4;xt[u]=k[0],xt[u+1]=k[1],xt[u+2]=k[2],xt[u+3]=ha(r),aa.set(r.lamps,u),oa.set(d,u),$e++},Jo=(e,r,d,k)=>xa(r,d,k),$o=()=>({n:$e,m:ta.slice(0,$e*16),paint:xt.slice(0,$e*4),lights:aa.slice(0,$e*4),wear:oa.slice(0,$e*4)}),$a=e=>{const r=e.n,d={n:r,m:new Float32Array(r*16),paint:new Float32Array(r*4),lights:new Float32Array(r*4),wear:new Float32Array(r*4)};for(let k=0;k<r;k++){const u=e.a[k];d.m.set(u.matrix,k*16);const y=u.paint;d.paint[k*4]=y[0],d.paint[k*4+1]=y[1],d.paint[k*4+2]=y[2],d.paint[k*4+3]=ha(u),d.lights.set(u.lamps,k*4),d.wear.set(u.wear,k*4)}return d},en=e=>{for(let r=0;r<m.length;r++)if(Math.abs(e-m[r])<Te)return!0;return!1};function tn(e,r,d,k,u){const y=e.pic;if(y&&y.rule===Y.covered&&y.sight===Y.sight&&(y.x-r)**2+(y.y-d)**2+(y.z-k)**2<Te*Te&&Yo(y.cone,u)&&(!y.gs.length||Math.abs(y.y-d)<ut&&H(y.gs)))return y;if(jt>=Ha)return null;const R=performance.now();try{return an(e,r,d,k,u,y)}finally{jt+=performance.now()-R}}function an(e,r,d,k,u,y){O.picMade++,pa();const R=[],S=[],I=s.near[3],E=e.list;let D=null;u&&(Pt[0]=u[0],Pt[1]=u[1],Pt[2]=u[2],Pt[3]=u[3]+ma,Pt[4]=u[4],D=Pt);let J=!1;for(let ke=0;ke<E.length;ke++){const ie=E[ke];if(ie.hidden)continue;if(!ie.fixed||ie.door>.005){J=!0;break}const Pe=ie.x-r,ze=ie.y-d,fe=ie.z-k,oe=Mt(Pe,ze,fe),Ae=M[ie.type],we=ie.under&&Y.covered<3;if(!(oe>s.far[3]+Te)){if(D){if(!Lt(D,Pe,ze,fe,oe,6+Te))continue;const X=u[4]?tt(Pe,fe):oe;if(!(X>Te*1.2&&Math.acos(Math.max(-1,Math.min(1,(Pe*u[0]+ze*u[1]+fe*u[2])/X)))+Math.asin(Te/X)<u[3]-ma)){S.push(ie);continue}}if(en(oe)){S.push(ie);continue}if(oe<I&&(qe(Ae.near,ie),qe(A[ie.rim],ie)),oe>s.mid[0]&&oe<s.mid[3]&&qe(Ae.mid,ie),!we)oe>s.low[0]&&oe<s.low[3]&&qe(Ae.low,ie),oe>s.far[0]&&qe(Ae.far,ie);else if(oe>s.low[0]){const X=ae.get(ie.garage),Ce=oe<s.low[3],Ee=oe>s.far[0];if(X&&r>X.x0-12-Te&&r<X.x1+12+Te&&k>X.z0-12-Te&&k<X.z1+12+Te&&d>X.y0-6-Te&&d<X.y1+14+Te)R.push(ie);else{X&&Za(X);let Ne=!0,Ke=!1,Ue=!1;if(Ee&&ie.y-(X?.y0??ie.y)>1&&(Ke=d-ie.y<3.2,Math.abs(d-ie.y-3.2)<=ut&&(Ne=!1)),Ce||Ee&&!Ke){if(Y.covered===2)Ue=!0;else if(Y.sight){const Ge=ge(ie,r,d,k,Te,ut);Ge<0?Ne=!1:(Ue=(Ge&1)===1,Ge<2&&(Ne=!1))}}Ne?(O.coveredKept++,Ce&&!Ue&&qe(Ae.low,ie),Ee&&!(Ue||Ke)&&qe(Ae.far,ie)):(R.push(ie),O.coveredLive++)}}oe<It&&!ie.airborne&&qe(q,ie)}}const _=[];if(!J)for(let ke=0;ke<mt;ke++){const ie=wt[ke],Pe=ie.list,ze=y?.cars.get(Pe);if(Xa(ie,ze?.cars)){_.push([Pe,ze.b]),Xe[Ve++]=Pe,Xe[Ve++]=ze;continue}if($e=0,Pe===q)for(let oe=0;oe<ie.n;oe++){const Ae=ie.a[oe];xa(Ia(Ae),Ae,Ae.wear)}else if(j.includes(Pe))for(let oe=0;oe<ie.n;oe++)qa(ie.a[oe],Jo);else for(let oe=0;oe<ie.n;oe++){const Ae=ie.a[oe];xa(Ae.matrix,Ae,Ae.wear)}const fe=$o();_.push([Pe,fe]),Xe[Ve++]=Pe,Xe[Ve++]={b:fe,cars:ie.a.slice(0,ie.n)}}O.loose+=S.length;let K=null;u&&(K=y?.cone??[0,0,0,0],K[0]=u[0],K[1]=u[1],K[2]=u[2],K[3]=u[3],K[4]=u[4]);const xe={x:r,y:d,z:k,cone:K,rule:Y.covered,sight:Y.sight,gs:Qa(y?.gs),live:J,blocks:_,covered:R,loose:S,cars:Ja(y?.cars)};return ba(),e.pic=xe}function on(e,r,d,k,u,y){const R=e.deep,S=!r&&d&&Y.covered<3&&u-e.low<3.2;if(R){const E=R.low!==r||R.far!==d||R.skipUp!==S||R.rule!==Y.covered||R.sight!==Y.sight?"flags":R.firm?(R.x-k)**2+(R.z-y)**2>=Te*Te?"move":Math.abs(R.y-u)>=ut?"height":H(R.gs)?null:"garage":"firm";if(!E)return O.deepKept++,R;O.why[E]=(O.why[E]??0)+1}else O.why.none=(O.why.none??0)+1;if(jt>=Ha)return null;const I=performance.now();try{return nn(e,r,d,k,u,y,R,S)}finally{jt+=performance.now()-I}}function eo(e,r,d,k,u,y,R){const S=M[e.type],I=e.under&&Y.covered<3,E=ae.get(e.garage);E&&Za(E);let D=!0,J=!1,_=!1;if(I&&d&&e.y-(E?.y0??e.y)>1&&(J=u-e.y<3.2,Math.abs(u-e.y-3.2)<=ut&&(D=!1)),I&&(r||d&&!J)){if(Y.covered===2)_=!0;else if(Y.sight){const K=ge(e,k,u,y,Te,ut);K<0?D=!1:(_=(K&1)===1,K<2&&(D=!1))}}if(!D){R.push(e);return}r&&!_&&qe(S.low,e),d&&!(_||J)&&qe(S.far,e)}function nn(e,r,d,k,u,y,R,S){O.deepMade++,pa();const I=[];for(let _=0;_<e.covered.length;_++)eo(e.covered[_],r,d,k,u,y,I);if(!S)for(let _=0;_<e.up.length;_++)eo(e.up[_],r,d,k,u,y,I);const E=[];for(let _=0;_<mt;_++){const K=wt[_],xe=K.list,ke=R?.cars.get(xe);if(Xa(K,ke?.cars))E.push([xe,ke.b]),Xe[Ve++]=xe,Xe[Ve++]=ke;else{const ie=$a(K);E.push([xe,ie]),Xe[Ve++]=xe,Xe[Ve++]={b:ie,cars:K.a.slice(0,K.n)}}}const D=!(d&&!r&&Y.covered<3&&Math.abs(u-e.low-3.2)<=ut);O.live+=I.length;const J={x:k,y:u,z:y,low:r,far:d,skipUp:S,rule:Y.covered,sight:Y.sight,firm:D,gs:Qa(R?.gs),blocks:E,live:I,cars:Ja(R?.cars)};return ba(),e.deep=J}let to=-1e9,st=0,Ze=0,rt=0,na=null,ia=0;const ao=s.far[3],sn=s.mid[3],oo=(e,r,d=!0)=>d&&r===2?M[e]:B[e];function no(e,r,d){if(!e.fixed&&Y.shadeKept&&so){qt[yt++]=e,e.inMap=d,e.away=r;return}d===0&&e.fixed&&r>=s.near[3]&&(d=gt);const k=oo(e.type,d,e.fixed);k.cast[d][k.castN[d]++]=e}function sa(e,r,d,k){d<3&&!ve(e)&&!(e.spec.motorcycle&&e.riderPose[2]<0)&&no(e,r,d),k&&ro(e,r)}function rn(){yt>io&&(qt.length=yt,qt.sort((e,r)=>e.away-r.away),yt=io);for(let e=0;e<yt;e++){const r=qt[e],d=B[r.type],k=r.inMap?d.runs:d.run;k.push(r.matrix,r),Ht(k.sorting.at)}}const io=320,qt=[];let yt=0,so=!1;const ln=Xn(n,(e,r)=>{for(let d=0;d<yt;d++){const k=qt[d],u=k.spec;if(r===2&&!k.inMap)continue;const y=(u.tall??u.height)/2,R=(u.front+u.end)/2,S=k.matrix;e(S[12]+S[4]*y+S[8]*R,S[13]+S[5]*y+S[9]*R,S[14]+S[6]*y+S[10]*R,Math.hypot(u.front-u.end,u.width,y*2)/2+.35)}},{wide:!0});function ro(e,r){const d=e.fixed?M[e.type]:B[e.type],k=e.fixed?s:l;if(e.spec.motorcycle){for(const E of ss)r>k[E][0]&&r<k[E][3]&&d[E].push(e.matrix,e,e.riderPose);r<It&&!e.airborne&&q.push(Ia(e),e);return}if(r<k.near[3]){if(e.door>.005){const E=dt(e.type),D=E.hinge;E.body.push(e.matrix,e),ot.fromArray(e.matrix).multiply(Bt.makeRotationY(-e.door).setPosition(D[0],D[1],D[2])),E.door.push(ot.elements,e)}else d.near.push(e.matrix,e);qa(e)}r>k.mid[0]&&r<k.mid[3]&&d.mid.push(e.matrix,e);const u=r>k.low[0]&&r<k.low[3],y=r>k.far[0],R=r>k.low[0]&&e.under&&Y.covered<3&&!ce.has(e.garage),S=R&&y&&Ze-e.y<3.2&&e.y-(ae.get(e.garage)?.y0??e.y)>1,I=R&&(u||y&&!S)&&(Y.covered===2||Y.sight&&$(e,st,Ze,rt));u&&!I&&d.low.push(e.matrix,e),y&&!(I||S)&&d.far.push(e.matrix,e),r<It&&!e.airborne&&q.push(Ia(e),e)}function fn(e,r){const d=r>s.low[0]&&r<s.low[3],k=r>s.far[0];if(!d&&!k)return 0;const u=e.under&&Y.covered<3&&!ce.has(e.garage),y=u&&k&&Ze-e.y<3.2&&e.y-(ae.get(e.garage)?.y0??e.y)>1,R=u&&(d||k&&!y)&&(Y.covered===2||Y.sight&&$(e,st,Ze,rt));return(d&&!R?1:0)|(k&&!(R||y)?2:0)}function dn(e,r){const d=e.live.length;(!e.sig||e.sig.length!==d)&&(e.sig=d?new Uint8Array(d).fill(255):Xo,e.liveBlocks=null);let k=!!e.liveBlocks;for(let y=0;y<d;y++){const R=fn(e.live[y],r);R!==e.sig[y]&&(e.sig[y]=R,k=!1)}if(!k){pa();for(let R=0;R<d;R++){const S=e.live[R],I=M[S.type];e.sig[R]&1&&qe(I.low,S),e.sig[R]&2&&qe(I.far,S)}let y=Zo;if(mt){y=[];for(let R=0;R<mt;R++)y.push([wt[R].list,$a(wt[R])])}ba(),e.liveBlocks=y,O.liveMade++}const u=e.liveBlocks;for(let y=0;y<u.length;y++)u[y][0].keep(u[y][1])}function lo(e,r){const d=M[e.type],k=r>s.low[0]&&r<s.low[3],u=r>s.far[0];if(!k&&!u)return;const y=e.under&&Y.covered<3&&!ce.has(e.garage),R=y&&u&&Ze-e.y<3.2&&e.y-(ae.get(e.garage)?.y0??e.y)>1,S=y&&(k||u&&!R)&&(Y.covered===2||Y.sight&&$(e,st,Ze,rt));k&&!S&&d.low.push(e.matrix,e),u&&!(S||R)&&d.far.push(e.matrix,e)}const cn=(e,r)=>{st>e.x0-12&&st<e.x1+12&&rt>e.z0-12&&rt<e.z1+12&&Ze>e.y0-6&&Ze<e.y1+14&&ce.add(r)};function hn(e){if(e.hidden)return;const r=e.x-st,d=e.y-Ze,k=e.z-rt,u=Mt(r,d,k);if(u>ao)return;const y=!na||Lt(na,r,d,k,u,6),R=Kt(e.x,e.y,e.z,Dt);if(!e.fixed){(y||R<3)&&Ye(e);const S=e.lights,I=e.lamps;I[0]=ya(I[0],S.head,6,ia),I[1]=ya(I[1],S.brake,18,ia),I[2]=S.turn,I[3]=ya(I[3],S.reverse,10,ia)}sa(e,u,R,y),y&&!e.fixed&&ee.push(e,u,st,rt)}function un(e){const r=st,d=Ze,k=rt,u=na,y=ao,R=sn,S=e.x-r,I=e.y-d,E=e.z-k,D=Mt(S,I,E);if(D-e.r>y)return;const J=!u||Lt(u,S,I,E,D,e.r),_=Kt(e.x,e.y,e.z,e.r+Dt),K=D+e.r<=y,xe=!Y.cellCasts&&_===0&&Kt(e.x,e.y,e.z,Dt-e.r)!==0,ke=xe||_<3&&D-e.r<s.near[3];if(_<3&&K&&!ke){const ze=Oe(e),fe=_||gt;for(const oe in ze){const Ae=oo(oe,fe);Ae.blocks[fe][Ae.blockN[fe]++]=ze[oe]}}if(!J&&(K&&!ke||_>2))return;const ie=D-e.r>R&&D+e.r<y;if(D-e.r>R&&J&&!ke&&(K||_>2)){const ze=e.draw??=ds(e.list,ae),fe=D>s.low[0]&&D<s.low[3],oe=D>s.far[0];if(Y.keep)for(const we in ze.by){const X=ze.by[we];fe&&M[we].low.keep(X),oe&&M[we].far.keep(X)}else for(const we in ze.by){const X=ze.by[we];fe&&M[we].low.fillAll(X),oe&&M[we].far.fillAll(X)}let Ae=!1;if(ce.size){for(const we of ze.ids)if(ce.has(we)){Ae=!0;break}}if(Y.keep&&!Ae){const we=on(ze,fe,oe,r,d,k);if(we){const X=we.blocks;for(let Ce=0;Ce<X.length;Ce++)X[Ce][0].keep(X[Ce][1]);if(Y.liveKept)dn(we,D);else for(let Ce=0;Ce<we.live.length;Ce++)lo(we.live[Ce],D);return}}for(let we=0;we<ze.covered.length;we++)sa(ze.covered[we],D,3,!0);if(!fe&&oe&&Y.covered<3&&!Ae&&d-ze.low<3.2)return;for(let we=0;we<ze.up.length;we++)sa(ze.up[we],D,3,!0);return}const Pe=!ie&&J&&Y.keep?tn(e,r,d,k,u):null;if(Pe&&!Pe.live){const ze=Pe.blocks;for(let fe=0;fe<ze.length;fe++)ze[fe][0].keep(ze[fe][1]);for(let fe=0;fe<Pe.loose.length;fe++){const oe=Pe.loose[fe],Ae=Mt(oe.x-r,oe.y-d,oe.z-k);Ae<=y&&(!u||Lt(u,oe.x-r,oe.y-d,oe.z-k,Ae,6))&&ro(oe,Ae)}for(let fe=0;fe<Pe.covered.length;fe++){const oe=Pe.covered[fe],Ae=Mt(oe.x-r,oe.y-d,oe.z-k);Ae<=y&&(!u||Lt(u,oe.x-r,oe.y-d,oe.z-k,Ae,6))&&lo(oe,Ae)}if(!(K&&!ke))for(let fe=0;fe<e.list.length;fe++){const oe=e.list[fe];if(oe.hidden)continue;const Ae=Mt(oe.x-r,oe.y-d,oe.z-k),we=xe?Kt(oe.x,oe.y,oe.z,Dt):_;Ae<=y&&we<3&&!ve(oe)&&no(oe,Ae,we)}return}for(let ze=0;ze<e.list.length;ze++){const fe=e.list[ze];if(fe.hidden)continue;const oe=ie?D:Mt(fe.x-r,fe.y-d,fe.z-k);oe<=y&&sa(fe,oe,xe?Kt(fe.x,fe.y,fe.z,Dt):K&&!ke?3:_,J&&(ie||!u||Lt(u,fe.x-r,fe.y-d,fe.z-k,oe,6)))}}function mn(e,r,d=0,k=!1){if(k)to=performance.now();else if(performance.now()-to<250)return;if(!he.size){if(b){for(const I of[...V,j,...L.map(E=>[E.body,E.door]),[q]])for(const E of I)E.begin(),E.end();ee.begin(e,e.view?.fullHeight??e.userData?.height),ee.end()}return}if(!b){if(!z)return;re()}e.updateMatrixWorld();const u=e.matrixWorld.elements[12],y=e.matrixWorld.elements[13],R=e.matrixWorld.elements[14];f.uViewer.value.set(u,y,R);const S=gn(e);f.uTime.value=d%1e3,Ni(nt.place.lat,nt.place.lon),st=u,Ze=y,rt=R,na=S,ia=r;for(let I=0;I<P.length;I++){const E=P[I],D=V[I];for(let J=0;J<D.length;J++)D[J].begin();E.castN.fill(0),E.blockN.fill(0)}for(let I=0;I<j.length;I++)j[I].begin();for(let I=0;I<L.length;I++)L[I].body.begin(),L[I].door.begin();q.begin(),ee.begin(e,e.view?.fullHeight??e.userData?.height),ce.clear(),ne[0]=ne[1]=2e4,jt=0,ae.forEach(cn),yt=0,so=Zn.on,te.forEach(hn),ue.forEach(un),rn();for(let I=0;I<P.length;I++){const E=P[I];if(!Y.shadeKept){const D=E.shadowOld.sorting,J=E.shadeOld.sorting;for(const _ of[0,gt]){for(let K=0;K<E.castN[_];K++){const xe=E.cast[_][K];E.shadowOld.push(xe.matrix,xe)}for(let K=0;K<E.blockN[_];K++)E.shadowOld.fill(E.blocks[_][K].m)}D.counts[0]=E.shadowOld.count,D.counts[1]=D.counts[2]=J.counts[0]=0;for(const _ of[gt,0,1,2]){for(let K=0;K<E.castN[_];K++){const xe=E.cast[_][K];E.shadeOld.push(xe.matrix,xe)}for(let K=0;K<E.blockN[_];K++)E.shadeOld.fill(E.blocks[_][K].m);(_===1||_===2)&&(J.counts[_]=E.shadeOld.count)}Ht(D.at),Ht(J.at);continue}for(let D=0;D<E.castN[0];D++){const J=E.cast[0][D];E.shadow.push(J.matrix,J)}for(let D=0;D<E.blockN[0];D++)E.shadow.keep(E.blocks[0][D]);Ht(E.shadow.sorting.at);for(let D=0;D<=gt;D++){const J=E.shades[D];for(let _=0;_<E.castN[D];_++){const K=E.cast[D][_];J.push(K.matrix,K)}for(let _=0;_<E.blockN[D];_++)J.keep(E.blocks[D][_]);Ht(J.sorting.at)}for(let D=0;D<=gt;D++)for(let J=0;J<E.blockN[D];J++)E.blocks[D][J]=null}for(let I=0;I<V.length;I++)for(let E=0,D=V[I];E<D.length;E++)D[E].end();for(let I=0;I<j.length;I++)j[I].end();for(let I=0;I<L.length;I++)L[I].body.end(),L[I].door.end();q.end(),ee.end(),O.written=Vo}const Lt=(e,r,d,k,u,y)=>(e[4]&&(u=tt(r,k)),u<y*1.2||Math.acos(Math.max(-1,Math.min(1,(r*e[0]+d*e[1]+k*e[2])/u)))-Math.asin(y/u)<e[3]),He=[0,0,0,0];function gn(e){const r=i();if(!r||!e.fov)return null;const d=e.matrixWorld.elements,k=Math.tan(e.fov*Math.PI/360),u=Math.atan(k*tt(1,e.aspect))+.16;if(He[4]=r==="mirror",He[4]){const y=tt(d[8],d[10]);if(y<.01||e.view?.enabled||e.filmOffset||e.zoom<1)return null;const R=-d[8]/y,S=-d[10]/y;let I=0;for(let E=-1;E<=1;E+=2)for(let D=-1;D<=1;D+=2){const J=-d[8]+k*(E*e.aspect*d[0]+D*d[4]),_=-d[10]+k*(E*e.aspect*d[2]+D*d[6]),K=J*R+_*S;if(K<=0)return null;I=Math.max(I,Math.atan2(Math.abs(J*S-_*R),K))}return He[0]=R,He[1]=0,He[2]=S,He[3]=Math.ceil(I*40)/40+.01,He}return u>1.45?null:(He[0]=-d[8],He[1]=-d[9],He[2]=-d[10],He[3]=u,He)}function vn(e){const r=[],d=Sn(Wo(nt.place.lat,nt.place.lon))[2];for(let k=0;k<e.count;k++){const u=k*qn,y=e.data;if(ht.has(bt(y[u],y[u+2])))continue;const R=Math.abs(Math.sin(y[u]*91.7+y[u+2]*47.3))*1e4%1,S=Rn(fa[Math.round(y[u+7])]??"sedan",R,d),I=y[u+4]>1.5,E=y[u+11],D=Ut({type:S,x:y[u],y:y[u+1],z:y[u+2],yaw:y[u+3],pitch:I?0:E,roll:I?E:0,paint:[y[u+8],y[u+9],y[u+10]],fixed:!0});D.parked=!0,D.park=y[u+5]>1.5?Math.round(y[u+5]):1,D.chance=Math.abs(Math.sin(y[u]*12.9898+y[u+2]*78.233))*43758.5453%1,D.hidden=!Ao(D,zo);const J=R*17.3%1;if(J<.34&&!_e[S].trailer&&(D.steer=(J<.17?-1:1)*(.08+R*131.7%1*.36)),D.lamps[2]=.25,I){D.garage=y[u+4],D.under=y[u+6]>1.5;let _=ae.get(D.garage);_||ae.set(D.garage,_={id:D.garage,x0:D.x,x1:D.x,z0:D.z,z1:D.z,y0:D.y,y1:D.y,n:0,v:0,cars:new Set,grid:null}),_.cars.add(D),_.v++,_.x0=Math.min(_.x0,D.x),_.x1=Math.max(_.x1,D.x),_.z0=Math.min(_.z0,D.z),_.z1=Math.max(_.z1,D.z),_.y0=Math.min(_.y0,D.y),_.y1=Math.max(_.y1,D.y),_.n++}Ft(D),r.push(D)}return r}function pn(e){zo=e;const r=[];for(const d of ue.values()){let k=!1;for(const u of d.list){const y=!Ao(u,e);y!==u.hidden&&!u.owner&&(u.hidden=y,r.push(u),k=!0)}k&&(d.blocks=d.draw=d.pic=null,je++)}return r}function bn(e,r){return ue.get(`${Math.floor(e/De)},${Math.floor(r/De)}`)?.list.find(k=>(k.x-e)**2+(k.z-r)**2<.8)??null}const fo={group:a,tiers:M,rule:Y,stood:null,stats:O,garages:ae,atGarage:ce,add:Ut,remove:Wt,update:mn,addPacket:vn,loading:T,prime(){!b&&z&&N&&re()},hourly:pn,parkedAt:bn,parkedNear:ct,get changes(){return je},pose:Ye,cars:he,bands:s,traffic:B,take:qo,putBack:Ho,taken:(e,r)=>ht.has(bt(e,r)),forget:()=>ht.clear(),removePacket(e){e.forEach(Wt)},counts(){return Object.fromEntries(Object.entries(M).map(([e,r])=>[e,[r.near.count,r.mid.count,r.low.count+(r.low===B[e].low?0:B[e].low.count),r.far.count+(r.far===B[e].far?0:B[e].far.count)]]))},dusted(e){e.cell&&(e.cell.draw=e.cell.pic=null)},wreck(e){e.cell&&(e.cell.blocks=e.cell.draw=e.cell.pic=null),e.wear[3]=Fn(e.wear[3],Math.max(e.wear[3]%256,.5)),e.wear[0]=Math.max(e.wear[0],.45),e.wear[1]=Math.max(e.wear[1],.5),e.lights.head=e.lights.brake=e.lights.turn=e.lights.reverse=0,e.lamps.fill(0),e.wrecked=!0},dispose(){for(const e of V)for(const r of e)r.dispose();for(const e of Object.values(A))e.dispose();for(const e of Ie.values())e.body.dispose(),e.door.dispose();w.dispose(),le.dispose(),Z.low.dispose(),Z.far.dispose(),q.dispose(),U.map.dispose(),U.dispose(),ee.dispose(),t.remove(a);for(const e of[...Object.values(g),...Object.values(C)])e.dispose();for(const e of Object.values(p))e.dispose();v.dispose(),ln()}};return fo}export{wi as S,Os as a,Ai as b,xi as c,go as d,Ds as e,Go as f,Ga as g,Is as h,Es as i,_e as j,Ts as k,Ls as l,ei as m,Ns as o,Ct as p,Bs as r,Wo as s};
