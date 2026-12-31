import{S as vt,M as pe,L as gt,f as pn,t as bn,a as xn,c as wn,d as yn,p as wa,m as kn,e as Mn}from"./motorcycle-DmJ5SEfg.js";import{f as Bt,S as Qt,l as Ao,T as fa,p as An}from"./specs-BYVJg54u.js";import{w as Jt,L as Ba,f as $t,m as it,M as zn,G as ca,g as zo,V as ft,q as Qe,u as Rn,e as Cn,k as Sa,p as Na,j as ua,au as Pn,x as Ta,aW as co,aX as Ln,P as Ro,I as da,S as On,a as Co,aY as In,Q as En,E as Nn,D as Dn,B as yt}from"./three.core-0wE2x8gy.js";import{s as Bn}from"./shares-BBWNBqlx.js";import{c as St,s as Nt,h as tt,e as kt,d as ya}from"./math-Bz02kmtk.js";import{e as nt}from"./environment-Dkqi76Ix.js";import{A as Sn}from"./add-light-BplbJrIS.js";import{W as Tn,a as _n,c as Un}from"./wear-Bf5rALqt.js";import{a as Wn,l as Fn,s as Gn}from"./local-sky-OKdTN_hJ.js";import{S as jn}from"./packets-Bw0wcdxO.js";import{d as qt,p as Vn,s as qn,i as Ht,b as ho,e as Hn}from"./cascades-CbZmjEPb.js";import{m as Kn,l as Yn}from"./moving-ZrHN31ds.js";import{H as Xn,O as Zn}from"./sun-7v1nWVml.js";import{t as Qn}from"./casters-BYVTthXg.js";function Jn(t,o,i){return o.rank??=t.id,t.kin={family:o,own:i},t}const uo=t=>t.kin?t.kin.family.rank:t.id;function Cs(t,o){return t.groupOrder-o.groupOrder||t.renderOrder-o.renderOrder||uo(t.material)-uo(o.material)||t.material.id-o.material.id||t.materialVariant-o.materialVariant||t.z-o.z||t.id-o.id}const Kt={five:[5,.36,.3],six:[6,.4,.34],multi:[10,.34,.3],steel:[8,.62,.7],cap:[7,.5,.62],split:[10,.2,.19]},sa={cast:[.52,.53,.55,0,.32,.78],cap:[.33,.335,.345,0,.42,.5],split:[.42,.43,.44,0,.24,.85]};function Po(t,o="near",i=1){const a=new vt,n=t.radius,f=n*.31,d=n*.67,s=f*(i*2-1);if(o!=="near"){const b=o==="least",R=o==="low"||b,T=b?6:R?8:12,D=(ce,K,E)=>[ce,Math.sin((K+.5)/T*Math.PI*2)*E,Math.cos((K+.5)/T*Math.PI*2)*E],B=(ce,K)=>Array.from({length:T},(E,U)=>D(ce,U,K)),le=[.14,.145,.15,0,.45,.5],Z=B(f,n*.985),re=B(-s,n*.985);R&&at(a,Z,pe.rubber),(!R||i>1)&&at(a,re,pe.rubber,[-1,0,0]);const _=a.count;for(let ce=0;ce<T;ce++){const[,K,E]=Z[ce],U=K/(n*.985),G=E/(n*.985);a.vertex(-s,K,E,pe.rubber,0,[0,U,G]),a.vertex(f,K,E,pe.rubber,0,[.6,.8*U,.8*G]),R||a.vertex(f*.96,d*U,d*G,pe.rubber,0,[1,0,0])}const $=R?2:3;for(let ce=b?2:0;ce<T;ce++){const K=_+ce*$,E=_+(ce+1)%T*$;a.quad(K,K+1,E+1,E),R||a.quad(K+1,K+2,E+2,E+1)}const q=sa[t.wheel]??sa.cast,[he,te,ue]=Kt[t.wheel]??Kt.five,ae=(te+ue)/2;if(!R&&t.wheel!=="steel"&&t.wheel!=="freight"){const ce=f*.96,K=[pe.dark,q],E=K.map(G=>a.vertex(ce,0,0,G,0,[1,0,0])),U=Math.PI/he;for(let G=0;G<he*2;G++){const me=G%2,ne=me?1-ae:ae,de=(G-ne)*U,be=(G+ne)*U,ge=K[1-me];a.tri(E[1-me],a.vertex(ce,Math.sin(be)*d,Math.cos(be)*d,ge,0,[1,0,0]),a.vertex(ce,Math.sin(de)*d,Math.cos(de)*d,ge,0,[1,0,0]))}}else at(a,B(f*(R?1.02:.96),d),le);return a}const r=30,m=Array.from({length:r},(b,R)=>[Math.sin(R/r*Math.PI*2),Math.cos(R/r*Math.PI*2)]);function p(b){for(let R=0;R<b.length;R++){const[T,D,B,le,Z]=b[R],re=Math.hypot(B,le),_=a.count;for(const[$,q]of m)a.vertex(T*f,$*D,q*D,Z,0,[B/re,le*$/re,le*q/re]);if(R)for(let $=0;$<r;$++){const q=_+$,he=_+($+1)%r;a.quad(q-r,q,he,he-r)}}}const g=[.024,.024,.025,0,.73,0];p([[-1,d*1.02,-1,-.08,pe.rubber],[-1.04,n*.86,-1,.13,pe.rubber],[-.82,n*.985,-.28,1,pe.rubber],[0,n,0,1,pe.rubber],[.82,n*.985,.28,1,pe.rubber],[1.04,n*.86,1,.14,g],[.98,d*1.06,1,-.23,g],[.86,d,.42,-1,pe.under]]);const[C,h,x]=Kt[t.wheel]??Kt.five,w=t.wheel==="steel",v=w?[.3,.3,.31,0,.5,.5]:sa[t.wheel]??sa.cast;if(p([[.86,d,1,.12,w?v:pe.chrome],[.82,d*.93,.68,-.74,v],[-.2,d*.9,.05,-1,pe.dark]]),Mt(a,-f*.1,d*.92,14,pe.dark),t.wheel==="freight"){const b=(T,D,B)=>[T*f,d*D*Math.sin(B),d*D*Math.cos(B)],R=[.29,.305,.32,0,.37,.71];Mt(a,f*.54,d*.52,20,R),Mt(a,f*.59,d*.25,12,pe.dark),Mt(a,f*.64,d*.19,10,v);for(let T=0;T<10;T++){const D=Math.PI/10,B=2*D*T,le=[b(.535,.51,B-D),b(.535,.51,B+D),b(.83,.96,B+D),b(.83,.96,B-D)],Z=[b(.62,.61,B-.13),b(.62,.61,B+.13),b(.73,.8,B+.11),b(.73,.8,B-.11)];for(let re=0;re<4;re++){const _=(re+1)%4;at(a,[le[re],le[_],Z[_],Z[re]],R)}at(a,[b(.58,.33,B-.14),b(.58,.33,B+.14),b(.62,.43,B+.11),b(.62,.43,B-.11)],pe.dark)}return a}Mt(a,f*.1,d*.5,12,[.2,.2,.21,0,.4,.8]);const k=Math.PI*2/C,z=v.map((b,R)=>R<3?b*.42:b),P=v.map((b,R)=>R<3?b*.16:b),V=(b,R,T)=>[T*f,Math.sin(R)*b*d,Math.cos(R)*b*d];function j(b){for(let R=1;R<b.length;R++){const T=b[R-1],D=b[R],B=(T[1]+D[1])/2,le=[1,0,0],Z=(re,_,$)=>V(re[0],re[1]+_*re[2]/re[0],re[3]+$);at(a,[Z(T,-.62,0),Z(T,.62,0),Z(D,.62,0),Z(D,-.62,0)],v,le);for(const re of[1,-1]){const _=[.4,Math.sin(B+re*1.57),Math.cos(B+re*1.57)];at(a,[Z(T,re*.62,0),Z(T,re,-.09),Z(D,re,-.09),Z(D,re*.62,0)],z,_),at(a,[Z(T,re,-.09),Z(T,re*1.05,-.42),Z(D,re*1.05,-.42),Z(D,re,-.09)],P,[0,_[1],_[2]])}}}const O=b=>b*k/2;for(let b=0;b<C;b++){const R=b*k;if(t.wheel==="five"||!Kt[t.wheel]){j([[.2,R,.13,.7],[.5,R,.085,.7]]);for(const T of[1,-1])j([[.46,R+T*.075,.05,.7],[.74,R+T*.2,.048,.74],[.95,R+T*.27,.06,.86]])}else if(t.wheel==="split"){const T=(b>>1)*k*2+(b%2?.62:0)*k;j([[.2,T,.045,.7],[.6,T,.042,.71],[.95,T+(b%2?.05:-.05),.05,.86]])}else j(w?[[.3,R,O(.2),.66],[.62,R,O(.3),.8],[.94,R,O(.62),.72]]:[[.2,R,Math.min(.12,O(h)*.3),.7],[.58,R,O(h)*.36,.69],[.95,R,O(x)*.72,.86]])}Mt(a,f*.71,d*.27,14,v);for(let b=0;b<5;b++){const R=(b+.5)*Math.PI*.4,T=V(.185,R,.722);at(a,Array.from({length:6},(D,B)=>[T[0],T[1]+Math.sin(B*1.047)*d*.042,T[2]+Math.cos(B*1.047)*d*.042]),pe.dark)}return Mt(a,f*.745,d*.125,12,w?pe.dark:pe.gloss),a}function at(t,o,i,a=[1,0,0]){const[n,f,d]=o,s=f.map((p,g)=>p-n[g]),r=d.map((p,g)=>p-n[g]),m=[s[1]*r[2]-s[2]*r[1],s[2]*r[0]-s[0]*r[2],s[0]*r[1]-s[1]*r[0]];t.face(m[0]*a[0]+m[1]*a[1]+m[2]*a[2]<0?o.toReversed():o,i)}function Mt(t,o,i,a,n){at(t,Array.from({length:a},(f,d)=>[o,Math.sin(d/a*Math.PI*2)*i,Math.cos(d/a*Math.PI*2)*i]),n)}const Te=384,$n={seamA:0,seamB:1,glass:2,trim:3,lamp:4,amber:5,bright:6,second:7},At=.05,Lo=[[2,2,382,128],[2,134,382,204],[2,210,188,382],[196,210,382,382]];function Oo(t){const o=t.rear-At,i=t.front+At,a=t.height+At,n=t.width/2+At,f=[[o,0,i,a],[o,-At,i,n],[-At,0,n,a],[-At,0,n,a]];return{reach:Math.max(.04,(i-o)/380*2.6),range:f}}function ei(t,o,i,a,n,f){const[d,s,r,m]=t.range[o],[p,g,C,h]=Lo[o],x=o<2?i:n,w=o===1?n:a;return f[0]=(p+(x-d)/(r-d)*(C-p))/Te,f[1]=(g+(w-s)/(m-s)*(h-g))/Te,f}function ke(t,o,i=3){const a=[],n=t.length;return t.forEach((f,d)=>{const s=t[(d+n-1)%n],r=t[(d+1)%n],m=Math.hypot(s[0]-f[0],s[1]-f[1]),p=Math.hypot(r[0]-f[0],r[1]-f[1]),g=Math.min(typeof o=="number"?o:o[d],m*.48,p*.48);if(g<.002){a.push(f);return}const C=[f[0]+(s[0]-f[0])/m*g,f[1]+(s[1]-f[1])/m*g],h=[f[0]+(r[0]-f[0])/p*g,f[1]+(r[1]-f[1])/p*g];for(let x=0;x<=i;x++){const w=x/i,v=1-w;a.push([C[0]*v*v+f[0]*2*v*w+h[0]*w*w,C[1]*v*v+f[1]*2*v*w+h[1]*w*w])}}),a}function ti(t){const o=Oo(t),i=o.reach,a=new Uint8Array(Te*Te*8),n={side:0,top:1,front:2,rear:3};function f(s,r,m){const p=typeof m[0][0]=="number"?[m]:m,g=p.flat(),C=n[s],[h,x,w,v]=o.range[C],[k,z,P,V]=Lo[C],j=(w-h)/(P-k),O=(v-x)/(V-z),b=g.length;let R=1/0,T=1/0,D=-1/0,B=-1/0;for(const[ne,de]of g)R=Math.min(R,ne),T=Math.min(T,de),D=Math.max(D,ne),B=Math.max(B,de);const le=Math.max(k-2,Math.floor(k+(R-i-h)/j)),Z=Math.min(P+1,Math.ceil(k+(D+i-h)/j)),re=Math.max(z-2,Math.floor(z+(T-i-x)/O)),_=Math.min(V+1,Math.ceil(z+(B+i-x)/O)),$=r>3?Te*Te*4:0,q=r&3,he=new Float64Array(b),te=new Float64Array(b),ue=new Float64Array(b),ae=new Float64Array(b),ce=new Float64Array(b),K=new Int32Array(b);let E=0;for(const ne of p)ne.forEach((de,be)=>{he[E+be]=de[0],te[E+be]=de[1],K[E+be]=E+(be+ne.length-1)%ne.length}),E+=ne.length;for(let ne=0;ne<b;ne++){const de=K[ne];ue[ne]=he[de]-he[ne],ae[ne]=te[de]-te[ne],ce[ne]=1/(ue[ne]*ue[ne]+ae[ne]*ae[ne]||1e-12)}const U=Z-le+1,G=new Float64Array(Math.max(0,U)),me=new Uint8Array(Math.max(0,U)+1);for(let ne=re;ne<=_;ne++){const de=x+(ne+.5-z)*O;G.fill(i*i*1.01),me.fill(0);for(let ge=0;ge<b;ge++){const F=K[ge],J=he[ge],Q=te[ge],se=ue[ge],H=ae[ge],ve=Q+H;if(Q>de!=te[F]>de){const Ne=se*(de-Q)/H+J;let je=Math.max(0,Math.min(U,Math.ceil((Ne-h)/j+k-.5)-le));me[je]^=1}const Oe=Math.min(Q,ve),Ie=Math.max(Q,ve);if(de<Oe-i||de>Ie+i)continue;let ze=0,dt=1;if(Ie-Oe>1e-9){const Ne=(de-i-Q)/H,je=(de+i-Q)/H;ze=Math.max(0,Math.min(Ne,je)),dt=Math.min(1,Math.max(Ne,je))}const Ye=J+se*ze,Tt=J+se*dt,_t=Math.max(0,Math.floor((Math.min(Ye,Tt)-i-h)/j+k-.5)-le),Ut=Math.min(U-1,Math.ceil((Math.max(Ye,Tt)+i-h)/j+k-.5)-le);for(let Ne=_t;Ne<=Ut;Ne++){const je=h+(Ne+le+.5-k)*j-J,Wt=de-Q;let ct=(je*se+Wt*H)*ce[ge];ct=ct<0?0:ct>1?1:ct;const Ft=je-se*ct,ht=Wt-H*ct,pt=Ft*Ft+ht*ht;pt<G[Ne]&&(G[Ne]=pt)}}let be=0;for(let ge=0;ge<=U;ge++)be^=me[ge];for(let ge=le;ge<=Z;ge++){be^=me[ge-le];const F=be===1,J=Math.sqrt(G[ge-le])*(F?1:-1),Q=$+(ne*Te+ge)*4+q,se=Math.max(1,Math.min(255,Math.round(128+J/i*127)));(r<2?!a[Q]||Math.abs(se-128)<Math.abs(a[Q]-128)||F&&a[Q]<128:se>a[Q])&&(a[Q]=se)}}}return{data:a,layout:o,add:(s,r,m)=>{const p=$n[r];if(f(s,p,m),s!=="side"){const g=s==="top"?([C,h])=>[C,-h]:([C,h])=>[-C,h];f(s,p,typeof m[0][0]=="number"?m.map(g):m.map(C=>C.map(g)))}}}}const ai="cars-r13.bin",oi="cars-r13-sides.webp",ni="cars-r13-coats.webp",_a=Object.keys(pe),Io=_a.length,ii=Io+1,si=14,Eo=15,ri=21,li={paint:[-1.1,0],black:[-1.1,1],glass:[-1.2,.2],mesh:[-1.28,0],slats:[-1.28,1],lampDark:[-1.36,0],lamp:[-1.36,0],red:[-1.44,1]};let Ua=null,ka=null,No=null,Do=null;function fi(t){const o=new DataView(t);if(o.getUint32(0,!1)!==1381188145)throw new Error("not a file of forged bodies");const i=o.getUint32(4,!0),a=JSON.parse(new TextDecoder().decode(new Uint8Array(t,8,i))),n=8+i;return Ua={buffer:t,at:n,head:a}}function Bo(t="assets/game/"){if(ka||typeof document>"u")return ka??Promise.resolve();const o=a=>fetch(new URL(t+a,document.baseURI)).then(n=>{if(!n.ok)throw new Error(n.status);return n}),i=a=>o(a).then(n=>n.blob()).then(n=>createImageBitmap(n,{premultiplyAlpha:"none",colorSpaceConversion:"none"}));return ka=Promise.all([o(ai).then(a=>a.arrayBuffer()).then(fi),i(oi).then(a=>{No=a}),i(ni).then(a=>{Do=a})]).catch(a=>{console.warn(`forged bodies: ${a.message}`)})}const di=()=>No,ci=()=>Do,hi={police:"cuvl"},Wa=t=>Ua?.head[hi[t]??t]??null;function ui(t,o,i,a){const n=_a.indexOf("red"),f=[[9,-9],[9,-9]],d=p=>[t[p*3+1],Math.abs(t[p*3])+t[p*3+2]];for(let p=0;p<a;p++)o[p]===n&&(i[p]===gt.tail||i[p]===Eo)&&d(p).forEach((g,C)=>{f[C]=[Math.min(f[C][0],g),Math.max(f[C][1],g)]});const s=f[0][1]-f[0][0]>.8*(f[1][1]-f[1][0])?0:1,[r,m]=f[s];return p=>Math.max(0,Math.min(1,(d(p)[s]-r)/Math.max(.01,m-r)))}function mi(t,o){const i=Wa(t),a=i?.[o];if(!a)return null;const{buffer:n,at:f}=Ua,d=a.v,s=new Int16Array(n,f+a.p,d*3),r=new Int8Array(n,f+a.n,d*3),m=new Uint8Array(n,f+a.k,d),p=new Uint8Array(n,f+a.l,d),g=new Uint16Array(n,f+a.i,a.t*3),C=new vt,h=new Float64Array(d*3);C.skinned=!0;for(let v=0;v<3;v++)for(let k=0,z=0;k<d;k++)z=z+s[v*d+k]<<16>>16,h[k*3+v]=z*a.q;const x=new Int32Array(d),w=ui(h,m,p,d);for(const v of i.whole?[1]:[1,-1]){for(let k=0;k<d;k++){const z=h[k*3],P=r[k];if(v<0&&z<1e-4&&P===0){x[k]=k;continue}const V=m[k],j=V===Io?"mesh":V===ii?"slats":null,O=j??_a[V];let b=p[k];const R=O==="black"&&o==="near"?null:li[O],T=Math.hypot(P,r[d+k],r[2*d+k])||1;let D=R?R[0]:-1,B=R?R[1]:-1;O==="glass"&&Math.abs(P)<.6*T&&(B=.6),O==="lamp"&&(b===gt.head?B=i.bowl&&o==="near"?2:.3:b===ri?B=.7:b===si?B=1:D=B=-1),O==="red"&&(b===gt.tail&&o==="near"&&!i.whole?B=1:b===gt.tail||b===Eo?B=.45*w(k):D=B=-1),D<-1.32&&(b=0),O==="amber"&&i.bowl&&o==="near"&&h[k*3+2]>0&&(D=-1.36,B=3),v<0&&(b===gt.left||b===gt.right)&&(b=gt.left+gt.right-b),x[k]=C.vertex(v*z,h[k*3+1],h[k*3+2],j?pe.gloss:O==="bed"&&i.livery||pe[O],b,[v*P/T,r[d+k]/T,r[2*d+k]/T]),C.u[x[k]*2]=D,C.u[x[k]*2+1]=B}for(let k=0;k<g.length;k+=3)C.i.push(x[g[k]],x[g[k+(v>0?1:2)]],x[g[k+(v>0?2:1)]])}return C}function So(t,o="near"){const i=Qt[t],a=o==="near",n=o==="far",f=o==="low"||n,d=mi(t,o),s=d??new vt;if(n&&(o="low"),d)pn(s,i,Bt(i),o,Wa(t));else if(i.trailer)bn(s,i,o);else{s.skinned=!0,gi(s,i,a,f,n);const r=Bt(i);xn(s,i,r,o),i.cargo&&wn(s,i,o),i.tractor&&yn(s,i,o)}if(s.compact(),!a){const r=n&&!i.tractor&&!i.trailer?"least":f?"low":"far",m=[];for(const[p,g,C,h]of Fa(i)){const x=m[+h]??=Po(i,r,h?1.9:1);s.append(x,[p,g,C]),s.append(x,[-p,g,C],!0)}}return s}function Fa(t){const o=t.radius,i=t.track/2,a=[[i,o,t.axles[0],!!t.trailer],[i,o,t.axles[1],!!(t.tractor||t.trailer||t.bus||t.cargo)]];return(t.tractor||t.tandem)&&(a[1][2]=t.axles[1]+.65,a.push([i,o,t.axles[1]-.65,!0])),a}function gi(t,o,i,a,n=!1){const f=Bt(o),{half:d,ends:s,top:r,belt:m,wide:p,flank:g,along:C,over:h}=f,{front:x,rear:w,clear:v}=o,k=o.radius,z=k+.062,P=o.axles.filter(E=>E>w),V=i?[0,.07,.17,.34,.52,.66,.755,.83,.93]:a?n?[0]:[0,.55]:[0,.17,.755],j=E=>{let U=o.cabFoot?Ao(o.cabFoot,E,0):v+s(E).lift;if(!a)for(const G of P){const me=E-G;Math.abs(me)<z+1e-6&&(U=Math.max(U,k+Math.sqrt(Math.max(0,z*z-me*me))))}return Math.min(U,m(E)-.08)},O=!!(o.bus||o.tractor),b=n?.55:1,R=E=>o.bed&&!a&&E>o.bed[0]&&E<o.bed[1],T=new Set([w,x]);if((i?[.012,.035,.07,.13,.22]:n?[]:a?[.1]:[.035,.14]).forEach(E=>{T.add(w+E),T.add(x-E)}),!a)for(const E of P){const U=i?12:6;for(let G=0;G<=U;G++)T.add(E+z*Math.cos(Math.PI*G/U));T.add(E+z+.004),T.add(E-z-.004)}if(o.bed)for(const E of o.bed)T.add(E),T.add(E+.004);const D=E=>[...T].every(U=>Math.abs(U-E)>(i?.03:.06));for(const[E]of o.top)(a||i||D(E))&&T.add(E);if(i){const E=o.top.map(U=>U[0]);for(let U=1;U<E.length;U++){const G=E[U]-E[U-1],me=Math.ceil(G/.26);for(let ne=1;ne<me;ne++)T.add(E[U-1]+G*ne/me)}}let B=[...T].sort((E,U)=>E-U).filter((E,U,G)=>U===0||E-G[U-1]>.0025);if(a){const E=[B[0]];for(let U=1;U<B.length-1;U++){const G=E.at(-1),me=B[U+1],ne=B[U],de=(ne-G)/(me-G);Math.abs(r(G)+(r(me)-r(G))*de-r(ne))>(n?.05:.035)&&E.push(ne)}if(E.push(B.at(-1)),o.back&&!o.livery&&(o.bed||o.panes.length>=2)){const U=B.reduce((me,ne)=>r(ne)>r(me)?ne:me),G=[B[0],U,B.at(-1)];for(;G.length<E.length;){let me=-1,ne=0,de=0;for(let be=1;be<G.length;be++){const ge=G[be-1],F=G[be],J=r(ge),Q=(r(F)-J)/(F-ge);for(const se of B)if(se>ge&&se<F){const H=Math.abs(r(se)-J-Q*(se-ge));H>me&&(me=H,ne=se,de=be)}}if(!de)break;G.splice(de,0,ne)}B=G}else B=E}const le=B.map(E=>{const U=r(E),G=m(E),me=j(E),ne=Math.max(.02,U-G),de=Math.min(o.edge,ne*.8),be=U-de,ge=s(E).w,F=V.map((H,ve)=>{const Oe=Math.max(me,Math.min(G-.004*(V.length-ve),v+H*(G-v)));return[ge-g(E,n&&!ve?me+.05:Oe),Oe]});if(O)for(const H of F)H[0]=ge*(H[1]-me<.05?.965:H[1]>G-.05?.985:1);const J=H=>p(E,H);if(F.push([J(G),G]),R(E))F.push(...i?[[ge*.955,U-.03],[ge*.94,U],[ge*.87,U],[ge*.86,U-.015],[ge*.855,.86],[ge*.6,.86],[ge*.3,.86]]:[[ge*.95,U],[ge*.87,U],[ge*.855,.86]]),F.push([0,.86]);else{const H=J(be)-de,ve=Ie=>h(Ie,E);if(i)for(const Ie of[.35,.72,1]){const ze=G+(be-G)*Ie;F.push([J(ze),ze])}else a||F.push([J(be),be]);const Oe=de-o.crown*.4;i?F.push([H+de*.707,Math.min(ve(H)-.001,be+Math.max(.004,Oe)*.66)],[H,ve(H)],[H*.72,ve(H*.72)],[H*.5,ve(H*.5)],[0,U]):a?F.push([H+de*.35,ve(H)-de*.2],[0,U]):F.push([H+de*.3,ve(H)-de*.12],[H*.55,ve(H*.55)],[0,U])}const Q=([H,ve],Oe)=>[H*Oe,ve,C(H*b,ve,E),E,ve,H];return[...F.map(H=>Q(H,1)),...F.slice(0,-1).toReversed().map(H=>Q(H,-1))]}),Z=le[0].length,re=t.count,_=pe.paint;t.grid(le,_);const $=(Z+1)/2,q=i?o.classic?6:10:n?1:a?2:4,he=[];for(const E of[0,le.length-1]){const U=le[E],G=B[E],me=[];for(let ne=0;ne<$;ne++){const[de,be]=U[ne];me.push(Array.from({length:q+1},(ge,F)=>{const J=de*(1-2*F/q);return[J,be,C(J*b,be,G),G,be,Math.abs(J)]}))}t.grid(me,_,{flip:E!==0}),he.push(me[0])}if(vi(t,re),t.smooth(re,t.count,i?.5:.4),t.dress(Oo(o),0,ei,void 0,o.mouth?[o.mouth[3]+.03,o.tails?Math.max(o.tails.y[1],o.tails.Y[1])+.02:0]:null),q>1)for(const E of he){const[U,G]=E,me=E[q],ne=(G[2]-U[2])*(me[0]-U[0])-(G[0]-U[0])*(me[2]-U[2])<0;t.face((ne?E:E.toReversed()).map(de=>de.slice(0,3)),pe.under)}const te=t.count,ue=le[0].length;le.forEach((E,U)=>{const G=B[U],me=P.find(be=>Math.abs(G-be)<=z+.005),ne=me===void 0?0:(me-G)/z,de=-Math.sqrt(Math.max(0,1-ne*ne));for(const be of[E[0],E[ue-1]]){const ge=Math.sign(be[0]);i&&ge<0&&t.vertex(be[0]+.038,be[1]+.012,be[2],pe.under,0,[0,de,ne]),t.vertex(be[0],be[1],be[2],i&&me!==void 0?pe.rubber:pe.under,0,[0,de,ne]),i&&ge>0&&t.vertex(be[0]-.038,be[1]+.012,be[2],pe.under,0,[0,de,ne])}});const ae=i?4:2;for(let E=0;E<le.length-1;E++)for(let U=0;U<ae-1;U++){const G=te+E*ae+U;t.quad(G,G+ae,G+ae+1,G+1)}const ce=o.track/2-(i?.16:.12),K=Math.max(...P.map(()=>k+z-.02),v+.2);if(!a)for(const E of P)t.box(-ce,v-.03,E-z-.02,ce,K,E+z+.02,pe.under,0,"Y");t.box(-d*.72,v-.04,Math.max(w+.25,(P.at(-1)??w)+z),d*.72,v+.05,(P[0]??x)-z,pe.under,0,"Y")}function vi(t,o){let i=0;const a=t.p,n=[];for(let f=0;f<t.i.length;f+=3)if(t.i[f]>=o){const[d,s,r]=[t.i[f]*3,t.i[f+1]*3,t.i[f+2]*3];n.push(f),i+=a[d]*(a[s+1]*a[r+2]-a[s+2]*a[r+1])+a[d+1]*(a[s+2]*a[r]-a[s]*a[r+2])+a[d+2]*(a[s]*a[r+1]-a[s+1]*a[r])}if(i<0)for(const f of n)[t.i[f+1],t.i[f+2]]=[t.i[f+2],t.i[f+1]]}function Ps(t,o,i){const{qx:a,qy:n,qz:f,qw:d}=t,{spec:s,attach:r,staticLen:m,free:p}=o,g=1-2*(a*a+f*f);if(!(g<.5))for(let C=0;C<4;C++){const h=t.wheels[C],x=s.wheels[C];if(!h.contact||!h.known||i>>C&1)continue;const w=r-h.len,v=t.x-h.px+(1-2*(n*n+f*f))*x.x+2*(a*n-f*d)*w+2*(a*f+n*d)*x.z,k=t.z-h.pz+2*(a*f-n*d)*x.x+2*(n*f+a*d)*w+(1-2*(a*a+n*n))*x.z,z=t.y+2*(a*n+f*d)*x.x+2*(n*f-a*d)*x.z,P=h.ny>.94?St(-(v*h.nx+k*h.nz)/h.ny,-.045,.045):0;h.len=St(r+(z-h.py-s.radius-P)/g,m-s.travel-.12,p)}}function pi(t){const a=new Uint8Array(8192*t.length*4);t.forEach((f,d)=>{const s=f.front-f.end,r=(f.front+f.end)/2,m=Fa(f),p=(f.rearInset??0)/s,g=f.trailer?.36:.7-.16*St(((f.clear??.2)-.16)/.3,0,1);for(let C=0;C<128;C++)for(let h=0;h<64;h++){const x=Math.abs((h+.5)/64-.5)*1.5,w=(.5-(C+.5)/128)*1.16,v=x*f.width,k=r+w*s,z=Math.hypot(Math.max(0,x-.29)/.4,Math.max(0,w-.37,-w+p-.37)/.2);let P=(1-Nt(0,1,z))*g;f.motorcycle&&(P*=.68*(1-Nt(.05,.34,x)));for(const[V,j,O,b]of m){const R=b?Math.abs(v-V+j*.32)/.9:Math.abs(v-V)/.55,T=(R*R+(k-O)**2)/(j*j),D=1-Nt(.06,.64,T);P+=(1-P)*(.7*D+.28*(1-Nt(.12,1.68,T)))}a[((d*128+C)*64+h)*4+3]=Math.round((1-(1-P)**1.75)*255)}});const n=new Jt(a,64,128*t.length);return n.magFilter=n.minFilter=Ba,n.needsUpdate=!0,n}const bi=`uniform sampler2D localHeights;uniform vec4 localBox; // what stands about the eye, as heights on a grid (render/local-sky.js)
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
`,xi=`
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
${bi}float egg(vec3 p,vec3 d,vec3 at,vec3 s,out vec3 m) {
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
`,wi=`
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
`,yi=`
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
`,Ls=t=>-.52*Math.tanh(t*6);function ki(t,o){const i=new vt,a=[.027,.045,.067],n=[.014,.019,.023],f=[.026,.029,.034],d=[.126,.045,.035],s=[.012,.014,.017],r=[[.085,-.22,-.29,.072,.072,a],[.06,-.084,-.135,.059,.052,a],[.052,-.068,-.119,.062,.053,a],[.045,-.055,-.108,.049,.045,n],[.038,-.035,-.083,.047,.041,n],[.035,-.032,-.08,.046,.04,d],[.032,-.027,-.075,.043,.038,f],[.024,.002,-.041,.04,.047,f],[.018,.027,-.012,.039,.05,f],[.017,.034,.012,.031,.046,s],[.011,.035,.024,.019,.039,s],[.01,.035,.026,0,0,s]],[m,p]=r,g=[],C=15;for(let x=0;x<C;x++){const w=x/(C-1),v=z=>m[z]+(p[z]-m[z])*w,k=(8e-4*Math.sin(x*2.05+.6)+6e-4*Math.sin(x*3.7))*(.3+.7*w)+1e-6;g.push([v(0),v(1),v(2),v(3),v(4),a.map(z=>z*(1+k*90)),k])}r.splice(0,2,...g);const h=18;i.grid(r.map(([x,w,v,k,z,,P=0],V)=>Array.from({length:h},(j,O)=>{const b=O*Math.PI*2/h,R=P?P*(.35+1.15*Math.cos(b-V*2.4-.5))+.0016*Math.sin(b*2-V*1.3):0;return[x+(k+R)*Math.cos(b),w+(z+R)*Math.sin(b),v+(P?.005*Math.sin(b+.6)+.004*Math.sin(b*2+V*.8):0)]})),x=>r[x][5],{closed:!0}),i.smooth();for(let x=0;x<4;x++){const w=.066-x*.021;wa(i,[-.009,w,.018],[.027-x*.0015,.011,.015],f,{n:7,rows:4})}wa(i,[-.013,.045,-.024],[.018,.032,.019],f,{n:8,rows:5}),wa(i,[-.024,.065,-.012],[.014,.022,.017],f,{n:8,rows:4});for(const x of[-1,1])t.append(i,[x*(o-.005),0,0],x<0)}function Ga(t){const o=Bt(t),[i,a]=t.screen,n=o.belt(t.panes.at(-1)[0]),f=t.bus?2.42:o.top(a)-.075,d=t.bus?1.28:o.top(i),s=d+(f-d)*(t.bus?.49:.56),r=t.width*(t.bus?.275:.212),m=Math.min(a-.135,Math.max(i-1,t.panes.at(-1)[0]+.085));return{x:r,y:s,z:m,belt:n,high:f,low:d,foot:i,head:a}}function mo(t,o){const i=new $t;i.setAttribute("position",new it(t.p,3)),i.setAttribute("normal",new it(t.n,3)),i.setAttribute("color",new it(t.c.filter((n,f)=>f%4!==3),3)),i.setIndex(t.i);const a=new zn(i,o);return a.receiveShadow=!0,a}function Os(t,o,i){const a=new ca,n=new vt,f=new vt,d=new zo({vertexColors:!0,roughness:.66,metalness:.08});d.onBeforeCompile=ae=>{ae.fragmentShader=ae.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
totalEmissiveRadiance += vColor.rgb * .7 * step(.5,max(vColor.r,vColor.b));`)};const{x:s,y:r,z:m}=i,p=t.width/2-.095,{foot:g,head:C,high:h,low:x}=Ga(o),w=m+.58,v=r-.25,k=Math.min(v-.005,x-t.cg-.02),z=g-t.cgz,P=[.075,.087,.098],V=[.021,.024,.029],j=[.52,.74,.79],O=[1,.135,.025],b=(ae,ce,K,E,U,G)=>n.face([[ae+K,ce-E,U],[ae-K,ce-E,U],[ae-K,ce+E,U],[ae+K,ce+E,U]],G);n.box(-p,k-.36,w,p,k,Math.max(z+.08,w+.14),V),b(0,k-.075,p,.008,w-.002,P),b(0,k-.063,p,.0016,w-.003,[.25,.18,.125]);for(let ae=0;ae<18;ae++){const ce=-p+(ae+.5)*p/9;n.box(ce-.026,k,w+.1,ce+.026,k+.003,w+.132,pe.under)}for(let ae=0;ae<4;ae++)b(0,k-.11-ae*.016,.15,.004,w-.005,pe.black);const R=C-t.cgz,T=h-t.cg+.04;n.box(-p,T,R-.12,p,T+.08,R+.035,pe.black);for(const ae of[-1,1]){const ce=ae*p,K=ae*p*o.tumble,E=[[ce,k,z],[ce-ae*.075,k,z],[K-ae*.06,T,R],[K,T,R]];n.face(ae===1?E:E.reverse(),V)}const D=w-.03,B=v-.015;n.box(s-.226,Math.min(k-.1,B-.08),D,s+.226,B+.084,w+.21,pe.black),n.box(s-.235,B+.075,D-.032,s+.235,B+.092,w+.21,P);const le=[];for(const ae of[-1,1]){const ce=s+ae*.102,K=(E,U,G=D-.003)=>[ce+E*Math.sin(U),B+E*Math.cos(U),G];b(ce,B,.096,.074,D-.001,pe.under);for(let E=0;E<=16;E++){const U=-2.2+E*.275,G=U+(E%4?.068:.098);n.face([K(.07,U),K(.07,G),K(E%4?.059:.048,G),K(E%4?.059:.048,U)],E>13?O:j)}le.push({index:n.count,cx:ce}),n.face([K(.007,-Math.PI/2,D-.006),K(.054,0,D-.006),K(.007,Math.PI/2,D-.006)],O)}const Z=o.bus||o.tractor?.194:.168,re=Array.from({length:9},(ae,ce)=>Array.from({length:32},(K,E)=>{const U=E*Math.PI/16,G=ce*Math.PI/4,me=Z+.016*Math.cos(G);return[me*Math.cos(U),me*Math.sin(U),.016*Math.sin(G)]}));f.grid(re,V,{closed:!0}),f.smooth(),f.box(-.066,-.05,-.024,.066,.05,.02,V),f.box(-Z,-.019,-.01,Z,.011,.01,P),f.box(-.019,-Z,-.01,.019,-.045,.01,P),f.box(-.026,-.005,-.026,.026,.005,-.024,pe.alloy);const _=f.i.length;ki(f,Z);const $=f.i.length,q=mo(n,d),he=mo(f,d),te=new ca;te.position.set(s,r-.32,m+.43),te.rotation.x=.32,te.add(he),a.add(q,te);const ue=q.geometry.attributes.position;return{group:a,wheel:he,setHands(ae){he.geometry.setDrawRange(0,ae?$:_)},read(ae,ce){for(let K=0;K<2;K++){const{index:E,cx:U}=le[K],G=-2.2+4.4*St(K?ce/t.engine.redline:ae/65,0,1),me=Math.sin(G),ne=Math.cos(G);ue.setXYZ(E,U-.007*ne,B+.007*me,D-.006),ue.setXYZ(E+1,U+.054*me,B+.054*ne,D-.006),ue.setXYZ(E+2,U+.007*ne,B-.007*me,D-.006)}ue.clearUpdateRanges(),ue.addUpdateRange(le[0].index*3,(n.count-le[0].index)*3),ue.needsUpdate=!0},dispose(){q.geometry.dispose(),he.geometry.dispose(),d.dispose()}}}const Mi="ALARAZCACOCTDCDEFLGAIAIDILINKSKYLAMAMDMEMIMNMOMSMTNCNDNENHNJNMNVNYOHOKORPARISCSDTNTXUTVAVTWAWIWVWY",Ai="V893t29L5Y60a34V164t31L5Y60a34V164t31L5Y60a34V156t39L5Y60a34V156t39L5Y60a34V41U115t39L5Y60a35V39U117t38L6Y59a35V157t37L6Y59a36V42U95T19t37L7Y58a36V41U95T21t36L9Y56a36V30u9U96T22t36L10Y55a36V27u9U98T23t36L12Y53a36V23u10U101T23t36L13Y52a36V23u10U100T24t36L13Y52a37V22u11U98T26j5t30L13Y52a37V22u16U93T26j6t16j14L12Y52n37V20u22U89T26j6t6jt3j21L10Y53n36V20u25U86T27j37L11YL2Y49n36V20u25U4uU80T28j37L14Y49n38V18u25U3u9U69c3T29j36L16Y48n38V18u26Uu6U73c3T28j37L17Y12w35n38V18u33U54g10s9c3T28j36L20Y10w35n38V18u32U54g11s9c3T28j35L21Y3L6Yw35n38V21u29U53g12s9c3T28j35L31w35n38V22u28U51g14s7c5T28j36L30w35n38V24u25U51g15s7c5T28j36L30w35n38V25u24U51g15s6c6T28j36L30w35n38V26u23U52g14s6c6T27j37L30w35n37K12V8K7u23U50g17s4c7T27j37L30w35n37K27u24U36g30s4c7T26j38L30w35n38K26u24U36g30s4c8T25j38L30w35b28n9K27u25U36g29s3c34j38L30w35b36nK28u24U35g30R9cR27j38L30w35b38K29M6u15U35g30R39j37L30w35b38K30M20U32kg32R39j37L30w35b39K30M18U31k3g32R40D21f30q15w35b39K30M17U28h3k27g9F8l2R30D21f30q15w35b40K28M16N12Uh20k28g7F9l3R29D21f30q15w35b40K27M15N14h21k28g7F9l3R29D21f30q15w35b40K25M17N14h21k29dg5F9l5R27D21f30q15w35b41K24M17N14h21k28d4g3F5g5l31D21f30q25E35b31K24M17N14h21k28d5g42D22f30q25E35b31K23M18N14h21k27d6g42D22f30q25E35b32W20KM19N14h21k28d5g42D22f30q25E35b32W21M19N14h21k29d46D22f30q25E35b33W19M20N14h20vk29d48D20f30q25E35O34W19M19N14h20vk27d50D20f30q25E35O35W19M18N14h20v7S18H2d52D19f30q25E35O35W20M17N14h19v8S2v6S10Hd53D19f30q25E35O36W20M16N14h16v16r2vrS9H2d52D19f30q25E35O37W19M16N14Ph14v17r5S8H4d50D20f29q25E35O37W22M13N14P3h10v17r9S6H4d51D20f28q25E35O37W22M13N11P8h8v16r10S6H56D21f26q25E35O37W22M13N11P14hv16r10S8H56D21f25q25E35O37W21M13N10P16v14r14S64D21f24q25E35O37W22M11N8PNP17v13r17S63D22f22q25E35O37W24M9N2PN2PNP21v11r20S2r60D22f21q25E35O37W25M7P30v10r82D24f19q25E35O37W26M6P31v8r84D24f18q25E35O37W26M5P30r3v4r87D25f17q25E35O37W26MP33r96D26f15C25e30i42W27P31r99D26f14C25e30i42W27P29r101D27f13C25e30p5i37W26o5Po33Z92D29f11C25e30p15i27B23W2o39Z94D29f7CfC26e30p15i27B22W3o36Z98D29f6C28e30p15i27B24o35Z101D29f5C28e30p15i28B23o33Z104D30f3C28e30p15i28B22o31Z108D30f2C28e30p15i28B22o30Z110D30fC28e30p15i28B21o29Z8m9Z95D31C28e30p15i28B20X11A13J12m12Z95D31C27e30p15i28B19X12A13J11m19Z89D31C27e30p16i27B19X12A13J13m18Z93D27C26e30p19i24B18X13A14J13m19Z86D31C27e30p22ipi19B18X13A14J14m19Z86D29C28e30p27i3pi5pi2pi3B17X14A14J15m19Z95D19C28e30p42iB17X14A14J16m112D20C28e30p45B14X15A14J17m106D24C29e30p45B14X14A16J17m116D14C28e30p45B14X14A16J18m109D21C27e30p45Q14X14A16J19m114D13C29e30p45Q15X13A16J19m115D12C29e30p45Q15X13A17J19m128C27e30p45Q15X13A17J19m131C24e30p45Q15X13A17J20m133C21e12p63Q14X14A16J157C18e12p64Q12X15A16J161C14e13p63Q11X16A17J163C11e15p62Q10X16A17J190p61Q10X16A17J191p60Q19X7A4I13J193p58Q19X7A5I14J13I179p56Q20X7A5I26JI180p55Q21X6A5I207p55Q40I199p55Q41I199p54Q42I199p59Q46I190p64Q41I191p64Q39I206p90I205p89I206p88I206p88I207p86I209p85I210p85I210p84I210p85I209p85I210p85I210p84I210p85I210p85I212p83I215p79I2136",zi="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz",Da=294,To=126;let Yt=null;function Ri(){if(Yt)return Yt;Yt=new Uint8Array(Da*To);let t=0;for(const[,o,i]of Ai.matchAll(/([A-Za-z])(\d*)/g)){const a=i?+i:1;Yt.fill(zi.indexOf(o),t,t+a),t+=a}return Yt}function _o(t,o){if(t>51&&o<-129)return"AK";if(t<23&&o<-154)return"HI";const i=Math.floor((o+125)*5),a=Math.floor((49.6-t)*5);if(!(i>=0&&a>=0&&i<Da&&a<To))return"";const n=Ri()[a*Da+i];return Mi.slice(n*2,n*2+2)}const Ci=new Set("AK AL AR AZ DE FL GA IN KS KY LA MI MS NC NM OH OK PA SC TN UT WV".split(" ")),It=[.72,.74,.75],Pi=[[It,[.012,.03,.16],[.03,.09,.36],0],[It,[.012,.03,.16],[.045,.17,.42],1],[It,[.012,.05,.03],[.02,.12,.06],2],[It,[.02,.02,.022],[.32,.03,.03],1],[[.5,.62,.72],[.01,.03,.12],[.62,.68,.7],2],[[.74,.5,.09],[.01,.018,.05],[.012,.03,.12],1],[[.7,.66,.46],[.02,.02,.022],[.6,.28,.06],2],[It,[.02,.02,.022],[.04,.2,.12],3]],Li={AZ:6,NM:5,NY:0,NJ:6,MN:4,CO:2,VT:2,NH:2,WA:4,OR:4,UT:6,NV:4,CA:0,TX:7,FL:2,GA:0,OH:1,IN:1,MI:1,IL:4,WI:3,IA:4,MO:1,PA:1,VA:0,MD:3,NC:3,SC:4,TN:4,KY:4,AL:6,MS:6,LA:0,AR:1,OK:4,KS:4,NE:0,SD:4,ND:4,MT:4,ID:3,WY:6,DE:5,CT:4,RI:4,MA:3,ME:4,WV:1,DC:1,AK:5,HI:4},Oi=t=>Pi[Li[t]??0],Ii=t=>!Ci.has(t),Rt={uLetters:{value:null},uPlateGround:{value:new Qe(...It,1)},uPlateInk:{value:new Qe(.012,.03,.16,0)},uPlateBand:{value:new ft(.03,.09,.36)}};let go="";function Ei(t,o){const i=_o(t,o);if(i===go)return;go=i;const[a,n,f,d]=Oi(i);Rt.uPlateGround.value.set(...a,Ii(i)?1:0),Rt.uPlateInk.value.set(...n,d),Rt.uPlateBand.value.set(...f)}function Ni(){if(Rt.uLetters.value)return Rt.uLetters.value;let t;if(typeof document>"u")t=new Jt(new Uint8Array([90,90,90,255]),1,1);else{const o=document.createElement("canvas"),i=o.getContext("2d"),a=32,n=64;o.width=a*8,o.height=n*4,i.fillStyle="#000",i.fillRect(0,0,o.width,o.height),i.fillStyle="#fff",i.textAlign="center",i.textBaseline="middle",i.font='700 58px "Arial Narrow","Roboto Condensed","Liberation Sans Narrow",Arial,sans-serif',[..."0123456789ABCDEFGHJKLMNPRSTVWXYZ"].forEach((f,d)=>{i.save(),i.translate((d%8+.5)*a,(Math.floor(d/8)+.53)*n),i.scale(Math.min(1,(a-6)/i.measureText(f).width),1),i.fillText(f,0,0),i.restore()}),t=new Rn(o),t.anisotropy=4}return t.needsUpdate=!0,Rt.uLetters.value=t}const Di=`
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
`,Bi=Wn.has("flecks"),Si=(Xn*2-Zn)/2+.1,Uo=20,vo=(t,o,i)=>t?t.getX(i)<-1.15&&t.getX(i)>-1.24:!!o&&o.getX(i)===19;function Ti(t,o,i){const a=t.attributes.position,n=t.attributes.aSkin,f=t.attributes.aSurf,d=t.index.array,s=a.count,r=!o.bus&&(o.bed||o.panel||o.livery||(o.tall??o.height)>1.6);let m=1/0;for(let v=0;v<s;v++)vo(n,f,v)&&(m=Math.min(m,a.getY(v)));const p=[],g=[],C=[],h=new Map;for(let v=0;v<s;v++)p.push(a.getX(v),a.getY(v),a.getZ(v)),g.push(vo(n,f,v)?r?.5+(a.getZ(v)-i):1:0);const x=v=>(h.has(v)||(h.set(v,p.length/3),p.push(p[v*3]*.97,p[v*3+1]-.045,p[v*3+2]),g.push(g[v]+Uo)),h.get(v));for(let v=0;v<d.length;v+=3){const k=d[v],z=d[v+1],P=d[v+2];C.push(k,z,P),Math.min(g[k],g[z],g[P])<.5&&Math.min(p[k*3+1],p[z*3+1],p[P*3+1])>m-.02&&C.push(x(k),x(P),x(z))}const w=new $t;return w.setAttribute("position",new it(p,3)),w.setAttribute("aPane",new it(g,1)),w.setIndex(C),w}function Is(t){return t.setAttribute("aPane",new it(new Float32Array(t.attributes.position.count).fill(8),1)),t}let Lt=null;function Wo(){return Lt||(Lt=new Pn,Lt.onBeforeCompile=t=>{t.vertexShader=`attribute float aPane;varying float vPane,vUp;flat varying float vDisc;
`+t.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
vPane=aPane;vDisc=${Bi?"step(projectionMatrix[0][0],.012)":"0."};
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
  bool near=vPane>12.;float v=near?vPane-${Uo}.:vPane;
  if (vUp>${Si.toFixed(2)} && (near || v>.5 && v<6.)) discard;
  ivec2 at=ivec2(gl_FragCoord.xy);
  if (v>.5 && (vDisc<.5?at.x%3:at.x%2+at.y%2*2)!=0) discard;
}`)},Lt.customProgramCacheKey=()=>"panes",Lt)}function Es(t){const o=[],i=[],a=[],n=new ft,f=t.children.filter(r=>r.isMesh&&!r.isInstancedMesh&&r.castShadow);if(!f.length)return null;for(const r of f){const m=r.geometry.attributes.position,p=r.geometry.attributes.aPane,g=r.geometry.index,C=o.length/3,h=(r.material.shadowSide??r.material.side)===Cn;r.updateMatrix();for(let v=0;v<m.count;v++)n.fromBufferAttribute(m,v).applyMatrix4(r.matrix),o.push(n.x,n.y,n.z),i.push(p?p.getX(v):0);const x=g?g.count:m.count,w=v=>C+(g?g.getX(v):v);for(let v=0;v<x;v+=3){const k=w(v),z=w(v+1),P=w(v+2);a.push(k,z,P),h&&a.push(k,P,z)}r.castShadow=!1}const d=new $t;d.setAttribute("position",new it(o,3)),d.setAttribute("aPane",new it(i,1)),d.setIndex(a);const s=new Sa(d,new Na({colorWrite:!1,depthWrite:!1}),1);return s.setMatrixAt(0,new ua),s.name="caster",s.castShadow=!0,s.frustumCulled=!1,s.customDepthMaterial=Wo(),s.onBeforeRender=()=>{s.count=0},s.onAfterRender=()=>{s.count=1},s.blank=()=>!0,s.raycast=()=>{},t.add(s),s}function _i(){const o=new Uint8Array(131072);for(let a=0;a<8;a++)for(let n=0;n<64;n++)for(let f=0;f<64;f++){const d=(f+.5)/64,s=(n+.5)/64,r=Math.abs(2*d-1),m=(s-.5)*2;let p=0,g=0,C=0,h=255;if(a===1||a===2)r<.925&&s>.06&&s<.92&&(h=0,a===2||Math.abs(d-.53)>.023&&Math.abs(d-.21)>.015?(p=6+s*8,g=10+s*10,C=14+s*13):p=g=C=3);else if(a===3||a===4)s<.12&&(h=58),a===3&&r<.49&&s>.22&&s<.75&&(p=g=C=s>.67?58:5,h=0),r>.56&&r<.96&&s>.56&&s<.86&&(p=a===3?147:113,g=a===3?153:3,C=a===3?153:2,h=0),r<.18&&s>.28&&s<.48&&(p=g=C=129,h=0);else if(a===5){const w=r*r+m*m;h=0,p=g=C=w<.36?w<.21?43:83:4}else a===6?r<.85&&s>.06&&s<.94&&(p=g=C=6,h=16):a===7&&d>.6&&d<.94&&s>.1&&s<.9&&(p=11,g=15,C=23,h=0);const x=4*((a>>2)*4*64*64+n*4*64+a%4*64+f);o[x]=p,o[x+1]=g,o[x+2]=C,o[x+3]=h}const i=new Jt(o,256,128);return i.magFilter=Ba,i.minFilter=Ta,i.generateMipmaps=!0,i.needsUpdate=!0,i}function Ui(t,o){const i=[],a=[],n=[],f=[],d=[];function s(D,B,le,Z,re,_,$){const q=i.length/3,he=D===1||D===2,te=(B+1)%3,ue=(B+2)%3,ae=(re[te]-Z[te])*(_[ue]-Z[ue])-(re[ue]-Z[ue])*(_[te]-Z[te]);if(!(Math.abs(ae)<1e-6)){for(const[ce,K,E]of[[Z,0,0],[re,1,0],[_,1,1],[$,0,1]])i.push(...ce),a.push((D%4+.035+.93*K)/4,((D>>2)+.035+.93*E)/2),d.push(0,0,0,0),f.push(he?19:95,he?80:20,0);ae*le>0?n.push(q,q+1,q+2,q,q+2,q+3):n.push(q,q+2,q+1,q,q+3,q+2)}}const r=(o.cargo?.[2]??o.width)/2,m=o.tall,p=o.end,g=o.front,C=t.startsWith("pickup"),h=!o.back,x=Math.max(p+.025,o.back?.[1]??p+.04),w=o.screen[0],v=o.back?.[0]??x,k=o.screen[1],z=r*(h?.97:.82),P=Math.min(m*.81,Math.max(m*.5,o.belt?.find(D=>D[0]>=0)?.[1]??m*.65)),V=Math.min(.23,o.radius*.55),j=P*.88,O=[p,x,w,g],b=[P*.95,P,P,j];for(const D of[-1,1]){const B=r*D,le=z*D;for(let Z=0;Z<3;Z++)s(0,0,D,[B,V,O[Z]],[B,V,O[Z+1]],[B,b[Z+1],O[Z+1]],[B,b[Z],O[Z]]);s(h?7:1,0,D,[B,P,x],[B,P,w],[le,m,k],[le,m,v]);for(const Z of o.axles.slice(0,2)){const re=o.radius,_=B*1.009;s(5,0,D,[_,0,Z-re],[_,0,Z+re],[_,2*re,Z+re],[_,2*re,Z-re])}}const R=(D,B,le,Z,re,_,$,q,he)=>s(D,B,le,[-Z,re,_],[Z,re,_],[$,q,he],[-$,q,he]);R(4,2,-1,r,V,p,r,b[0],p),R(3,2,1,r,V,g,r,j,g),R(0,1,-1,r,V,p,r,V,g),R(C?6:0,1,1,r,b[0],p,r,P,x),R(0,1,1,r,P,w,r,j,g),R(h?0:2,2,-1,r,P,x,z,m,v),R(2,2,1,r,P,w,z,m,k),R(0,1,1,z,m,v,z,m,k);const T=new $t;return T.setAttribute("position",new it(i,3)),T.setAttribute("uv",new it(a,2)),T.setAttribute("aColor",new co(d,4,!0)),T.setAttribute("aSurf",new co(f,3)),T.setAttribute("aEdge",new Ln(new Int8Array(a.length),2,!0)),T.setIndex(n),T.computeVertexNormals(),T}const Ma=1600;function Wi(t){const o=new Ro(1,1),i=new da(new Float32Array(Ma*4),4);o.setAttribute("aLook",i);const a=new On({transparent:!0,depthWrite:!1,...Sn,uniforms:{uPx:{value:1/900},uVeil:nt.uVeil},vertexShader:`attribute vec4 aLook;uniform float uPx;uniform vec2 uVeil;varying vec2 vQ;varying vec4 vLook;
      void main(){vQ=uv*2.-1.;vLook=aLook;vec4 c=viewMatrix*vec4(instanceMatrix[3].xyz,1.);float d=-c.z;
      // Pulled toward the eye so the body's own front never hides its lamp; at least 2.4 pixels across.
      c.xyz*=1.-1.2/max(d,2.);float s=max(.32,d*2.4*uPx/projectionMatrix[1][1]);vLook.a*=max(.35,.32*.32/(s*s))*exp(-d*uVeil.y);
      c.xy+=position.xy*s*2.;gl_Position=projectionMatrix*c;}`,fragmentShader:`varying vec2 vQ;varying vec4 vLook;void main(){float r=dot(vQ,vQ);if(r>1.)discard;gl_FragColor=vec4(vLook.rgb*vLook.a*exp(-r*3.2),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`});a.uniforms.uPx.value=1/900;const n=new Sa(o,a,Ma);Object.assign(n,{frustumCulled:!1,count:0,visible:!1,renderOrder:5,name:"far lamps"}),t.add(n);const f=new ua;let d=0,s=0;return{begin(r,m){d=0,s=Math.min(1,Math.max(0,(nt.uNight.value-.25)/.5)),a.uniforms.uPx.value=1/Math.max(300,m??900)},push(r,m,p,g){if(s<=0||m<140||d>Ma-4)return;const C=r.lamps[0],h=r.lamps[0]*.35+r.lamps[1];if(C<.02&&h<.05)return;const x=Math.min(1,(m-140)/80)*s,w=r.spec,v=Math.sin(r.yaw),k=Math.cos(r.yaw),z=Math.cos(r.yaw),P=p-r.x,V=g-r.z,j=Math.hypot(P,V)||1,O=(P*v+V*k)/j,b=w.width*.36,[R,T,D,B]=w.glow??[b,(w.light[0]+w.light[1])/2,b,(w.tail[0]+w.tail[1])/2];for(let le=0;le<(w.motorcycle?1:2);le++){const Z=w.motorcycle?0:le?-1:1;O>.05&&C>.02&&(f.makeTranslation(r.x+z*Z*R+v*(w.front+.05),r.y+T,r.z-v*Z*R+k*(w.front+.05)),n.setMatrixAt(d,f),i.setXYZW(d,1.25,1.12,.92,x*C*(.25+O*O*1.6)),d++),O<-.05&&h>.05&&(f.makeTranslation(r.x+z*Z*D+v*(w.end-.05),r.y+B,r.z-v*Z*D+k*(w.end-.05)),n.setMatrixAt(d,f),i.setXYZW(d,1.1,.02,.012,x*h*(.3+O*O)*.9),d++)}},end(){n.count=d,n.visible=d>0,d&&(n.instanceMatrix.clearUpdateRanges(),n.instanceMatrix.addUpdateRange(0,d*16),n.instanceMatrix.needsUpdate=!0,i.clearUpdateRanges(),i.addUpdateRange(0,d*4),i.needsUpdate=!0)},dispose(){t.remove(n),o.dispose(),a.dispose()}}}const Le=(t,o,i)=>t+(o-t)*i,Fe=(t,o,i)=>Array.from({length:i+1},(a,n)=>Le(t,o,n/i)),we=(t,o,i,a,n=0)=>ke([[t,o],[i,o],[i,a],[t,a]],n),Be=(t,o,i,a,n,f=10)=>Fe(a,n,f).map(d=>[t+Math.cos(d)*i,o+Math.sin(d)*i]);function Aa(t,o,i,a,{low:n=.03,high:f=.085,slant0:d=0,slant1:s=0}={}){const m=[],p=[];for(const g of Fe(0,1,14)){const C=Le(i,a,g),h=o.belt(C)+n,x=Math.min(o.top(C)-o.edge*.35-f,t.height-f-o.edge*.5);m.push([C,h]),x>h+.012&&p.push([Le(i+d,a-s,g),Math.max(h+.012,Math.min(x,o.top(Le(i+d,a-s,g))-f-o.edge*.35))])}return[...m,...p.reverse()]}function Fi(t,o,i){const{panes:a,axles:n,radius:f,clear:d,front:s,rear:r}=o,m=f+.062,{belt:p}=i,g=(o.cabFoot?Ao(o.cabFoot,a.at(-1)?.[0]??0,0):d)+.13,C=a.length-1;if(o.school){for(const[z,P]of a)t.add("side","glass",we(z,1.8,P,2.4,.03)),t.add("side","seamA",we((z+P)/2-.03,1.8,(z+P)/2+.03,2.4,.01));t.add("side","trim",we(r+.1,.46,n[1]-m,.62,.02)),t.add("side","trim",we(n[1]+m,.42,n[0]-m-.3,.55,.02))}else if(o.bus){for(const[z,P]of a)t.add("side","glass",we(z,1.42,P,2.5,.05));if(t.add("side","trim",we(a[0][0]-.06,1.37,a[5][1]+.06,2.56,.06)),t.add("side","glass",we(4.2,.62,4.86,2.5,.04)),t.add("side","seamA",we(4.14,.5,4.92,2.58,.04)),o.rearDoor){const[z,P]=o.rearDoor;t.add("side","glass",we(z+.06,.62,P-.06,2.5,.04)),t.add("side","seamB",we(z,.5,P,2.58,.04)),t.add("side","seamA",[[(z+P)/2-.008,.5],[(z+P)/2+.008,.5],[(z+P)/2+.008,2.58],[(z+P)/2-.008,2.58]])}t.add("side","second",[[r,.95],[s,.95],[s,1.2],[r,1.2]]),t.add("side","trim",[[r+.1,d-.1],[s-.1,d-.1],[s-.1,d+.1],[r+.1,d+.1]])}else{if(a.length){if(t.add("side","trim",Aa(o,i,a[0][0]-.035,a[C][1]+.035,{low:.008,high:.06,slant0:o.rearCut*.9,slant1:0})),o.trim==="bright"){const O=a[0][0]-.035,b=a[C][1]+.035,R=o.rearCut*.9,T=Aa(o,i,O-.05,b+.05,{low:-.04,high:.02,slant0:R});t.add("side","bright",o.old?[...Fe(O-.03,b+.03,10).map(D=>[D,p(D)-.04]),...Fe(b+.03,O-.03,10).map(D=>[D,p(D)+.025])]:T)}a.forEach(([O,b],R)=>t.add("side","glass",ke(Aa(o,i,O,b,{slant0:R?0:o.rearCut}),.02,2)))}if(t.add("side","trim",[[n[1]>r?n[1]+m:r+.02,d-.12],[n[0]-m,d-.12],[n[0]-m,d+o.sill],[n[1]>r?n[1]+m:r+.02,d+o.sill]]),o.cladding){for(const O of n)if(O>r){const b=m+o.cladding;t.add("side","trim",[...Be(O,f,b,-.35,Math.PI+.35,18),...Be(O,f,m*.7,Math.PI+.35,-.35,18)])}}const z=a.length?a[C][1]+.045:0,P=Math.min(z,n[0]-m-.06),V=(O,b)=>Fe(O,b,8).map(R=>[R,Math.min(i.top(R)-.035,o.height-.045)]),j=(O,b,R=O,T=b)=>ke([[R,g],[T,g],[b,p(b)-.02],...V(b,O).map(([D,B])=>[D,Math.max(B,p(D)+.02)]),[O,p(O)-.02]],[.05,.05,.02,...Array(9).fill(0),.02],3);if(o.doors===1&&a.length){const O=o.livery==="ambulance"||o.tractor||o.panel||o.cargo?a[C][0]-.07:a[C][0]-.045;t.add("side","seamA",j(O,z,O,Math.max(O+.6,P)))}else if(a.length){const O=a[C],b=a[C-1],R=(O[0]+b[1])/2,T=b[0]-(C>1?.045:.02),D=n[1]+m+.05;t.add("side","seamA",j(R,z,R,Math.max(R+.6,P)));const B=Math.max(T,D);t.add("side","seamB",ke([[B,g],[R,g],[R,p(R)],...V(R,T).map(([le,Z])=>[le,Math.max(Z,p(le)+.02)]),[T,p(T)-.06],...B>T+.02?Be(n[1],f,m+.05,Math.PI*.36,Math.PI*.08,5).filter(([le,Z])=>le>T&&Z>g&&Z<p(T)-.1):[]],.02,2))}if(o.sleeper){const[O,b]=o.sleeper,R=p(O)+.32;t.add("side","trim",we(O+.08,R-.02,b-.08,R+.3,.05)),t.add("side","glass",we(O+.1,R,b-.1,R+.28,.04)),t.add("side","seamB",we(O+.04,g+.05,b-.02,p(O)-.12,.05)),o.classic&&t.add("side","seamA",[[b+.1,g],[b+.115,g],[b+.115,o.height-.02],[b+.1,o.height-.02]])}if(o.panel?(t.add("side","seamB",we(-1.1,g,.2,o.height-.16,.06)),t.add("side","seamA",[[r+.25,1.22],[-.9,1.22],[-.9,1.235],[r+.25,1.235]]),t.add("side","second",[[r+.12,1.28],[r+.12,1.55],[-1.96,1.55],[-1.25,1.06],[1.82,1.06],[1.82,.93],[-1.38,.93],[-2.06,1.28]])):o.bed?t.add("side","second",we(r+.22,.99,1.56,1.105,.024)):!o.livery&&o.doors===2&&t.add("side","second",we(-1.06,.6875,.95,.8125,.014)),o.bed&&t.add("side","seamB",[[o.bed[1]-.02,d],[o.bed[1]+.012,d],[o.bed[1]+.012,2],[o.bed[1]-.02,2]]),!o.cargo&&!o.tractor){const O=n[1]-.06,b=p(O)-.17;t.add("side","seamA",we(O-.16,b-.15,O,b,.03))}if(o.livery==="police"){a[C];const O=a[C-1];t.add("side","second",[[O[0]+.1,d+.1],[P,d+.1],[z,p(z)+.6],[O[0]-.02,p(O[0])+.6]])}o.livery==="ambulance"&&t.add("side","second",[[r,p(0)-.38],[s,p(0)-.38],[s,p(0)-.16],[r,p(0)-.16]])}const[h,x]=o.light,[w,v]=o.tail,k=o.bus?.16:.4;if(o.lamp){const{Y:z,z:P,S:V,style:j,day:O,low:b}=o.lamp;if(P>.02&&j!=="round"){const B=[[s+.1,z[0]],[s-P*.4,Le(z[0],V[0],.3)],[s-P,V[0]],[s-P-.015,V[1]],[s-P*.4,Le(z[1],V[1],.4)],[s+.1,z[1]]];t.add("side","lamp",ke(B,.012)),(O==="top"||O==="hook")&&t.add("side","seamB",[[s+.1,z[1]-.024],[s-P*.4,Le(z[1],V[1],.4)-.022],[s-P*.93,V[1]-.016],[s-P*.93,V[1]-.004],[s-P*.4,Le(z[1],V[1],.4)-.006],[s+.1,z[1]-.006]]),t.add("side","amber",ke([[s-P*.62,Le(z[0],V[0],.72)+.012],[s-P*.95,V[0]+.012],[s-P*.95,V[0]+.03],[s-P*.62,Le(z[0],V[0],.72)+.034]],.004))}else j==="round"&&t.add("side","amber",we(s-.2,z[0]+.02,s-.08,z[0]+.06,.01));b&&t.add("side","lamp",we(s-.13,b[2],s+.1,b[3],.02));const R=n[0]+m*.66,T=f+m*.76,D=Math.max(R+.02,s-P+.03);!o.bed&&!o.cargo&&t.add("side","seamA",[[s+.3,-.6],[s+.3,V[0]-.002],[D,V[0]-.002],[R,T],[R,-.6]]),!o.cargo&&!o.bed&&(t.add("side","amber",we(s-.3,d+.27,s-.2,d+.295,.006)),t.add("side","lamp",we(s-.31,d+.26,s-.19,d+.305,.008)))}else o.classic||(t.add("side","lamp",ke([[s+.1,h],[s-.12,h+.005],[s-k,x-.05],[s-k-.06,x+.02],[s+.1,x+.005]],.015)),t.add("side","amber",we(s-k*.82,x-.045,s-k*.5,x-.01,.008)));if(o.tails){const{Y:z,z:P,S:V,column:j}=o.tails;t.add("side","lamp",ke([[r-.1,z[0]],[r+P*.35,Le(z[0],V[0],.25)],[r+P,V[0]],[r+P+.015,V[1]],[r+P*.35,Le(z[1],V[1],.3)],[r-.1,z[1]]],.014)),j&&t.add("side","lamp",ke([[r-.1,j[1]],[r+.13,j[1]],[r+.24,j[2]],[r-.1,j[2]]],.02));const O=n[1]-m*.72,b=f+m*.7,R=Math.min(O-.02,r+P*.8);!o.bed&&!o.panel&&t.add("side","seamA",[[r-.3,-.6],[O,-.6],[O,b],[R,Math.min(V[0],z[0])-.004],[r-.3,Math.min(V[0],z[0])-.004]]),!o.bed&&!o.panel&&t.add("side","lamp",we(r+.16,d+.27,r+.27,d+.3,.008))}else!o.cargo&&!o.tractor&&!o.bus&&t.add("side","lamp",we(r-.1,w,r+.13,v,.015));if(o.slide&&t.add("side","trim",[[r+.42,p(r+.5)-.13],[a[0][1],p(a[0][1])-.13],[a[0][1],p(a[0][1])-.118],[r+.42,p(r+.5)-.118]]),o.bed&&t.add("side","trim",we(r-.1,d-.1,n[1]-m*.9,o.place[1]-.1,.02)),o.cladding&&!o.bumper&&!o.bed){const z=d+.2;t.add("side","trim",[[n[0]+m*.7,d-.2],[s+.1,d-.2],[s+.1,z-.02],[n[0]+m*.9,z+.05],[n[0]+m*.7,z+.05]]),n[1]>r&&t.add("side","trim",[[r-.1,d-.2],[n[1]-m*.7,d-.2],[n[1]-m*.7,z+.1],[n[1]-m*.9,z+.1],[r-.1,z+.06]])}if(o.lowBumper)for(const[z,P]of[[s-.42,s+.1],[r-.1,r+.36]])t.add("side","trim",we(z,d-.1,P,o.lowBumper-.02,.04))}function Gi(t,o,i){const{front:a}=o,n=o.width/2,[f,d]=o.screen,s=h=>i.wide(h,i.top(h));if(o.bus)return;const r=h=>s(h)-i.edge-.015,m=Fe(d+.02,f-.02,10);if(t.add("top","trim",[...Fe(d-.005,f+.02,10).map(h=>[h,r(h)+.02]),...Fe(f+.02,d-.005,10).map(h=>[h,-r(h)-.02])]),t.add("top","glass",[...m.map(h=>[h,r(h)-.015]),...m.toReversed().map(h=>[h,-r(h)+.015])]),t.add("top","trim",ke([[f-.06,r(f)+.02],[f+.07,r(f)-.03],[f+.1,r(f)*.5],[f+.1,-r(f)*.5],[f+.07,-r(f)+.03],[f-.06,-r(f)-.02]],.03)),o.back&&!o.rearPane){const[h,x]=o.back,w=Fe(x+.02,h-.02,8);t.add("top","trim",[...Fe(x,h,8).map(v=>[v,r(v)+.01]),...Fe(h,x,8).map(v=>[v,-r(v)-.01])]),t.add("top","glass",[...w.map(v=>[v,r(v)-.02]),...w.toReversed().map(v=>[v,-r(v)+.02])])}const p=h=>i.wide(h,i.top(h))-i.edge*.55,g=a-(o.tractor?.16:o.panel||o.cargo?.2:.15),C=f+.1;if(t.add("top","seamA",ke([[C,-p(C)*.97],[C+.02,0],[C,p(C)*.97],...Fe(C+.15,g-.1,5).map(h=>[h,p(h)]),[g-.02,p(g)*.78],[g,0],[g-.02,-p(g)*.78],...Fe(g-.1,C+.15,5).map(h=>[h,-p(h)])],.04,2)),o.bed)t.add("top","trim",we(o.bed[0]+.06,-n*.855,o.bed[1]-.05,n*.855,.02));else if(!o.panel&&!o.cargo&&!o.tractor&&o.back){const[h,x]=o.back,w=o.rear+.03;x-w>.3?t.add("top","seamB",ke([[x-.04,-r(x)],[x-.04,r(x)],[w+.1,n*.72],[w-.1,n*.7],[w-.1,-n*.7],[w+.1,-n*.72]],.05)):t.add("top","seamB",[[h+.03,-r(h)],[h+.03,r(h)],[w-.2,r(h)],[w-.2,-r(h)]])}o.livery==="police"&&t.add("top","second",[[d-.02,-n*.7],[d-.02,n*.7],[o.back[0],n*.7],[o.back[0],-n*.7]])}function ji(t,o,i){const a=o.width/2,{clear:n,front:f}=o,[d,s]=o.light,[r,m]=o.screen,p=_=>i.wide(_,i.top(_))-i.edge,g=(_,$,q,he,te=.03)=>ke([[-_,$],[_,$],[q,he],[-q,he]],te);if(o.school){t.add("front","glass",g(a*.92,1.8,a*.88,2.4,.05)),t.add("front","trim",g(a*.34,.9,a*.36,1.36,.04)),t.add("front","bright",g(a*.31,.95,a*.33,1.31,.03)),t.add("front","lamp",we(a*.5,d,a*.76,s,.02)),t.add("front","bright",we(a*.52,d+.02,a*.74,s-.02,.02));return}if(o.bus){t.add("front","trim",g(a*.93,1.22,a*.9,2.62,.1)),t.add("front","glass",g(a*.89,1.28,a*.86,2.42,.08)),t.add("front","trim",g(a*.66,2.45,a*.66,2.64,.02)),t.add("front","lamp",g(a*.62,2.48,a*.62,2.61,.015)),t.add("front","amber",g(a*.62,2.48,a*.62,2.61,.015)),t.add("front","lamp",ke([[a*.6,d],[a*.95,d+.02],[a*.95,s],[a*.64,s]],.03));for(const _ of[.69,.82])t.add("front","bright",Be(a*_,(d+s)/2,.062,0,6.283,12));t.add("front","amber",we(a*.89,d+.03,a*.94,s-.02,.02)),t.add("front","trim",g(a*.9,n-.1,a*.92,n+.2,.04));return}const C=_=>i.top(_);if(o.classic){const _=o.hood[1];t.add("front","trim",[[-p(r)-.01,C(r)-.02],[p(r)+.01,C(r)-.02],[p(m)+.01,C(m)+.01],[-p(m)-.01,C(m)+.01]]);for(const $ of[1,-1])t.add("front","glass",ke([[$*.04,C(r)+.03],[$*(p(r)-.04),C(r)+.03],[$*(p(m)-.05),C(m)-.03],[$*.04,C(m)-.03]].map(([q,he])=>[Math.abs(q),he]),.03));t.add("front","bright",g(_*.97,n+.4,_*.97,i.top(f)-.06,.04)),t.add("front","trim",g(_*.84,n+.5,_*.84,i.top(f)-.16,.03));return}t.add("front","trim",[[-p(r)-.01,C(r)-.02],[p(r)+.01,C(r)-.02],[p(m)+.01,C(m)+.01],[-p(m)-.01,C(m)+.01]]),t.add("front","glass",ke([[-p(r)+.02,C(r)+.015],[p(r)-.02,C(r)+.015],[p(m)-.03,C(m)-.02],[-p(m)+.03,C(m)-.02]],.04));const{lamp:h,mouth:x,intake:w,gap:v}=o,k=a*1.02;if(!h){const _=a*.6,$=_+.035,q=(d+s)/2,he=Math.min(.05,(s-d)*.36),te=d-.16,ue=s-.01;t.add("front","lamp",ke([[$,d+.005],[k,d+.005],[k,s+.005],[$+.04,s-.005]],.02));for(const ae of[$+.1,$+.1+he*2.5])ae+he<a*.97&&t.add("front","bright",Be(ae,q-.004,he,0,6.283,14));t.add("front","amber",ke([[a*.875,d+.02],[a*.955,d+.022],[a*.955,s-.035],[a*.89,s-.035]],.01)),t.add("front","trim",g(_*.86,te,_,ue,.035)),t.add("front","bright",[g(_*.89,te-.022,_*1.03,ue+.016,.04),g(_*.84,te+.012,_*.97,ue-.016,.03)]),t.add("front","trim",g(a*.5,n+.07,a*.56,Math.min(te-.07,n+.17),.03)),t.add("front","trim",g(a*1.05,n-.2,a*1.05,n+.025,.02));return}const{style:z,day:P,x:V,y:j,Y:O}=h,b=a*V,R=(j[0]+j[1])/2,T=j[1]-j[0];if(z==="round"){const _=T/2,$=b+_+.02;t.add("front","lamp",Be($,R,_,0,6.283,22)),t.add("front","bright",[Be($,R,_+.014,0,6.283,22),Be($,R,_+.002,0,6.283,22)]),t.add("front","bright",Be($,R,_*.52,0,6.283,16)),t.add("front","seamB",[Be($,R,_*.95,.25,2.9,14),Be($,R,_*.76,2.9,.25,14)].flat()),t.add("front","amber",Be($+_+.07,R-.035,.034,0,6.283,10)),t.add("front","lamp",Be($+_+.07,R-.035,.036,0,6.283,10))}else{const _=te=>Le(j[0],O[0],te),$=te=>Le(j[1],O[1],te),q=(te,ue)=>[Le(b,k,te),Le(_(te),$(te),ue)];t.add("front","lamp",ke([q(0,0),q(.45,-.02),q(1,0),q(1,1),q(.45,1.02),q(.05,1)],.014));const he=k-b;if(z==="reflector"){const te=Math.min(T*.4,.058);t.add("front","bright",Be(b+he*.36,R+.002,te,0,6.283,14)),t.add("front","bright",Be(b+he*.36+te*2.15,Le(R,(O[0]+O[1])/2,.4),te*.82,0,6.283,12)),t.add("front","amber",ke([q(.74,.12),q(.9,.12),q(.9,.8),q(.78,.8)],.01))}else if(z==="square"){for(const[te,ue]of[[.12,.42],[.52,.84]])t.add("front","bright",ke([q(.2,te),q(.62,te),q(.62,ue),q(.2,ue)],.012));t.add("front","amber",ke([q(.7,.08),q(.86,.08),q(.86,.62),q(.7,.62)],.008))}else if(z==="slim"){const te=Math.max(.017,Math.min(.026,T*.3));for(const ue of[.3,.48,.64])t.add("front","bright",Be(...q(ue,.46),te,0,6.283,10));t.add("front","amber",ke([q(.76,.1),q(.9,.1),q(.9,.34),q(.76,.34)],.004))}(P==="top"||P==="hook")&&t.add("front","seamB",[q(.03,.99),q(1,.97),q(1,.78),q(.05,.8)]),(P==="foot"||P==="hook")&&t.add("front","seamB",P==="foot"?[q(.02,.03),q(.72,.03),q(.7,.2),q(.04,.2)]:[q(0,.05),q(.1,.05),q(.12,.97),q(.02,.97)])}if(h.low){const[_,$,q,he]=h.low;t.add("front","lamp",we(a*_,q,a*$,he,.03));for(const te of[.3,.7])t.add("front","bright",Be(a*Le(_,$,te),(q+he)/2,(he-q)*.27,0,6.283,12))}const D=x[2],B=x[3],le=a*x[0],Z=a*x[1];t.add("front","trim",g(le,D,Z,B,Math.min(.05,(B-D)*.35))),o.grille==="chrome"?t.add("front","bright",[g(le+.022,D-.02,Z+.026,B+.018,.05),g(le+.002,D+.002,Z+.002,B-.002,.035)]):o.trim==="bright"&&t.add("front","bright",[g(le+.008,D-.01,Z+.01,B+.002,.05),g(le,D,Z,B+.02,.05)]),w&&t.add("front","trim",g(a*w[0],w[2],a*w[1],w[3],.03));const re=n+.15;if(v){const[_,$,q,he]=v,te=Math.max(q,re+.05),ue=Math.max(he,te+.1);t.add("front","trim",ke([[a*_,te],[a*$,te+.01],[a*($+.02),ue],[a*(_+.05),ue-.02]],.025)),ue-te>.12&&(t.add("front","lamp",we(a*Le(_,$,.3),Le(te,ue,.4),a*Le(_,$,.78),Le(te,ue,.62),.012)),t.add("front","bright",we(a*Le(_,$,.36),Le(te,ue,.45),a*Le(_,$,.72),Le(te,ue,.57),.008)))}else!o.tractor&&!o.bumper&&!h?.low&&(t.add("front","trim",we(a*.8-.075,re+.035,a*.8+.075,re+.135,.03)),t.add("front","lamp",Be(a*.8,re+.085,.034,0,6.283,12)),t.add("front","bright",Be(a*.8,re+.085,.026,0,6.283,10)));if(o.bumper){const[_,$]=o.bumper;t.add("front",o.grille==="chrome"?"bright":"trim",g(a*1.05,_,a*1.05,$,.03)),w&&t.add("front","trim",g(a*w[0],w[2],a*w[1],w[3],.02))}if(o.lowBumper&&t.add("front","trim",g(a*1.05,n-.2,a*1.05,o.lowBumper,.04)),t.add("front","trim",g(a*1.05,n-.2,a*1.05,n+(o.cladding?.09:.035),.02)),o.cladding&&!o.bumper&&t.add("front","trim",ke([[a*.93,n],[a*1.05,n],[a*1.05,o.radius+.3],[a*.985,o.radius+.26]],.02)),o.cladding&&!o.bumper){const _=w?w[3]+.012:n+.24,$=a*(w?w[1]:.6);t.add("front","trim",ke([[-a*1.05,n-.2],[a*1.05,n-.2],[a*1.05,n+.18],[a*.8,n+.17],[$+.03,_],[-$-.03,_],[-a*.8,n+.17],[-a*1.05,n+.18]],.02))}(o.skid||o.cladding>.04&&!o.bumper)&&t.add("front","bright",ke([[-a*.5,n+.03],[a*.5,n+.03],[a*.6,n+.105],[a*.56,n+.115],[a*.46,n+.06],[-a*.46,n+.06],[-a*.56,n+.115],[-a*.6,n+.105]],.008))}function Vi(t,o,i){const a=o.width/2,{clear:n,rear:f}=o,[d,s]=o.tail;if(o.cargo||o.tractor)return;const r=s-d>.2,m=(h,x,w,v,k=.03)=>ke([[-h,x],[h,x],[w,v],[-w,v]],k);if(o.back&&!o.rearPane){const[h,x]=o.back,w=v=>i.wide(v,i.top(v))-i.edge;if(o.bed)t.add("rear","trim",ke([[-w(x)+.02,i.belt(-.9)+.1],[w(x)-.02,i.belt(-.9)+.1],[w(h)-.05,o.height-.13],[-w(h)+.05,o.height-.13]],.05)),t.add("rear","glass",ke([[-w(x)+.05,i.belt(-.9)+.13],[w(x)-.05,i.belt(-.9)+.13],[w(h)-.08,o.height-.16],[-w(h)+.08,o.height-.16]],.05));else{const v=(k,z,P,V)=>{const j=Fe(k,z,8).map(O=>[w(O)-P,i.top(O)]);return j[0][1]-=V,j[8][1]+=V,ke([...j,...j.toReversed().map(([O,b])=>[-O,b])],.04)};t.add("rear","trim",v(x,h,.005,.01)),t.add("rear","glass",v(x+.02,h-.02,.035,0))}}if(o.tails){const{x:h,y:x,Y:w,bar:v,bars:k,column:z}=o.tails,P=a*h,V=a*1.03,j=(O,b)=>[Le(P,V,O),Le(Le(x[0],w[0],O),Le(x[1],w[1],O),b)];if(k)for(let O=0;O<k;O++){const b=(V-P)/k;t.add("rear","lamp",ke([[P+O*b+.012,w[0]],[P+(O+1)*b-.012,w[0]],[P+(O+1)*b-.004,w[1]],[P+O*b+.02,w[1]]],.012))}else t.add("rear","lamp",ke([j(0,0),j(1,0),j(1,1),j(0,1)],.016));z&&t.add("rear","lamp",ke([[a*z[0],z[1]],[V,z[1]],[V,z[2]],[a*(z[0]+.02),z[2]]],.02)),v&&t.add("rear","lamp",[[-P,x[1]-.03],[P,x[1]-.03],[P,x[1]-.008],[-P,x[1]-.008]]),k?t.add("rear","bright",we(P+.03,Le(w[0],w[1],.12),P+(V-P)/k-.03,Le(w[0],w[1],.34),.006)):s-d>.2&&!z?(t.add("rear","amber",ke([j(.12,.1),j(.8,.1),j(.8,.3),j(.12,.3)],.01)),t.add("rear","bright",ke([j(.12,.36),j(.8,.36),j(.8,.52),j(.12,.52)],.01))):(t.add("rear","bright",ke([j(.06,.12),j(.34,.12),j(.34,.42),j(.08,.42)],.008)),t.add("rear","amber",ke([j(.42,.12),j(.72,.12),j(.72,.4),j(.42,.4)],.008)))}else{const h=a*(r?.76:.5);t.add("rear","lamp",ke([[h,d],[a*1.03,d],[a*1.03,s],[h+(r?.02:.05),s]],.02)),t.add("rear","amber",we(Math.max(h+.03,a*.8),Le(d,s,.12),a*.95,Le(d,s,.32),.01)),t.add("rear","bright",we(h+.03,Le(d,s,r?.42:.14),r?a*.94:a*.72,Le(d,s,r?.6:.42),.01))}if(o.school){t.add("rear","glass",m(a*.3,1.78,a*.29,2.36,.04));for(const h of[1,-1])t.add("rear","glass",we(a*.42,1.78,a*.74,2.3,.04));return}if(o.bus){t.add("rear","trim",m(a*.8,.55,a*.8,1.3,.04)),t.add("rear","glass",m(a*.75,1.75,a*.72,2.5,.08));return}const p=o.place[1],g=o.stern.find(h=>h[1]>=.03&&h[0]>.5)?.[0]??d-.1,C=o.lowBumper??n+(o.cladding&&!o.bumper&&!o.bed?.26:o.belly?o.belly-n:.1);if(o.bed&&t.add("rear","trim",m(a*1.05,n-.2,a*1.05,p-.02,.01)),o.bed||t.add("rear","trim",we(-.21,p-.1,.21,p+.115,.025)),t.add("rear","trim",m(a*1.05,n-.2,a*1.05,C,.03)),o.skid&&t.add("rear","bright",ke([[-a*.42,n+.05],[a*.42,n+.05],[a*.48,n+.13],[-a*.48,n+.13]],.02)),o.bumper&&!o.bed&&t.add("rear","trim",m(a*1.05,o.bumper[0],a*1.05,o.bumper[1],.03)),o.cladding&&!o.bumper&&t.add("rear","trim",ke([[a*.93,n],[a*1.05,n],[a*1.05,o.radius+.3],[a*.985,o.radius+.26]],.02)),!o.bed&&!o.panel)for(const h of[Math.max(C+.05,n+.195)])t.add("rear","lamp",we(a*.62,h,a*.82,h+.028,.008));if(o.panel)t.add("rear","seamA",we(0,n+.2,a*.88,o.height-.16,.06)),t.add("rear","trim",we(.1,1.3,a*.72,1.86,.06)),t.add("rear","glass",we(.12,1.32,a*.7,1.84,.05)),t.add("rear","bright",[[.02,1.02],[.05,1.02],[.05,1.2],[.02,1.2]]);else if(o.bed)t.add("rear","seamA",m(a*.79,d-.12,a*.79,o.height,.03));else if(o.rearPane){const[h,x,w,v]=o.rearPane;t.add("rear","trim",m(a*h+.03,x-.03,a*w+.03,v+.03,.05)),t.add("rear","glass",m(a*h,x,a*w,v,.04)),t.add("rear","seamA",m(a*.8,g+.02,a*.78,o.height-.07,.04))}else{const h=o.tails?a*o.tails.x:a*.72;t.add("rear","seamA",ke([[-a*.8,g],[a*.8,g],[Math.max(h,a*.5)+(r?-.02:0),d],[r?h-.02:h,s+.02],[a*.74,Math.max(s+.1,o.height-.06)],[-a*.74,Math.max(s+.1,o.height-.06)],[-(r?h-.02:h),s+.02],[-(Math.max(h,a*.5)+(r?-.02:0)),d]],.03))}}function qi(t){const o=Qt[t],i=Bt(o),a=ti(o);return o.trailer||(Fi(a,o,i),Gi(a,o,i),ji(a,o,i),Vi(a,o,i)),a}const Hi=`
attribute vec2 aSkin;
vec3 bikeRotate(vec3 v,vec3 axis,float a) {
  float s=sin(a),c=cos(a);
  return c*v+s*cross(axis,v)+(1.-c)*dot(axis,v)*axis;
}
`,Ki=`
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
`,za=new Map,Fo=new Jt(new Uint8Array([128,128,255,255]),1,1);Fo.needsUpdate=!0;function Yi(t){if(!za.has(t)){const o=new In(t);o.flipY=!1,o.generateMipmaps=!0,o.minFilter=Ta,o.anisotropy=4,o.needsUpdate=!0,za.set(t,o)}return za.get(t)}function Xi(t){const o=Qt[t],{data:i,layout:a}=qi(t),n=Te*Te*4,f=O=>{const b=new Jt(i.subarray(O*n,(O+1)*n),Te,Te);return b.magFilter=Ba,b.minFilter=Ta,b.generateMipmaps=!0,b.anisotropy=4,b.needsUpdate=!0,b},[d,s]=o.light,r=o.width/2,m=o.bed||o.cargo||o.tractor,p={none:0,bars:1,mesh:2,chrome:3}[o.grille]??1,g=Ga(o),C=Qi.has(t),{mouth:h,intake:x,tails:w,lamp:v}=o,k=w&&w.y[1]-w.y[0]<.2?(w.y[0]+w.y[1])/2+.067:o.tail[1],z=Ji[o.livery]??(o.panel?[-2,0,0]:C?[-3,k,o.back[1]]:[-1,0,0]),P={value:Fo},V={value:new Qe},j={value:new Qe(0,0,1,1)};return Bo().then(()=>{const O=Wa(t);O?.bowl&&j.value.fromArray(O.bowl);const b=O?.coat&&ci(),R=b?O.coat:O?.side,T=b||di();!R||!T||(P.value=Yi(T),V.value.set(R[0],b?-b.height/288:T.height/128,R[1],R[2]))}),{uSide:P,uSideAt:V,uBowl:j,uSkin0:{value:f(0)},uSkin1:{value:f(1)},uReach:{value:a.reach},uSecond:{value:new ft(...z)},uGrille:{value:new Qe(h?h[2]:d-(m?.16:.1),h?h[3]:s-.01,r,o.bus?0:p)},...Zi(o,a),uLow:{value:new Qe(x?x[2]:0,x?x[3]:0,x?r*Math.max(x[0],x[1])+.01:0,v?.day?1:o.old?-1:0)},uSeat:{value:new ft(g.x,g.y,g.z)},uCabinA:{value:new Qe(r*.89,Math.max(o.clear+.08,g.y-1.1),g.high+.04,g.foot)},uCabinB:{value:new Qe(o.back?o.back[0]*.4+o.back[1]*.6:o.rear+.075,o.bus||o.cargo||o.panel||o.tractor?1:o.seats,g.belt,o.bus?0:o.bed||o.panel||o.livery||o.tall>1.6?2:1)},uArm:{value:new Co(...o.arm??[0,0])},dispose(){this.uSkin0.value.dispose(),this.uSkin1.value.dispose()}}}function Zi(t,o){const i=Bt(t),[a,n]=t.axles,f=t.width/2,[d]=t.screen,s=t.panel||t.cargo||t.bus||t.tractor,r=(i.belt(a-.1)-i.belt(n+.2))/(a-n-.3),m=t.old,p=t.bed||t.spare,g=t.panes,C=g.length&&t.doors?g.at(-1)[0]+.06+(s?-.02:0):-99,h=g.length>1&&t.doors===2?g.at(-2)[0]+(g.length>2?.08:.22):-99,x=(...j)=>({value:j.length>3?new Qe(...j):new ft(...j)}),w=(j,O)=>{const[b,R,T,D]=o.range[j];return O/Te/(T-b)},[v,k,z,P]=o.range[0],V={value:new Co((2-v/(z-v)*380)/Te,(2-k/(P-k)*126)/Te)};return{uArch:x(a,n>t.rear?n:-99,t.radius,t.radius+.062+(t.cladding||0)),uFlank:V,uHood:x(d,t.front,-t.rear,p?1:0),uRidge:x(f*(p?.62:m?.66:.6),f*(p?.58:m?.5:.36),s?0:p?.014:m?.0045:.0095),uCrease:x(i.belt(0)-(s?.12:p?.1:.115),r,s?.002:m?.0045:p?.006:.0085,t.light&&t.lamp?Math.max(.1,t.lamp.z*.7):.2),uGrip:x(C,h,(C>-99?i.belt(C):1)-.085,t.clear+(i.belt(0)-t.clear)*.3),uPerM:x(w(2,186),172/Te/(P-k),w(0,380),126/Te/(P-k))}}const Qi=new Set(["hatch","suv","minivan","cuvs","cuvm","cuvl"]),Ji={police:[.72,.73,.74],ambulance:[.5,.03,.03],bus:[.03,.12,.32]};function Xt(t,o,{wheel:i=!1,skin:a=null,inside:n=!1,motorcycle:f=!1,family:d=null,parked:s=o,atlas:r=null}={}){const m=new zo({roughness:1,metalness:1,envMapIntensity:1});m.defines={...m.defines,...i?{WHEEL:1}:{},...a?{SKIN:1}:{},...a&&n?{INTERIOR:1}:{}},r&&(m.map=r,m.defines.PARK_ATLAS=1);const p={value:new Qe(...s)},g={value:new Qe(...o)},{dispose:C,...h}=a??{};return d&&a&&Jn(m,d,h),m.onBeforeCompile=x=>{Object.assign(x.uniforms,t,Rt,{uBand:g,uStanding:p,uNight:nt.uNight,uFilm:nt.uWet,uShower:nt.uRain,uSalt:nt.uSnow}),Object.assign(x.uniforms,h,Fn),x.vertexShader=x.vertexShader.replace("#include <common>",`#include <common>
      attribute vec4 aColor;attribute vec3 aSurf;attribute vec4 aPaint;attribute vec4 aLights;attribute vec4 aWear;attribute vec2 aEdge;
      uniform vec3 uViewer;uniform float uTime;
      varying vec4 vBody;varying vec3 vPaint;varying vec2 vSurf;varying vec3 vGlow;varying float vDist;varying vec4 vWear;varying vec3 vAt;varying vec2 vEdge;varying float vStand;
      #ifdef SKIN
      attribute vec2 aSkin;varying vec2 vSkin;varying vec3 vEye;varying float vWho;varying vec4 vLamp;varying float vReverse;varying mat3 vFacing;varying vec2 vTail;
      uniform vec2 uArm;uniform vec4 uPlateGround;varying float vPlateSeed; // whole steps, the same at every corner: 'flat' would cost a geometry shader for every car on Direct3D
      #endif
      uniform float uNight;
      ${Tn}`).replace("#include <begin_vertex>",`#include <begin_vertex>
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
`+Hi).replace("#include <beginnormal_vertex>",`#include <beginnormal_vertex>
`+Ki).replace("transformed=wearCrush(transformed,aEdge,aWear);","transformed=bikePoint;vWear.xyz=vec3(0.);")),x.fragmentShader=x.fragmentShader.replace("#include <common>",`#include <common>
      uniform vec4 uBand,uStanding;uniform float uNight,uFilm,uShower,uSalt;
      varying vec4 vBody;varying vec3 vPaint;varying vec2 vSurf;varying vec3 vGlow;varying float vDist;varying vec4 vWear;varying vec3 vAt;varying vec2 vEdge;varying float vStand;float seasonCar=0.;
      #ifdef SKIN
      varying vec4 vLamp;varying float vReverse;varying mat3 vFacing;varying vec2 vTail;
      ${xi}
      ${Di}
      #endif
      ${_n}`).replace("#include <clipping_planes_fragment>",`#include <clipping_planes_fragment>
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
      ${wi}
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
      ${yi}
      #endif`)},i||Gn(m,"car"),m.customProgramCacheKey=()=>"game-vehicle-32"+(r?"p":"")+(i?"w":"")+(a?"s":"")+(a&&n?"i":"")+(f?"m":""),m}function $i(t){const o=So(t,"near"),i=Qt[t],a=i.width/2,n=es(i),f=new vt,d=new vt,s=[a*.97,n.y0,n.z1],r=h=>[...o.p.slice(h*3,h*3+3),...o.n.slice(h*3,h*3+3),...o.c.slice(h*4,h*4+4),...o.s.slice(h*3,h*3+3),...o.u.slice(h*2,h*2+2)],m=[[0,a*.5,1],[2,n.z0,1],[2,n.z1,-1],[1,n.y0,1],[1,n.y1,-1]],p=(h,x,w)=>{const v=x.map(k=>h.vertex(k[0]-w[0],k[1]-w[1],k[2]-w[2],[k[6],k[7],k[8],k[9],k[10],k[11]],k[12],[k[3],k[4],k[5]]));v.forEach((k,z)=>{h.u[k*2]=x[z][13],h.u[k*2+1]=x[z][14]});for(let k=1;k<v.length-1;k++)h.tri(v[0],v[k],v[k+1])};for(let h=0;h<o.i.length;h+=3){const x=[0,1,2].map(z=>r(o.i[h+z])),w=x.every(z=>z[6]<.0135&&z[10]>.9);let v=w?null:x;const k=[];for(const[z,P,V]of m){if(!v)break;const j=v.map(R=>(R[z]-P)*V);if(j.every(R=>R>=0))continue;if(j.every(R=>R<=0)){k.push(v),v=null;break}const O=[],b=[];for(let R=0;R<v.length;R++){const T=v[R],D=v[(R+1)%v.length],B=j[R],le=j[(R+1)%v.length];if((B>=0?O:b).push(T),B>=0!=le>=0){const Z=B/(B-le),re=T.map((_,$)=>$===12?_:_+(D[$]-_)*Z);O.push(re),b.push(re)}}b.length>2&&k.push(b),v=O.length>2?O:null}w&&p(f,x,[0,0,0]);for(const z of k)p(f,z,[0,0,0]);v&&p(d,v,s)}const g=n.z1-n.z0,C=.42;return d.box(-.09,.02,-g+.05,-.06,C,-.05,pe.dark),d.box(-.15,C*.55,-g+.2,-.09,C*.68,-.3,pe.black),ts(f,i,n),{body:f,door:d,hinge:s}}function es(t){const{panes:o}=t,i=o.at(-1)??[-.2,.9],a=t.doors===1,n=t.livery==="ambulance"||t.tractor||t.panel||t.cargo;return{z0:a?i[0]-(n?.07:.045):o.length>1?(i[0]+o.at(-2)[1])/2:i[0]-.06,z1:i[1]+.045,y0:t.clear+.13,y1:Math.min(t.height-.05,t.tractor?3:9)}}function ts(t,o,i){const a=o.width/2,n=o.clear+.06,f=n+.3,d=a-.16,s=(i.z0+i.z1)/2-.18;t.box(-d,n,i.z0-.5,d,n+.02,i.z1+.1,pe.bed),t.box(-d-.04,n,i.z0-.4,-d,f+.42,i.z1,pe.dark);for(const r of[a*.42,-a*.42])t.box(r-.25,n,s-.26,r+.25,f,s+.26,pe.black),t.box(r-.25,f,s-.36,r+.25,f+.6,s-.24,pe.black),t.box(r-.13,f+.62,s-.36,r+.13,f+.78,s-.27,pe.black);t.box(-d,f+.1,i.z1-.22,d,f+.36,i.z1+.04,pe.dark),t.box(a*.42-.19,f+.28,i.z1-.34,a*.42+.19,f+.3,i.z1-.3,pe.gloss),t.box(a*.42-.19,f+.05,i.z1-.34,a*.42+.19,f+.07,i.z1-.3,pe.gloss);for(const r of[-1,1])t.box(a*.42+r*.18-.012,f+.05,i.z1-.34,a*.42+r*.18+.012,f+.3,i.z1-.3,pe.gloss);t.box(-d,n,i.z0-.55,d,f+.3,i.z0-.45,pe.bed)}const _e={...Qt,motorcycle:kn},Zt=[...fa,"motorcycle"],ja={near:[-2,-1,36,46],mid:[36,46,110,135],low:[110,135,190,220],far:[190,220,520,600]},as={near:[-2,-1,24,26],mid:[24,26,90,110],low:[90,110,190,220],far:ja.far},os={sedan:"sedan",sedann:"sedan",coupe:"sedan",hatch:"hatch",cuvs:"cuvm",cuvm:"cuvm",cuvl:"cuvm",suv:"suv",boxy:"suv",minivan:"suv",pickup:"pickup",pickupn:"pickup",van:"van",truck:"truck"},ns=Object.keys(ja),Ot=90,Ra=[[[.74,.75,.76],24],[[.012,.012,.014],18],[[.09,.095,.1],17],[[.52,.53,.54],13],[[.02,.045,.14],8],[[.24,.012,.014],8],[[.035,.1,.17],3],[[.03,.07,.05],2.5],[[.14,.1,.07],2],[[.42,.36,.26],2],[[.3,.06,.015],1.5],[[.06,.02,.03],1.5]];function Ns(t){let o=t()*Ra.reduce((i,a)=>i+a[1],0);for(const[i,a]of Ra)if((o-=a)<=0)return i;return Ra[0][0]}const po=[[.65,.68,.7],[.085,.19,.29],[.47,.5,.51],[.34,.044,.028],[.77,.75,.68],[.055,.18,.16],[.23,.27,.31]],bo=[[.57,.68,.75],[.32,.57,.66],[.66,.69,.71]],is=[.92,.46,.014],xo=[[.02,.15,.055],[.72,.73,.72],[.02,.075,.24],[.035,.21,.05],[.5,.13,.012],[.3,.32,.33]];function ss(t,o,i,a){if(t==="garbage")return xo[Math.floor(a*xo.length)];if(t==="trailer")return po[Math.floor(a*po.length)];if((t==="sedan"||t==="sedann"||t==="minivan")&&a<i)return is;if(t==="van"||t==="pickup"||t==="pickupn"||t==="truck"){const n=t[0]==="p"?.16:t==="van"?.52:.62;if(a<n)return bo[Math.floor(a/n*bo.length)]}return o}function rs(t,o){const i=["pickup","pickupn","van","truck","semi","rig","trailer","bus","schoolbus","garbage"].includes(t),a=t==="ambulance"||t==="police",n=(o*17+.31)%1;return Math.floor(255*(i?Math.sqrt(n):a?n*.48:n*n))}const ha=t=>t.fixed?t.who:t.finish+t.who*.5;function ra(t,o=null){const i=new $t,a=t.arrays(),n=new Int8Array(a.position.length/3*2);if(o)for(let f=0;f<n.length/2;f++){const d=a.position[f*3],s=a.position[f*3+2],r=o.end;n[f*2]=Math.round(St(s>0?s/o.front:-s/r,-1,1)*127),n[f*2+1]=Math.round(St(d/(o.width/2),-1,1)*127)}return i.setAttribute("aEdge",new yt(n,2,!0)),i.setAttribute("position",new yt(a.position,3)),i.setAttribute("normal",new yt(a.normal,3,!0)),i.setAttribute("aColor",new yt(a.color,4,!0)),i.setAttribute("aSkin",new yt(a.uv,2)),i.setAttribute("aSurf",new yt(a.surf,3,!1)),i.setIndex(new yt(a.index,1)),i}let Go=0;function Ca(t){for(let o=1;o<t.length;o++){const i=t[o],a=i.at;if(t[o-1].at<=a)continue;let n=o-1;for(;n>=0&&t[n].at>a;)t[n+1]=t[n],n--;t[n+1]=i}}function wo(t){for(let o=1;o<t.length;o++){const i=t[o],a=i[0];if(t[o-1][0]<=a)continue;let n=o-1;for(;n>=0&&t[n][0]>a;)t[n+1]=t[n],n--;t[n+1]=i}}function We(t,o,i,a,{paint:n=!0,castShadow:f=!1,receiveShadow:d=!0,persist:s=!1,inMap:r=null}={}){let m=null,p=0,g=0,C=null,h=null,x=null,w=null;const v=[],k=new Map;let z=0,P=0,V=0,j=0,O=null,b=null,R=null,T=null;const D=[],B=F=>{if(F<=j)return;const J=Math.max(64,F*2),Q=(se,H)=>{const ve=new Float32Array(J*H);return se&&ve.set(se),ve};O=Q(O,16),n&&(b=Q(b,4),R=Q(R,4),T=Q(T,4)),j=J},le={counts:[0,0,0],at:[],room:Et-6},Z=F=>{const J=m,Q=o.clone();if(n&&(Q.setAttribute("aPaint",new da(new Float32Array(F*4),4)),Q.setAttribute("aLights",new da(new Float32Array(F*4),4)),Q.setAttribute("aWear",new da(new Float32Array(F*4),4))),m=new Sa(Q,i,F),m.instanceMatrix.setUsage(Dn),m.frustumCulled=!1,m.castShadow=f,m.receiveShadow=d,m.count=0,m.visible=!1,m.name="fleet",f&&(m.customDepthMaterial=Wo(),Vn(m,()=>le,r),qn(m)),f&&!n){let se=0;m.onBeforeRender=()=>{se=m.count,m.count=0},m.onAfterRender=()=>{m.count=se},m.blank=()=>!0}if(p=F,J){if(m.instanceMatrix.array.set(J.instanceMatrix.array),n)for(const se of["aPaint","aLights","aWear"])Q.attributes[se].array.set(J.geometry.attributes[se].array);m.count=J.count,t.remove(J),J.dispose(),J.geometry.dispose()}t.add(m),C=m.instanceMatrix.array,n&&(h=Q.attributes.aPaint.array,x=Q.attributes.aLights.array,w=Q.attributes.aWear.array)};Z(a);const re=F=>{if(s)B(F);else for(;F>p;)m.count=g,Z(p*2)},_=[],$=[],q=[],he=[];let te=0,ue=0;const ae=(F,J)=>{J<=0||(te&&F<=_[te-1]&&F+J>=_[te-2]?(_[te-2]=Math.min(_[te-2],F),_[te-1]=Math.max(_[te-1],F+J)):(_[te++]=F,_[te++]=F+J))},ce=(F,J)=>{for(let Q=F;Q<F+J;Q++)C.fill(0,Q*16,Q*16+16),C[Q*16+13]=-1e5,C[Q*16+15]=1;ae(F,J)},K=(F,J)=>{const Q=F.b.n;C.copyWithin(J*16,F.at*16,(F.at+Q)*16),n&&(h.copyWithin(J*4,F.at*4,(F.at+Q)*4),x.copyWithin(J*4,F.at*4,(F.at+Q)*4),w.copyWithin(J*4,F.at*4,(F.at+Q)*4)),ae(J,Q),F.at=J},E=(F,J)=>{const Q=q.pop()??[0,0];Q[0]=F,Q[1]=J,D.push(Q)},U=F=>{const J=D[F];for(let Q=F;Q<D.length-1;Q++)D[Q]=D[Q+1];D.pop(),q.push(J)},G=()=>{for(let F=0;F<D.length-1;)D[F][0]+D[F][1]===D[F+1][0]?(D[F][1]+=D[F+1][1],U(F+1)):F++},me=()=>{for(;D.length&&D[D.length-1][0]+D[D.length-1][1]===V;){const F=D.pop();V=F[0],q.push(F)}},ne=(F,J,Q)=>{for(let se=0,H=V*Q,ve=g*Q;se<ve;se++)if(F[H+se]!==J[se])return!1;return!0},de=(F,J,Q)=>{for(let se=0,H=V*Q,ve=g*Q;se<ve;se++)F[H+se]=J[se]},be=(F,J)=>{F.clearUpdateRanges(),F.addUpdateRange(0,g*J),F.needsUpdate=!0},ge=(F,J)=>{F.clearUpdateRanges();for(let Q=0;Q<te;Q+=2)_[Q]<P&&F.addUpdateRange(_[Q]*J,(Math.min(_[Q+1],P)-_[Q])*J);F.needsUpdate=!0};return{sorting:le,begin(){g=0,z++},push(F,J,Q=J.wear){re(g+1);const se=s?O:C,H=s?b:h,ve=s?R:x,Oe=s?T:w,Ie=g*16;for(let ze=0;ze<16;ze++)se[Ie+ze]=F[ze];if(n){const ze=g*4,dt=J.paint,Ye=J.lamps;H[ze]=dt[0],H[ze+1]=dt[1],H[ze+2]=dt[2],H[ze+3]=ha(J),ve[ze]=Ye[0],ve[ze+1]=Ye[1],ve[ze+2]=Ye[2],ve[ze+3]=Ye[3],Oe[ze]=Q[0],Oe[ze+1]=Q[1],Oe[ze+2]=Q[2],Oe[ze+3]=Q[3]}g++},keep(F){let J=k.get(F);J||(J=he.pop()??{b:null,at:-1,f:0},J.b=F,J.at=-1,k.set(F,J),v.push(J)),J.f=z},end(){if(!s){if(m.count=g,m.visible=g>0,!g)return;be(m.instanceMatrix,16),n&&(be(m.geometry.attributes.aPaint,4),be(m.geometry.attributes.aLights,4),be(m.geometry.attributes.aWear,4));return}te=0,ue=0;let F=0;for(let se=0;se<v.length;se++){const H=v[se];if(H.f===z){H.at<0?$[ue++]=H:v[F++]=H;continue}k.delete(H.b),H.at>=0&&(ce(H.at,H.b.n),E(H.at,H.b.n)),H.b=null,he.push(H)}v.length=F;let J=0;for(let se=0;se<D.length;se++)J+=D[se][1];if(J>Math.max(16,V/8)){Ca(v);let se=0;for(let H=0;H<v.length;H++){const ve=v[H];ve.at!==se&&K(ve,se),se+=ve.b.n}for(;D.length;)q.push(D.pop());V=se}for(let se=0;se<ue;se++){const H=$[se],ve=H.b.n;let Oe=0;for(;Oe<D.length&&D[Oe][1]<ve;)Oe++;if(Oe<D.length){const Ie=D[Oe];H.at=Ie[0],Ie[1]===ve?U(Oe):(Ie[0]+=ve,Ie[1]-=ve)}else H.at=V,V+=ve;for(;V+g>p;)m.count=Math.min(P,p),Z(p*2);C.set(H.b.m,H.at*16),n&&(h.set(H.b.paint,H.at*4),x.set(H.b.lights,H.at*4),w.set(H.b.wear,H.at*4)),ae(H.at,ve),v.push(H),$[se]=null}wo(D),G(),Ca(v),me();for(let se=0;se<12&&D.length&&v.length;se++){const H=D[0];let ve=null;for(let ze=v.length-1;ze>=0&&v[ze].at>H[0];ze--)if(v[ze].b.n<=H[1]){ve=v[ze];break}if(!ve)break;const Oe=ve.at,Ie=ve.b.n;K(ve,H[0]),H[1]===Ie?U(0):(H[0]+=Ie,H[1]-=Ie),ce(Oe,Ie),E(Oe,Ie),wo(D),G(),Ca(v),me()}for(;V+g>p;)m.count=Math.min(P,p),Z(p*2);g&&!(ne(C,O,16)&&(!n||ne(h,b,4)&&ne(x,R,4)&&ne(w,T,4)))&&(de(C,O,16),n&&(de(h,b,4),de(x,R,4),de(w,T,4)),ae(V,g)),P=V+g,m.count=P,m.visible=P>0;let Q=!1;for(let se=0;se<te;se+=2)_[se]<P&&(Q=!0,Go+=Math.min(_[se+1],P)-_[se]);Q&&(ge(m.instanceMatrix,16),n&&(ge(m.geometry.attributes.aPaint,4),ge(m.geometry.attributes.aLights,4),ge(m.geometry.attributes.aWear,4)))},get count(){return s?P:g},get mesh(){return m},fillAll(F){re(g+F.n);const J=s?O:C,Q=s?b:h,se=s?R:x,H=s?T:w;J.set(F.m,g*16),n&&(Q.set(F.paint,g*4),se.set(F.lights,g*4),H.set(F.wear,g*4)),g+=F.n},fill(F){re(g+F.length/16),(s?O:C).set(F,g*16),g+=F.length/16},dispose(){t.remove(m),m.dispose(),m.geometry.dispose(),o.dispose()}}}function ls(t,o){const i={},a=[],n=[],f=new Set;let d=1/0;for(const s of t)if(!s.hidden){if(!s.under){(i[s.type]??=[]).push(s);continue}f.add(s.garage),s.y-(o.get(s.garage)?.y0??s.y)>1?(n.push(s),d=Math.min(d,s.y)):a.push(s)}for(const s in i){const r=i[s],m=r.length,p={n:m,m:new Float32Array(m*16),paint:new Float32Array(m*4),lights:new Float32Array(m*4),wear:new Float32Array(m*4)};r.forEach((g,C)=>{p.m.set(g.matrix,C*16);const h=g.paint;p.paint.set([h[0],h[1],h[2],ha(g)],C*4),p.lights.set(g.lamps,C*4),p.wear.set(g.wear,C*4)}),i[s]=p}return{by:i,covered:a,up:n,low:d,ids:f}}const Et=26,Pa={cuvs:"cuvm",cuvl:"cuvm",boxy:"suv",sedann:"sedan",coupe:"sedan",pickupn:"pickup"},la={cuvm:"cuvs",cuvl:"cuvs",boxy:"suv",sedann:"sedan",coupe:"sedan",pickupn:"pickup"};function fs(t,o=null){const i={};for(const a of t)!a.hidden&&!o?.(a)&&(i[a.type]??=[]).push(a);for(const a in i){const n=i[a],f=new Float32Array(n.length*16);n.forEach((d,s)=>f.set(d.matrix,s*16)),i[a]=f}return i}const ot=new ua,zt=new En,La=new Nn(0,0,0,"YXZ"),Oa=new ft,yo=new ft(1,1,1),Dt=new ua,ds=new ft,cs=new Map(Zt.map((t,o)=>[_e[t],o+1]));function Ia(t){const o=t.spec;return ot.fromArray(t.contactMatrix??t.matrix),Dt.makeScale(o.width*1.5,cs.get(o),(o.front-o.end)*1.16),Dt.setPosition(0,.015,(o.front+o.end)/2),ot.multiply(Dt).elements}const hs={2:[.95,.95,.95,.95,.95,.92,.85,.7,.58,.55,.55,.55,.55,.55,.55,.58,.65,.75,.85,.9,.92,.94,.95,.95],3:[.92,.92,.92,.92,.92,.9,.85,.75,.65,.62,.62,.62,.62,.62,.62,.65,.7,.78,.85,.88,.9,.91,.92,.92],4:[.05,.05,.05,.05,.05,.08,.25,.6,.88,.92,.92,.9,.85,.88,.9,.88,.75,.45,.22,.14,.1,.08,.06,.05],5:[.05,.04,.04,.04,.04,.05,.1,.2,.35,.5,.65,.75,.82,.8,.75,.75,.78,.82,.78,.65,.48,.3,.15,.08],6:[.3,.28,.26,.25,.25,.27,.35,.55,.78,.9,.94,.96,.97,.96,.95,.93,.9,.86,.84,.8,.72,.6,.46,.36],7:[.98,.98,.98,.98,.98,.97,.95,.92,.89,.87,.86,.86,.86,.86,.86,.87,.89,.92,.94,.96,.97,.98,.98,.98]},ko=(t,o)=>{const i=hs[t.park];if(!i)return!0;const a=(Math.floor(o)%24+24)%24,n=o-Math.floor(o);return t.chance<i[a]*(1-n)+i[(a+1)%24]*n};let Mo=12;function Ea(t,o,i,a=2.2,n=0,f=.07*t){return t<=0||i<1?!1:o>0?.15+(o-.15)*t/i>3.2+1.75+.07*t:a+(o-a)*t/i<n-f}function Ds(t,{scale:o=1,cull:i=()=>!1}={}){const a=Qn(new ca);a.name="Vehicles",a.matrixAutoUpdate=!1,t.add(a);const n=new ca;n.matrixAutoUpdate=!1,a.add(n);const f={uViewer:{value:new ft},uTime:{value:0}},d=(e,l)=>Object.fromEntries(Object.entries(e).map(([c,M])=>[c,M.map((u,y)=>c==="far"&&y>1||u<0?u:u*l)])),s=d(as,Math.min(1,o)),r=d(ja,o),m=[s.near[3],s.mid[0],s.mid[3],s.low[0],s.low[3],s.far[0],s.far[3],Ot],p=Object.fromEntries(fa.filter(e=>!_e[e].trailer).map(e=>[e,Xi(e)])),g=Object.fromEntries(Object.entries(r).map(([e,l])=>[e,Xt(f,l,{parked:s[e]})])),C={},h={},x=(e,l)=>p[e]||e==="motorcycle"?C[e+l]??=Xt(f,r[l],{parked:s[l],skin:p[e],inside:l==="near",motorcycle:e==="motorcycle",family:e==="motorcycle"?null:h[l]??={}}):g[l];for(const e in s)for(const l of Zt)l!=="motorcycle"&&!(e==="far"&&Pa[l])&&x(l,e);for(const e in s)x("motorcycle",e);const w=Xt(f,r.near,{wheel:!0,parked:s.near}),v=new Na({colorWrite:!1,depthWrite:!1}),k={},z={},P=[],V=[],j=[],O=[];let b=!1,R=typeof document>"u";const T=Bo().then(()=>{R=!0}),D=typeof location>"u"||new URLSearchParams(location.search).get("prime")!=="0",B={},le=_i(),Z={low:Xt(f,s.low,{atlas:le}),far:Xt(f,s.far,{atlas:le})};function re(){b=!0;const e={paint:!1,castShadow:!0,receiveShadow:!1,persist:!0},l={persist:!0},c=(A,S)=>{const I=_e[S];return Ti(A,I,I.panes?.length?Ga(I).z-.19:-99).scale(.95,.965,.975).translate(0,.02,0)};function M(A,S,I,L){const N={low:We(a,S,L?Z.low:x(A,"low"),64,l),far:!L&&Pa[A]?null:We(a,I,L?Z.far:x(A,"far"),128,l),shadow:We(a,c(S,A),v,32,{...e,inMap:Y=>Y===0}),shades:!L&&la[A]?null:[0,1,2].map(Y=>We(a,c(I,A),v,64,{...e,inMap:W=>W>=1&&W>=Y})),shadowOld:We(a,c(S,A),v,8,{...e,persist:!1}),shadeOld:We(a,c(I,A),v,8,{...e,persist:!1}),run:L?null:We(n,c(S,A),v,16,{...e,persist:!1,inMap:Y=>Y<2}),runs:L||la[A]?null:We(n,c(I,A),v,32,{...e,persist:!1,inMap:Y=>Y>0}),cast:[[],[],[]],blocks:[[],[],[]],castN:[0,0,0],blockN:[0,0,0]};return P.push(N),V.push([N.low,N.far,N.shadow,...N.shades??[],N.run,N.runs,N.shadowOld,N.shadeOld].filter(Boolean)),N}const u={};for(const A of Zt){const S=N=>ra(A==="motorcycle"?Mn(N):So(A,N),_e[A]),I=B[A]=M(A,S("low"),S("far"),!1);I.near=We(a,S("near"),x(A,"near"),24,l),I.mid=We(a,S("mid"),x(A,"mid"),48,l),V.at(-1).push(I.near,I.mid);const L=os[A];if(L){if(!u[L]){const N=Ui(L,_e[L]);u[L]=M(L,N,N.clone(),!0)}k[A]={...u[L],near:I.near,mid:I.mid}}else k[A]=I}for(const A in B){const S=B[A];S.far??=B[Pa[A]].far,S.shades??=B[la[A]].shades,S.runs??=B[la[A]].runs}const y={};Ni();for(const A of fa)for(const S of _e[A].wheels??[_e[A].wheel])y[S]??=A;for(const A of Object.keys(y)){const S=Po({..._e[y[A]],wheel:A,radius:1});z[A]=We(a,ra(S),w,96,{persist:!0})}j.push(...Object.values(z))}const _=new Na({map:pi(Zt.map(e=>_e[e])),transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-2});_.onBeforeCompile=e=>{e.uniforms.uViewer=f.uViewer,e.vertexShader=e.vertexShader.replace("#include <uv_vertex>",`#include <uv_vertex>
      vMapUv.y=(vMapUv.y+floor(length(instanceMatrix[1].xyz)+.5)-1.)/${Zt.length}.;`),e.vertexShader=e.vertexShader.replace("#include <common>",`#include <common>
uniform vec3 uViewer;varying float vDist;`).replace("#include <begin_vertex>",`#include <begin_vertex>
vDist=distance((modelMatrix*instanceMatrix)[3].xyz,uViewer);`),e.fragmentShader=e.fragmentShader.replace("#include <common>",`#include <common>
varying float vDist;`).replace("#include <alphamap_fragment>",`diffuseColor.a*=1.-smoothstep(${Ot*.55},${Ot-4}.,vDist);`)},_.customProgramCacheKey=()=>"game-contact";const $=Wi(a),q=We(a,new Ro(1,1).rotateX(-Math.PI/2),_,96,{paint:!1,receiveShadow:!1,persist:!0}),he=new Set,te=new Set,ue=new Map,ae=new Map,ce=new Set,K={covered:1,shade:1,keep:!0,shutKept:!0,shadeKept:!0,liveKept:!0,sight:!1,cellCasts:!0},E={liveMade:0,shutKept:0,coveredKept:0,coveredLive:0,loose:0,picMade:0,deepMade:0,deepKept:0,live:0,written:0,why:{}},U=.5,G=32;function me(e,l=!1){const c=l?"deck":"grid";if(e[c]?.v===e.v)return e[c];const M=e.x0-4,u=e.z0-4,y=Math.ceil((e.x1-e.x0+8)/U)+1,A=Math.ceil((e.z1-e.z0+8)/U)+1,S=new Uint8Array(y*A),I=new Map;for(const Y of e.cars){const W=Math.round((Y.yaw%Math.PI+Math.PI)%Math.PI/(Math.PI/90))%90;I.has(W)||I.set(W,[]),I.get(W).push(Y)}const L=new Set,N=[];for(const Y of[...I.keys()].sort((W,ee)=>I.get(ee).length-I.get(W).length||W-ee)){if(L.has(Y))continue;const W=[Y,(Y+1)%90,(Y+89)%90].filter(ee=>I.has(ee)&&!L.has(ee));for(const ee of W)L.add(ee);N.push(W)}for(const Y of N){const W=Y.reduce((X,Re)=>I.get(Re).length>I.get(X).length?Re:X,Y[0]),ee=W*Math.PI/90,Me=Math.sin(ee),ye=Math.cos(ee),ie=ye,Pe=-Me,Ae=Y.flatMap(X=>I.get(X)).map(X=>(X.along=[ie,Pe],{u:X.x*ie+X.z*Pe,v:X.x*Me+X.z*ye})).sort((X,Re)=>X.v-Re.v),fe=[];for(const X of Ae){const Re=fe.at(-1);Re&&X.v-Re.first<.8?(Re.us.push(X.u),Re.sum+=X.v):fe.push({us:[X.u],sum:X.v,first:X.v})}const oe=fe.map(X=>{X.v=X.sum/X.us.length,X.us.sort((Ee,De)=>Ee-De);const Re=[[X.us[0],X.us[0]]];for(const Ee of X.us){const De=Re.at(-1);Ee-De[1]<=20?De[1]=Ee:Re.push([Ee,Ee])}return Re}),Ce=[];fe.forEach((X,Re)=>{for(const[Ee,De]of oe[Re])Ce.push([Ee-1.2,De+1.2,X.v-2.4,X.v+2.4]);for(let Ee=Re+1;Ee<Math.min(fe.length,l?1/0:Re+2);Ee++){const De=fe[Ee];if(De.v-X.v>14)break;if(De.v-X.v>(l?0:8))for(const[Ke,Ue]of oe[Re])for(const[Ge,lt]of oe[Ee]){const et=Math.max(Ke,Ge)-1.2,fo=Math.min(Ue,lt)+1.2;fo>et&&Ce.push([et,fo,X.v,De.v])}}});const xe=(X,Re,Ee)=>{const De=Re*ie+Ee*Pe,Ke=Re*Me+Ee*ye;return De>=X[0]&&De<=X[1]&&Ke>=X[2]&&Ke<=X[3]};for(const X of Ce){let Re=1/0,Ee=-1/0,De=1/0,Ke=-1/0;for(const[Ue,Ge]of[[X[0],X[2]],[X[1],X[2]],[X[0],X[3]],[X[1],X[3]]]){const lt=Ue*ie+Ge*Me,et=Ue*Pe+Ge*ye;Re=Math.min(Re,lt),Ee=Math.max(Ee,lt),De=Math.min(De,et),Ke=Math.max(Ke,et)}for(let Ue=Math.max(0,Math.floor((De-u)/U));Ue<=Math.min(A-1,Math.floor((Ke-u)/U));Ue++)for(let Ge=Math.max(0,Math.floor((Re-M)/U));Ge<=Math.min(y-1,Math.floor((Ee-M)/U));Ge++){const lt=M+Ge*U,et=u+Ue*U;xe(X,lt,et)&&xe(X,lt+U,et)&&xe(X,lt,et+U)&&xe(X,lt+U,et+U)&&(S[Ue*y+Ge]=1)}}}e[c]={v:e.v,x0:M,z0:u,nx:y,nz:A,cells:S};for(const Y of e.cars)Y[l?"deckInset":"inset"]=null;return e[c]}const ne=[0,0];function de(e,l,c,M=!1){const u=M?"deckInset":"inset";if(e[u]?.[c]>=0)return e[u][c];if(ne[+M]<=0)return null;const y=me(l,M),A=c*2*Math.PI/G,S=Math.cos(A),I=Math.sin(A);e[u]??=new Float32Array(G).fill(-1);let L=0;for(;L<200;L+=U){const N=Math.floor((e.x+S*L-y.x0)/U),Y=Math.floor((e.z+I*L-y.z0)/U);if(N<0||Y<0||N>=y.nx||Y>=y.nz||!y.cells[Y*y.nx+N])break}return ne[+M]-=L/U+1,e[u][c]=L}function be(e,l,c,M){const u=ae.get(e.garage);if(!u)return!1;const y=l-e.x,A=M-e.z,S=tt(y,A);if(S<1)return!1;const I=(Math.atan2(A,y)/(2*Math.PI/G)+G)%G,L=Math.floor(I)%G,N=de(e,u,L),Y=N===null?null:de(e,u,(L+1)%G);if(Y===null)return!1;const W=Math.min(N,Y)*.98,ee=e.along?Math.abs(y*e.along[0]+A*e.along[1])/S:1;return Ea(W,c-e.y,S,e.spec.tall??e.spec.height,e.y-u.y0>1?1:0,.07*ee*W)}function ge(e,l,c,M,u,y=u){const A=ae.get(e.garage);if(!A)return 2;const S=l-e.x,I=M-e.z,L=tt(S,I);if(L<1)return 0;const N=(Math.atan2(I,S)/(2*Math.PI/G)+G)%G,Y=Math.floor(N)%G,W=de(e,A,Y),ee=W===null?null:de(e,A,(Y+1)%G);if(ee===null)return-1;const Me=Math.min(W,ee)*.98,ye=e.along?Math.abs(S*e.along[0]+I*e.along[1])/L:1,ie=c-e.y,Pe=e.spec.tall??e.spec.height,Ae=e.y-A.y0>1?1:0,fe=Ea(Me,ie,L,Pe,Ae,.07*ye*Me)?1:0;if(Me<=0||Math.abs(ie)<=y||L<=2*u)return fe;const oe=u/(L-u)/(2*Math.PI/G),Ce=N-Math.floor(N);if(Math.min(Ce,1-Ce)<=oe)return fe;const xe=ie>0?.15+(ie-.15)*Me/L-(4.95+.07*Me):Pe+(ie-Pe)*Me/L-(Ae-.07*ye*Me),X=Me/(L-u)*y+(Math.abs(ie>0?ie-.15:ie-Pe)+y)*Me/(L*(L-u))*u+(ie>0?0:.07*Me/(L-u)*u);return fe+(Math.abs(xe)>X*1.05?2:0)}const F=[8,4,2,1];function J(e,l,c,M){if(!K.shutKept)return be(e,l,c,M);const u=e.kept,y=ae.get(e.garage);if(u&&u.b===y&&u.v===y?.v&&(u.x-l)**2+(u.z-M)**2<u.m*u.m&&Math.abs(u.y-c)<u.ym)return E.shutKept++,u.a;if(e.kept=null,!y)return!1;const A=l-e.x,S=M-e.z,I=tt(A,S);if(I<1)return!1;const L=(Math.atan2(S,A)/(2*Math.PI/G)+G)%G,N=Math.floor(L)%G,Y=de(e,y,N),W=Y===null?null:de(e,y,(N+1)%G);if(W===null)return!1;const ee=Math.min(Y,W)*.98,Me=e.along?Math.abs(A*e.along[0]+S*e.along[1])/I:1,ye=c-e.y,ie=e.spec.tall??e.spec.height,Pe=e.y-y.y0>1?1:0,Ae=Ea(ee,ye,I,ie,Pe,.07*Me*ee);if(ee<=0)return Ae;const fe=L-Math.floor(L),oe=Math.min(fe,1-fe),Ce=ye>0?.15+(ye-.15)*ee/I-(4.95+.07*ee):ie+(ye-ie)*ee/I-(Pe-.07*Me*ee);for(const xe of F){const X=Math.min(xe,ut);if(Math.abs(ye)<=X||I<=2*xe||oe<=xe/(I-xe)/(2*Math.PI/G))continue;const Re=ee/(I-xe)*X+(Math.abs(ye>0?ye-.15:ye-ie)+X)*ee/(I*(I-xe))*xe+(ye>0?0:.07*ee/(I-xe)*xe);if(Math.abs(Ce)>Re*1.05)return e.kept={x:l,y:c,z:M,m:xe,ym:X,a:Ae,b:y,v:y.v},Ae}return Ae}function Q(e){if(!e.under)return!1;const l=ae.get(e.garage),c=ho(),M=Hn();if(!l||!M)return!1;if(e.darkAt===c&&e.darkOf===l.v)return e.dark;const u=tt(M.x,M.z),y=(Math.atan2(M.z,M.x)/(2*Math.PI/G)+G)%G,A=Math.floor(y)%G,S=de(e,l,A,!0),I=S===null?null:de(e,l,(A+1)%G,!0);if(I===null)return null;const L=e.spec,N=Math.min(S,I)*.98,Y=tt(Math.max(L.front,-L.end),L.width/2);if(l.rampOf!==l.v){const W=new Set;for(const ee of l.cars)W.add(Math.round((ee.y-l.y0)*10));l.ramp=W.size>12,l.rampOf=l.v}return e.darkAt=c,e.darkOf=l.v,e.dark=M.y>.02&&.15+(N-Y)*M.y/Math.max(u,.001)>3.2+(l.ramp?3.5:0)+.07*N}function se(e){for(let l=0;l<e.length;l++){const c=e[l];if(ae.get(c[0])!==c[1]||c[1].v!==c[2])return!1}return!0}function H(e){for(let l=0;l<e.length;l++){const c=e[l],M=c[0];if(ae.get(M.id)!==M||M.v!==c[1])return!1}return!0}const ve=e=>K.shade===2?e.under:K.shade===1&&Q(e)===!0;function Oe(e){const l=K.shade,c=(e.blocks??={})[l],M=ho();if(c&&(l!==1||c.v===M&&!c.pending&&se(c.gs)))return c.by;let u=0;const y=new Map,A=fs(e.list,l===1?S=>{if(!S.under)return!1;const I=ae.get(S.garage);I&&y.set(S.garage,[S.garage,I,I.v]);const L=Q(S);return L===null&&u++,L===!0}:l===2?S=>S.under:null);for(const S in A)A[S]={n:A[S].length/16,m:A[S]};return e.blocks[l]={by:A,v:M,pending:u,gs:[...y.values()]},A}const Ie=new Map,ze=new Float32Array(4);function dt(e){if(!Ie.has(e)){const{body:l,door:c,hinge:M}=$i(e);Ie.set(e,{body:We(a,ra(l,_e[e]),x(e,"near"),2),door:We(a,ra(c),x(e,"near"),2),hinge:M}),O.push(Ie.get(e))}return Ie.get(e)}function Ye(e){if(e.q?zt.set(e.q[0],e.q[1],e.q[2],e.q[3]):zt.setFromEuler(La.set(e.pitch||0,e.yaw||0,e.roll||0)),ot.compose(Oa.set(e.x,e.y,e.z),zt,yo),ot.toArray(e.matrix),e.spec.motorcycle){zt.setFromEuler(La.set(e.pitch,e.yaw,0)),ot.compose(Oa.set(e.x,e.y,e.z),zt,yo).toArray(e.contactMatrix??=new Float32Array(16));const l=e.riderPose??=new Float32Array(4);l[0]=e.wheelAngle,l[1]=e.steer,l[2]=e.vacant||e.wrecked?-1:1-Nt(.25,2.1,Math.abs(e.spin)*e.spec.radius),l[3]=e.wear[3]}}const Tt={};function _t({type:e="sedan",x:l=0,y:c=0,z:M=0,yaw:u=0,pitch:y=0,roll:A=0,paint:S=[.5,.5,.5],fixed:I=!1,cabs:L=0,basePaint:N=null,finish:Y=0,rim:W=null}){if(_e[e]||(e="sedan"),!N){const Me=I?Math.abs(Math.sin(l*43.71+M*17.83)*8191)%1:(Tt[e]=(Tt[e]??0)+1)*.61803398875%1;S=ss(e,S,L,Me),Y=rs(e,Me);const{wheels:ye,wheel:ie}=_e[e];W=ye?ye[Math.floor(Me*7919)%ye.length]:ie}const ee={type:e,rim:W??_e[e].wheel,spec:_e[e],x:l,y:c,z:M,yaw:u,pitch:y,roll:A,paint:S,fixed:I,finish:Y,matrix:new Float32Array(16),lamps:[0,0,0,0],lights:{head:0,brake:0,turn:0,reverse:0},wear:new Float32Array(4),spin:0,lost:0,door:0,hubs:null,q:null,wheelAngle:0,steer:0,hidden:!1,who:I?-1-Y/256:0,char:0,basePaint:S,cell:null,parked:!1,park:0,chance:0,garage:0,under:!1,home:null,owner:null,airborne:!1,contactMatrix:null,riderPose:null,wheelPoses:null,lit:0};return Ye(ee),he.add(ee),te.add(ee),ee}function Ut(e){if(e.garage){const c=ae.get(e.garage);c&&(c.cars.delete(e),c.v++,--c.n||ae.delete(e.garage)),e.garage=0}const l=e.cell;if(l){const c=l.list.indexOf(e);c>=0&&(l.list.splice(c,1),l.blocks=l.draw=l.pic=null,je++),l.list.length||ue.delete(l.key),e.cell=null}return te.delete(e),he.delete(e)}const Ne=48;let je=0;function Wt(e){const l=Math.floor(e.x/Ne),c=Math.floor(e.z/Ne),M=`${l},${c}`;let u=ue.get(M);u||ue.set(M,u={key:M,x:(l+.5)*Ne,y:e.y,z:(c+.5)*Ne,y0:e.y,y1:e.y,r:0,list:[]}),u.y0=Math.min(u.y0,e.y),u.y1=Math.max(u.y1,e.y),u.y=(u.y0+u.y1)/2,u.r=tt(Ne*.7072+4,(u.y1-u.y0)/2+2),u.list.push(e),u.blocks=u.draw=u.pic=null,e.cell=u,te.delete(e),je++}function ct(e,l,c,M,u=!1){for(let y=Math.floor((l-c)/Ne);y<=Math.floor((l+c)/Ne);y++)for(let A=Math.floor((e-c)/Ne);A<=Math.floor((e+c)/Ne);A++){const S=ue.get(`${A},${y}`);if(S)for(const I of S.list)I.fixed&&I.hidden===u&&(I.x-e)**2+(I.z-l)**2<c*c&&M(I)}}const Ft=e=>{const l=e.spec;lo.stood?.(e.x,e.y+(l.tall??l.height)/2,e.z,Math.hypot(l.front-l.end,l.width)/2+1)},ht=new Set,pt=(e,l)=>`${Math.round(e*4)},${Math.round(l*4)}`;function jo(e){if(!e.parked)return e;ht.add(pt(e.x,e.z)),Ft(e);const l=_t({...e,fixed:!1});return l.wear.set(e.wear),l.home=[e.x,e.z],l.steer=e.steer,Ut(e),l}function Vo(e){Ft(e),ht.delete(pt(e.x,e.z)),he.add(e),Wt(e)}const Va=new Map;function qa(e,l=null){const{spec:c}=e,M=z[e.rim],u=e.matrix;e.fixed?(ze[0]=u[12],ze[1]=u[13],ze[2]=u[14]):ze[1]=ze[2]=0,ze[3]=e.wear[3];let y=Va.get(c);y||Va.set(c,y=Fa(c));for(let A=0;A<y.length*2;A++){const S=A<4?A:A-2,I=e.wheelPoses?.[S];if(e.lost>>S&1)continue;const L=y[A>>1],N=L[0],Y=L[1],W=L[2],ee=L[3],Me=A%2?-1:1,ye=I?.angle??e.wheelAngle,ie=I?.steer??(A<2&&!c.trailer?e.steer:0);e.fixed||(ze[0]=Nt(16,42,Math.abs(I?.spin??e.spin))),zt.setFromEuler(La.set(Me>0?ye:-ye,ie+(Me>0?0:Math.PI),0,"YXZ"));for(let Pe=0;Pe<(ee?2:1);Pe++)Dt.compose(Oa.set(Me*(N-Pe*Y*.64),e.hubs?.[S]??Y,W),zt,ds.setScalar(Y)),ot.fromArray(u).multiply(Dt),l?l(M,ot.elements,e,ze):M.push(ot.elements,e,ze)}}const Se=8,ut=1,ma=.1,qo=Math.cos(ma),Ha=2;let Gt=0;const Ho=(e,l)=>e===l||!!e&&!!l&&e[3]===l[3]&&e[4]===l[4]&&e[0]*l[0]+e[1]*l[1]+e[2]*l[2]>=qo;let ga=0,mt=0,Je=0,Ve=0,$e=0,Ka=0,ea=null,bt=null,ta=null,aa=null;const Ya=new Map,xt=[],jt=[],va=[],Xe=[],Ct=[0,0,0,0],Ko=new Uint8Array(0),Yo=[],pa=()=>{ga++,mt=0,Je=0,Ve=0},qe=(e,l)=>{let c=Ya.get(e);c||Ya.set(e,c={list:e,a:[],n:0,stamp:0}),c.stamp!==ga&&(c.stamp=ga,c.n=0,xt[mt++]=c),c.a[c.n++]=l},Xa=(e,l)=>{if(!l||e.n!==l.length)return!1;for(let c=0;c<e.n;c++)if(e.a[c]!==l[c])return!1;return!0},ba=()=>{for(let e=0;e<mt;e++){const l=xt[e];for(let c=0;c<l.n;c++)l.a[c]=null;l.n=0,xt[e]=null}for(let e=0;e<Je;e++)jt[e]=null;for(let e=0;e<Ve;e++)Xe[e]=null;mt=Je=Ve=0},Za=e=>{for(let l=0;l<Je;l++)if(jt[l]===e)return;jt[Je]=e,va[Je++]=e.v},Qa=e=>{if(e&&e.length===Je){let c=0;for(;c<Je&&e[c][0]===jt[c]&&e[c][1]===va[c];)c++;if(c===Je)return e}const l=[];for(let c=0;c<Je;c++)l.push([jt[c],va[c]]);return l},Ja=e=>{const l=e??new Map;l.clear();for(let c=0;c<Ve;c+=2)l.set(Xe[c],Xe[c+1]);return l},Xo=e=>{if(e<=Ka)return;const l=Math.max(64,e*2),c=(M,u)=>{const y=new Float32Array(l*u);return M&&y.set(M),y};ea=c(ea,16),bt=c(bt,4),ta=c(ta,4),aa=c(aa,4),Ka=l},xa=(e,l,c)=>{Xo($e+1),ea.set(e,$e*16);const M=l.paint,u=$e*4;bt[u]=M[0],bt[u+1]=M[1],bt[u+2]=M[2],bt[u+3]=ha(l),ta.set(l.lamps,u),aa.set(c,u),$e++},Zo=(e,l,c,M)=>xa(l,c,M),Qo=()=>({n:$e,m:ea.slice(0,$e*16),paint:bt.slice(0,$e*4),lights:ta.slice(0,$e*4),wear:aa.slice(0,$e*4)}),$a=e=>{const l=e.n,c={n:l,m:new Float32Array(l*16),paint:new Float32Array(l*4),lights:new Float32Array(l*4),wear:new Float32Array(l*4)};for(let M=0;M<l;M++){const u=e.a[M];c.m.set(u.matrix,M*16);const y=u.paint;c.paint[M*4]=y[0],c.paint[M*4+1]=y[1],c.paint[M*4+2]=y[2],c.paint[M*4+3]=ha(u),c.lights.set(u.lamps,M*4),c.wear.set(u.wear,M*4)}return c},Jo=e=>{for(let l=0;l<m.length;l++)if(Math.abs(e-m[l])<Se)return!0;return!1};function $o(e,l,c,M,u){const y=e.pic;if(y&&y.rule===K.covered&&y.sight===K.sight&&(y.x-l)**2+(y.y-c)**2+(y.z-M)**2<Se*Se&&Ho(y.cone,u)&&(!y.gs.length||Math.abs(y.y-c)<ut&&H(y.gs)))return y;if(Gt>=Ha)return null;const A=performance.now();try{return en(e,l,c,M,u,y)}finally{Gt+=performance.now()-A}}function en(e,l,c,M,u,y){E.picMade++,pa();const A=[],S=[],I=s.near[3],L=e.list;let N=null;u&&(Ct[0]=u[0],Ct[1]=u[1],Ct[2]=u[2],Ct[3]=u[3]+ma,Ct[4]=u[4],N=Ct);let Y=!1;for(let ye=0;ye<L.length;ye++){const ie=L[ye];if(ie.hidden)continue;if(!ie.fixed||ie.door>.005){Y=!0;break}const Pe=ie.x-l,Ae=ie.y-c,fe=ie.z-M,oe=kt(Pe,Ae,fe),Ce=k[ie.type],xe=ie.under&&K.covered<3;if(!(oe>s.far[3]+Se)){if(N){if(!Pt(N,Pe,Ae,fe,oe,6+Se))continue;const X=u[4]?tt(Pe,fe):oe;if(!(X>Se*1.2&&Math.acos(Math.max(-1,Math.min(1,(Pe*u[0]+Ae*u[1]+fe*u[2])/X)))+Math.asin(Se/X)<u[3]-ma)){S.push(ie);continue}}if(Jo(oe)){S.push(ie);continue}if(oe<I&&(qe(Ce.near,ie),qe(z[ie.rim],ie)),oe>s.mid[0]&&oe<s.mid[3]&&qe(Ce.mid,ie),!xe)oe>s.low[0]&&oe<s.low[3]&&qe(Ce.low,ie),oe>s.far[0]&&qe(Ce.far,ie);else if(oe>s.low[0]){const X=ae.get(ie.garage),Re=oe<s.low[3],Ee=oe>s.far[0];if(X&&l>X.x0-12-Se&&l<X.x1+12+Se&&M>X.z0-12-Se&&M<X.z1+12+Se&&c>X.y0-6-Se&&c<X.y1+14+Se)A.push(ie);else{X&&Za(X);let De=!0,Ke=!1,Ue=!1;if(Ee&&ie.y-(X?.y0??ie.y)>1&&(Ke=c-ie.y<3.2,Math.abs(c-ie.y-3.2)<=ut&&(De=!1)),Re||Ee&&!Ke){if(K.covered===2)Ue=!0;else if(K.sight){const Ge=ge(ie,l,c,M,Se,ut);Ge<0?De=!1:(Ue=(Ge&1)===1,Ge<2&&(De=!1))}}De?(E.coveredKept++,Re&&!Ue&&qe(Ce.low,ie),Ee&&!(Ue||Ke)&&qe(Ce.far,ie)):(A.push(ie),E.coveredLive++)}}oe<Ot&&!ie.airborne&&qe(q,ie)}}const W=[];if(!Y)for(let ye=0;ye<mt;ye++){const ie=xt[ye],Pe=ie.list,Ae=y?.cars.get(Pe);if(Xa(ie,Ae?.cars)){W.push([Pe,Ae.b]),Xe[Ve++]=Pe,Xe[Ve++]=Ae;continue}if($e=0,Pe===q)for(let oe=0;oe<ie.n;oe++){const Ce=ie.a[oe];xa(Ia(Ce),Ce,Ce.wear)}else if(j.includes(Pe))for(let oe=0;oe<ie.n;oe++)qa(ie.a[oe],Zo);else for(let oe=0;oe<ie.n;oe++){const Ce=ie.a[oe];xa(Ce.matrix,Ce,Ce.wear)}const fe=Qo();W.push([Pe,fe]),Xe[Ve++]=Pe,Xe[Ve++]={b:fe,cars:ie.a.slice(0,ie.n)}}E.loose+=S.length;let ee=null;u&&(ee=y?.cone??[0,0,0,0],ee[0]=u[0],ee[1]=u[1],ee[2]=u[2],ee[3]=u[3],ee[4]=u[4]);const Me={x:l,y:c,z:M,cone:ee,rule:K.covered,sight:K.sight,gs:Qa(y?.gs),live:Y,blocks:W,covered:A,loose:S,cars:Ja(y?.cars)};return ba(),e.pic=Me}function tn(e,l,c,M,u,y){const A=e.deep,S=!l&&c&&K.covered<3&&u-e.low<3.2;if(A){const L=A.low!==l||A.far!==c||A.skipUp!==S||A.rule!==K.covered||A.sight!==K.sight?"flags":A.firm?(A.x-M)**2+(A.z-y)**2>=Se*Se?"move":Math.abs(A.y-u)>=ut?"height":H(A.gs)?null:"garage":"firm";if(!L)return E.deepKept++,A;E.why[L]=(E.why[L]??0)+1}else E.why.none=(E.why.none??0)+1;if(Gt>=Ha)return null;const I=performance.now();try{return an(e,l,c,M,u,y,A,S)}finally{Gt+=performance.now()-I}}function eo(e,l,c,M,u,y,A){const S=k[e.type],I=e.under&&K.covered<3,L=ae.get(e.garage);L&&Za(L);let N=!0,Y=!1,W=!1;if(I&&c&&e.y-(L?.y0??e.y)>1&&(Y=u-e.y<3.2,Math.abs(u-e.y-3.2)<=ut&&(N=!1)),I&&(l||c&&!Y)){if(K.covered===2)W=!0;else if(K.sight){const ee=ge(e,M,u,y,Se,ut);ee<0?N=!1:(W=(ee&1)===1,ee<2&&(N=!1))}}if(!N){A.push(e);return}l&&!W&&qe(S.low,e),c&&!(W||Y)&&qe(S.far,e)}function an(e,l,c,M,u,y,A,S){E.deepMade++,pa();const I=[];for(let W=0;W<e.covered.length;W++)eo(e.covered[W],l,c,M,u,y,I);if(!S)for(let W=0;W<e.up.length;W++)eo(e.up[W],l,c,M,u,y,I);const L=[];for(let W=0;W<mt;W++){const ee=xt[W],Me=ee.list,ye=A?.cars.get(Me);if(Xa(ee,ye?.cars))L.push([Me,ye.b]),Xe[Ve++]=Me,Xe[Ve++]=ye;else{const ie=$a(ee);L.push([Me,ie]),Xe[Ve++]=Me,Xe[Ve++]={b:ie,cars:ee.a.slice(0,ee.n)}}}const N=!(c&&!l&&K.covered<3&&Math.abs(u-e.low-3.2)<=ut);E.live+=I.length;const Y={x:M,y:u,z:y,low:l,far:c,skipUp:S,rule:K.covered,sight:K.sight,firm:N,gs:Qa(A?.gs),blocks:L,live:I,cars:Ja(A?.cars)};return ba(),e.deep=Y}let to=-1e9,st=0,Ze=0,rt=0,oa=null,na=0;const ao=s.far[3],on=s.mid[3];function oo(e,l,c){if(!e.fixed&&K.shadeKept&&io){Vt[wt++]=e,e.inMap=c,e.away=l;return}const M=e.fixed&&l>=s.near[3]?k[e.type]:B[e.type];M.cast[c][M.castN[c]++]=e}function ia(e,l,c,M){c<3&&!ve(e)&&!(e.spec.motorcycle&&e.riderPose[2]<0)&&oo(e,l,c),M&&so(e,l)}function nn(){wt>no&&(Vt.length=wt,Vt.sort((e,l)=>e.away-l.away),wt=no);for(let e=0;e<wt;e++){const l=Vt[e],c=B[l.type],M=l.inMap?c.runs:c.run;M.push(l.matrix,l),qt(M.sorting.at)}}const no=320,Vt=[];let wt=0,io=!1;const sn=Kn(n,(e,l)=>{for(let c=0;c<wt;c++){const M=Vt[c],u=M.spec;if(l===2&&!M.inMap)continue;const y=(u.tall??u.height)/2,A=(u.front+u.end)/2,S=M.matrix;e(S[12]+S[4]*y+S[8]*A,S[13]+S[5]*y+S[9]*A,S[14]+S[6]*y+S[10]*A,Math.hypot(u.front-u.end,u.width,y*2)/2+.35)}},{wide:!0});function so(e,l){const c=e.fixed?k[e.type]:B[e.type],M=e.fixed?s:r;if(e.spec.motorcycle){for(const L of ns)l>M[L][0]&&l<M[L][3]&&c[L].push(e.matrix,e,e.riderPose);l<Ot&&!e.airborne&&q.push(Ia(e),e);return}if(l<M.near[3]){if(e.door>.005){const L=dt(e.type),N=L.hinge;L.body.push(e.matrix,e),ot.fromArray(e.matrix).multiply(Dt.makeRotationY(-e.door).setPosition(N[0],N[1],N[2])),L.door.push(ot.elements,e)}else c.near.push(e.matrix,e);qa(e)}l>M.mid[0]&&l<M.mid[3]&&c.mid.push(e.matrix,e);const u=l>M.low[0]&&l<M.low[3],y=l>M.far[0],A=l>M.low[0]&&e.under&&K.covered<3&&!ce.has(e.garage),S=A&&y&&Ze-e.y<3.2&&e.y-(ae.get(e.garage)?.y0??e.y)>1,I=A&&(u||y&&!S)&&(K.covered===2||K.sight&&J(e,st,Ze,rt));u&&!I&&c.low.push(e.matrix,e),y&&!(I||S)&&c.far.push(e.matrix,e),l<Ot&&!e.airborne&&q.push(Ia(e),e)}function rn(e,l){const c=l>s.low[0]&&l<s.low[3],M=l>s.far[0];if(!c&&!M)return 0;const u=e.under&&K.covered<3&&!ce.has(e.garage),y=u&&M&&Ze-e.y<3.2&&e.y-(ae.get(e.garage)?.y0??e.y)>1,A=u&&(c||M&&!y)&&(K.covered===2||K.sight&&J(e,st,Ze,rt));return(c&&!A?1:0)|(M&&!(A||y)?2:0)}function ln(e,l){const c=e.live.length;(!e.sig||e.sig.length!==c)&&(e.sig=c?new Uint8Array(c).fill(255):Ko,e.liveBlocks=null);let M=!!e.liveBlocks;for(let y=0;y<c;y++){const A=rn(e.live[y],l);A!==e.sig[y]&&(e.sig[y]=A,M=!1)}if(!M){pa();for(let A=0;A<c;A++){const S=e.live[A],I=k[S.type];e.sig[A]&1&&qe(I.low,S),e.sig[A]&2&&qe(I.far,S)}let y=Yo;if(mt){y=[];for(let A=0;A<mt;A++)y.push([xt[A].list,$a(xt[A])])}ba(),e.liveBlocks=y,E.liveMade++}const u=e.liveBlocks;for(let y=0;y<u.length;y++)u[y][0].keep(u[y][1])}function ro(e,l){const c=k[e.type],M=l>s.low[0]&&l<s.low[3],u=l>s.far[0];if(!M&&!u)return;const y=e.under&&K.covered<3&&!ce.has(e.garage),A=y&&u&&Ze-e.y<3.2&&e.y-(ae.get(e.garage)?.y0??e.y)>1,S=y&&(M||u&&!A)&&(K.covered===2||K.sight&&J(e,st,Ze,rt));M&&!S&&c.low.push(e.matrix,e),u&&!(S||A)&&c.far.push(e.matrix,e)}const fn=(e,l)=>{st>e.x0-12&&st<e.x1+12&&rt>e.z0-12&&rt<e.z1+12&&Ze>e.y0-6&&Ze<e.y1+14&&ce.add(l)};function dn(e){if(e.hidden)return;const l=e.x-st,c=e.y-Ze,M=e.z-rt,u=kt(l,c,M);if(u>ao)return;const y=!oa||Pt(oa,l,c,M,u,6),A=Ht(e.x,e.y,e.z,Et);if(!e.fixed){(y||A<3)&&Ye(e);const S=e.lights,I=e.lamps;I[0]=ya(I[0],S.head,6,na),I[1]=ya(I[1],S.brake,18,na),I[2]=S.turn,I[3]=ya(I[3],S.reverse,10,na)}ia(e,u,A,y),y&&!e.fixed&&$.push(e,u,st,rt)}function cn(e){const l=st,c=Ze,M=rt,u=oa,y=ao,A=on,S=e.x-l,I=e.y-c,L=e.z-M,N=kt(S,I,L);if(N-e.r>y)return;const Y=!u||Pt(u,S,I,L,N,e.r),W=Ht(e.x,e.y,e.z,e.r+Et),ee=N+e.r<=y,Me=!K.cellCasts&&W===0&&Ht(e.x,e.y,e.z,Et-e.r)!==0,ye=Me||W<3&&N-e.r<s.near[3];if(W<3&&ee&&!ye){const Ae=Oe(e);for(const fe in Ae){const oe=k[fe];oe.blocks[W][oe.blockN[W]++]=Ae[fe]}}if(!Y&&(ee&&!ye||W>2))return;const ie=N-e.r>A&&N+e.r<y;if(N-e.r>A&&Y&&!ye&&(ee||W>2)){const Ae=e.draw??=ls(e.list,ae),fe=N>s.low[0]&&N<s.low[3],oe=N>s.far[0];if(K.keep)for(const xe in Ae.by){const X=Ae.by[xe];fe&&k[xe].low.keep(X),oe&&k[xe].far.keep(X)}else for(const xe in Ae.by){const X=Ae.by[xe];fe&&k[xe].low.fillAll(X),oe&&k[xe].far.fillAll(X)}let Ce=!1;if(ce.size){for(const xe of Ae.ids)if(ce.has(xe)){Ce=!0;break}}if(K.keep&&!Ce){const xe=tn(Ae,fe,oe,l,c,M);if(xe){const X=xe.blocks;for(let Re=0;Re<X.length;Re++)X[Re][0].keep(X[Re][1]);if(K.liveKept)ln(xe,N);else for(let Re=0;Re<xe.live.length;Re++)ro(xe.live[Re],N);return}}for(let xe=0;xe<Ae.covered.length;xe++)ia(Ae.covered[xe],N,3,!0);if(!fe&&oe&&K.covered<3&&!Ce&&c-Ae.low<3.2)return;for(let xe=0;xe<Ae.up.length;xe++)ia(Ae.up[xe],N,3,!0);return}const Pe=!ie&&Y&&K.keep?$o(e,l,c,M,u):null;if(Pe&&!Pe.live){const Ae=Pe.blocks;for(let fe=0;fe<Ae.length;fe++)Ae[fe][0].keep(Ae[fe][1]);for(let fe=0;fe<Pe.loose.length;fe++){const oe=Pe.loose[fe],Ce=kt(oe.x-l,oe.y-c,oe.z-M);Ce<=y&&(!u||Pt(u,oe.x-l,oe.y-c,oe.z-M,Ce,6))&&so(oe,Ce)}for(let fe=0;fe<Pe.covered.length;fe++){const oe=Pe.covered[fe],Ce=kt(oe.x-l,oe.y-c,oe.z-M);Ce<=y&&(!u||Pt(u,oe.x-l,oe.y-c,oe.z-M,Ce,6))&&ro(oe,Ce)}if(!(ee&&!ye))for(let fe=0;fe<e.list.length;fe++){const oe=e.list[fe];if(oe.hidden)continue;const Ce=kt(oe.x-l,oe.y-c,oe.z-M),xe=Me?Ht(oe.x,oe.y,oe.z,Et):W;Ce<=y&&xe<3&&!ve(oe)&&oo(oe,Ce,xe)}return}for(let Ae=0;Ae<e.list.length;Ae++){const fe=e.list[Ae];if(fe.hidden)continue;const oe=ie?N:kt(fe.x-l,fe.y-c,fe.z-M);oe<=y&&ia(fe,oe,Me?Ht(fe.x,fe.y,fe.z,Et):ee&&!ye?3:W,Y&&(ie||!u||Pt(u,fe.x-l,fe.y-c,fe.z-M,oe,6)))}}function hn(e,l,c=0,M=!1){if(M)to=performance.now();else if(performance.now()-to<250)return;if(!he.size){if(b){for(const I of[...V,j,...O.map(L=>[L.body,L.door]),[q]])for(const L of I)L.begin(),L.end();$.begin(e,e.view?.fullHeight??e.userData?.height),$.end()}return}if(!b){if(!R)return;re()}e.updateMatrixWorld();const u=e.matrixWorld.elements[12],y=e.matrixWorld.elements[13],A=e.matrixWorld.elements[14];f.uViewer.value.set(u,y,A);const S=un(e);f.uTime.value=c%1e3,Ei(nt.place.lat,nt.place.lon),st=u,Ze=y,rt=A,oa=S,na=l;for(let I=0;I<P.length;I++){const L=P[I],N=V[I];for(let Y=0;Y<N.length;Y++)N[Y].begin();L.castN[0]=L.castN[1]=L.castN[2]=0,L.blockN[0]=L.blockN[1]=L.blockN[2]=0}for(let I=0;I<j.length;I++)j[I].begin();for(let I=0;I<O.length;I++)O[I].body.begin(),O[I].door.begin();q.begin(),$.begin(e,e.view?.fullHeight??e.userData?.height),ce.clear(),ne[0]=ne[1]=2e4,Gt=0,ae.forEach(fn),wt=0,io=Yn.on,te.forEach(dn),ue.forEach(cn),nn();for(let I=0;I<P.length;I++){const L=P[I];if(!K.shadeKept){const N=L.shadowOld.sorting,Y=L.shadeOld.sorting;for(let W=0;W<L.castN[0];W++){const ee=L.cast[0][W];L.shadowOld.push(ee.matrix,ee)}for(let W=0;W<L.blockN[0];W++)L.shadowOld.fill(L.blocks[0][W].m);N.counts[0]=L.shadowOld.count,N.counts[1]=N.counts[2]=Y.counts[0]=0;for(let W=0;W<3;W++){for(let ee=0;ee<L.castN[W];ee++){const Me=L.cast[W][ee];L.shadeOld.push(Me.matrix,Me)}for(let ee=0;ee<L.blockN[W];ee++)L.shadeOld.fill(L.blocks[W][ee].m);W&&(Y.counts[W]=L.shadeOld.count)}qt(N.at),qt(Y.at);continue}for(let N=0;N<L.castN[0];N++){const Y=L.cast[0][N];L.shadow.push(Y.matrix,Y)}for(let N=0;N<L.blockN[0];N++)L.shadow.keep(L.blocks[0][N]);qt(L.shadow.sorting.at);for(let N=0;N<3;N++){const Y=L.shades[N];for(let W=0;W<L.castN[N];W++){const ee=L.cast[N][W];Y.push(ee.matrix,ee)}for(let W=0;W<L.blockN[N];W++)Y.keep(L.blocks[N][W]);qt(Y.sorting.at)}for(let N=0;N<3;N++)for(let Y=0;Y<L.blockN[N];Y++)L.blocks[N][Y]=null}for(let I=0;I<V.length;I++)for(let L=0,N=V[I];L<N.length;L++)N[L].end();for(let I=0;I<j.length;I++)j[I].end();for(let I=0;I<O.length;I++)O[I].body.end(),O[I].door.end();q.end(),$.end(),E.written=Go}const Pt=(e,l,c,M,u,y)=>(e[4]&&(u=tt(l,M)),u<y*1.2||Math.acos(Math.max(-1,Math.min(1,(l*e[0]+c*e[1]+M*e[2])/u)))-Math.asin(y/u)<e[3]),He=[0,0,0,0];function un(e){const l=i();if(!l||!e.fov)return null;const c=e.matrixWorld.elements,M=Math.tan(e.fov*Math.PI/360),u=Math.atan(M*tt(1,e.aspect))+.16;if(He[4]=l==="mirror",He[4]){const y=tt(c[8],c[10]);if(y<.01||e.view?.enabled||e.filmOffset||e.zoom<1)return null;const A=-c[8]/y,S=-c[10]/y;let I=0;for(let L=-1;L<=1;L+=2)for(let N=-1;N<=1;N+=2){const Y=-c[8]+M*(L*e.aspect*c[0]+N*c[4]),W=-c[10]+M*(L*e.aspect*c[2]+N*c[6]),ee=Y*A+W*S;if(ee<=0)return null;I=Math.max(I,Math.atan2(Math.abs(Y*S-W*A),ee))}return He[0]=A,He[1]=0,He[2]=S,He[3]=Math.ceil(I*40)/40+.01,He}return u>1.45?null:(He[0]=-c[8],He[1]=-c[9],He[2]=-c[10],He[3]=u,He)}function mn(e){const l=[],c=Bn(_o(nt.place.lat,nt.place.lon))[2];for(let M=0;M<e.count;M++){const u=M*jn,y=e.data;if(ht.has(pt(y[u],y[u+2])))continue;const A=Math.abs(Math.sin(y[u]*91.7+y[u+2]*47.3))*1e4%1,S=An(fa[Math.round(y[u+7])]??"sedan",A,c),I=y[u+4]>1.5,L=y[u+11],N=_t({type:S,x:y[u],y:y[u+1],z:y[u+2],yaw:y[u+3],pitch:I?0:L,roll:I?L:0,paint:[y[u+8],y[u+9],y[u+10]],fixed:!0});N.parked=!0,N.park=y[u+5]>1.5?Math.round(y[u+5]):1,N.chance=Math.abs(Math.sin(y[u]*12.9898+y[u+2]*78.233))*43758.5453%1,N.hidden=!ko(N,Mo);const Y=A*17.3%1;if(Y<.34&&!_e[S].trailer&&(N.steer=(Y<.17?-1:1)*(.08+A*131.7%1*.36)),N.lamps[2]=.25,I){N.garage=y[u+4],N.under=y[u+6]>1.5;let W=ae.get(N.garage);W||ae.set(N.garage,W={id:N.garage,x0:N.x,x1:N.x,z0:N.z,z1:N.z,y0:N.y,y1:N.y,n:0,v:0,cars:new Set,grid:null}),W.cars.add(N),W.v++,W.x0=Math.min(W.x0,N.x),W.x1=Math.max(W.x1,N.x),W.z0=Math.min(W.z0,N.z),W.z1=Math.max(W.z1,N.z),W.y0=Math.min(W.y0,N.y),W.y1=Math.max(W.y1,N.y),W.n++}Wt(N),l.push(N)}return l}function gn(e){Mo=e;const l=[];for(const c of ue.values()){let M=!1;for(const u of c.list){const y=!ko(u,e);y!==u.hidden&&!u.owner&&(u.hidden=y,l.push(u),M=!0)}M&&(c.blocks=c.draw=c.pic=null,je++)}return l}function vn(e,l){return ue.get(`${Math.floor(e/Ne)},${Math.floor(l/Ne)}`)?.list.find(M=>(M.x-e)**2+(M.z-l)**2<.8)??null}const lo={group:a,tiers:k,rule:K,stood:null,stats:E,garages:ae,atGarage:ce,add:_t,remove:Ut,update:hn,addPacket:mn,loading:T,prime(){!b&&R&&D&&re()},hourly:gn,parkedAt:vn,parkedNear:ct,get changes(){return je},pose:Ye,cars:he,bands:s,traffic:B,take:jo,putBack:Vo,taken:(e,l)=>ht.has(pt(e,l)),forget:()=>ht.clear(),removePacket(e){e.forEach(Ut)},counts(){return Object.fromEntries(Object.entries(k).map(([e,l])=>[e,[l.near.count,l.mid.count,l.low.count+(l.low===B[e].low?0:B[e].low.count),l.far.count+(l.far===B[e].far?0:B[e].far.count)]]))},dusted(e){e.cell&&(e.cell.draw=e.cell.pic=null)},wreck(e){e.cell&&(e.cell.blocks=e.cell.draw=e.cell.pic=null),e.wear[3]=Un(e.wear[3],Math.max(e.wear[3]%256,.5)),e.wear[0]=Math.max(e.wear[0],.45),e.wear[1]=Math.max(e.wear[1],.5),e.lights.head=e.lights.brake=e.lights.turn=e.lights.reverse=0,e.lamps.fill(0),e.wrecked=!0},dispose(){for(const e of V)for(const l of e)l.dispose();for(const e of Object.values(z))e.dispose();for(const e of Ie.values())e.body.dispose(),e.door.dispose();w.dispose(),le.dispose(),Z.low.dispose(),Z.far.dispose(),q.dispose(),_.map.dispose(),_.dispose(),$.dispose(),t.remove(a);for(const e of[...Object.values(g),...Object.values(C)])e.dispose();for(const e of Object.values(p))e.dispose();v.dispose(),sn()}};return lo}export{bi as S,Ps as a,ki as b,pi as c,mo as d,Is as e,Wo as f,Ga as g,Ls as h,Os as i,_e as j,Ds as k,Cs as l,Jn as m,Es as o,Rt as p,Ns as r,_o as s};
