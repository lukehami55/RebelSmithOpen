import{S as wt,M as we,L as bt,f as Ln,t as Pn,a as In,c as On,d as En,p as La,m as Nn,e as Dn}from"./motorcycle-DmJ5SEfg.js";import{f as dt,S as ta,l as Bo,T as ha,p as Bn}from"./specs-BYVJg54u.js";import{w as aa,L as Ha,f as oa,m as st,M as Tn,G as va,g as To,V as ct,q as Je,u as _n,e as Sn,k as Ka,p as Ga,j as xa,av as Un,x as qa,aX as wo,aY as Fn,P as _o,I as ua,S as Wn,a as So,aZ as Gn,Q as jn,E as Vn,D as Hn,B as zt}from"./three.core-Cr6WJujv.js";import{s as Kn}from"./shares-BBWNBqlx.js";import{c as Ut,s as St,h as at,e as Rt,d as Pa}from"./math-Bz02kmtk.js";import{e as it}from"./environment-FrUP4hMs.js";import{A as qn}from"./add-light-CXmnv8OJ.js";import{W as Yn,a as Xn,c as Zn}from"./wear-Bf5rALqt.js";import{a as Qn,l as Jn,s as $n}from"./local-sky-Cr8gF5HJ.js";import{S as ei}from"./packets-Bw0wcdxO.js";import{d as Xt,p as ti,s as ai,i as Zt,b as yo,f as oi}from"./cascades-DAG6m_Jo.js";import{m as ni,l as ii}from"./moving-D0tpQmPE.js";import{H as si,O as ri}from"./sun-DlCAW-CT.js";import{t as li}from"./casters-2WVe3Aig.js";function fi(e,a,s){return a.rank??=e.id,e.kin={family:a,own:s},e}const Mo=e=>e.kin?e.kin.family.rank:e.id;function Vs(e,a){return e.groupOrder-a.groupOrder||e.renderOrder-a.renderOrder||Mo(e.material)-Mo(a.material)||e.material.id-a.material.id||e.materialVariant-a.materialVariant||e.z-a.z||e.id-a.id}const Qt={five:[5,.36,.3],six:[6,.4,.34],multi:[10,.34,.3],steel:[8,.62,.7],cap:[7,.5,.62],split:[10,.2,.19]},da={cast:[.52,.53,.55,0,.32,.78],cap:[.33,.335,.345,0,.42,.5],split:[.42,.43,.44,0,.24,.85]};function Uo(e,a="near",s=1){const o=new wt,n=e.radius,l=n*.31,d=n*.67,i=l*(s*2-1);if(a!=="near"){const b=a==="least",y=a==="low"||b,I=b?6:y?8:12,x=(ce,X,E)=>[ce,Math.sin((X+.5)/I*Math.PI*2)*E,Math.cos((X+.5)/I*Math.PI*2)*E],B=(ce,X)=>Array.from({length:I},(E,F)=>x(ce,F,X)),ae=[.14,.145,.15,0,.45,.5],H=B(l,n*.985),ie=B(-i,n*.985);y&&ot(o,H,we.rubber),(!y||s>1)&&ot(o,ie,we.rubber,[-1,0,0]);const U=o.count;for(let ce=0;ce<I;ce++){const[,X,E]=H[ce],F=X/(n*.985),K=E/(n*.985);o.vertex(-i,X,E,we.rubber,0,[0,F,K]),o.vertex(l,X,E,we.rubber,0,[.6,.8*F,.8*K]),y||o.vertex(l*.96,d*F,d*K,we.rubber,0,[1,0,0])}const ee=y?2:3;for(let ce=b?2:0;ce<I;ce++){const X=U+ce*ee,E=U+(ce+1)%I*ee;o.quad(X,X+1,E+1,E),y||o.quad(X+1,X+2,E+2,E+1)}const T=da[e.wheel]??da.cast,[Q,G,de]=Qt[e.wheel]??Qt.five,ne=(G+de)/2;if(!y&&e.wheel!=="steel"&&e.wheel!=="freight"){const ce=l*.96,X=[we.dark,T],E=X.map(K=>o.vertex(ce,0,0,K,0,[1,0,0])),F=Math.PI/Q;for(let K=0;K<Q*2;K++){const me=K%2,re=me?1-ne:ne,ue=(K-re)*F,pe=(K+re)*F,ge=X[1-me];o.tri(E[1-me],o.vertex(ce,Math.sin(pe)*d,Math.cos(pe)*d,ge,0,[1,0,0]),o.vertex(ce,Math.sin(ue)*d,Math.cos(ue)*d,ge,0,[1,0,0]))}}else ot(o,B(l*(y?1.02:.96),d),ae);return o}const r=30,c=Array.from({length:r},(b,y)=>[Math.sin(y/r*Math.PI*2),Math.cos(y/r*Math.PI*2)]);function v(b){for(let y=0;y<b.length;y++){const[I,x,B,ae,H]=b[y],ie=Math.hypot(B,ae),U=o.count;for(const[ee,T]of c)o.vertex(I*l,ee*x,T*x,H,0,[B/ie,ae*ee/ie,ae*T/ie]);if(y)for(let ee=0;ee<r;ee++){const T=U+ee,Q=U+(ee+1)%r;o.quad(T-r,T,Q,Q-r)}}}const m=[.024,.024,.025,0,.73,0];v([[-1,d*1.02,-1,-.08,we.rubber],[-1.04,n*.86,-1,.13,we.rubber],[-.82,n*.985,-.28,1,we.rubber],[0,n,0,1,we.rubber],[.82,n*.985,.28,1,we.rubber],[1.04,n*.86,1,.14,m],[.98,d*1.06,1,-.23,m],[.86,d,.42,-1,we.under]]);const[A,u,g]=Qt[e.wheel]??Qt.five,M=e.wheel==="steel",w=M?[.3,.3,.31,0,.5,.5]:da[e.wheel]??da.cast;if(v([[.86,d,1,.12,M?w:we.chrome],[.82,d*.93,.68,-.74,w],[-.2,d*.9,.05,-1,we.dark]]),Ct(o,-l*.1,d*.92,14,we.dark),e.wheel==="freight"){const b=(I,x,B)=>[I*l,d*x*Math.sin(B),d*x*Math.cos(B)],y=[.29,.305,.32,0,.37,.71];Ct(o,l*.54,d*.52,20,y),Ct(o,l*.59,d*.25,12,we.dark),Ct(o,l*.64,d*.19,10,w);for(let I=0;I<10;I++){const x=Math.PI/10,B=2*x*I,ae=[b(.535,.51,B-x),b(.535,.51,B+x),b(.83,.96,B+x),b(.83,.96,B-x)],H=[b(.62,.61,B-.13),b(.62,.61,B+.13),b(.73,.8,B+.11),b(.73,.8,B-.11)];for(let ie=0;ie<4;ie++){const U=(ie+1)%4;ot(o,[ae[ie],ae[U],H[U],H[ie]],y)}ot(o,[b(.58,.33,B-.14),b(.58,.33,B+.14),b(.62,.43,B+.11),b(.62,.43,B-.11)],we.dark)}return o}Ct(o,l*.1,d*.5,12,[.2,.2,.21,0,.4,.8]);const z=Math.PI*2/A,k=w.map((b,y)=>y<3?b*.42:b),R=w.map((b,y)=>y<3?b*.16:b),S=(b,y,I)=>[I*l,Math.sin(y)*b*d,Math.cos(y)*b*d];function W(b){for(let y=1;y<b.length;y++){const I=b[y-1],x=b[y],B=(I[1]+x[1])/2,ae=[1,0,0],H=(ie,U,ee)=>S(ie[0],ie[1]+U*ie[2]/ie[0],ie[3]+ee);ot(o,[H(I,-.62,0),H(I,.62,0),H(x,.62,0),H(x,-.62,0)],w,ae);for(const ie of[1,-1]){const U=[.4,Math.sin(B+ie*1.57),Math.cos(B+ie*1.57)];ot(o,[H(I,ie*.62,0),H(I,ie,-.09),H(x,ie,-.09),H(x,ie*.62,0)],k,U),ot(o,[H(I,ie,-.09),H(I,ie*1.05,-.42),H(x,ie*1.05,-.42),H(x,ie,-.09)],R,[0,U[1],U[2]])}}}const P=b=>b*z/2;for(let b=0;b<A;b++){const y=b*z;if(e.wheel==="five"||!Qt[e.wheel]){W([[.2,y,.13,.7],[.5,y,.085,.7]]);for(const I of[1,-1])W([[.46,y+I*.075,.05,.7],[.74,y+I*.2,.048,.74],[.95,y+I*.27,.06,.86]])}else if(e.wheel==="split"){const I=(b>>1)*z*2+(b%2?.62:0)*z;W([[.2,I,.045,.7],[.6,I,.042,.71],[.95,I+(b%2?.05:-.05),.05,.86]])}else W(M?[[.3,y,P(.2),.66],[.62,y,P(.3),.8],[.94,y,P(.62),.72]]:[[.2,y,Math.min(.12,P(u)*.3),.7],[.58,y,P(u)*.36,.69],[.95,y,P(g)*.72,.86]])}Ct(o,l*.71,d*.27,14,w);for(let b=0;b<5;b++){const y=(b+.5)*Math.PI*.4,I=S(.185,y,.722);ot(o,Array.from({length:6},(x,B)=>[I[0],I[1]+Math.sin(B*1.047)*d*.042,I[2]+Math.cos(B*1.047)*d*.042]),we.dark)}return Ct(o,l*.745,d*.125,12,M?we.dark:we.gloss),o}function ot(e,a,s,o=[1,0,0]){const[n,l,d]=a,i=l.map((v,m)=>v-n[m]),r=d.map((v,m)=>v-n[m]),c=[i[1]*r[2]-i[2]*r[1],i[2]*r[0]-i[0]*r[2],i[0]*r[1]-i[1]*r[0]];e.face(c[0]*o[0]+c[1]*o[1]+c[2]*o[2]<0?a.toReversed():a,s)}function Ct(e,a,s,o,n){ot(e,Array.from({length:o},(l,d)=>[a,Math.sin(d/o*Math.PI*2)*s,Math.cos(d/o*Math.PI*2)*s]),n)}const _e=384,di={seamA:0,seamB:1,glass:2,trim:3,lamp:4,amber:5,bright:6,second:7},Lt=.05,Fo=[[2,2,382,128],[2,134,382,204],[2,210,188,382],[196,210,382,382]];function Wo(e){const a=e.rear-Lt,s=e.front+Lt,o=e.height+Lt,n=e.width/2+Lt,l=[[a,0,s,o],[a,-Lt,s,n],[-Lt,0,n,o],[-Lt,0,n,o]];return{reach:Math.max(.04,(s-a)/380*2.6),range:l}}function ci(e,a,s,o,n,l){const[d,i,r,c]=e.range[a],[v,m,A,u]=Fo[a],g=a<2?s:n,M=a===1?n:o;return l[0]=(v+(g-d)/(r-d)*(A-v))/_e,l[1]=(m+(M-i)/(c-i)*(u-m))/_e,l}function Me(e,a,s=3){const o=[],n=e.length;return e.forEach((l,d)=>{const i=e[(d+n-1)%n],r=e[(d+1)%n],c=Math.hypot(i[0]-l[0],i[1]-l[1]),v=Math.hypot(r[0]-l[0],r[1]-l[1]),m=Math.min(typeof a=="number"?a:a[d],c*.48,v*.48);if(m<.002){o.push(l);return}const A=[l[0]+(i[0]-l[0])/c*m,l[1]+(i[1]-l[1])/c*m],u=[l[0]+(r[0]-l[0])/v*m,l[1]+(r[1]-l[1])/v*m];for(let g=0;g<=s;g++){const M=g/s,w=1-M;o.push([A[0]*w*w+l[0]*2*w*M+u[0]*M*M,A[1]*w*w+l[1]*2*w*M+u[1]*M*M])}}),o}function hi(e){const a=Wo(e),s=a.reach,o=new Uint8Array(_e*_e*8),n={side:0,top:1,front:2,rear:3};function l(i,r,c){const v=typeof c[0][0]=="number"?[c]:c,m=v.flat(),A=n[i],[u,g,M,w]=a.range[A],[z,k,R,S]=Fo[A],W=(M-u)/(R-z),P=(w-g)/(S-k),b=m.length;let y=1/0,I=1/0,x=-1/0,B=-1/0;for(const[re,ue]of m)y=Math.min(y,re),I=Math.min(I,ue),x=Math.max(x,re),B=Math.max(B,ue);const ae=Math.max(z-2,Math.floor(z+(y-s-u)/W)),H=Math.min(R+1,Math.ceil(z+(x+s-u)/W)),ie=Math.max(k-2,Math.floor(k+(I-s-g)/P)),U=Math.min(S+1,Math.ceil(k+(B+s-g)/P)),ee=r>3?_e*_e*4:0,T=r&3,Q=new Float64Array(b),G=new Float64Array(b),de=new Float64Array(b),ne=new Float64Array(b),ce=new Float64Array(b),X=new Int32Array(b);let E=0;for(const re of v)re.forEach((ue,pe)=>{Q[E+pe]=ue[0],G[E+pe]=ue[1],X[E+pe]=E+(pe+re.length-1)%re.length}),E+=re.length;for(let re=0;re<b;re++){const ue=X[re];de[re]=Q[ue]-Q[re],ne[re]=G[ue]-G[re],ce[re]=1/(de[re]*de[re]+ne[re]*ne[re]||1e-12)}const F=H-ae+1,K=new Float64Array(Math.max(0,F)),me=new Uint8Array(Math.max(0,F)+1);for(let re=ie;re<=U;re++){const ue=g+(re+.5-k)*P;K.fill(s*s*1.01),me.fill(0);for(let ge=0;ge<b;ge++){const q=X[ge],oe=Q[ge],te=G[ge],fe=de[ge],Y=ne[ge],ve=te+Y;if(te>ue!=G[q]>ue){const Ne=fe*(ue-te)/Y+oe;let Ve=Math.max(0,Math.min(F,Math.ceil((Ne-u)/W+z-.5)-ae));me[Ve]^=1}const Ie=Math.min(te,ve),Oe=Math.max(te,ve);if(ue<Ie-s||ue>Oe+s)continue;let Re=0,ht=1;if(Oe-Ie>1e-9){const Ne=(ue-s-te)/Y,Ve=(ue+s-te)/Y;Re=Math.max(0,Math.min(Ne,Ve)),ht=Math.min(1,Math.max(Ne,Ve))}const Xe=oe+fe*Re,Wt=oe+fe*ht,Gt=Math.max(0,Math.floor((Math.min(Xe,Wt)-s-u)/W+z-.5)-ae),jt=Math.min(F-1,Math.ceil((Math.max(Xe,Wt)+s-u)/W+z-.5)-ae);for(let Ne=Gt;Ne<=jt;Ne++){const Ve=u+(Ne+ae+.5-z)*W-oe,Vt=ue-te;let ut=(Ve*fe+Vt*Y)*ce[ge];ut=ut<0?0:ut>1?1:ut;const Ht=Ve-fe*ut,mt=Vt-Y*ut,yt=Ht*Ht+mt*mt;yt<K[Ne]&&(K[Ne]=yt)}}let pe=0;for(let ge=0;ge<=F;ge++)pe^=me[ge];for(let ge=ae;ge<=H;ge++){pe^=me[ge-ae];const q=pe===1,oe=Math.sqrt(K[ge-ae])*(q?1:-1),te=ee+(re*_e+ge)*4+T,fe=Math.max(1,Math.min(255,Math.round(128+oe/s*127)));(r<2?!o[te]||Math.abs(fe-128)<Math.abs(o[te]-128)||q&&o[te]<128:fe>o[te])&&(o[te]=fe)}}}return{data:o,layout:a,add:(i,r,c)=>{const v=di[r];if(l(i,v,c),i!=="side"){const m=i==="top"?([A,u])=>[A,-u]:([A,u])=>[-A,u];l(i,v,typeof c[0][0]=="number"?c.map(m):c.map(A=>A.map(m)))}}}}const ui="cars-r13.bin",mi="cars-r13-sides.webp",gi="cars-r13-coats.webp",Ya=Object.keys(we),Go=Ya.length,vi=Go+1,pi=14,jo=15,bi=21,xi={paint:[-1.1,0],black:[-1.1,1],glass:[-1.2,.2],mesh:[-1.28,0],slats:[-1.28,1],lampDark:[-1.36,0],lamp:[-1.36,0],red:[-1.44,1]};let Xa=null,Ia=null,Vo=null,Ho=null;function wi(e){const a=new DataView(e);if(a.getUint32(0,!1)!==1381188145)throw new Error("not a file of forged bodies");const s=a.getUint32(4,!0),o=JSON.parse(new TextDecoder().decode(new Uint8Array(e,8,s))),n=8+s;return Xa={buffer:e,at:n,head:o}}function Ko(e="assets/game/"){if(Ia||typeof document>"u")return Ia??Promise.resolve();const a=o=>fetch(new URL(e+o,document.baseURI)).then(n=>{if(!n.ok)throw new Error(n.status);return n}),s=o=>a(o).then(n=>n.blob()).then(n=>createImageBitmap(n,{premultiplyAlpha:"none",colorSpaceConversion:"none"}));return Ia=Promise.all([a(ui).then(o=>o.arrayBuffer()).then(wi),s(mi).then(o=>{Vo=o}),s(gi).then(o=>{Ho=o})]).catch(o=>{console.warn(`forged bodies: ${o.message}`)})}const yi=()=>Vo,Mi=()=>Ho,ki={police:"cuvl"},wa=e=>Xa?.head[ki[e]??e]??null;function Ai(e,a,s,o){const n=Ya.indexOf("red"),l=[[9,-9],[9,-9]],d=v=>[e[v*3+1],Math.abs(e[v*3])+e[v*3+2]];for(let v=0;v<o;v++)a[v]===n&&(s[v]===bt.tail||s[v]===jo)&&d(v).forEach((m,A)=>{l[A]=[Math.min(l[A][0],m),Math.max(l[A][1],m)]});const i=l[0][1]-l[0][0]>.8*(l[1][1]-l[1][0])?0:1,[r,c]=l[i];return v=>Math.max(0,Math.min(1,(d(v)[i]-r)/Math.max(.01,c-r)))}function zi(e,a){const s=wa(e),o=s?.[a];if(!o)return null;const{buffer:n,at:l}=Xa,d=o.v,i=new Int16Array(n,l+o.p,d*3),r=new Int8Array(n,l+o.n,d*3),c=new Uint8Array(n,l+o.k,d),v=new Uint8Array(n,l+o.l,d),m=new Uint16Array(n,l+o.i,o.t*3),A=new wt,u=new Float64Array(d*3);A.skinned=!0;for(let w=0;w<3;w++)for(let z=0,k=0;z<d;z++)k=k+i[w*d+z]<<16>>16,u[z*3+w]=k*o.q;const g=new Int32Array(d),M=Ai(u,c,v,d);for(const w of s.whole?[1]:[1,-1]){for(let z=0;z<d;z++){const k=u[z*3],R=r[z];if(w<0&&k<1e-4&&R===0){g[z]=z;continue}const S=c[z],W=S===Go?"mesh":S===vi?"slats":null,P=W??Ya[S];let b=v[z];const y=P==="black"&&a==="near"?null:xi[P],I=Math.hypot(R,r[d+z],r[2*d+z])||1;let x=y?y[0]:-1,B=y?y[1]:-1;P==="glass"&&Math.abs(R)<.6*I&&(B=.6),P==="lamp"&&(b===bt.head?B=s.bowl&&a==="near"?2:.3:b===bi?B=.7:b===pi?B=1:x=B=-1),P==="red"&&(b===bt.tail&&a==="near"&&!s.whole?B=1:b===bt.tail||b===jo?B=.45*M(z):x=B=-1),x<-1.32&&(b=0),P==="amber"&&s.bowl&&a==="near"&&u[z*3+2]>0&&(x=-1.36,B=3),w<0&&(b===bt.left||b===bt.right)&&(b=bt.left+bt.right-b),g[z]=A.vertex(w*k,u[z*3+1],u[z*3+2],W?we.gloss:P==="bed"&&s.livery||we[P],b,[w*R/I,r[d+z]/I,r[2*d+z]/I]),A.u[g[z]*2]=x,A.u[g[z]*2+1]=B}for(let z=0;z<m.length;z+=3)A.i.push(g[m[z]],g[m[z+(w>0?1:2)]],g[m[z+(w>0?2:1)]])}return A}function qo(e,a="near"){const s=ta[e],o=a==="near",n=a==="far",l=a==="low"||n,d=zi(e,a),i=d??new wt;if(n&&(a="low"),d)Ln(i,s,dt(s),a,wa(e));else if(s.trailer)Pn(i,s,a);else{i.skinned=!0,Ri(i,s,o,l,n);const r=dt(s);In(i,s,r,a),s.cargo&&On(i,s,a),s.tractor&&En(i,s,a)}if(i.compact(),!o){const r=n&&!s.tractor&&!s.trailer?"least":l?"low":"far",c=[];for(const[v,m,A,u]of Za(s)){const g=c[+u]??=Uo(s,r,u?1.9:1);i.append(g,[v,m,A]),i.append(g,[-v,m,A],!0)}}return i}function Za(e){const a=e.radius,s=e.track/2,o=[[s,a,e.axles[0],!!e.trailer],[s,a,e.axles[1],!!(e.tractor||e.trailer||e.bus||e.cargo)]];return(e.tractor||e.tandem)&&(o[1][2]=e.axles[1]+.65,o.push([s,a,e.axles[1]-.65,!0])),o}function Ri(e,a,s,o,n=!1){const l=dt(a),{half:d,ends:i,top:r,belt:c,wide:v,flank:m,along:A,over:u}=l,{front:g,rear:M,clear:w}=a,z=a.radius,k=z+.062,R=a.axles.filter(E=>E>M),S=s?[0,.07,.17,.34,.52,.66,.755,.83,.93]:o?n?[0]:[0,.55]:[0,.17,.755],W=E=>{let F=a.cabFoot?Bo(a.cabFoot,E,0):w+i(E).lift;if(!o)for(const K of R){const me=E-K;Math.abs(me)<k+1e-6&&(F=Math.max(F,z+Math.sqrt(Math.max(0,k*k-me*me))))}return Math.min(F,c(E)-.08)},P=!!(a.bus||a.tractor),b=n?.55:1,y=E=>a.bed&&!o&&E>a.bed[0]&&E<a.bed[1],I=new Set([M,g]);if((s?[.012,.035,.07,.13,.22]:n?[]:o?[.1]:[.035,.14]).forEach(E=>{I.add(M+E),I.add(g-E)}),!o)for(const E of R){const F=s?12:6;for(let K=0;K<=F;K++)I.add(E+k*Math.cos(Math.PI*K/F));I.add(E+k+.004),I.add(E-k-.004)}if(a.bed)for(const E of a.bed)I.add(E),I.add(E+.004);const x=E=>[...I].every(F=>Math.abs(F-E)>(s?.03:.06));for(const[E]of a.top)(o||s||x(E))&&I.add(E);if(s){const E=a.top.map(F=>F[0]);for(let F=1;F<E.length;F++){const K=E[F]-E[F-1],me=Math.ceil(K/.26);for(let re=1;re<me;re++)I.add(E[F-1]+K*re/me)}}let B=[...I].sort((E,F)=>E-F).filter((E,F,K)=>F===0||E-K[F-1]>.0025);if(o){const E=[B[0]];for(let F=1;F<B.length-1;F++){const K=E.at(-1),me=B[F+1],re=B[F],ue=(re-K)/(me-K);Math.abs(r(K)+(r(me)-r(K))*ue-r(re))>(n?.05:.035)&&E.push(re)}if(E.push(B.at(-1)),a.back&&!a.livery&&(a.bed||a.panes.length>=2)){const F=B.reduce((me,re)=>r(re)>r(me)?re:me),K=[B[0],F,B.at(-1)];for(;K.length<E.length;){let me=-1,re=0,ue=0;for(let pe=1;pe<K.length;pe++){const ge=K[pe-1],q=K[pe],oe=r(ge),te=(r(q)-oe)/(q-ge);for(const fe of B)if(fe>ge&&fe<q){const Y=Math.abs(r(fe)-oe-te*(fe-ge));Y>me&&(me=Y,re=fe,ue=pe)}}if(!ue)break;K.splice(ue,0,re)}B=K}else B=E}const ae=B.map(E=>{const F=r(E),K=c(E),me=W(E),re=Math.max(.02,F-K),ue=Math.min(a.edge,re*.8),pe=F-ue,ge=i(E).w,q=S.map((Y,ve)=>{const Ie=Math.max(me,Math.min(K-.004*(S.length-ve),w+Y*(K-w)));return[ge-m(E,n&&!ve?me+.05:Ie),Ie]});if(P)for(const Y of q)Y[0]=ge*(Y[1]-me<.05?.965:Y[1]>K-.05?.985:1);const oe=Y=>v(E,Y);if(q.push([oe(K),K]),y(E))q.push(...s?[[ge*.955,F-.03],[ge*.94,F],[ge*.87,F],[ge*.86,F-.015],[ge*.855,.86],[ge*.6,.86],[ge*.3,.86]]:[[ge*.95,F],[ge*.87,F],[ge*.855,.86]]),q.push([0,.86]);else{const Y=oe(pe)-ue,ve=Oe=>u(Oe,E);if(s)for(const Oe of[.35,.72,1]){const Re=K+(pe-K)*Oe;q.push([oe(Re),Re])}else o||q.push([oe(pe),pe]);const Ie=ue-a.crown*.4;s?q.push([Y+ue*.707,Math.min(ve(Y)-.001,pe+Math.max(.004,Ie)*.66)],[Y,ve(Y)],[Y*.72,ve(Y*.72)],[Y*.5,ve(Y*.5)],[0,F]):o?q.push([Y+ue*.35,ve(Y)-ue*.2],[0,F]):q.push([Y+ue*.3,ve(Y)-ue*.12],[Y*.55,ve(Y*.55)],[0,F])}const te=([Y,ve],Ie)=>[Y*Ie,ve,A(Y*b,ve,E),E,ve,Y];return[...q.map(Y=>te(Y,1)),...q.slice(0,-1).toReversed().map(Y=>te(Y,-1))]}),H=ae[0].length,ie=e.count,U=we.paint;e.grid(ae,U);const ee=(H+1)/2,T=s?a.classic?6:10:n?1:o?2:4,Q=[];for(const E of[0,ae.length-1]){const F=ae[E],K=B[E],me=[];for(let re=0;re<ee;re++){const[ue,pe]=F[re];me.push(Array.from({length:T+1},(ge,q)=>{const oe=ue*(1-2*q/T);return[oe,pe,A(oe*b,pe,K),K,pe,Math.abs(oe)]}))}e.grid(me,U,{flip:E!==0}),Q.push(me[0])}if(Ci(e,ie),e.smooth(ie,e.count,s?.5:.4),e.dress(Wo(a),0,ci,void 0,a.mouth?[a.mouth[3]+.03,a.tails?Math.max(a.tails.y[1],a.tails.Y[1])+.02:0]:null),T>1)for(const E of Q){const[F,K]=E,me=E[T],re=(K[2]-F[2])*(me[0]-F[0])-(K[0]-F[0])*(me[2]-F[2])<0;e.face((re?E:E.toReversed()).map(ue=>ue.slice(0,3)),we.under)}const G=e.count,de=ae[0].length;ae.forEach((E,F)=>{const K=B[F],me=R.find(pe=>Math.abs(K-pe)<=k+.005),re=me===void 0?0:(me-K)/k,ue=-Math.sqrt(Math.max(0,1-re*re));for(const pe of[E[0],E[de-1]]){const ge=Math.sign(pe[0]);s&&ge<0&&e.vertex(pe[0]+.038,pe[1]+.012,pe[2],we.under,0,[0,ue,re]),e.vertex(pe[0],pe[1],pe[2],s&&me!==void 0?we.rubber:we.under,0,[0,ue,re]),s&&ge>0&&e.vertex(pe[0]-.038,pe[1]+.012,pe[2],we.under,0,[0,ue,re])}});const ne=s?4:2;for(let E=0;E<ae.length-1;E++)for(let F=0;F<ne-1;F++){const K=G+E*ne+F;e.quad(K,K+ne,K+ne+1,K+1)}const ce=a.track/2-(s?.16:.12),X=Math.max(...R.map(()=>z+k-.02),w+.2);if(!o)for(const E of R)e.box(-ce,w-.03,E-k-.02,ce,X,E+k+.02,we.under,0,"Y");e.box(-d*.72,w-.04,Math.max(M+.25,(R.at(-1)??M)+k),d*.72,w+.05,(R[0]??g)-k,we.under,0,"Y")}function Ci(e,a){let s=0;const o=e.p,n=[];for(let l=0;l<e.i.length;l+=3)if(e.i[l]>=a){const[d,i,r]=[e.i[l]*3,e.i[l+1]*3,e.i[l+2]*3];n.push(l),s+=o[d]*(o[i+1]*o[r+2]-o[i+2]*o[r+1])+o[d+1]*(o[i+2]*o[r]-o[i]*o[r+2])+o[d+2]*(o[i]*o[r+1]-o[i+1]*o[r])}if(s<0)for(const l of n)[e.i[l+1],e.i[l+2]]=[e.i[l+2],e.i[l+1]]}function Hs(e,a,s){const{qx:o,qy:n,qz:l,qw:d}=e,{spec:i,attach:r,staticLen:c,free:v}=a,m=1-2*(o*o+l*l);if(!(m<.5))for(let A=0;A<4;A++){const u=e.wheels[A],g=i.wheels[A];if(!u.contact||!u.known||s>>A&1)continue;const M=r-u.len,w=e.x-u.px+(1-2*(n*n+l*l))*g.x+2*(o*n-l*d)*M+2*(o*l+n*d)*g.z,z=e.z-u.pz+2*(o*l-n*d)*g.x+2*(n*l+o*d)*M+(1-2*(o*o+n*n))*g.z,k=e.y+2*(o*n+l*d)*g.x+2*(n*l-o*d)*g.z,R=u.ny>.94?Ut(-(w*u.nx+z*u.nz)/u.ny,-.045,.045):0;u.len=Ut(r+(k-u.py-i.radius-R)/m,c-i.travel-.12,v)}}function Li(e){const o=new Uint8Array(8192*e.length*4);e.forEach((l,d)=>{const i=l.front-l.end,r=(l.front+l.end)/2,c=Za(l),v=(l.rearInset??0)/i,m=l.trailer?.36:.7-.16*Ut(((l.clear??.2)-.16)/.3,0,1);for(let A=0;A<128;A++)for(let u=0;u<64;u++){const g=Math.abs((u+.5)/64-.5)*1.5,M=(.5-(A+.5)/128)*1.16,w=g*l.width,z=r+M*i,k=Math.hypot(Math.max(0,g-.29)/.4,Math.max(0,M-.37,-M+v-.37)/.2);let R=(1-St(0,1,k))*m;l.motorcycle&&(R*=.68*(1-St(.05,.34,g)));for(const[S,W,P,b]of c){const y=b?Math.abs(w-S+W*.32)/.9:Math.abs(w-S)/.55,I=(y*y+(z-P)**2)/(W*W),x=1-St(.06,.64,I);R+=(1-R)*(.7*x+.28*(1-St(.12,1.68,I)))}o[((d*128+A)*64+u)*4+3]=Math.round((1-(1-R)**1.75)*255)}});const n=new aa(o,64,128*e.length);return n.magFilter=n.minFilter=Ha,n.needsUpdate=!0,n}const Pi=`uniform sampler2D localHeights;uniform vec4 localBox; // what stands about the eye, as heights on a grid (render/local-sky.js)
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
`,Ii=`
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
${Pi}float egg(vec3 p,vec3 d,vec3 at,vec3 s,out vec3 m) {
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
`,Oi=`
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
`,Ei=`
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
`,Ks=e=>-.52*Math.tanh(e*6);function Ni(e,a){const s=new wt,o=[.027,.045,.067],n=[.014,.019,.023],l=[.026,.029,.034],d=[.126,.045,.035],i=[.012,.014,.017],r=[[.085,-.22,-.29,.072,.072,o],[.06,-.084,-.135,.059,.052,o],[.052,-.068,-.119,.062,.053,o],[.045,-.055,-.108,.049,.045,n],[.038,-.035,-.083,.047,.041,n],[.035,-.032,-.08,.046,.04,d],[.032,-.027,-.075,.043,.038,l],[.024,.002,-.041,.04,.047,l],[.018,.027,-.012,.039,.05,l],[.017,.034,.012,.031,.046,i],[.011,.035,.024,.019,.039,i],[.01,.035,.026,0,0,i]],[c,v]=r,m=[],A=15;for(let g=0;g<A;g++){const M=g/(A-1),w=k=>c[k]+(v[k]-c[k])*M,z=(8e-4*Math.sin(g*2.05+.6)+6e-4*Math.sin(g*3.7))*(.3+.7*M)+1e-6;m.push([w(0),w(1),w(2),w(3),w(4),o.map(k=>k*(1+z*90)),z])}r.splice(0,2,...m);const u=18;s.grid(r.map(([g,M,w,z,k,,R=0],S)=>Array.from({length:u},(W,P)=>{const b=P*Math.PI*2/u,y=R?R*(.35+1.15*Math.cos(b-S*2.4-.5))+.0016*Math.sin(b*2-S*1.3):0;return[g+(z+y)*Math.cos(b),M+(k+y)*Math.sin(b),w+(R?.005*Math.sin(b+.6)+.004*Math.sin(b*2+S*.8):0)]})),g=>r[g][5],{closed:!0}),s.smooth();for(let g=0;g<4;g++){const M=.066-g*.021;La(s,[-.009,M,.018],[.027-g*.0015,.011,.015],l,{n:7,rows:4})}La(s,[-.013,.045,-.024],[.018,.032,.019],l,{n:8,rows:5}),La(s,[-.024,.065,-.012],[.014,.022,.017],l,{n:8,rows:4});for(const g of[-1,1])e.append(s,[g*(a-.005),0,0],g<0)}function ya(e){const a=dt(e),[s,o]=e.screen,n=a.belt(e.panes.at(-1)[0]),l=e.bus?2.42:a.top(o)-.075,d=e.bus?1.28:a.top(s),i=d+(l-d)*(e.bus?.49:.56),r=e.width*(e.bus?.275:.212),c=Math.min(o-.135,Math.max(s-1,e.panes.at(-1)[0]+.085));return{x:r,y:i,z:c,belt:n,high:l,low:d,foot:s,head:o}}function ko(e,a){const s=new oa;s.setAttribute("position",new st(e.p,3)),s.setAttribute("normal",new st(e.n,3)),s.setAttribute("color",new st(e.c.filter((n,l)=>l%4!==3),3)),s.setIndex(e.i);const o=new Tn(s,a);return o.receiveShadow=!0,o}function qs(e,a,s){const o=new va,n=new wt,l=new wt,d=new To({vertexColors:!0,roughness:.66,metalness:.08});d.onBeforeCompile=ne=>{ne.fragmentShader=ne.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
totalEmissiveRadiance += vColor.rgb * .7 * step(.5,max(vColor.r,vColor.b));`)};const{x:i,y:r,z:c}=s,v=e.width/2-.095,{foot:m,head:A,high:u,low:g}=ya(a),M=c+.58,w=r-.25,z=Math.min(w-.005,g-e.cg-.02),k=m-e.cgz,R=[.075,.087,.098],S=[.021,.024,.029],W=[.52,.74,.79],P=[1,.135,.025],b=(ne,ce,X,E,F,K)=>n.face([[ne+X,ce-E,F],[ne-X,ce-E,F],[ne-X,ce+E,F],[ne+X,ce+E,F]],K);n.box(-v,z-.36,M,v,z,Math.max(k+.08,M+.14),S),b(0,z-.075,v,.008,M-.002,R),b(0,z-.063,v,.0016,M-.003,[.25,.18,.125]);for(let ne=0;ne<18;ne++){const ce=-v+(ne+.5)*v/9;n.box(ce-.026,z,M+.1,ce+.026,z+.003,M+.132,we.under)}for(let ne=0;ne<4;ne++)b(0,z-.11-ne*.016,.15,.004,M-.005,we.black);const y=A-e.cgz,I=u-e.cg+.04;n.box(-v,I,y-.12,v,I+.08,y+.035,we.black);for(const ne of[-1,1]){const ce=ne*v,X=ne*v*a.tumble,E=[[ce,z,k],[ce-ne*.075,z,k],[X-ne*.06,I,y],[X,I,y]];n.face(ne===1?E:E.reverse(),S)}const x=M-.03,B=w-.015;n.box(i-.226,Math.min(z-.1,B-.08),x,i+.226,B+.084,M+.21,we.black),n.box(i-.235,B+.075,x-.032,i+.235,B+.092,M+.21,R);const ae=[];for(const ne of[-1,1]){const ce=i+ne*.102,X=(E,F,K=x-.003)=>[ce+E*Math.sin(F),B+E*Math.cos(F),K];b(ce,B,.096,.074,x-.001,we.under);for(let E=0;E<=16;E++){const F=-2.2+E*.275,K=F+(E%4?.068:.098);n.face([X(.07,F),X(.07,K),X(E%4?.059:.048,K),X(E%4?.059:.048,F)],E>13?P:W)}ae.push({index:n.count,cx:ce}),n.face([X(.007,-Math.PI/2,x-.006),X(.054,0,x-.006),X(.007,Math.PI/2,x-.006)],P)}const H=a.bus||a.tractor?.194:.168,ie=Array.from({length:9},(ne,ce)=>Array.from({length:32},(X,E)=>{const F=E*Math.PI/16,K=ce*Math.PI/4,me=H+.016*Math.cos(K);return[me*Math.cos(F),me*Math.sin(F),.016*Math.sin(K)]}));l.grid(ie,S,{closed:!0}),l.smooth(),l.box(-.066,-.05,-.024,.066,.05,.02,S),l.box(-H,-.019,-.01,H,.011,.01,R),l.box(-.019,-H,-.01,.019,-.045,.01,R),l.box(-.026,-.005,-.026,.026,.005,-.024,we.alloy);const U=l.i.length;Ni(l,H);const ee=l.i.length,T=ko(n,d),Q=ko(l,d),G=new va;G.position.set(i,r-.32,c+.43),G.rotation.x=.32,G.add(Q),o.add(T,G);const de=T.geometry.attributes.position;return{group:o,wheel:Q,setHands(ne){Q.geometry.setDrawRange(0,ne?ee:U)},read(ne,ce){for(let X=0;X<2;X++){const{index:E,cx:F}=ae[X],K=-2.2+4.4*Ut(X?ce/e.engine.redline:ne/65,0,1),me=Math.sin(K),re=Math.cos(K);de.setXYZ(E,F-.007*re,B+.007*me,x-.006),de.setXYZ(E+1,F+.054*me,B+.054*re,x-.006),de.setXYZ(E+2,F+.007*re,B-.007*me,x-.006)}de.clearUpdateRanges(),de.addUpdateRange(ae[0].index*3,(n.count-ae[0].index)*3),de.needsUpdate=!0},dispose(){T.geometry.dispose(),Q.geometry.dispose(),d.dispose()}}}const Di="ALARAZCACOCTDCDEFLGAIAIDILINKSKYLAMAMDMEMIMNMOMSMTNCNDNENHNJNMNVNYOHOKORPARISCSDTNTXUTVAVTWAWIWVWY",Bi="V893t29L5Y60a34V164t31L5Y60a34V164t31L5Y60a34V156t39L5Y60a34V156t39L5Y60a34V41U115t39L5Y60a35V39U117t38L6Y59a35V157t37L6Y59a36V42U95T19t37L7Y58a36V41U95T21t36L9Y56a36V30u9U96T22t36L10Y55a36V27u9U98T23t36L12Y53a36V23u10U101T23t36L13Y52a36V23u10U100T24t36L13Y52a37V22u11U98T26j5t30L13Y52a37V22u16U93T26j6t16j14L12Y52n37V20u22U89T26j6t6jt3j21L10Y53n36V20u25U86T27j37L11YL2Y49n36V20u25U4uU80T28j37L14Y49n38V18u25U3u9U69c3T29j36L16Y48n38V18u26Uu6U73c3T28j37L17Y12w35n38V18u33U54g10s9c3T28j36L20Y10w35n38V18u32U54g11s9c3T28j35L21Y3L6Yw35n38V21u29U53g12s9c3T28j35L31w35n38V22u28U51g14s7c5T28j36L30w35n38V24u25U51g15s7c5T28j36L30w35n38V25u24U51g15s6c6T28j36L30w35n38V26u23U52g14s6c6T27j37L30w35n37K12V8K7u23U50g17s4c7T27j37L30w35n37K27u24U36g30s4c7T26j38L30w35n38K26u24U36g30s4c8T25j38L30w35b28n9K27u25U36g29s3c34j38L30w35b36nK28u24U35g30R9cR27j38L30w35b38K29M6u15U35g30R39j37L30w35b38K30M20U32kg32R39j37L30w35b39K30M18U31k3g32R40D21f30q15w35b39K30M17U28h3k27g9F8l2R30D21f30q15w35b40K28M16N12Uh20k28g7F9l3R29D21f30q15w35b40K27M15N14h21k28g7F9l3R29D21f30q15w35b40K25M17N14h21k29dg5F9l5R27D21f30q15w35b41K24M17N14h21k28d4g3F5g5l31D21f30q25E35b31K24M17N14h21k28d5g42D22f30q25E35b31K23M18N14h21k27d6g42D22f30q25E35b32W20KM19N14h21k28d5g42D22f30q25E35b32W21M19N14h21k29d46D22f30q25E35b33W19M20N14h20vk29d48D20f30q25E35O34W19M19N14h20vk27d50D20f30q25E35O35W19M18N14h20v7S18H2d52D19f30q25E35O35W20M17N14h19v8S2v6S10Hd53D19f30q25E35O36W20M16N14h16v16r2vrS9H2d52D19f30q25E35O37W19M16N14Ph14v17r5S8H4d50D20f29q25E35O37W22M13N14P3h10v17r9S6H4d51D20f28q25E35O37W22M13N11P8h8v16r10S6H56D21f26q25E35O37W22M13N11P14hv16r10S8H56D21f25q25E35O37W21M13N10P16v14r14S64D21f24q25E35O37W22M11N8PNP17v13r17S63D22f22q25E35O37W24M9N2PN2PNP21v11r20S2r60D22f21q25E35O37W25M7P30v10r82D24f19q25E35O37W26M6P31v8r84D24f18q25E35O37W26M5P30r3v4r87D25f17q25E35O37W26MP33r96D26f15C25e30i42W27P31r99D26f14C25e30i42W27P29r101D27f13C25e30p5i37W26o5Po33Z92D29f11C25e30p15i27B23W2o39Z94D29f7CfC26e30p15i27B22W3o36Z98D29f6C28e30p15i27B24o35Z101D29f5C28e30p15i28B23o33Z104D30f3C28e30p15i28B22o31Z108D30f2C28e30p15i28B22o30Z110D30fC28e30p15i28B21o29Z8m9Z95D31C28e30p15i28B20X11A13J12m12Z95D31C27e30p15i28B19X12A13J11m19Z89D31C27e30p16i27B19X12A13J13m18Z93D27C26e30p19i24B18X13A14J13m19Z86D31C27e30p22ipi19B18X13A14J14m19Z86D29C28e30p27i3pi5pi2pi3B17X14A14J15m19Z95D19C28e30p42iB17X14A14J16m112D20C28e30p45B14X15A14J17m106D24C29e30p45B14X14A16J17m116D14C28e30p45B14X14A16J18m109D21C27e30p45Q14X14A16J19m114D13C29e30p45Q15X13A16J19m115D12C29e30p45Q15X13A17J19m128C27e30p45Q15X13A17J19m131C24e30p45Q15X13A17J20m133C21e12p63Q14X14A16J157C18e12p64Q12X15A16J161C14e13p63Q11X16A17J163C11e15p62Q10X16A17J190p61Q10X16A17J191p60Q19X7A4I13J193p58Q19X7A5I14J13I179p56Q20X7A5I26JI180p55Q21X6A5I207p55Q40I199p55Q41I199p54Q42I199p59Q46I190p64Q41I191p64Q39I206p90I205p89I206p88I206p88I207p86I209p85I210p85I210p84I210p85I209p85I210p85I210p84I210p85I210p85I212p83I215p79I2136",Ti="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz",ja=294,Yo=126;let Jt=null;function _i(){if(Jt)return Jt;Jt=new Uint8Array(ja*Yo);let e=0;for(const[,a,s]of Bi.matchAll(/([A-Za-z])(\d*)/g)){const o=s?+s:1;Jt.fill(Ti.indexOf(a),e,e+o),e+=o}return Jt}function Xo(e,a){if(e>51&&a<-129)return"AK";if(e<23&&a<-154)return"HI";const s=Math.floor((a+125)*5),o=Math.floor((49.6-e)*5);if(!(s>=0&&o>=0&&s<ja&&o<Yo))return"";const n=_i()[o*ja+s];return Di.slice(n*2,n*2+2)}const Si=new Set("AK AL AR AZ DE FL GA IN KS KY LA MI MS NC NM OH OK PA SC TN UT WV".split(" ")),Tt=[.72,.74,.75],Ui=[[Tt,[.012,.03,.16],[.03,.09,.36],0],[Tt,[.012,.03,.16],[.045,.17,.42],1],[Tt,[.012,.05,.03],[.02,.12,.06],2],[Tt,[.02,.02,.022],[.32,.03,.03],1],[[.5,.62,.72],[.01,.03,.12],[.62,.68,.7],2],[[.74,.5,.09],[.01,.018,.05],[.012,.03,.12],1],[[.7,.66,.46],[.02,.02,.022],[.6,.28,.06],2],[Tt,[.02,.02,.022],[.04,.2,.12],3]],Fi={AZ:6,NM:5,NY:0,NJ:6,MN:4,CO:2,VT:2,NH:2,WA:4,OR:4,UT:6,NV:4,CA:0,TX:7,FL:2,GA:0,OH:1,IN:1,MI:1,IL:4,WI:3,IA:4,MO:1,PA:1,VA:0,MD:3,NC:3,SC:4,TN:4,KY:4,AL:6,MS:6,LA:0,AR:1,OK:4,KS:4,NE:0,SD:4,ND:4,MT:4,ID:3,WY:6,DE:5,CT:4,RI:4,MA:3,ME:4,WV:1,DC:1,AK:5,HI:4},Wi=e=>Ui[Fi[e]??0],Gi=e=>!Si.has(e),Ot={uLetters:{value:null},uPlateGround:{value:new Je(...Tt,1)},uPlateInk:{value:new Je(.012,.03,.16,0)},uPlateBand:{value:new ct(.03,.09,.36)}};let Ao="";function ji(e,a){const s=Xo(e,a);if(s===Ao)return;Ao=s;const[o,n,l,d]=Wi(s);Ot.uPlateGround.value.set(...o,Gi(s)?1:0),Ot.uPlateInk.value.set(...n,d),Ot.uPlateBand.value.set(...l)}function Vi(){if(Ot.uLetters.value)return Ot.uLetters.value;let e;if(typeof document>"u")e=new aa(new Uint8Array([90,90,90,255]),1,1);else{const a=document.createElement("canvas"),s=a.getContext("2d"),o=32,n=64;a.width=o*8,a.height=n*4,s.fillStyle="#000",s.fillRect(0,0,a.width,a.height),s.fillStyle="#fff",s.textAlign="center",s.textBaseline="middle",s.font='700 58px "Arial Narrow","Roboto Condensed","Liberation Sans Narrow",Arial,sans-serif',[..."0123456789ABCDEFGHJKLMNPRSTVWXYZ"].forEach((l,d)=>{s.save(),s.translate((d%8+.5)*o,(Math.floor(d/8)+.53)*n),s.scale(Math.min(1,(o-6)/s.measureText(l).width),1),s.fillText(l,0,0),s.restore()}),e=new _n(a),e.anisotropy=4}return e.needsUpdate=!0,Ot.uLetters.value=e}const Hi=`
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
`,Ki=Qn.has("flecks"),qi=(si*2-ri)/2+.1,Zo=20,zo=(e,a,s)=>e?e.getX(s)<-1.15&&e.getX(s)>-1.24:!!a&&a.getX(s)===19;function Yi(e,a,s){const o=e.attributes.position,n=e.attributes.aSkin,l=e.attributes.aSurf,d=e.index.array,i=o.count,r=!a.bus&&(a.bed||a.panel||a.livery||(a.tall??a.height)>1.6);let c=1/0;for(let w=0;w<i;w++)zo(n,l,w)&&(c=Math.min(c,o.getY(w)));const v=[],m=[],A=[],u=new Map;for(let w=0;w<i;w++)v.push(o.getX(w),o.getY(w),o.getZ(w)),m.push(zo(n,l,w)?r?.5+(o.getZ(w)-s):1:0);const g=w=>(u.has(w)||(u.set(w,v.length/3),v.push(v[w*3]*.97,v[w*3+1]-.045,v[w*3+2]),m.push(m[w]+Zo)),u.get(w));for(let w=0;w<d.length;w+=3){const z=d[w],k=d[w+1],R=d[w+2];A.push(z,k,R),Math.min(m[z],m[k],m[R])<.5&&Math.min(v[z*3+1],v[k*3+1],v[R*3+1])>c-.02&&A.push(g(z),g(R),g(k))}const M=new oa;return M.setAttribute("position",new st(v,3)),M.setAttribute("aPane",new st(m,1)),M.setIndex(A),M}function Ys(e){return e.setAttribute("aPane",new st(new Float32Array(e.attributes.position.count).fill(8),1)),e}let Dt=null;function Qo(){return Dt||(Dt=new Un,Dt.onBeforeCompile=e=>{e.vertexShader=`attribute float aPane;varying float vPane,vUp;flat varying float vDisc;
`+e.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
vPane=aPane;vDisc=${Ki?"step(projectionMatrix[0][0],.012)":"0."};
{
  // How far up the ray from the ground the car stands on; 0 in every map but the finest of the high level (84 m wide).
  mat3 turned=mat3(modelMatrix);
  #ifdef USE_INSTANCING
    turned=turned*mat3(instanceMatrix);
  #endif
  vUp=step(.012,projectionMatrix[0][0])*step(projectionMatrix[0][0],.025)*(turned*transformed).y/max(.02,viewMatrix[1].z);
}`),e.fragmentShader=`varying float vPane,vUp;flat varying float vDisc;
`+e.fragmentShader.replace("#include <clipping_planes_fragment>",`#include <clipping_planes_fragment>
{
  bool near=vPane>12.;float v=near?vPane-${Zo}.:vPane;
  if (vUp>${qi.toFixed(2)} && (near || v>.5 && v<6.)) discard;
  ivec2 at=ivec2(gl_FragCoord.xy);
  if (v>.5 && (vDisc<.5?at.x%3:at.x%2+at.y%2*2)!=0) discard;
}`)},Dt.customProgramCacheKey=()=>"panes",Dt)}function Xs(e){const a=[],s=[],o=[],n=new ct,l=e.children.filter(r=>r.isMesh&&!r.isInstancedMesh&&r.castShadow);if(!l.length)return null;for(const r of l){const c=r.geometry.attributes.position,v=r.geometry.attributes.aPane,m=r.geometry.index,A=a.length/3,u=(r.material.shadowSide??r.material.side)===Sn;r.updateMatrix();for(let w=0;w<c.count;w++)n.fromBufferAttribute(c,w).applyMatrix4(r.matrix),a.push(n.x,n.y,n.z),s.push(v?v.getX(w):0);const g=m?m.count:c.count,M=w=>A+(m?m.getX(w):w);for(let w=0;w<g;w+=3){const z=M(w),k=M(w+1),R=M(w+2);o.push(z,k,R),u&&o.push(z,R,k)}r.castShadow=!1}const d=new oa;d.setAttribute("position",new st(a,3)),d.setAttribute("aPane",new st(s,1)),d.setIndex(o);const i=new Ka(d,new Ga({colorWrite:!1,depthWrite:!1}),1);return i.setMatrixAt(0,new xa),i.name="caster",i.castShadow=!0,i.frustumCulled=!1,i.customDepthMaterial=Qo(),i.onBeforeRender=()=>{i.count=0},i.onAfterRender=()=>{i.count=1},i.blank=()=>!0,i.raycast=()=>{},e.add(i),i}function Xi(){const a=new Uint8Array(131072);for(let o=0;o<8;o++)for(let n=0;n<64;n++)for(let l=0;l<64;l++){const d=(l+.5)/64,i=(n+.5)/64,r=Math.abs(2*d-1),c=(i-.5)*2;let v=0,m=0,A=0,u=255;if(o===1||o===2)r<.925&&i>.06&&i<.92&&(u=0,o===2||Math.abs(d-.53)>.023&&Math.abs(d-.21)>.015?(v=6+i*8,m=10+i*10,A=14+i*13):v=m=A=3);else if(o===3||o===4)i<.12&&(u=58),o===3&&r<.49&&i>.22&&i<.75&&(v=m=A=i>.67?58:5,u=0),r>.56&&r<.96&&i>.56&&i<.86&&(v=o===3?147:113,m=o===3?153:3,A=o===3?153:2,u=0),r<.18&&i>.28&&i<.48&&(v=m=A=129,u=0);else if(o===5){const M=r*r+c*c;u=0,v=m=A=M<.36?M<.21?43:83:4}else o===6?r<.85&&i>.06&&i<.94&&(v=m=A=6,u=16):o===7&&d>.6&&d<.94&&i>.1&&i<.9&&(v=11,m=15,A=23,u=0);const g=4*((o>>2)*4*64*64+n*4*64+o%4*64+l);a[g]=v,a[g+1]=m,a[g+2]=A,a[g+3]=u}const s=new aa(a,256,128);return s.magFilter=Ha,s.minFilter=qa,s.generateMipmaps=!0,s.needsUpdate=!0,s}function Zi(e,a){const s=[],o=[],n=[],l=[],d=[];function i(x,B,ae,H,ie,U,ee){const T=s.length/3,Q=x===1||x===2,G=(B+1)%3,de=(B+2)%3,ne=(ie[G]-H[G])*(U[de]-H[de])-(ie[de]-H[de])*(U[G]-H[G]);if(!(Math.abs(ne)<1e-6)){for(const[ce,X,E]of[[H,0,0],[ie,1,0],[U,1,1],[ee,0,1]])s.push(...ce),o.push((x%4+.035+.93*X)/4,((x>>2)+.035+.93*E)/2),d.push(0,0,0,0),l.push(Q?19:95,Q?80:20,0);ne*ae>0?n.push(T,T+1,T+2,T,T+2,T+3):n.push(T,T+2,T+1,T,T+3,T+2)}}const r=(a.cargo?.[2]??a.width)/2,c=a.tall,v=a.end,m=a.front,A=e.startsWith("pickup"),u=!a.back,g=Math.max(v+.025,a.back?.[1]??v+.04),M=a.screen[0],w=a.back?.[0]??g,z=a.screen[1],k=r*(u?.97:.82),R=Math.min(c*.81,Math.max(c*.5,a.belt?.find(x=>x[0]>=0)?.[1]??c*.65)),S=Math.min(.23,a.radius*.55),W=R*.88,P=[v,g,M,m],b=[R*.95,R,R,W];for(const x of[-1,1]){const B=r*x,ae=k*x;for(let H=0;H<3;H++)i(0,0,x,[B,S,P[H]],[B,S,P[H+1]],[B,b[H+1],P[H+1]],[B,b[H],P[H]]);i(u?7:1,0,x,[B,R,g],[B,R,M],[ae,c,z],[ae,c,w]);for(const H of a.axles.slice(0,2)){const ie=a.radius,U=B*1.009;i(5,0,x,[U,0,H-ie],[U,0,H+ie],[U,2*ie,H+ie],[U,2*ie,H-ie])}}const y=(x,B,ae,H,ie,U,ee,T,Q)=>i(x,B,ae,[-H,ie,U],[H,ie,U],[ee,T,Q],[-ee,T,Q]);y(4,2,-1,r,S,v,r,b[0],v),y(3,2,1,r,S,m,r,W,m),y(0,1,-1,r,S,v,r,S,m),y(A?6:0,1,1,r,b[0],v,r,R,g),y(0,1,1,r,R,M,r,W,m),y(u?0:2,2,-1,r,R,g,k,c,w),y(2,2,1,r,R,M,k,c,z),y(0,1,1,k,c,w,k,c,z);const I=new oa;return I.setAttribute("position",new st(s,3)),I.setAttribute("uv",new st(o,2)),I.setAttribute("aColor",new wo(d,4,!0)),I.setAttribute("aSurf",new wo(l,3)),I.setAttribute("aEdge",new Fn(new Int8Array(o.length),2,!0)),I.setIndex(n),I.computeVertexNormals(),I}const Oa=1600;function Qi(e){const a=new _o(1,1),s=new ua(new Float32Array(Oa*4),4);a.setAttribute("aLook",s);const o=new Wn({transparent:!0,depthWrite:!1,...qn,uniforms:{uPx:{value:1/900},uVeil:it.uVeil},vertexShader:`attribute vec4 aLook;uniform float uPx;uniform vec2 uVeil;varying vec2 vQ;varying vec4 vLook;
      void main(){vQ=uv*2.-1.;vLook=aLook;vec4 c=viewMatrix*vec4(instanceMatrix[3].xyz,1.);float d=-c.z;
      // Pulled toward the eye so the body's own front never hides its lamp; at least 2.4 pixels across.
      c.xyz*=1.-1.2/max(d,2.);float s=max(.32,d*2.4*uPx/projectionMatrix[1][1]);vLook.a*=max(.35,.32*.32/(s*s))*exp(-d*uVeil.y);
      c.xy+=position.xy*s*2.;gl_Position=projectionMatrix*c;}`,fragmentShader:`varying vec2 vQ;varying vec4 vLook;void main(){float r=dot(vQ,vQ);if(r>1.)discard;gl_FragColor=vec4(vLook.rgb*vLook.a*exp(-r*3.2),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`});o.uniforms.uPx.value=1/900;const n=new Ka(a,o,Oa);Object.assign(n,{frustumCulled:!1,count:0,visible:!1,renderOrder:5,name:"far lamps"}),e.add(n);const l=new xa;let d=0,i=0;return{begin(r,c){d=0,i=Math.min(1,Math.max(0,(it.uNight.value-.25)/.5)),o.uniforms.uPx.value=1/Math.max(300,c??900)},push(r,c,v,m){if(i<=0||c<140||d>Oa-4)return;const A=r.lamps[0],u=r.lamps[0]*.35+r.lamps[1];if(A<.02&&u<.05)return;const g=Math.min(1,(c-140)/80)*i,M=r.spec,w=Math.sin(r.yaw),z=Math.cos(r.yaw),k=Math.cos(r.yaw),R=v-r.x,S=m-r.z,W=Math.hypot(R,S)||1,P=(R*w+S*z)/W,b=M.width*.36,[y,I,x,B]=M.glow??[b,(M.light[0]+M.light[1])/2,b,(M.tail[0]+M.tail[1])/2];for(let ae=0;ae<(M.motorcycle?1:2);ae++){const H=M.motorcycle?0:ae?-1:1;P>.05&&A>.02&&(l.makeTranslation(r.x+k*H*y+w*(M.front+.05),r.y+I,r.z-w*H*y+z*(M.front+.05)),n.setMatrixAt(d,l),s.setXYZW(d,1.25,1.12,.92,g*A*(.25+P*P*1.6)),d++),P<-.05&&u>.05&&(l.makeTranslation(r.x+k*H*x+w*(M.end-.05),r.y+B,r.z-w*H*x+z*(M.end-.05)),n.setMatrixAt(d,l),s.setXYZW(d,1.1,.02,.012,g*u*(.3+P*P)*.9),d++)}},end(){n.count=d,n.visible=d>0,d&&(n.instanceMatrix.clearUpdateRanges(),n.instanceMatrix.addUpdateRange(0,d*16),n.instanceMatrix.needsUpdate=!0,s.clearUpdateRanges(),s.addUpdateRange(0,d*4),s.needsUpdate=!0)},dispose(){e.remove(n),a.dispose(),o.dispose()}}}const Pe=(e,a,s)=>e+(a-e)*s,Ge=(e,a,s)=>Array.from({length:s+1},(o,n)=>Pe(e,a,n/s)),ye=(e,a,s,o,n=0)=>Me([[e,a],[s,a],[s,o],[e,o]],n),Be=(e,a,s,o,n,l=10)=>Ge(o,n,l).map(d=>[e+Math.cos(d)*s,a+Math.sin(d)*s]);function Ea(e,a,s,o,{low:n=.03,high:l=.085,slant0:d=0,slant1:i=0}={}){const c=[],v=[];for(const m of Ge(0,1,14)){const A=Pe(s,o,m),u=a.belt(A)+n,g=Math.min(a.top(A)-a.edge*.35-l,e.height-l-a.edge*.5);c.push([A,u]),g>u+.012&&v.push([Pe(s+d,o-i,m),Math.max(u+.012,Math.min(g,a.top(Pe(s+d,o-i,m))-l-a.edge*.35))])}return[...c,...v.reverse()]}function Ji(e,a,s){const{panes:o,axles:n,radius:l,clear:d,front:i,rear:r}=a,c=l+.062,{belt:v}=s,m=(a.cabFoot?Bo(a.cabFoot,o.at(-1)?.[0]??0,0):d)+.13,A=o.length-1;if(a.school){for(const[k,R]of o)e.add("side","glass",ye(k,1.8,R,2.4,.03)),e.add("side","seamA",ye((k+R)/2-.03,1.8,(k+R)/2+.03,2.4,.01));e.add("side","trim",ye(r+.1,.46,n[1]-c,.62,.02)),e.add("side","trim",ye(n[1]+c,.42,n[0]-c-.3,.55,.02))}else if(a.bus){for(const[k,R]of o)e.add("side","glass",ye(k,1.42,R,2.5,.05));if(e.add("side","trim",ye(o[0][0]-.06,1.37,o[5][1]+.06,2.56,.06)),e.add("side","glass",ye(4.2,.62,4.86,2.5,.04)),e.add("side","seamA",ye(4.14,.5,4.92,2.58,.04)),a.rearDoor){const[k,R]=a.rearDoor;e.add("side","glass",ye(k+.06,.62,R-.06,2.5,.04)),e.add("side","seamB",ye(k,.5,R,2.58,.04)),e.add("side","seamA",[[(k+R)/2-.008,.5],[(k+R)/2+.008,.5],[(k+R)/2+.008,2.58],[(k+R)/2-.008,2.58]])}e.add("side","second",[[r,.95],[i,.95],[i,1.2],[r,1.2]]),e.add("side","trim",[[r+.1,d-.1],[i-.1,d-.1],[i-.1,d+.1],[r+.1,d+.1]])}else{if(o.length){if(e.add("side","trim",Ea(a,s,o[0][0]-.035,o[A][1]+.035,{low:.008,high:.06,slant0:a.rearCut*.9,slant1:0})),a.trim==="bright"){const P=o[0][0]-.035,b=o[A][1]+.035,y=a.rearCut*.9,I=Ea(a,s,P-.05,b+.05,{low:-.04,high:.02,slant0:y});e.add("side","bright",a.old?[...Ge(P-.03,b+.03,10).map(x=>[x,v(x)-.04]),...Ge(b+.03,P-.03,10).map(x=>[x,v(x)+.025])]:I)}o.forEach(([P,b],y)=>e.add("side","glass",Me(Ea(a,s,P,b,{slant0:y?0:a.rearCut}),.02,2)))}if(e.add("side","trim",[[n[1]>r?n[1]+c:r+.02,d-.12],[n[0]-c,d-.12],[n[0]-c,d+a.sill],[n[1]>r?n[1]+c:r+.02,d+a.sill]]),a.cladding){for(const P of n)if(P>r){const b=c+a.cladding;e.add("side","trim",[...Be(P,l,b,-.35,Math.PI+.35,18),...Be(P,l,c*.7,Math.PI+.35,-.35,18)])}}const k=o.length?o[A][1]+.045:0,R=Math.min(k,n[0]-c-.06),S=(P,b)=>Ge(P,b,8).map(y=>[y,Math.min(s.top(y)-.035,a.height-.045)]),W=(P,b,y=P,I=b)=>Me([[y,m],[I,m],[b,v(b)-.02],...S(b,P).map(([x,B])=>[x,Math.max(B,v(x)+.02)]),[P,v(P)-.02]],[.05,.05,.02,...Array(9).fill(0),.02],3);if(a.doors===1&&o.length){const P=a.livery==="ambulance"||a.tractor||a.panel||a.cargo?o[A][0]-.07:o[A][0]-.045;e.add("side","seamA",W(P,k,P,Math.max(P+.6,R)))}else if(o.length){const P=o[A],b=o[A-1],y=(P[0]+b[1])/2,I=b[0]-(A>1?.045:.02),x=n[1]+c+.05;e.add("side","seamA",W(y,k,y,Math.max(y+.6,R)));const B=Math.max(I,x);e.add("side","seamB",Me([[B,m],[y,m],[y,v(y)],...S(y,I).map(([ae,H])=>[ae,Math.max(H,v(ae)+.02)]),[I,v(I)-.06],...B>I+.02?Be(n[1],l,c+.05,Math.PI*.36,Math.PI*.08,5).filter(([ae,H])=>ae>I&&H>m&&H<v(I)-.1):[]],.02,2))}if(a.sleeper){const[P,b]=a.sleeper,y=v(P)+.32;e.add("side","trim",ye(P+.08,y-.02,b-.08,y+.3,.05)),e.add("side","glass",ye(P+.1,y,b-.1,y+.28,.04)),e.add("side","seamB",ye(P+.04,m+.05,b-.02,v(P)-.12,.05)),a.classic&&e.add("side","seamA",[[b+.1,m],[b+.115,m],[b+.115,a.height-.02],[b+.1,a.height-.02]])}if(a.panel?(e.add("side","seamB",ye(-1.1,m,.2,a.height-.16,.06)),e.add("side","seamA",[[r+.25,1.22],[-.9,1.22],[-.9,1.235],[r+.25,1.235]]),e.add("side","second",[[r+.12,1.28],[r+.12,1.55],[-1.96,1.55],[-1.25,1.06],[1.82,1.06],[1.82,.93],[-1.38,.93],[-2.06,1.28]])):a.bed?e.add("side","second",ye(r+.22,.99,1.56,1.105,.024)):!a.livery&&a.doors===2&&e.add("side","second",ye(-1.06,.6875,.95,.8125,.014)),a.bed&&e.add("side","seamB",[[a.bed[1]-.02,d],[a.bed[1]+.012,d],[a.bed[1]+.012,2],[a.bed[1]-.02,2]]),!a.cargo&&!a.tractor){const P=n[1]-.06,b=v(P)-.17;e.add("side","seamA",ye(P-.16,b-.15,P,b,.03))}if(a.livery==="police"){o[A];const P=o[A-1];e.add("side","second",[[P[0]+.1,d+.1],[R,d+.1],[k,v(k)+.6],[P[0]-.02,v(P[0])+.6]])}a.livery==="ambulance"&&e.add("side","second",[[r,v(0)-.38],[i,v(0)-.38],[i,v(0)-.16],[r,v(0)-.16]])}const[u,g]=a.light,[M,w]=a.tail,z=a.bus?.16:.4;if(a.lamp){const{Y:k,z:R,S,style:W,day:P,low:b}=a.lamp;if(R>.02&&W!=="round"){const B=[[i+.1,k[0]],[i-R*.4,Pe(k[0],S[0],.3)],[i-R,S[0]],[i-R-.015,S[1]],[i-R*.4,Pe(k[1],S[1],.4)],[i+.1,k[1]]];e.add("side","lamp",Me(B,.012)),(P==="top"||P==="hook")&&e.add("side","seamB",[[i+.1,k[1]-.024],[i-R*.4,Pe(k[1],S[1],.4)-.022],[i-R*.93,S[1]-.016],[i-R*.93,S[1]-.004],[i-R*.4,Pe(k[1],S[1],.4)-.006],[i+.1,k[1]-.006]]),e.add("side","amber",Me([[i-R*.62,Pe(k[0],S[0],.72)+.012],[i-R*.95,S[0]+.012],[i-R*.95,S[0]+.03],[i-R*.62,Pe(k[0],S[0],.72)+.034]],.004))}else W==="round"&&e.add("side","amber",ye(i-.2,k[0]+.02,i-.08,k[0]+.06,.01));b&&e.add("side","lamp",ye(i-.13,b[2],i+.1,b[3],.02));const y=n[0]+c*.66,I=l+c*.76,x=Math.max(y+.02,i-R+.03);!a.bed&&!a.cargo&&e.add("side","seamA",[[i+.3,-.6],[i+.3,S[0]-.002],[x,S[0]-.002],[y,I],[y,-.6]]),!a.cargo&&!a.bed&&(e.add("side","amber",ye(i-.3,d+.27,i-.2,d+.295,.006)),e.add("side","lamp",ye(i-.31,d+.26,i-.19,d+.305,.008)))}else a.classic||(e.add("side","lamp",Me([[i+.1,u],[i-.12,u+.005],[i-z,g-.05],[i-z-.06,g+.02],[i+.1,g+.005]],.015)),e.add("side","amber",ye(i-z*.82,g-.045,i-z*.5,g-.01,.008)));if(a.tails){const{Y:k,z:R,S,column:W}=a.tails;e.add("side","lamp",Me([[r-.1,k[0]],[r+R*.35,Pe(k[0],S[0],.25)],[r+R,S[0]],[r+R+.015,S[1]],[r+R*.35,Pe(k[1],S[1],.3)],[r-.1,k[1]]],.014)),W&&e.add("side","lamp",Me([[r-.1,W[1]],[r+.13,W[1]],[r+.24,W[2]],[r-.1,W[2]]],.02));const P=n[1]-c*.72,b=l+c*.7,y=Math.min(P-.02,r+R*.8);!a.bed&&!a.panel&&e.add("side","seamA",[[r-.3,-.6],[P,-.6],[P,b],[y,Math.min(S[0],k[0])-.004],[r-.3,Math.min(S[0],k[0])-.004]]),!a.bed&&!a.panel&&e.add("side","lamp",ye(r+.16,d+.27,r+.27,d+.3,.008))}else!a.cargo&&!a.tractor&&!a.bus&&e.add("side","lamp",ye(r-.1,M,r+.13,w,.015));if(a.slide&&e.add("side","trim",[[r+.42,v(r+.5)-.13],[o[0][1],v(o[0][1])-.13],[o[0][1],v(o[0][1])-.118],[r+.42,v(r+.5)-.118]]),a.bed&&e.add("side","trim",ye(r-.1,d-.1,n[1]-c*.9,a.place[1]-.1,.02)),a.cladding&&!a.bumper&&!a.bed){const k=d+.2;e.add("side","trim",[[n[0]+c*.7,d-.2],[i+.1,d-.2],[i+.1,k-.02],[n[0]+c*.9,k+.05],[n[0]+c*.7,k+.05]]),n[1]>r&&e.add("side","trim",[[r-.1,d-.2],[n[1]-c*.7,d-.2],[n[1]-c*.7,k+.1],[n[1]-c*.9,k+.1],[r-.1,k+.06]])}if(a.lowBumper)for(const[k,R]of[[i-.42,i+.1],[r-.1,r+.36]])e.add("side","trim",ye(k,d-.1,R,a.lowBumper-.02,.04))}function $i(e,a,s){const{front:o}=a,n=a.width/2,[l,d]=a.screen,i=u=>s.wide(u,s.top(u));if(a.bus)return;const r=u=>i(u)-s.edge-.015,c=Ge(d+.02,l-.02,10);if(e.add("top","trim",[...Ge(d-.005,l+.02,10).map(u=>[u,r(u)+.02]),...Ge(l+.02,d-.005,10).map(u=>[u,-r(u)-.02])]),e.add("top","glass",[...c.map(u=>[u,r(u)-.015]),...c.toReversed().map(u=>[u,-r(u)+.015])]),e.add("top","trim",Me([[l-.06,r(l)+.02],[l+.07,r(l)-.03],[l+.1,r(l)*.5],[l+.1,-r(l)*.5],[l+.07,-r(l)+.03],[l-.06,-r(l)-.02]],.03)),a.back&&!a.rearPane){const[u,g]=a.back,M=Ge(g+.02,u-.02,8);e.add("top","trim",[...Ge(g,u,8).map(w=>[w,r(w)+.01]),...Ge(u,g,8).map(w=>[w,-r(w)-.01])]),e.add("top","glass",[...M.map(w=>[w,r(w)-.02]),...M.toReversed().map(w=>[w,-r(w)+.02])])}const v=u=>s.wide(u,s.top(u))-s.edge*.55,m=o-(a.tractor?.16:a.panel||a.cargo?.2:.15),A=l+.1;if(e.add("top","seamA",Me([[A,-v(A)*.97],[A+.02,0],[A,v(A)*.97],...Ge(A+.15,m-.1,5).map(u=>[u,v(u)]),[m-.02,v(m)*.78],[m,0],[m-.02,-v(m)*.78],...Ge(m-.1,A+.15,5).map(u=>[u,-v(u)])],.04,2)),a.bed)e.add("top","trim",ye(a.bed[0]+.06,-n*.855,a.bed[1]-.05,n*.855,.02));else if(!a.panel&&!a.cargo&&!a.tractor&&a.back){const[u,g]=a.back,M=a.rear+.03;g-M>.3?e.add("top","seamB",Me([[g-.04,-r(g)],[g-.04,r(g)],[M+.1,n*.72],[M-.1,n*.7],[M-.1,-n*.7],[M+.1,-n*.72]],.05)):e.add("top","seamB",[[u+.03,-r(u)],[u+.03,r(u)],[M-.2,r(u)],[M-.2,-r(u)]])}a.livery==="police"&&e.add("top","second",[[d-.02,-n*.7],[d-.02,n*.7],[a.back[0],n*.7],[a.back[0],-n*.7]])}function es(e,a,s){const o=a.width/2,{clear:n,front:l}=a,[d,i]=a.light,[r,c]=a.screen,v=U=>s.wide(U,s.top(U))-s.edge,m=(U,ee,T,Q,G=.03)=>Me([[-U,ee],[U,ee],[T,Q],[-T,Q]],G);if(a.school){e.add("front","glass",m(o*.92,1.8,o*.88,2.4,.05)),e.add("front","trim",m(o*.34,.9,o*.36,1.36,.04)),e.add("front","bright",m(o*.31,.95,o*.33,1.31,.03)),e.add("front","lamp",ye(o*.5,d,o*.76,i,.02)),e.add("front","bright",ye(o*.52,d+.02,o*.74,i-.02,.02));return}if(a.bus){e.add("front","trim",m(o*.93,1.22,o*.9,2.62,.1)),e.add("front","glass",m(o*.89,1.28,o*.86,2.42,.08)),e.add("front","trim",m(o*.66,2.45,o*.66,2.64,.02)),e.add("front","lamp",m(o*.62,2.48,o*.62,2.61,.015)),e.add("front","amber",m(o*.62,2.48,o*.62,2.61,.015)),e.add("front","lamp",Me([[o*.6,d],[o*.95,d+.02],[o*.95,i],[o*.64,i]],.03));for(const U of[.69,.82])e.add("front","bright",Be(o*U,(d+i)/2,.062,0,6.283,12));e.add("front","amber",ye(o*.89,d+.03,o*.94,i-.02,.02)),e.add("front","trim",m(o*.9,n-.1,o*.92,n+.2,.04));return}const A=U=>s.top(U);if(a.classic){const U=a.hood[1];e.add("front","trim",[[-v(r)-.01,A(r)-.02],[v(r)+.01,A(r)-.02],[v(c)+.01,A(c)+.01],[-v(c)-.01,A(c)+.01]]);for(const ee of[1,-1])e.add("front","glass",Me([[ee*.04,A(r)+.03],[ee*(v(r)-.04),A(r)+.03],[ee*(v(c)-.05),A(c)-.03],[ee*.04,A(c)-.03]].map(([T,Q])=>[Math.abs(T),Q]),.03));e.add("front","bright",m(U*.97,n+.4,U*.97,s.top(l)-.06,.04)),e.add("front","trim",m(U*.84,n+.5,U*.84,s.top(l)-.16,.03));return}e.add("front","trim",[[-v(r)-.01,A(r)-.02],[v(r)+.01,A(r)-.02],[v(c)+.01,A(c)+.01],[-v(c)-.01,A(c)+.01]]),e.add("front","glass",Me([[-v(r)+.02,A(r)+.015],[v(r)-.02,A(r)+.015],[v(c)-.03,A(c)-.02],[-v(c)+.03,A(c)-.02]],.04));const{lamp:u,mouth:g,intake:M,gap:w}=a,z=o*1.02;if(!u){const U=o*.6,ee=U+.035,T=(d+i)/2,Q=Math.min(.05,(i-d)*.36),G=d-.16,de=i-.01;e.add("front","lamp",Me([[ee,d+.005],[z,d+.005],[z,i+.005],[ee+.04,i-.005]],.02));for(const ne of[ee+.1,ee+.1+Q*2.5])ne+Q<o*.97&&e.add("front","bright",Be(ne,T-.004,Q,0,6.283,14));e.add("front","amber",Me([[o*.875,d+.02],[o*.955,d+.022],[o*.955,i-.035],[o*.89,i-.035]],.01)),e.add("front","trim",m(U*.86,G,U,de,.035)),e.add("front","bright",[m(U*.89,G-.022,U*1.03,de+.016,.04),m(U*.84,G+.012,U*.97,de-.016,.03)]),e.add("front","trim",m(o*.5,n+.07,o*.56,Math.min(G-.07,n+.17),.03)),e.add("front","trim",m(o*1.05,n-.2,o*1.05,n+.025,.02));return}const{style:k,day:R,x:S,y:W,Y:P}=u,b=o*S,y=(W[0]+W[1])/2,I=W[1]-W[0];if(k==="round"){const U=I/2,ee=b+U+.02;e.add("front","lamp",Be(ee,y,U,0,6.283,22)),e.add("front","bright",[Be(ee,y,U+.014,0,6.283,22),Be(ee,y,U+.002,0,6.283,22)]),e.add("front","bright",Be(ee,y,U*.52,0,6.283,16)),e.add("front","seamB",[Be(ee,y,U*.95,.25,2.9,14),Be(ee,y,U*.76,2.9,.25,14)].flat()),e.add("front","amber",Be(ee+U+.07,y-.035,.034,0,6.283,10)),e.add("front","lamp",Be(ee+U+.07,y-.035,.036,0,6.283,10))}else{const U=G=>Pe(W[0],P[0],G),ee=G=>Pe(W[1],P[1],G),T=(G,de)=>[Pe(b,z,G),Pe(U(G),ee(G),de)];e.add("front","lamp",Me([T(0,0),T(.45,-.02),T(1,0),T(1,1),T(.45,1.02),T(.05,1)],.014));const Q=z-b;if(k==="reflector"){const G=Math.min(I*.4,.058);e.add("front","bright",Be(b+Q*.36,y+.002,G,0,6.283,14)),e.add("front","bright",Be(b+Q*.36+G*2.15,Pe(y,(P[0]+P[1])/2,.4),G*.82,0,6.283,12)),e.add("front","amber",Me([T(.74,.12),T(.9,.12),T(.9,.8),T(.78,.8)],.01))}else if(k==="square"){for(const[G,de]of[[.12,.42],[.52,.84]])e.add("front","bright",Me([T(.2,G),T(.62,G),T(.62,de),T(.2,de)],.012));e.add("front","amber",Me([T(.7,.08),T(.86,.08),T(.86,.62),T(.7,.62)],.008))}else if(k==="slim"){const G=Math.max(.017,Math.min(.026,I*.3));for(const de of[.3,.48,.64])e.add("front","bright",Be(...T(de,.46),G,0,6.283,10));e.add("front","amber",Me([T(.76,.1),T(.9,.1),T(.9,.34),T(.76,.34)],.004))}(R==="top"||R==="hook")&&e.add("front","seamB",[T(.03,.99),T(1,.97),T(1,.78),T(.05,.8)]),(R==="foot"||R==="hook")&&e.add("front","seamB",R==="foot"?[T(.02,.03),T(.72,.03),T(.7,.2),T(.04,.2)]:[T(0,.05),T(.1,.05),T(.12,.97),T(.02,.97)])}if(u.low){const[U,ee,T,Q]=u.low;e.add("front","lamp",ye(o*U,T,o*ee,Q,.03));for(const G of[.3,.7])e.add("front","bright",Be(o*Pe(U,ee,G),(T+Q)/2,(Q-T)*.27,0,6.283,12))}const x=g[2],B=g[3],ae=o*g[0],H=o*g[1];e.add("front","trim",m(ae,x,H,B,Math.min(.05,(B-x)*.35))),a.grille==="chrome"?e.add("front","bright",[m(ae+.022,x-.02,H+.026,B+.018,.05),m(ae+.002,x+.002,H+.002,B-.002,.035)]):a.trim==="bright"&&e.add("front","bright",[m(ae+.008,x-.01,H+.01,B+.002,.05),m(ae,x,H,B+.02,.05)]),M&&e.add("front","trim",m(o*M[0],M[2],o*M[1],M[3],.03));const ie=n+.15;if(w){const[U,ee,T,Q]=w,G=Math.max(T,ie+.05),de=Math.max(Q,G+.1);e.add("front","trim",Me([[o*U,G],[o*ee,G+.01],[o*(ee+.02),de],[o*(U+.05),de-.02]],.025)),de-G>.12&&(e.add("front","lamp",ye(o*Pe(U,ee,.3),Pe(G,de,.4),o*Pe(U,ee,.78),Pe(G,de,.62),.012)),e.add("front","bright",ye(o*Pe(U,ee,.36),Pe(G,de,.45),o*Pe(U,ee,.72),Pe(G,de,.57),.008)))}else!a.tractor&&!a.bumper&&!u?.low&&(e.add("front","trim",ye(o*.8-.075,ie+.035,o*.8+.075,ie+.135,.03)),e.add("front","lamp",Be(o*.8,ie+.085,.034,0,6.283,12)),e.add("front","bright",Be(o*.8,ie+.085,.026,0,6.283,10)));if(a.bumper){const[U,ee]=a.bumper;e.add("front",a.grille==="chrome"?"bright":"trim",m(o*1.05,U,o*1.05,ee,.03)),M&&e.add("front","trim",m(o*M[0],M[2],o*M[1],M[3],.02))}if(a.lowBumper&&e.add("front","trim",m(o*1.05,n-.2,o*1.05,a.lowBumper,.04)),e.add("front","trim",m(o*1.05,n-.2,o*1.05,n+(a.cladding?.09:.035),.02)),a.cladding&&!a.bumper&&e.add("front","trim",Me([[o*.93,n],[o*1.05,n],[o*1.05,a.radius+.3],[o*.985,a.radius+.26]],.02)),a.cladding&&!a.bumper){const U=M?M[3]+.012:n+.24,ee=o*(M?M[1]:.6);e.add("front","trim",Me([[-o*1.05,n-.2],[o*1.05,n-.2],[o*1.05,n+.18],[o*.8,n+.17],[ee+.03,U],[-ee-.03,U],[-o*.8,n+.17],[-o*1.05,n+.18]],.02))}(a.skid||a.cladding>.04&&!a.bumper)&&e.add("front","bright",Me([[-o*.5,n+.03],[o*.5,n+.03],[o*.6,n+.105],[o*.56,n+.115],[o*.46,n+.06],[-o*.46,n+.06],[-o*.56,n+.115],[-o*.6,n+.105]],.008))}function ts(e,a,s){const o=a.width/2,{clear:n,rear:l}=a,[d,i]=a.tail;if(a.cargo||a.tractor)return;const r=i-d>.2,c=(u,g,M,w,z=.03)=>Me([[-u,g],[u,g],[M,w],[-M,w]],z);if(a.back&&!a.rearPane){const[u,g]=a.back,M=w=>s.wide(w,s.top(w))-s.edge;if(a.bed)e.add("rear","trim",Me([[-M(g)+.02,s.belt(-.9)+.1],[M(g)-.02,s.belt(-.9)+.1],[M(u)-.05,a.height-.13],[-M(u)+.05,a.height-.13]],.05)),e.add("rear","glass",Me([[-M(g)+.05,s.belt(-.9)+.13],[M(g)-.05,s.belt(-.9)+.13],[M(u)-.08,a.height-.16],[-M(u)+.08,a.height-.16]],.05));else{const w=(z,k,R,S)=>{const W=Ge(z,k,8).map(P=>[M(P)-R,s.top(P)]);return W[0][1]-=S,W[8][1]+=S,Me([...W,...W.toReversed().map(([P,b])=>[-P,b])],.04)};e.add("rear","trim",w(g,u,.005,.01)),e.add("rear","glass",w(g+.02,u-.02,.035,0))}}if(a.tails){const{x:u,y:g,Y:M,bar:w,bars:z,column:k}=a.tails,R=o*u,S=o*1.03,W=(P,b)=>[Pe(R,S,P),Pe(Pe(g[0],M[0],P),Pe(g[1],M[1],P),b)];if(z)for(let P=0;P<z;P++){const b=(S-R)/z;e.add("rear","lamp",Me([[R+P*b+.012,M[0]],[R+(P+1)*b-.012,M[0]],[R+(P+1)*b-.004,M[1]],[R+P*b+.02,M[1]]],.012))}else e.add("rear","lamp",Me([W(0,0),W(1,0),W(1,1),W(0,1)],.016));k&&e.add("rear","lamp",Me([[o*k[0],k[1]],[S,k[1]],[S,k[2]],[o*(k[0]+.02),k[2]]],.02)),w&&e.add("rear","lamp",[[-R,g[1]-.03],[R,g[1]-.03],[R,g[1]-.008],[-R,g[1]-.008]]),z?e.add("rear","bright",ye(R+.03,Pe(M[0],M[1],.12),R+(S-R)/z-.03,Pe(M[0],M[1],.34),.006)):i-d>.2&&!k?(e.add("rear","amber",Me([W(.12,.1),W(.8,.1),W(.8,.3),W(.12,.3)],.01)),e.add("rear","bright",Me([W(.12,.36),W(.8,.36),W(.8,.52),W(.12,.52)],.01))):(e.add("rear","bright",Me([W(.06,.12),W(.34,.12),W(.34,.42),W(.08,.42)],.008)),e.add("rear","amber",Me([W(.42,.12),W(.72,.12),W(.72,.4),W(.42,.4)],.008)))}else{const u=o*(r?.76:.5);e.add("rear","lamp",Me([[u,d],[o*1.03,d],[o*1.03,i],[u+(r?.02:.05),i]],.02)),e.add("rear","amber",ye(Math.max(u+.03,o*.8),Pe(d,i,.12),o*.95,Pe(d,i,.32),.01)),e.add("rear","bright",ye(u+.03,Pe(d,i,r?.42:.14),r?o*.94:o*.72,Pe(d,i,r?.6:.42),.01))}if(a.school){e.add("rear","glass",c(o*.3,1.78,o*.29,2.36,.04));for(const u of[1,-1])e.add("rear","glass",ye(o*.42,1.78,o*.74,2.3,.04));return}if(a.bus){e.add("rear","trim",c(o*.8,.55,o*.8,1.3,.04)),e.add("rear","glass",c(o*.75,1.75,o*.72,2.5,.08));return}const v=a.place[1],m=a.stern.find(u=>u[1]>=.03&&u[0]>.5)?.[0]??d-.1,A=a.lowBumper??n+(a.cladding&&!a.bumper&&!a.bed?.26:a.belly?a.belly-n:.1);if(a.bed&&e.add("rear","trim",c(o*1.05,n-.2,o*1.05,v-.02,.01)),a.bed||e.add("rear","trim",ye(-.21,v-.1,.21,v+.115,.025)),e.add("rear","trim",c(o*1.05,n-.2,o*1.05,A,.03)),a.skid&&e.add("rear","bright",Me([[-o*.42,n+.05],[o*.42,n+.05],[o*.48,n+.13],[-o*.48,n+.13]],.02)),a.bumper&&!a.bed&&e.add("rear","trim",c(o*1.05,a.bumper[0],o*1.05,a.bumper[1],.03)),a.cladding&&!a.bumper&&e.add("rear","trim",Me([[o*.93,n],[o*1.05,n],[o*1.05,a.radius+.3],[o*.985,a.radius+.26]],.02)),!a.bed&&!a.panel)for(const u of[Math.max(A+.05,n+.195)])e.add("rear","lamp",ye(o*.62,u,o*.82,u+.028,.008));if(a.panel)e.add("rear","seamA",ye(0,n+.2,o*.88,a.height-.16,.06)),e.add("rear","trim",ye(.1,1.3,o*.72,1.86,.06)),e.add("rear","glass",ye(.12,1.32,o*.7,1.84,.05)),e.add("rear","bright",[[.02,1.02],[.05,1.02],[.05,1.2],[.02,1.2]]);else if(a.bed)e.add("rear","seamA",c(o*.79,d-.12,o*.79,a.height,.03));else if(a.rearPane){const[u,g,M,w]=a.rearPane;e.add("rear","trim",c(o*u+.03,g-.03,o*M+.03,w+.03,.05)),e.add("rear","glass",c(o*u,g,o*M,w,.04)),e.add("rear","seamA",c(o*.8,m+.02,o*.78,a.height-.07,.04))}else{const u=a.tails?o*a.tails.x:o*.72;e.add("rear","seamA",Me([[-o*.8,m],[o*.8,m],[Math.max(u,o*.5)+(r?-.02:0),d],[r?u-.02:u,i+.02],[o*.74,Math.max(i+.1,a.height-.06)],[-o*.74,Math.max(i+.1,a.height-.06)],[-(r?u-.02:u),i+.02],[-(Math.max(u,o*.5)+(r?-.02:0)),d]],.03))}}function as(e){const a=ta[e],s=dt(a),o=hi(a);return a.trailer||(Ji(o,a,s),$i(o,a,s),es(o,a,s),ts(o,a,s)),o}const os=`
attribute vec2 aSkin;
vec3 bikeRotate(vec3 v,vec3 axis,float a) {
  float s=sin(a),c=cos(a);
  return c*v+s*cross(axis,v)+(1.-c)*dot(axis,v)*axis;
}
`,ns=`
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
`,Na=new Map,Jo=new aa(new Uint8Array([128,128,255,255]),1,1);Jo.needsUpdate=!0;function is(e){if(!Na.has(e)){const a=new Gn(e);a.flipY=!1,a.generateMipmaps=!0,a.minFilter=qa,a.anisotropy=4,a.needsUpdate=!0,Na.set(e,a)}return Na.get(e)}function ss(e){const a=ta[e],{data:s,layout:o}=as(e),n=_e*_e*4,l=P=>{const b=new aa(s.subarray(P*n,(P+1)*n),_e,_e);return b.magFilter=Ha,b.minFilter=qa,b.generateMipmaps=!0,b.anisotropy=4,b.needsUpdate=!0,b},[d,i]=a.light,r=a.width/2,c=a.bed||a.cargo||a.tractor,v={none:0,bars:1,mesh:2,chrome:3}[a.grille]??1,m=ya(a),A=ls.has(e),{mouth:u,intake:g,tails:M,lamp:w}=a,z=M&&M.y[1]-M.y[0]<.2?(M.y[0]+M.y[1])/2+.067:a.tail[1],k=fs[a.livery]??(a.panel?[-2,0,0]:A?[-3,z,a.back[1]]:[-1,0,0]),R={value:Jo},S={value:new Je},W={value:new Je(0,0,1,1)};return Ko().then(()=>{const P=wa(e);P?.bowl&&W.value.fromArray(P.bowl);const b=P?.coat&&Mi(),y=b?P.coat:P?.side,I=b||yi();!y||!I||(R.value=is(I),S.value.set(y[0],b?-b.height/288:I.height/128,y[1],y[2]))}),{uSide:R,uSideAt:S,uBowl:W,uSkin0:{value:l(0)},uSkin1:{value:l(1)},uReach:{value:o.reach},uSecond:{value:new ct(...k)},uGrille:{value:new Je(u?u[2]:d-(c?.16:.1),u?u[3]:i-.01,r,a.bus?0:v)},...rs(a,o),uLow:{value:new Je(g?g[2]:0,g?g[3]:0,g?r*Math.max(g[0],g[1])+.01:0,w?.day?1:a.old?-1:0)},uSeat:{value:new ct(m.x,m.y,m.z)},uCabinA:{value:new Je(r*.89,Math.max(a.clear+.08,m.y-1.1),m.high+.04,m.foot)},uCabinB:{value:new Je(a.back?a.back[0]*.4+a.back[1]*.6:a.rear+.075,a.bus||a.cargo||a.panel||a.tractor?1:a.seats,m.belt,a.bus?0:a.bed||a.panel||a.livery||a.tall>1.6?2:1)},uArm:{value:new So(...a.arm??[0,0])},dispose(){this.uSkin0.value.dispose(),this.uSkin1.value.dispose()}}}function rs(e,a){const s=dt(e),[o,n]=e.axles,l=e.width/2,[d]=e.screen,i=e.panel||e.cargo||e.bus||e.tractor,r=(s.belt(o-.1)-s.belt(n+.2))/(o-n-.3),c=e.old,v=e.bed||e.spare,m=e.panes,A=m.length&&e.doors?m.at(-1)[0]+.06+(i?-.02:0):-99,u=m.length>1&&e.doors===2?m.at(-2)[0]+(m.length>2?.08:.22):-99,g=(...W)=>({value:W.length>3?new Je(...W):new ct(...W)}),M=(W,P)=>{const[b,y,I,x]=a.range[W];return P/_e/(I-b)},[w,z,k,R]=a.range[0],S={value:new So((2-w/(k-w)*380)/_e,(2-z/(R-z)*126)/_e)};return{uArch:g(o,n>e.rear?n:-99,e.radius,e.radius+.062+(e.cladding||0)),uFlank:S,uHood:g(d,e.front,-e.rear,v?1:0),uRidge:g(l*(v?.62:c?.66:.6),l*(v?.58:c?.5:.36),i?0:v?.014:c?.0045:.0095),uCrease:g(s.belt(0)-(i?.12:v?.1:.115),r,i?.002:c?.0045:v?.006:.0085,e.light&&e.lamp?Math.max(.1,e.lamp.z*.7):.2),uGrip:g(A,u,(A>-99?s.belt(A):1)-.085,e.clear+(s.belt(0)-e.clear)*.3),uPerM:g(M(2,186),172/_e/(R-z),M(0,380),126/_e/(R-z))}}const ls=new Set(["hatch","suv","minivan","cuvs","cuvm","cuvl"]),fs={police:[.72,.73,.74],ambulance:[.5,.03,.03],bus:[.03,.12,.32]};function $t(e,a,{wheel:s=!1,skin:o=null,inside:n=!1,motorcycle:l=!1,family:d=null,parked:i=a,atlas:r=null}={}){const c=new To({roughness:1,metalness:1,envMapIntensity:1});c.defines={...c.defines,...s?{WHEEL:1}:{},...o?{SKIN:1}:{},...o&&n?{INTERIOR:1}:{}},o&&(c.userData.slowLink=!0),r&&(c.map=r,c.defines.PARK_ATLAS=1);const v={value:new Je(...i)},m={value:new Je(...a)},{dispose:A,...u}=o??{};return d&&o&&fi(c,d,u),c.onBeforeCompile=g=>{Object.assign(g.uniforms,e,Ot,{uBand:m,uStanding:v,uNight:it.uNight,uFilm:it.uWet,uShower:it.uRain,uSalt:it.uSnow}),Object.assign(g.uniforms,u,Jn),g.vertexShader=g.vertexShader.replace("#include <common>",`#include <common>
      attribute vec4 aColor;attribute vec3 aSurf;attribute vec4 aPaint;attribute vec4 aLights;attribute vec4 aWear;attribute vec2 aEdge;
      uniform vec3 uViewer;uniform float uTime;
      varying vec4 vBody;varying vec3 vPaint;varying vec2 vSurf;varying vec3 vGlow;varying float vDist;varying vec4 vWear;varying vec3 vAt;varying vec2 vEdge;varying float vStand;
      #ifdef SKIN
      attribute vec2 aSkin;varying vec2 vSkin;varying vec3 vEye;varying float vWho;varying vec4 vLamp;varying float vReverse;varying mat3 vFacing;varying vec2 vTail;
      uniform vec2 uArm;uniform vec4 uPlateGround;varying float vPlateSeed; // whole steps, the same at every corner: 'flat' would cost a geometry shader for every car on Direct3D
      #endif
      uniform float uNight;
      ${Yn}`).replace("#include <begin_vertex>",`#include <begin_vertex>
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
      #endif`),o&&(g.vertexShader=g.vertexShader.replace("#include <beginnormal_vertex>",`#include <beginnormal_vertex>
      if (aSurf.z>17.5) {float a=clamp(aLights.z*2.-5.,0.,1.)*1.5708;objectNormal.xz=vec2(objectNormal.x*cos(a)-objectNormal.z*sin(a),objectNormal.x*sin(a)+objectNormal.z*cos(a));}`)),l&&(g.vertexShader=g.vertexShader.replace("#include <common>",`#include <common>
`+os).replace("#include <beginnormal_vertex>",`#include <beginnormal_vertex>
`+ns).replace("transformed=wearCrush(transformed,aEdge,aWear);","transformed=bikePoint;vWear.xyz=vec3(0.);")),g.fragmentShader=g.fragmentShader.replace("#include <common>",`#include <common>
      uniform vec4 uBand,uStanding;uniform float uNight,uFilm,uShower,uSalt;
      varying vec4 vBody;varying vec3 vPaint;varying vec2 vSurf;varying vec3 vGlow;varying float vDist;varying vec4 vWear;varying vec3 vAt;varying vec2 vEdge;varying float vStand;float seasonCar=0.;
      #ifdef SKIN
      varying vec4 vLamp;varying float vReverse;varying mat3 vFacing;varying vec2 vTail;
      ${Ii}
      ${Hi}
      #endif
      ${Xn}`).replace("#include <clipping_planes_fragment>",`#include <clipping_planes_fragment>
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
      ${Oi}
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
      ${Ei}
      #endif`)},s||$n(c,"car"),c.customProgramCacheKey=()=>"game-vehicle-32"+(r?"p":"")+(s?"w":"")+(o?"s":"")+(o&&n?"i":"")+(l?"m":""),c}const pa={cuvm:[[.97,.28],[1,.55],[1,.8],[.97,1.04],[.94,1.15],[.44,1.53],[.15,1.62],[-.13,1.62],[-.13,.28]],cuvs:[[.94,.28],[.97,.55],[.97,.78],[.94,1.03],[.91,1.14],[.43,1.48],[.14,1.565],[-.14,1.565],[-.14,.28]],cuvl:[[1.07,.3],[1.1,.58],[1.1,.86],[1.07,1.11],[1.04,1.225],[.55,1.6],[.2,1.7],[-.13,1.7],[-.13,.3]],sedann:[[1.12,.25],[1.15,.5],[1.13,.72],[1.09,.9],[1.03,1],[.42,1.33],[0,1.4],[-.1,1.4],[-.1,.25]],hatch:[[1.05,.25],[1.07,.5],[1.05,.74],[1.01,.92],[.96,1.02],[.42,1.34],[0,1.42],[-.12,1.42],[-.12,.25]],pickupn:[[1.42,.44],[1.435,.7],[1.42,1],[1.385,1.26],[1.33,1.38],[.84,1.75],[.55,1.86],[.1,1.89],[.1,.44]],pickup:[[1.4,.42],[1.41,.7],[1.4,.95],[1.37,1.2],[1.32,1.32],[.84,1.71],[.55,1.82],[.1,1.85],[.1,.42]],minivan:[[1.07,.26],[1.06,.5],[1.12,.74],[1.32,.92],[1.33,1.05],[.76,1.47],[.42,1.635],[.02,1.695],[.02,.26]],van:[[1.24,.32],[1.23,.6],[1.37,.81],[1.62,.92],[1.86,1],[1.88,1.18],[1.42,1.7],[1.12,2.02],[.92,2.11],[.4,2.11],[.4,.32]]};pa.police=pa.cuvl;const ds=-1.2;function cs(e){const a=qo(e,"near"),s=ta[e],o=s.width/2,n=wa(e)&&pa[e]?Me(pa[e],.034):hs(s),l=new wt,d=new wt,i=[],r=us(n);if(!r.length||!s.panes.length)return{body:a,door:d,hinge:[o,0,0]};const c=r[0].y0,v=r.at(-1).y1,m=dt(s).belt((n[0][0]+n.at(-1)[0])/2),A=z=>[...a.p.slice(z*3,z*3+3),...a.n.slice(z*3,z*3+3),...a.c.slice(z*4,z*4+4),...a.s.slice(z*3,z*3+3),...a.u.slice(z*2,z*2+2)],u=(z,k)=>{const R=k.map(S=>z.vertex(S[0],S[1],S[2],[S[6],S[7],S[8],S[9],S[10],S[11]],S[12],[S[3],S[4],S[5]]));R.forEach((S,W)=>{z.u[S*2]=k[W][13],z.u[S*2+1]=k[W][14]});for(let S=1;S<R.length-1;S++)z.tri(R[0],R[S],R[S+1])},g=(z,k)=>{if(z===d){if(Math.abs(k[0][13]-ds)<.01)return;k.every(R=>R[0]<o+.004)&&i.push(k)}u(z,k)};for(let z=0;z<a.i.length;z+=3){const k=[0,1,2].map(x=>A(a.i[z+x])),R=k.every(x=>x[6]<.0135&&x[10]>.9),S=Math.min(...k.map(x=>x[1])),W=Math.max(...k.map(x=>x[1])),P=Math.min(...k.map(x=>x[2])),b=Math.max(...k.map(x=>x[2]));if(R||k[0][9]<.5&&W<c+.09||k.some(x=>x[0]<o*(x[1]<m?.7:.5))||W<=c||S>=v){u(l,k);continue}const y=r.filter(x=>x.y1>S&&x.y0<W);if(P>=Math.max(...y.map(x=>Math.max(x.b0,x.b1)))||b<=Math.min(...y.map(x=>Math.min(x.a0,x.a1)))){u(l,k);continue}if(S>=c&&W<=v&&k.every(x=>ms(y,x))&&P>=Math.max(...y.map(x=>Math.max(x.a0,x.a1)))&&b<=Math.min(...y.map(x=>Math.min(x.b0,x.b1)))){g(d,k);continue}let I=[k];for(const x of y){const B=[];for(const ae of I){const{kept:H,cut:ie}=gs(ae,x);H&&g(d,H),B.push(...ie)}I=B}for(const x of I)g(l,x)}const M=vs(i,o),w=[M(n.reduce((z,k)=>k[1]<m&&k[0]>z[0]?k:z,[-99,0])[0]-.02,(c+m)/2)-.03,c,Math.max(...n.filter(z=>z[1]<m).map(z=>z[0]))-.01];return ps(l,d,n,M,r,m),bs(l,s,n,m),{body:l,door:d,hinge:w}}function hs(e){const{panes:a}=e,s=a.at(-1)??[-.2,.9],o=e.doors===1,n=e.livery==="ambulance"||e.tractor||e.panel||e.cargo,l=o?s[0]-(n?.07:.045):a.length>1?(s[0]+a.at(-2)[1])/2:s[0]-.06,d=s[1]+.045,i=e.clear+.13,r=Math.min(e.height-.05,e.tractor?3:9),c=dt(e),v=[];for(let m=0;m<=8;m++){const A=d+(l-d)*m/8;v.push([A,Math.max(c.belt(A)+.02,Math.min(c.top(A)-.035,r))])}for(let m=1;m<v.length;m++)v[m][1]=Math.max(v[m][1],v[m-1][1]+5e-4);return[[d,i],[d,c.belt(d)-.02],...v,[l,i]]}function us(e){const a=[...new Set(e.map(n=>+n[1].toFixed(5)))].sort((n,l)=>n-l).filter((n,l,d)=>!l||n-d[l-1]>8e-4),s=[],o=n=>{let l=1/0,d=-1/0;return e.forEach((i,r)=>{const c=e[(r+1)%e.length],v=Math.min(i[1],c[1]),m=Math.max(i[1],c[1]);if(n<v-1e-9||n>m+1e-9)return;const A=m-v<1e-9?i[0]:i[0]+(c[0]-i[0])*(n-i[1])/(c[1]-i[1]);l=Math.min(l,A),d=Math.max(d,A)}),[l,d]};for(let n=1;n<a.length;n++){const l=(a[n]-a[n-1])*1e-4,[d,i]=o(a[n-1]+l),[r,c]=o(a[n]-l);s.push({y0:a[n-1],y1:a[n],a0:d,b0:i,a1:r,b1:c})}return s}const Ft=(e,a,s,o)=>s+(o-s)*(a-e.y0)/(e.y1-e.y0);function ms(e,a){const s=e.find(o=>a[1]>=o.y0&&a[1]<=o.y1);return!!s&&a[2]>=Ft(s,a[1],s.a0,s.a1)&&a[2]<=Ft(s,a[1],s.b0,s.b1)}function gs(e,a){const s=[];for(const o of[n=>n[1]-a.y0,n=>a.y1-n[1],n=>n[2]-Ft(a,n[1],a.a0,a.a1),n=>Ft(a,n[1],a.b0,a.b1)-n[2]]){const n=e.map(o);if(n.every(i=>i>=-1e-7))continue;if(n.every(i=>i<=1e-7))return s.push(e),{kept:null,cut:s};const l=[],d=[];for(let i=0;i<e.length;i++){const r=e[i],c=e[(i+1)%e.length],v=n[i],m=n[(i+1)%e.length];if((v>=0?l:d).push(r),v>=0!=m>=0){const A=v/(v-m),u=r.map((g,M)=>M===12?g:g+(c[M]-g)*A);l.push(u),d.push(u)}}if(d.length>2&&s.push(d),l.length<3)return{kept:null,cut:s};e=l}return{kept:e,cut:s}}function vs(e,a){const s=[];for(const o of e)for(let n=1;n<o.length-1;n++)s.push([o[0],o[n],o[n+1]]);return(o,n)=>{let l=-1,d=1/0,i=a*.94;for(const[r,c,v]of s){const m=(c[2]-r[2])*(v[1]-r[1])-(v[2]-r[2])*(c[1]-r[1]);if(Math.abs(m)>1e-9){const A=((o-r[2])*(v[1]-r[1])-(v[2]-r[2])*(n-r[1]))/m,u=((c[2]-r[2])*(n-r[1])-(o-r[2])*(c[1]-r[1]))/m;A>=-.02&&u>=-.02&&A+u<=1.02&&(l=Math.max(l,r[0]+(c[0]-r[0])*A+(v[0]-r[0])*u))}for(const A of[r,c,v]){const u=(A[2]-o)**2+(A[1]-n)**2;u<d&&(d=u,i=A[0])}}return l>0?l:i}}const Ue=[.085,.087,.093,0,.8,0],ma=[.17,.172,.18,0,.92,0],Va=[.36,.36,.35,0,.95,0],Ro=[.04,.041,.044,0,.96,0],Da=[.012,.012,.013,0,.8,0],ga=[.26,.27,.29,0,.4,.6];function ps(e,a,s,o,n,l){const d=n[0].y0,i=[0,0];for(const y of s)i[0]+=y[0]/s.length,i[1]+=y[1]/s.length;const r=[];s.forEach((y,I)=>{const x=s[(I+1)%s.length],B=Math.hypot(x[0]-y[0],x[1]-y[1]),ae=Math.max(1,Math.ceil(B/.09));if(!(B<.002))for(let H=0;H<ae;H++)r.push([y[0]+(x[0]-y[0])*H/ae,y[1]+(x[1]-y[1])*H/ae])});const c=r.length,v=r.map((y,I)=>{const x=r[(I+c-1)%c],B=r[(I+1)%c],ae=Math.hypot(B[0]-x[0],B[1]-x[1])||1;let H=[-(B[1]-x[1])/ae,(B[0]-x[0])/ae];return H[0]*(i[0]-y[0])+H[1]*(i[1]-y[1])<0&&(H=[-H[0],-H[1]]),H}),m=r.map(([y,I],x)=>o(y+v[x][0]*.02,I+v[x][1]*.02)),A=m.map((y,I)=>[-2,-1,0,1,2].map(x=>m[(I+x+c)%c]).sort((x,B)=>x-B)[2]),u=A.map((y,I)=>(A[(I+c-1)%c]+y*2+A[(I+1)%c])/4-.004),g=(y,I,x,B,ae=()=>!0)=>{const H=ie=>r.map(([U,ee],T)=>[u[T]-ie[1],ee+v[T][1]*ie[0],U+v[T][0]*ie[0]]);for(const ie of[!1,!0]){const U=y.count;y.grid([H(I),H(x)],B,{closed:!0,flip:ie,skip:(ee,T)=>!ae(r[T],r[(T+1)%c])}),y.smooth(U,y.count,.6)}};g(e,[0,.001],[.004,.05],we.paint),g(e,[.004,.05],[.02,.052],Da),g(e,[.02,.052],[.024,.13],Ue),g(e,[.024,.13],[-.05,.135],Ue,(y,I)=>y[1]<l&&I[1]<l),g(e,[.024,.13],[0,.24],Va,(y,I)=>Math.min(y[1],I[1])>l+.3),g(a,[.004,.001],[.008,.045],we.paint),g(a,[.008,.045],[.03,.052],Da);const M=(y,I)=>y[1]>l-.06&&I[1]>l-.06;g(a,[.03,.052],[.075,.05],Ue,M),g(a,[.075,.05],[.072,.012],Da,M);const w=[],z=[0,.1,.16,.3,.45,.6,.74,.86,.95,1],k=l+.012,R=y=>{const I=d+.03+(k-d-.03)*y,x=n.find(H=>I>=H.y0&&I<=H.y1)??n.at(-1),B=Ft(x,I,x.a0,x.a1)+.03,ae=Ft(x,I,x.b0,x.b1)-.03;return{y:I,a:B,b:ae,in:.082+.02*Math.sin(Math.PI*Math.min(1,y*1.1))}};for(const y of z){const{y:I,a:x,b:B,in:ae}=R(y);w.push(Array.from({length:7},(H,ie)=>{const U=x+(B-x)*ie/6;return[o(U,I)-(ie===0||ie===6?.05:ae),I,U]}))}let S=a.count;a.grid(w,(y,I)=>y>3&&y<7&&I>0&&I<6?ma:Ue,{flip:!1}),a.smooth(S,a.count,.5);const W=w.at(-1);S=a.count,a.grid([W,W.map(([y,I,x])=>[o(x,I)-.004,I+.004,x])],Ue),a.smooth(S,a.count,.4);const P=R(.62),b=o((P.a+P.b)/2,P.y)-P.in;a.box(b-.055,P.y-.03,P.a+.12,b+.01,P.y+.012,P.a+.62,Ue),a.box(b-.012,P.y+.16,P.b-.36,b+.004,P.y+.185,P.b-.22,ga),a.box(b-.02,R(.14).y-.04,P.a+.2,b+.012,R(.14).y+.05,P.b-.18,Ue)}function Pt(e,a,s,o,n,l=.045){const d=o.reduce((v,m)=>v+m[0],0)/o.length,i=o.reduce((v,m)=>v+m[1],0)/o.length,r=[];for(const[v,m]of[[-1,0],[-1,.72],[-.96,.9],[-.86,1],[-.45,.985],[.45,.985],[.86,1],[.96,.9],[1,.72],[1,0]])r.push(o.map(([A,u])=>[a+v*s,i+(u-i)*(m?1-(1-m)*l*8:0),d+(A-d)*(m?1-(1-m)*l*8:0)]));const c=e.count;e.grid(r,n,{closed:!0}),e.smooth(c,e.count,.3)}function bs(e,a,s,o){const n=dt(a),l=a.width/2,d=ya(a),i=s.reduce((T,Q)=>Math.min(T,Q[1]),9)+0,r=l-.15,c=a.back&&!a.bed&&a.doors===2?Math.min(-.9,a.panes[0]?.[0]??-.9):a.bed?a.back[0]+.1:s.at(-1)[0]-.55,{foot:v,head:m,high:A}=d,u=d.z-.02,g=d.y-.79,M=Math.min(d.low-.02,o+.04),w=v-.1;e.face([[-r,i,c],[-r,i,w],[r,i,w],[r,i,c]],Ro),e.face([[-r,i,c],[-r,o,c],[-r,o,w],[-r,i,w]],Ue),e.face([[r,i,w],[-r,i,w],[-r,o-.1,w],[r,o-.1,w]],Ro),e.box(-r-.01,o-.42,c+.1,-r+.045,o-.3,w-.45,ma),e.box(-r-.02,o-.04,c,-r+.03,o+.005,w,Ue),e.face([[r,i,c],[r,o,c],[-r,o,c],[-r,i,c]].toReversed(),Ue);const z=[];for(let T=0;T<=8;T++){const Q=c+(m-c)*T/8,G=Math.min(A+.02,n.top(Q)-.085);z.push([-1,-.8,0,.8,1].map(de=>[de*l*.67,G+(Math.abs(de)===1?.045:0),Q]))}let k=e.count;e.grid(z,Va),e.smooth(k,e.count,.2);const R=A-.03,S=T=>l*(.9-.2*Math.max(0,(T-o)/Math.max(.3,R-o))),W=(T,Q,G,de,ne=Va)=>{const ce=T*(S(o)-.02),X=T*(S(R)-.02),E=T*.035;for(const[F,K]of[[[ce,o,Q-de],[ce,o,Q+de]],[[ce-E,o,Q+de],[ce-E,o,Q-de]]]){const me=[[F[0]===ce?X:X-E,R,G+(K[2]-Q)*.8],[F[0]===ce?X:X-E,R,G+(F[2]-Q)*.8]];e.face([F,K,...me],ne),e.face([F,K,...me].toReversed(),ne)}};W(-1,s.at(-1)[0]-.02,s.at(-1)[0]-.04,.05),W(-1,c+.06,c+.12,.06);for(const T of[-1,1])W(T,v-.04,m+.02,.035,Ue);const P=(T,Q,G,de)=>{Pt(e,T,Q,[[G+.3,g-.17],[G+.36,g-.1],[G+.34,g-.02],[G+.2,g],[G-.05,g-.045],[G-.2,g-.04],[G-.22,g-.17]],de),Pt(e,T,Q*.94,[[G-.12,g-.09],[G-.115,g+.12],[G-.15,g+.34],[G-.2,g+.54],[G-.25,g+.6],[G-.3,g+.57],[G-.31,g+.3],[G-.26,g-.05]],de)};for(const T of[1,-1]){const Q=T*d.x;P(Q,.245,u,ma);for(const G of[-1,1])Pt(e,Q+G*.2,.052,[[u-.09,g-.02],[u-.06,g+.14],[u-.105,g+.4],[u-.19,g+.45],[u-.26,g+.1]],Ue);Pt(e,Q,.125,[[u-.2,g+.66],[u-.19,g+.76],[u-.23,g+.83],[u-.29,g+.81],[u-.3,g+.67]],Ue);for(const G of[-1,1])e.box(Q+G*.055-.007,g+.56,u-.255,Q+G*.055+.007,g+.7,u-.24,ga);e.box(Q-.2,i,u-.2,Q+.2,g-.16,u+.28,we.black)}a.doors===2&&u-c>1.05&&P(0,r-.06,c+.42,ma),Pt(e,0,.125,[[u-.3,i],[u-.28,g+.09],[u+.12,g+.1],[u+.2,g+0],[w-.45,g+.02],[w-.4,i]],Ue);const b=u+.66;Pt(e,0,r-.01,[[w+.12,M-.34],[b+.06,M-.36],[b-.02,M-.26],[b-.02,M-.1],[b+.03,M-.015],[b+.12,M+.005],[w+.12,M-.01]],Ue),e.box(-r+.06,M-.17,b-.026,r-.06,M-.155,b-.012,ga),e.box(-.13,M-.13,b-.035,.13,M+.02,b-.01,we.gloss),Pt(e,d.x,.2,[[b+.14,M-.06],[b-.03,M-.05],[b-.05,M+.045],[b+0,M+.075],[b+.16,M+.06]],we.black);const y=.185,I=d.y-.32,x=d.z+.41,B=Math.cos(.36),ae=Math.sin(.36),H=(T,Q,G)=>[d.x+T,I+Q*B+G*ae,x+Q*ae-G*B],ie=[];for(let T=0;T<=28;T++){const Q=T/28*Math.PI*2;ie.push(Array.from({length:8},(G,de)=>{const ne=de/8*Math.PI*2,ce=y+.0155*Math.cos(ne);return H(Math.cos(Q)*ce,Math.sin(Q)*ce,.0155*Math.sin(ne))}))}k=e.count,e.grid(ie,we.black,{closed:!0}),e.smooth(k,e.count,.2);const U=(T,Q)=>{e.face(T.map(G=>H(...G)).toReversed(),Q),e.face(T.map(G=>H(G[0],G[1],G[2]-.02)),Q)};U([[-.07,-.06,.02],[.07,-.06,.02],[.07,.045,.02],[-.07,.045,.02]],we.black);for(const[T,Q,G,de]of[[-y,-.018,-.06,.018],[.06,-.018,y,.018],[-.02,-y,.02,-.05]])U([[T,Q,.008],[G,Q,.008],[G,de,.008],[T,de,.008]],ga);const ee=H(0,-.02,-.01);e.box(ee[0]-.035,ee[1]-.06,ee[2],ee[0]+.035,ee[1]+.02,b+.1,we.black)}const Se={...ta,motorcycle:Nn},ea=[...ha,"motorcycle"],Qa={near:[-2,-1,36,46],mid:[36,46,110,135],low:[110,135,190,220],far:[190,220,520,600]},xs={near:[-2,-1,24,26],mid:[24,26,90,110],low:[90,110,190,220],far:Qa.far},ws={sedan:"sedan",sedann:"sedan",coupe:"sedan",hatch:"hatch",cuvs:"cuvm",cuvm:"cuvm",cuvl:"cuvm",suv:"suv",boxy:"suv",minivan:"suv",pickup:"pickup",pickupn:"pickup",van:"van",truck:"truck"},ys=Object.keys(Qa),Bt=90,Ba=[[[.74,.75,.76],24],[[.012,.012,.014],18],[[.09,.095,.1],17],[[.52,.53,.54],13],[[.02,.045,.14],8],[[.24,.012,.014],8],[[.035,.1,.17],3],[[.03,.07,.05],2.5],[[.14,.1,.07],2],[[.42,.36,.26],2],[[.3,.06,.015],1.5],[[.06,.02,.03],1.5]];function Zs(e){let a=e()*Ba.reduce((s,o)=>s+o[1],0);for(const[s,o]of Ba)if((a-=o)<=0)return s;return Ba[0][0]}const Co=[[.65,.68,.7],[.085,.19,.29],[.47,.5,.51],[.34,.044,.028],[.77,.75,.68],[.055,.18,.16],[.23,.27,.31]],Lo=[[.57,.68,.75],[.32,.57,.66],[.66,.69,.71]],Ms=[.92,.46,.014],Po=[[.02,.15,.055],[.72,.73,.72],[.02,.075,.24],[.035,.21,.05],[.5,.13,.012],[.3,.32,.33]];function ks(e,a,s,o){if(e==="garbage")return Po[Math.floor(o*Po.length)];if(e==="trailer")return Co[Math.floor(o*Co.length)];if((e==="sedan"||e==="sedann"||e==="minivan")&&o<s)return Ms;if(e==="van"||e==="pickup"||e==="pickupn"||e==="truck"){const n=e[0]==="p"?.16:e==="van"?.52:.62;if(o<n)return Lo[Math.floor(o/n*Lo.length)]}return a}function As(e,a){const s=["pickup","pickupn","van","truck","semi","rig","trailer","bus","schoolbus","garbage"].includes(e),o=e==="ambulance"||e==="police",n=(a*17+.31)%1;return Math.floor(255*(s?Math.sqrt(n):o?n*.48:n*n))}const ba=e=>e.fixed?e.who:e.finish+e.who*.5;function ca(e,a=null){const s=new oa,o=e.arrays(),n=new Int8Array(o.position.length/3*2);if(a)for(let l=0;l<n.length/2;l++){const d=o.position[l*3],i=o.position[l*3+2],r=a.end;n[l*2]=Math.round(Ut(i>0?i/a.front:-i/r,-1,1)*127),n[l*2+1]=Math.round(Ut(d/(a.width/2),-1,1)*127)}return s.setAttribute("aEdge",new zt(n,2,!0)),s.setAttribute("position",new zt(o.position,3)),s.setAttribute("normal",new zt(o.normal,3,!0)),s.setAttribute("aColor",new zt(o.color,4,!0)),s.setAttribute("aSkin",new zt(o.uv,2)),s.setAttribute("aSurf",new zt(o.surf,3,!1)),s.setIndex(new zt(o.index,1)),s}let $o=0;function Ta(e){for(let a=1;a<e.length;a++){const s=e[a],o=s.at;if(e[a-1].at<=o)continue;let n=a-1;for(;n>=0&&e[n].at>o;)e[n+1]=e[n],n--;e[n+1]=s}}function Io(e){for(let a=1;a<e.length;a++){const s=e[a],o=s[0];if(e[a-1][0]<=o)continue;let n=a-1;for(;n>=0&&e[n][0]>o;)e[n+1]=e[n],n--;e[n+1]=s}}function We(e,a,s,o,{paint:n=!0,castShadow:l=!1,receiveShadow:d=!0,persist:i=!1,inMap:r=null}={}){let c=null,v=0,m=0,A=null,u=null,g=null,M=null;const w=[],z=new Map;let k=0,R=0,S=0,W=0,P=null,b=null,y=null,I=null;const x=[],B=q=>{if(q<=W)return;const oe=Math.max(64,q*2),te=(fe,Y)=>{const ve=new Float32Array(oe*Y);return fe&&ve.set(fe),ve};P=te(P,16),n&&(b=te(b,4),y=te(y,4),I=te(I,4)),W=oe},ae={counts:[0,0,0],at:[],room:_t-6},H=q=>{const oe=c,te=a.clone();if(n&&(te.setAttribute("aPaint",new ua(new Float32Array(q*4),4)),te.setAttribute("aLights",new ua(new Float32Array(q*4),4)),te.setAttribute("aWear",new ua(new Float32Array(q*4),4))),c=new Ka(te,s,q),c.instanceMatrix.setUsage(Hn),c.frustumCulled=!1,c.castShadow=l,c.receiveShadow=d,c.count=0,c.visible=!1,c.name="fleet",l&&(c.customDepthMaterial=Qo(),ti(c,()=>ae,r),ai(c)),l&&!n){let fe=0;c.onBeforeRender=()=>{fe=c.count,c.count=0},c.onAfterRender=()=>{c.count=fe},c.blank=()=>!0}if(v=q,oe){if(c.instanceMatrix.array.set(oe.instanceMatrix.array),n)for(const fe of["aPaint","aLights","aWear"])te.attributes[fe].array.set(oe.geometry.attributes[fe].array);c.count=oe.count,e.remove(oe),oe.dispose(),oe.geometry.dispose()}e.add(c),A=c.instanceMatrix.array,n&&(u=te.attributes.aPaint.array,g=te.attributes.aLights.array,M=te.attributes.aWear.array)};H(o);const ie=q=>{if(i)B(q);else for(;q>v;)c.count=m,H(v*2)},U=[],ee=[],T=[],Q=[];let G=0,de=0;const ne=(q,oe)=>{oe<=0||(G&&q<=U[G-1]&&q+oe>=U[G-2]?(U[G-2]=Math.min(U[G-2],q),U[G-1]=Math.max(U[G-1],q+oe)):(U[G++]=q,U[G++]=q+oe))},ce=(q,oe)=>{for(let te=q;te<q+oe;te++)A.fill(0,te*16,te*16+16),A[te*16+13]=-1e5,A[te*16+15]=1;ne(q,oe)},X=(q,oe)=>{const te=q.b.n;A.copyWithin(oe*16,q.at*16,(q.at+te)*16),n&&(u.copyWithin(oe*4,q.at*4,(q.at+te)*4),g.copyWithin(oe*4,q.at*4,(q.at+te)*4),M.copyWithin(oe*4,q.at*4,(q.at+te)*4)),ne(oe,te),q.at=oe},E=(q,oe)=>{const te=T.pop()??[0,0];te[0]=q,te[1]=oe,x.push(te)},F=q=>{const oe=x[q];for(let te=q;te<x.length-1;te++)x[te]=x[te+1];x.pop(),T.push(oe)},K=()=>{for(let q=0;q<x.length-1;)x[q][0]+x[q][1]===x[q+1][0]?(x[q][1]+=x[q+1][1],F(q+1)):q++},me=()=>{for(;x.length&&x[x.length-1][0]+x[x.length-1][1]===S;){const q=x.pop();S=q[0],T.push(q)}},re=(q,oe,te)=>{for(let fe=0,Y=S*te,ve=m*te;fe<ve;fe++)if(q[Y+fe]!==oe[fe])return!1;return!0},ue=(q,oe,te)=>{for(let fe=0,Y=S*te,ve=m*te;fe<ve;fe++)q[Y+fe]=oe[fe]},pe=(q,oe)=>{q.clearUpdateRanges(),q.addUpdateRange(0,m*oe),q.needsUpdate=!0},ge=(q,oe)=>{q.clearUpdateRanges();for(let te=0;te<G;te+=2)U[te]<R&&q.addUpdateRange(U[te]*oe,(Math.min(U[te+1],R)-U[te])*oe);q.needsUpdate=!0};return{sorting:ae,begin(){m=0,k++},push(q,oe,te=oe.wear){ie(m+1);const fe=i?P:A,Y=i?b:u,ve=i?y:g,Ie=i?I:M,Oe=m*16;for(let Re=0;Re<16;Re++)fe[Oe+Re]=q[Re];if(n){const Re=m*4,ht=oe.paint,Xe=oe.lamps;Y[Re]=ht[0],Y[Re+1]=ht[1],Y[Re+2]=ht[2],Y[Re+3]=ba(oe),ve[Re]=Xe[0],ve[Re+1]=Xe[1],ve[Re+2]=Xe[2],ve[Re+3]=Xe[3],Ie[Re]=te[0],Ie[Re+1]=te[1],Ie[Re+2]=te[2],Ie[Re+3]=te[3]}m++},keep(q){let oe=z.get(q);oe||(oe=Q.pop()??{b:null,at:-1,f:0},oe.b=q,oe.at=-1,z.set(q,oe),w.push(oe)),oe.f=k},end(){if(!i){if(c.count=m,c.visible=m>0,!m)return;pe(c.instanceMatrix,16),n&&(pe(c.geometry.attributes.aPaint,4),pe(c.geometry.attributes.aLights,4),pe(c.geometry.attributes.aWear,4));return}G=0,de=0;let q=0;for(let fe=0;fe<w.length;fe++){const Y=w[fe];if(Y.f===k){Y.at<0?ee[de++]=Y:w[q++]=Y;continue}z.delete(Y.b),Y.at>=0&&(ce(Y.at,Y.b.n),E(Y.at,Y.b.n)),Y.b=null,Q.push(Y)}w.length=q;let oe=0;for(let fe=0;fe<x.length;fe++)oe+=x[fe][1];if(oe>Math.max(16,S/8)){Ta(w);let fe=0;for(let Y=0;Y<w.length;Y++){const ve=w[Y];ve.at!==fe&&X(ve,fe),fe+=ve.b.n}for(;x.length;)T.push(x.pop());S=fe}for(let fe=0;fe<de;fe++){const Y=ee[fe],ve=Y.b.n;let Ie=0;for(;Ie<x.length&&x[Ie][1]<ve;)Ie++;if(Ie<x.length){const Oe=x[Ie];Y.at=Oe[0],Oe[1]===ve?F(Ie):(Oe[0]+=ve,Oe[1]-=ve)}else Y.at=S,S+=ve;for(;S+m>v;)c.count=Math.min(R,v),H(v*2);A.set(Y.b.m,Y.at*16),n&&(u.set(Y.b.paint,Y.at*4),g.set(Y.b.lights,Y.at*4),M.set(Y.b.wear,Y.at*4)),ne(Y.at,ve),w.push(Y),ee[fe]=null}Io(x),K(),Ta(w),me();for(let fe=0;fe<12&&x.length&&w.length;fe++){const Y=x[0];let ve=null;for(let Re=w.length-1;Re>=0&&w[Re].at>Y[0];Re--)if(w[Re].b.n<=Y[1]){ve=w[Re];break}if(!ve)break;const Ie=ve.at,Oe=ve.b.n;X(ve,Y[0]),Y[1]===Oe?F(0):(Y[0]+=Oe,Y[1]-=Oe),ce(Ie,Oe),E(Ie,Oe),Io(x),K(),Ta(w),me()}for(;S+m>v;)c.count=Math.min(R,v),H(v*2);m&&!(re(A,P,16)&&(!n||re(u,b,4)&&re(g,y,4)&&re(M,I,4)))&&(ue(A,P,16),n&&(ue(u,b,4),ue(g,y,4),ue(M,I,4)),ne(S,m)),R=S+m,c.count=R,c.visible=R>0;let te=!1;for(let fe=0;fe<G;fe+=2)U[fe]<R&&(te=!0,$o+=Math.min(U[fe+1],R)-U[fe]);te&&(ge(c.instanceMatrix,16),n&&(ge(c.geometry.attributes.aPaint,4),ge(c.geometry.attributes.aLights,4),ge(c.geometry.attributes.aWear,4)))},get count(){return i?R:m},get mesh(){return c},fillAll(q){ie(m+q.n);const oe=i?P:A,te=i?b:u,fe=i?y:g,Y=i?I:M;oe.set(q.m,m*16),n&&(te.set(q.paint,m*4),fe.set(q.lights,m*4),Y.set(q.wear,m*4)),m+=q.n},fill(q){ie(m+q.length/16),(i?P:A).set(q,m*16),m+=q.length/16},dispose(){e.remove(c),c.dispose(),c.geometry.dispose(),a.dispose()}}}function zs(e,a){const s={},o=[],n=[],l=new Set;let d=1/0;for(const i of e)if(!i.hidden){if(!i.under){(s[i.type]??=[]).push(i);continue}l.add(i.garage),i.y-(a.get(i.garage)?.y0??i.y)>1?(n.push(i),d=Math.min(d,i.y)):o.push(i)}for(const i in s){const r=s[i],c=r.length,v={n:c,m:new Float32Array(c*16),paint:new Float32Array(c*4),lights:new Float32Array(c*4),wear:new Float32Array(c*4)};r.forEach((m,A)=>{v.m.set(m.matrix,A*16);const u=m.paint;v.paint.set([u[0],u[1],u[2],ba(m)],A*4),v.lights.set(m.lamps,A*4),v.wear.set(m.wear,A*4)}),s[i]=v}return{by:s,covered:o,up:n,low:d,ids:l}}const pt=3,_t=26,_a={cuvs:"cuvm",cuvl:"cuvm",boxy:"suv",sedann:"sedan",coupe:"sedan",pickupn:"pickup"},Oo={cuvm:"cuvs",cuvl:"cuvs",boxy:"suv",sedann:"sedan",coupe:"sedan",pickupn:"pickup"};function Rs(e,a=null){const s={};for(const o of e)!o.hidden&&!a?.(o)&&(s[o.type]??=[]).push(o);for(const o in s){const n=s[o],l=new Float32Array(n.length*16);n.forEach((d,i)=>l.set(d.matrix,i*16)),s[o]=l}return s}const nt=new xa,It=new jn,Sa=new Vn(0,0,0,"YXZ"),Ua=new ct,Eo=new ct(1,1,1),xt=new xa,Cs=new ct,Ls=new Map(ea.map((e,a)=>[Se[e],a+1]));function Fa(e){const a=e.spec;return nt.fromArray(e.contactMatrix??e.matrix),xt.makeScale(a.width*1.5,Ls.get(a),(a.front-a.end)*1.16),xt.setPosition(0,.015,(a.front+a.end)/2),nt.multiply(xt).elements}const Ps={2:[.95,.95,.95,.95,.95,.92,.85,.7,.58,.55,.55,.55,.55,.55,.55,.58,.65,.75,.85,.9,.92,.94,.95,.95],3:[.92,.92,.92,.92,.92,.9,.85,.75,.65,.62,.62,.62,.62,.62,.62,.65,.7,.78,.85,.88,.9,.91,.92,.92],4:[.05,.05,.05,.05,.05,.08,.25,.6,.88,.92,.92,.9,.85,.88,.9,.88,.75,.45,.22,.14,.1,.08,.06,.05],5:[.05,.04,.04,.04,.04,.05,.1,.2,.35,.5,.65,.75,.82,.8,.75,.75,.78,.82,.78,.65,.48,.3,.15,.08],6:[.3,.28,.26,.25,.25,.27,.35,.55,.78,.9,.94,.96,.97,.96,.95,.93,.9,.86,.84,.8,.72,.6,.46,.36],7:[.98,.98,.98,.98,.98,.97,.95,.92,.89,.87,.86,.86,.86,.86,.86,.87,.89,.92,.94,.96,.97,.98,.98,.98]},No=(e,a)=>{const s=Ps[e.park];if(!s)return!0;const o=(Math.floor(a)%24+24)%24,n=a-Math.floor(a);return e.chance<s[o]*(1-n)+s[(o+1)%24]*n};let Do=12;function Wa(e,a,s,o=2.2,n=0,l=.07*e){return e<=0||s<1?!1:a>0?.15+(a-.15)*e/s>3.2+1.75+.07*e:o+(a-o)*e/s<n-l}function Qs(e,{scale:a=1,cull:s=()=>!1}={}){const o=li(new va);o.name="Vehicles",o.matrixAutoUpdate=!1,e.add(o);const n=new va;n.matrixAutoUpdate=!1,o.add(n);const l={uViewer:{value:new ct},uTime:{value:0}},d=(t,f)=>Object.fromEntries(Object.entries(t).map(([h,L])=>[h,L.map((p,C)=>h==="far"&&C>1||p<0?p:p*f)])),i=d(xs,Math.min(1,a)),r=d(Qa,a),c=[i.near[3],i.mid[0],i.mid[3],i.low[0],i.low[3],i.far[0],i.far[3],Bt],v=Object.fromEntries(ha.filter(t=>!Se[t].trailer).map(t=>[t,ss(t)])),m=Object.fromEntries(Object.entries(r).map(([t,f])=>[t,$t(l,f,{parked:i[t]})])),A={},u={},g=(t,f)=>v[t]||t==="motorcycle"?A[t+f]??=$t(l,r[f],{parked:i[f],skin:v[t],inside:f==="near",motorcycle:t==="motorcycle",family:t==="motorcycle"?null:u[f]??={}}):m[f];for(const t in i)for(const f of ea)f!=="motorcycle"&&!(t==="far"&&_a[f])&&g(f,t);for(const t in i)g("motorcycle",t);const M=$t(l,r.near,{wheel:!0,parked:i.near}),w=new Ga({colorWrite:!1,depthWrite:!1}),z={},k={},R=[],S=[],W=[],P=[];let b=!1,y=typeof document>"u";const I=Ko().then(()=>{y=!0}),x=typeof location>"u"||new URLSearchParams(location.search).get("prime")!=="0",B={},ae=Xi(),H={low:$t(l,i.low,{atlas:ae}),far:$t(l,i.far,{atlas:ae})};function ie(){b=!0;const t={paint:!1,castShadow:!0,receiveShadow:!1,persist:!0},f={persist:!0},h=(O,j)=>{const N=Se[j];return Yi(O,N,N.panes?.length?ya(N).z-.19:-99).scale(.95,.965,.975).translate(0,.02,0)};function L(O,j,N,D){const _=h(j,O),J=h(N,O),V={low:We(o,j,D?H.low:g(O,"low"),64,f),far:!D&&_a[O]?null:We(o,N,D?H.far:g(O,"far"),128,f),shadow:We(o,_,w,32,{...t,inMap:Z=>Z===0}),shades:[0,1,2,pt].map(Z=>We(o,J,w,64,{...t,inMap:be=>Z===pt||be>=1&&be>=Z})),shadowOld:We(o,_,w,8,{...t,persist:!1}),shadeOld:We(o,J,w,8,{...t,persist:!1}),run:D?null:We(n,_,w,16,{...t,persist:!1,inMap:Z=>Z<2}),runs:D||Oo[O]?null:We(n,J,w,32,{...t,persist:!1,inMap:Z=>Z>0}),cast:[[],[],[],[]],blocks:[[],[],[],[]],castN:[0,0,0,0],blockN:[0,0,0,0]};return R.push(V),S.push([V.low,V.far,V.shadow,...V.shades,V.run,V.runs,V.shadowOld,V.shadeOld].filter(Boolean)),V}const p={};for(const O of ea){const j=_=>ca(O==="motorcycle"?Dn(_):qo(O,_),Se[O]),N=B[O]=L(O,j("low"),j("far"),!1);N.near=We(o,j("near"),g(O,"near"),24,f),N.mid=We(o,j("mid"),g(O,"mid"),48,f),S.at(-1).push(N.near,N.mid);const D=ws[O];if(D){if(!p[D]){const _=Zi(D,Se[D]);p[D]=L(D,_,_.clone(),!0)}z[O]={...p[D],near:N.near,mid:N.mid}}else z[O]=N}for(const O in B){const j=B[O];j.far??=B[_a[O]].far,j.runs??=B[Oo[O]].runs}const C={};Vi();for(const O of ha)for(const j of Se[O].wheels??[Se[O].wheel])C[j]??=O;for(const O of Object.keys(C)){const j=Uo({...Se[C[O]],wheel:O,radius:1});k[O]=We(o,ca(j),M,96,{persist:!0})}W.push(...Object.values(k))}const U=new Ga({map:Li(ea.map(t=>Se[t])),transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-2});U.onBeforeCompile=t=>{t.uniforms.uViewer=l.uViewer,t.vertexShader=t.vertexShader.replace("#include <uv_vertex>",`#include <uv_vertex>
      vMapUv.y=(vMapUv.y+floor(length(instanceMatrix[1].xyz)+.5)-1.)/${ea.length}.;`),t.vertexShader=t.vertexShader.replace("#include <common>",`#include <common>
uniform vec3 uViewer;varying float vDist;`).replace("#include <begin_vertex>",`#include <begin_vertex>
vDist=distance((modelMatrix*instanceMatrix)[3].xyz,uViewer);`),t.fragmentShader=t.fragmentShader.replace("#include <common>",`#include <common>
varying float vDist;`).replace("#include <alphamap_fragment>",`diffuseColor.a*=1.-smoothstep(${Bt*.55},${Bt-4}.,vDist);`)},U.customProgramCacheKey=()=>"game-contact";const ee=Qi(o),T=We(o,new _o(1,1).rotateX(-Math.PI/2),U,96,{paint:!1,receiveShadow:!1,persist:!0}),Q=new Set,G=new Set,de=new Map,ne=new Map,ce=new Set,X={covered:1,shade:1,keep:!0,shutKept:!0,shadeKept:!0,liveKept:!0,sight:!1,cellCasts:!0},E={liveMade:0,shutKept:0,coveredKept:0,coveredLive:0,loose:0,picMade:0,deepMade:0,deepKept:0,live:0,written:0,why:{}},F=.5,K=32;function me(t,f=!1){const h=f?"deck":"grid";if(t[h]?.v===t.v)return t[h];const L=t.x0-4,p=t.z0-4,C=Math.ceil((t.x1-t.x0+8)/F)+1,O=Math.ceil((t.z1-t.z0+8)/F)+1,j=new Uint8Array(C*O),N=new Map;for(const J of t.cars){const V=Math.round((J.yaw%Math.PI+Math.PI)%Math.PI/(Math.PI/90))%90;N.has(V)||N.set(V,[]),N.get(V).push(J)}const D=new Set,_=[];for(const J of[...N.keys()].sort((V,Z)=>N.get(Z).length-N.get(V).length||V-Z)){if(D.has(J))continue;const V=[J,(J+1)%90,(J+89)%90].filter(Z=>N.has(Z)&&!D.has(Z));for(const Z of V)D.add(Z);_.push(V)}for(const J of _){const V=J.reduce(($,Ce)=>N.get(Ce).length>N.get($).length?Ce:$,J[0]),Z=V*Math.PI/90,be=Math.sin(Z),ke=Math.cos(Z),le=ke,Le=-be,ze=J.flatMap($=>N.get($)).map($=>($.along=[le,Le],{u:$.x*le+$.z*Le,v:$.x*be+$.z*ke})).sort(($,Ce)=>$.v-Ce.v),he=[];for(const $ of ze){const Ce=he.at(-1);Ce&&$.v-Ce.first<.8?(Ce.us.push($.u),Ce.sum+=$.v):he.push({us:[$.u],sum:$.v,first:$.v})}const se=he.map($=>{$.v=$.sum/$.us.length,$.us.sort((Ee,De)=>Ee-De);const Ce=[[$.us[0],$.us[0]]];for(const Ee of $.us){const De=Ce.at(-1);Ee-De[1]<=20?De[1]=Ee:Ce.push([Ee,Ee])}return Ce}),Ae=[];he.forEach(($,Ce)=>{for(const[Ee,De]of se[Ce])Ae.push([Ee-1.2,De+1.2,$.v-2.4,$.v+2.4]);for(let Ee=Ce+1;Ee<Math.min(he.length,f?1/0:Ce+2);Ee++){const De=he[Ee];if(De.v-$.v>14)break;if(De.v-$.v>(f?0:8))for(const[Ye,Fe]of se[Ce])for(const[je,ft]of se[Ee]){const tt=Math.max(Ye,je)-1.2,xo=Math.min(Fe,ft)+1.2;xo>tt&&Ae.push([tt,xo,$.v,De.v])}}});const xe=($,Ce,Ee)=>{const De=Ce*le+Ee*Le,Ye=Ce*be+Ee*ke;return De>=$[0]&&De<=$[1]&&Ye>=$[2]&&Ye<=$[3]};for(const $ of Ae){let Ce=1/0,Ee=-1/0,De=1/0,Ye=-1/0;for(const[Fe,je]of[[$[0],$[2]],[$[1],$[2]],[$[0],$[3]],[$[1],$[3]]]){const ft=Fe*le+je*be,tt=Fe*Le+je*ke;Ce=Math.min(Ce,ft),Ee=Math.max(Ee,ft),De=Math.min(De,tt),Ye=Math.max(Ye,tt)}for(let Fe=Math.max(0,Math.floor((De-p)/F));Fe<=Math.min(O-1,Math.floor((Ye-p)/F));Fe++)for(let je=Math.max(0,Math.floor((Ce-L)/F));je<=Math.min(C-1,Math.floor((Ee-L)/F));je++){const ft=L+je*F,tt=p+Fe*F;xe($,ft,tt)&&xe($,ft+F,tt)&&xe($,ft,tt+F)&&xe($,ft+F,tt+F)&&(j[Fe*C+je]=1)}}}t[h]={v:t.v,x0:L,z0:p,nx:C,nz:O,cells:j};for(const J of t.cars)J[f?"deckInset":"inset"]=null;return t[h]}const re=[0,0];function ue(t,f,h,L=!1){const p=L?"deckInset":"inset";if(t[p]?.[h]>=0)return t[p][h];if(re[+L]<=0)return null;const C=me(f,L),O=h*2*Math.PI/K,j=Math.cos(O),N=Math.sin(O);t[p]??=new Float32Array(K).fill(-1);let D=0;for(;D<200;D+=F){const _=Math.floor((t.x+j*D-C.x0)/F),J=Math.floor((t.z+N*D-C.z0)/F);if(_<0||J<0||_>=C.nx||J>=C.nz||!C.cells[J*C.nx+_])break}return re[+L]-=D/F+1,t[p][h]=D}function pe(t,f,h,L){const p=ne.get(t.garage);if(!p)return!1;const C=f-t.x,O=L-t.z,j=at(C,O);if(j<1)return!1;const N=(Math.atan2(O,C)/(2*Math.PI/K)+K)%K,D=Math.floor(N)%K,_=ue(t,p,D),J=_===null?null:ue(t,p,(D+1)%K);if(J===null)return!1;const V=Math.min(_,J)*.98,Z=t.along?Math.abs(C*t.along[0]+O*t.along[1])/j:1;return Wa(V,h-t.y,j,t.spec.tall??t.spec.height,t.y-p.y0>1?1:0,.07*Z*V)}function ge(t,f,h,L,p,C=p){const O=ne.get(t.garage);if(!O)return 2;const j=f-t.x,N=L-t.z,D=at(j,N);if(D<1)return 0;const _=(Math.atan2(N,j)/(2*Math.PI/K)+K)%K,J=Math.floor(_)%K,V=ue(t,O,J),Z=V===null?null:ue(t,O,(J+1)%K);if(Z===null)return-1;const be=Math.min(V,Z)*.98,ke=t.along?Math.abs(j*t.along[0]+N*t.along[1])/D:1,le=h-t.y,Le=t.spec.tall??t.spec.height,ze=t.y-O.y0>1?1:0,he=Wa(be,le,D,Le,ze,.07*ke*be)?1:0;if(be<=0||Math.abs(le)<=C||D<=2*p)return he;const se=p/(D-p)/(2*Math.PI/K),Ae=_-Math.floor(_);if(Math.min(Ae,1-Ae)<=se)return he;const xe=le>0?.15+(le-.15)*be/D-(4.95+.07*be):Le+(le-Le)*be/D-(ze-.07*ke*be),$=be/(D-p)*C+(Math.abs(le>0?le-.15:le-Le)+C)*be/(D*(D-p))*p+(le>0?0:.07*be/(D-p)*p);return he+(Math.abs(xe)>$*1.05?2:0)}const q=[8,4,2,1];function oe(t,f,h,L){if(!X.shutKept)return pe(t,f,h,L);const p=t.kept,C=ne.get(t.garage);if(p&&p.b===C&&p.v===C?.v&&(p.x-f)**2+(p.z-L)**2<p.m*p.m&&Math.abs(p.y-h)<p.ym)return E.shutKept++,p.a;if(t.kept=null,!C)return!1;const O=f-t.x,j=L-t.z,N=at(O,j);if(N<1)return!1;const D=(Math.atan2(j,O)/(2*Math.PI/K)+K)%K,_=Math.floor(D)%K,J=ue(t,C,_),V=J===null?null:ue(t,C,(_+1)%K);if(V===null)return!1;const Z=Math.min(J,V)*.98,be=t.along?Math.abs(O*t.along[0]+j*t.along[1])/N:1,ke=h-t.y,le=t.spec.tall??t.spec.height,Le=t.y-C.y0>1?1:0,ze=Wa(Z,ke,N,le,Le,.07*be*Z);if(Z<=0)return ze;const he=D-Math.floor(D),se=Math.min(he,1-he),Ae=ke>0?.15+(ke-.15)*Z/N-(4.95+.07*Z):le+(ke-le)*Z/N-(Le-.07*be*Z);for(const xe of q){const $=Math.min(xe,gt);if(Math.abs(ke)<=$||N<=2*xe||se<=xe/(N-xe)/(2*Math.PI/K))continue;const Ce=Z/(N-xe)*$+(Math.abs(ke>0?ke-.15:ke-le)+$)*Z/(N*(N-xe))*xe+(ke>0?0:.07*Z/(N-xe)*xe);if(Math.abs(Ae)>Ce*1.05)return t.kept={x:f,y:h,z:L,m:xe,ym:$,a:ze,b:C,v:C.v},ze}return ze}function te(t){if(!t.under)return!1;const f=ne.get(t.garage),h=yo(),L=oi();if(!f||!L)return!1;if(t.darkAt===h&&t.darkOf===f.v)return t.dark;const p=at(L.x,L.z),C=(Math.atan2(L.z,L.x)/(2*Math.PI/K)+K)%K,O=Math.floor(C)%K,j=ue(t,f,O,!0),N=j===null?null:ue(t,f,(O+1)%K,!0);if(N===null)return null;const D=t.spec,_=Math.min(j,N)*.98,J=at(Math.max(D.front,-D.end),D.width/2);if(f.rampOf!==f.v){const V=new Set;for(const Z of f.cars)V.add(Math.round((Z.y-f.y0)*10));f.ramp=V.size>12,f.rampOf=f.v}return t.darkAt=h,t.darkOf=f.v,t.dark=L.y>.02&&.15+(_-J)*L.y/Math.max(p,.001)>3.2+(f.ramp?3.5:0)+.07*_}function fe(t){for(let f=0;f<t.length;f++){const h=t[f];if(ne.get(h[0])!==h[1]||h[1].v!==h[2])return!1}return!0}function Y(t){for(let f=0;f<t.length;f++){const h=t[f],L=h[0];if(ne.get(L.id)!==L||L.v!==h[1])return!1}return!0}const ve=t=>X.shade===2?t.under:X.shade===1&&te(t)===!0;function Ie(t){const f=X.shade,h=(t.blocks??={})[f],L=yo();if(h&&(f!==1||h.v===L&&!h.pending&&fe(h.gs)))return h.by;let p=0;const C=new Map,O=Rs(t.list,f===1?j=>{if(!j.under)return!1;const N=ne.get(j.garage);N&&C.set(j.garage,[j.garage,N,N.v]);const D=te(j);return D===null&&p++,D===!0}:f===2?j=>j.under:null);for(const j in O)O[j]={n:O[j].length/16,m:O[j]};return t.blocks[f]={by:O,v:L,pending:p,gs:[...C.values()]},O}const Oe=new Map,Re=new Float32Array(4);function ht(t){if(!Oe.has(t)){const{body:f,door:h,hinge:L}=cs(t);Oe.set(t,{body:We(o,ca(f,Se[t]),g(t,"near"),2),door:We(o,ca(h),g(t,"near"),2),hinge:L}),P.push(Oe.get(t))}return Oe.get(t)}function Xe(t){if(t.q?It.set(t.q[0],t.q[1],t.q[2],t.q[3]):It.setFromEuler(Sa.set(t.pitch||0,t.yaw||0,t.roll||0)),nt.compose(Ua.set(t.x,t.y,t.z),It,Eo),nt.toArray(t.matrix),t.spec.motorcycle){It.setFromEuler(Sa.set(t.pitch,t.yaw,0)),nt.compose(Ua.set(t.x,t.y,t.z),It,Eo).toArray(t.contactMatrix??=new Float32Array(16));const f=t.riderPose??=new Float32Array(4);f[0]=t.wheelAngle,f[1]=t.steer,f[2]=t.vacant||t.wrecked?-1:1-St(.25,2.1,Math.abs(t.spin)*t.spec.radius),f[3]=t.wear[3]}}const Wt={};function Gt({type:t="sedan",x:f=0,y:h=0,z:L=0,yaw:p=0,pitch:C=0,roll:O=0,paint:j=[.5,.5,.5],fixed:N=!1,cabs:D=0,basePaint:_=null,finish:J=0,rim:V=null}){if(Se[t]||(t="sedan"),!_){const be=N?Math.abs(Math.sin(f*43.71+L*17.83)*8191)%1:(Wt[t]=(Wt[t]??0)+1)*.61803398875%1;j=ks(t,j,D,be),J=As(t,be);const{wheels:ke,wheel:le}=Se[t];V=ke?ke[Math.floor(be*7919)%ke.length]:le}const Z={type:t,rim:V??Se[t].wheel,spec:Se[t],x:f,y:h,z:L,yaw:p,pitch:C,roll:O,paint:j,fixed:N,finish:J,matrix:new Float32Array(16),lamps:[0,0,0,0],lights:{head:0,brake:0,turn:0,reverse:0},wear:new Float32Array(4),spin:0,lost:0,door:0,hubs:null,q:null,wheelAngle:0,steer:0,hidden:!1,who:N?-1-J/256:0,char:0,basePaint:j,cell:null,parked:!1,park:0,chance:0,garage:0,under:!1,home:null,owner:null,airborne:!1,contactMatrix:null,riderPose:null,wheelPoses:null,lit:0};return Xe(Z),Q.add(Z),G.add(Z),Z}function jt(t){if(t.garage){const h=ne.get(t.garage);h&&(h.cars.delete(t),h.v++,--h.n||ne.delete(t.garage)),t.garage=0}const f=t.cell;if(f){const h=f.list.indexOf(t);h>=0&&(f.list.splice(h,1),f.blocks=f.draw=f.pic=null,Ve++),f.list.length||de.delete(f.key),t.cell=null}return G.delete(t),Q.delete(t)}const Ne=48;let Ve=0;function Vt(t){const f=Math.floor(t.x/Ne),h=Math.floor(t.z/Ne),L=`${f},${h}`;let p=de.get(L);p||de.set(L,p={key:L,x:(f+.5)*Ne,y:t.y,z:(h+.5)*Ne,y0:t.y,y1:t.y,r:0,list:[]}),p.y0=Math.min(p.y0,t.y),p.y1=Math.max(p.y1,t.y),p.y=(p.y0+p.y1)/2,p.r=at(Ne*.7072+4,(p.y1-p.y0)/2+2),p.list.push(t),p.blocks=p.draw=p.pic=null,t.cell=p,G.delete(t),Ve++}function ut(t,f,h,L,p=!1){for(let C=Math.floor((f-h)/Ne);C<=Math.floor((f+h)/Ne);C++)for(let O=Math.floor((t-h)/Ne);O<=Math.floor((t+h)/Ne);O++){const j=de.get(`${O},${C}`);if(j)for(const N of j.list)N.fixed&&N.hidden===p&&(N.x-t)**2+(N.z-f)**2<h*h&&L(N)}}const Ht=t=>{const f=t.spec;bo.stood?.(t.x,t.y+(f.tall??f.height)/2,t.z,Math.hypot(f.front-f.end,f.width)/2+1)},mt=new Set,yt=(t,f)=>`${Math.round(t*4)},${Math.round(f*4)}`;function en(t){if(!t.parked)return t;mt.add(yt(t.x,t.z)),Ht(t);const f=Gt({...t,fixed:!1});return f.wear.set(t.wear),f.home=[t.x,t.z],f.steer=t.steer,jt(t),f}function tn(t){Ht(t),mt.delete(yt(t.x,t.z)),Q.add(t),Vt(t)}const Ja=new Map;function $a(t,f=null){const{spec:h}=t,L=k[t.rim],p=t.matrix;t.fixed?(Re[0]=p[12],Re[1]=p[13],Re[2]=p[14]):Re[1]=Re[2]=0,Re[3]=t.wear[3];let C=Ja.get(h);C||Ja.set(h,C=Za(h));for(let O=0;O<C.length*2;O++){const j=O<4?O:O-2,N=t.wheelPoses?.[j];if(t.lost>>j&1)continue;const D=C[O>>1],_=D[0],J=D[1],V=D[2],Z=D[3],be=O%2?-1:1,ke=N?.angle??t.wheelAngle,le=N?.steer??(O<2&&!h.trailer?t.steer:0);t.fixed||(Re[0]=St(16,42,Math.abs(N?.spin??t.spin))),It.setFromEuler(Sa.set(be>0?ke:-ke,le+(be>0?0:Math.PI),0,"YXZ"));for(let Le=0;Le<(Z?2:1);Le++)xt.compose(Ua.set(be*(_-Le*J*.64),t.hubs?.[j]??J,V),It,Cs.setScalar(J)),nt.fromArray(p).multiply(xt),f?f(L,nt.elements,t,Re):L.push(nt.elements,t,Re)}}const Te=8,gt=1,Ma=.1,an=Math.cos(Ma),eo=2;let Kt=0;const on=(t,f)=>t===f||!!t&&!!f&&t[3]===f[3]&&t[4]===f[4]&&t[0]*f[0]+t[1]*f[1]+t[2]*f[2]>=an;let ka=0,vt=0,$e=0,He=0,et=0,to=0,na=null,Mt=null,ia=null,sa=null;const ao=new Map,kt=[],qt=[],Aa=[],Ze=[],Et=[0,0,0,0],nn=new Uint8Array(0),sn=[],za=()=>{ka++,vt=0,$e=0,He=0},Ke=(t,f)=>{let h=ao.get(t);h||ao.set(t,h={list:t,a:[],n:0,stamp:0}),h.stamp!==ka&&(h.stamp=ka,h.n=0,kt[vt++]=h),h.a[h.n++]=f},oo=(t,f)=>{if(!f||t.n!==f.length)return!1;for(let h=0;h<t.n;h++)if(t.a[h]!==f[h])return!1;return!0},Ra=()=>{for(let t=0;t<vt;t++){const f=kt[t];for(let h=0;h<f.n;h++)f.a[h]=null;f.n=0,kt[t]=null}for(let t=0;t<$e;t++)qt[t]=null;for(let t=0;t<He;t++)Ze[t]=null;vt=$e=He=0},no=t=>{for(let f=0;f<$e;f++)if(qt[f]===t)return;qt[$e]=t,Aa[$e++]=t.v},io=t=>{if(t&&t.length===$e){let h=0;for(;h<$e&&t[h][0]===qt[h]&&t[h][1]===Aa[h];)h++;if(h===$e)return t}const f=[];for(let h=0;h<$e;h++)f.push([qt[h],Aa[h]]);return f},so=t=>{const f=t??new Map;f.clear();for(let h=0;h<He;h+=2)f.set(Ze[h],Ze[h+1]);return f},rn=t=>{if(t<=to)return;const f=Math.max(64,t*2),h=(L,p)=>{const C=new Float32Array(f*p);return L&&C.set(L),C};na=h(na,16),Mt=h(Mt,4),ia=h(ia,4),sa=h(sa,4),to=f},Ca=(t,f,h)=>{rn(et+1),na.set(t,et*16);const L=f.paint,p=et*4;Mt[p]=L[0],Mt[p+1]=L[1],Mt[p+2]=L[2],Mt[p+3]=ba(f),ia.set(f.lamps,p),sa.set(h,p),et++},ln=(t,f,h,L)=>Ca(f,h,L),fn=()=>({n:et,m:na.slice(0,et*16),paint:Mt.slice(0,et*4),lights:ia.slice(0,et*4),wear:sa.slice(0,et*4)}),ro=t=>{const f=t.n,h={n:f,m:new Float32Array(f*16),paint:new Float32Array(f*4),lights:new Float32Array(f*4),wear:new Float32Array(f*4)};for(let L=0;L<f;L++){const p=t.a[L];h.m.set(p.matrix,L*16);const C=p.paint;h.paint[L*4]=C[0],h.paint[L*4+1]=C[1],h.paint[L*4+2]=C[2],h.paint[L*4+3]=ba(p),h.lights.set(p.lamps,L*4),h.wear.set(p.wear,L*4)}return h},dn=t=>{for(let f=0;f<c.length;f++)if(Math.abs(t-c[f])<Te)return!0;return!1};function cn(t,f,h,L,p){const C=t.pic;if(C&&C.rule===X.covered&&C.sight===X.sight&&(C.x-f)**2+(C.y-h)**2+(C.z-L)**2<Te*Te&&on(C.cone,p)&&(!C.gs.length||Math.abs(C.y-h)<gt&&Y(C.gs)))return C;if(Kt>=eo)return null;const O=performance.now();try{return hn(t,f,h,L,p,C)}finally{Kt+=performance.now()-O}}function hn(t,f,h,L,p,C){E.picMade++,za();const O=[],j=[],N=i.near[3],D=t.list;let _=null;p&&(Et[0]=p[0],Et[1]=p[1],Et[2]=p[2],Et[3]=p[3]+Ma,Et[4]=p[4],_=Et);let J=!1;for(let ke=0;ke<D.length;ke++){const le=D[ke];if(le.hidden)continue;if(!le.fixed||le.door>.005){J=!0;break}const Le=le.x-f,ze=le.y-h,he=le.z-L,se=Rt(Le,ze,he),Ae=z[le.type],xe=le.under&&X.covered<3;if(!(se>i.far[3]+Te)){if(_){if(!Nt(_,Le,ze,he,se,6+Te))continue;const $=p[4]?at(Le,he):se;if(!($>Te*1.2&&Math.acos(Math.max(-1,Math.min(1,(Le*p[0]+ze*p[1]+he*p[2])/$)))+Math.asin(Te/$)<p[3]-Ma)){j.push(le);continue}}if(dn(se)){j.push(le);continue}if(se<N&&(Ke(Ae.near,le),Ke(k[le.rim],le)),se>i.mid[0]&&se<i.mid[3]&&Ke(Ae.mid,le),!xe)se>i.low[0]&&se<i.low[3]&&Ke(Ae.low,le),se>i.far[0]&&Ke(Ae.far,le);else if(se>i.low[0]){const $=ne.get(le.garage),Ce=se<i.low[3],Ee=se>i.far[0];if($&&f>$.x0-12-Te&&f<$.x1+12+Te&&L>$.z0-12-Te&&L<$.z1+12+Te&&h>$.y0-6-Te&&h<$.y1+14+Te)O.push(le);else{$&&no($);let De=!0,Ye=!1,Fe=!1;if(Ee&&le.y-($?.y0??le.y)>1&&(Ye=h-le.y<3.2,Math.abs(h-le.y-3.2)<=gt&&(De=!1)),Ce||Ee&&!Ye){if(X.covered===2)Fe=!0;else if(X.sight){const je=ge(le,f,h,L,Te,gt);je<0?De=!1:(Fe=(je&1)===1,je<2&&(De=!1))}}De?(E.coveredKept++,Ce&&!Fe&&Ke(Ae.low,le),Ee&&!(Fe||Ye)&&Ke(Ae.far,le)):(O.push(le),E.coveredLive++)}}se<Bt&&!le.airborne&&Ke(T,le)}}const V=[];if(!J)for(let ke=0;ke<vt;ke++){const le=kt[ke],Le=le.list,ze=C?.cars.get(Le);if(oo(le,ze?.cars)){V.push([Le,ze.b]),Ze[He++]=Le,Ze[He++]=ze;continue}if(et=0,Le===T)for(let se=0;se<le.n;se++){const Ae=le.a[se];Ca(Fa(Ae),Ae,Ae.wear)}else if(W.includes(Le))for(let se=0;se<le.n;se++)$a(le.a[se],ln);else for(let se=0;se<le.n;se++){const Ae=le.a[se];Ca(Ae.matrix,Ae,Ae.wear)}const he=fn();V.push([Le,he]),Ze[He++]=Le,Ze[He++]={b:he,cars:le.a.slice(0,le.n)}}E.loose+=j.length;let Z=null;p&&(Z=C?.cone??[0,0,0,0],Z[0]=p[0],Z[1]=p[1],Z[2]=p[2],Z[3]=p[3],Z[4]=p[4]);const be={x:f,y:h,z:L,cone:Z,rule:X.covered,sight:X.sight,gs:io(C?.gs),live:J,blocks:V,covered:O,loose:j,cars:so(C?.cars)};return Ra(),t.pic=be}function un(t,f,h,L,p,C){const O=t.deep,j=!f&&h&&X.covered<3&&p-t.low<3.2;if(O){const D=O.low!==f||O.far!==h||O.skipUp!==j||O.rule!==X.covered||O.sight!==X.sight?"flags":O.firm?(O.x-L)**2+(O.z-C)**2>=Te*Te?"move":Math.abs(O.y-p)>=gt?"height":Y(O.gs)?null:"garage":"firm";if(!D)return E.deepKept++,O;E.why[D]=(E.why[D]??0)+1}else E.why.none=(E.why.none??0)+1;if(Kt>=eo)return null;const N=performance.now();try{return mn(t,f,h,L,p,C,O,j)}finally{Kt+=performance.now()-N}}function lo(t,f,h,L,p,C,O){const j=z[t.type],N=t.under&&X.covered<3,D=ne.get(t.garage);D&&no(D);let _=!0,J=!1,V=!1;if(N&&h&&t.y-(D?.y0??t.y)>1&&(J=p-t.y<3.2,Math.abs(p-t.y-3.2)<=gt&&(_=!1)),N&&(f||h&&!J)){if(X.covered===2)V=!0;else if(X.sight){const Z=ge(t,L,p,C,Te,gt);Z<0?_=!1:(V=(Z&1)===1,Z<2&&(_=!1))}}if(!_){O.push(t);return}f&&!V&&Ke(j.low,t),h&&!(V||J)&&Ke(j.far,t)}function mn(t,f,h,L,p,C,O,j){E.deepMade++,za();const N=[];for(let V=0;V<t.covered.length;V++)lo(t.covered[V],f,h,L,p,C,N);if(!j)for(let V=0;V<t.up.length;V++)lo(t.up[V],f,h,L,p,C,N);const D=[];for(let V=0;V<vt;V++){const Z=kt[V],be=Z.list,ke=O?.cars.get(be);if(oo(Z,ke?.cars))D.push([be,ke.b]),Ze[He++]=be,Ze[He++]=ke;else{const le=ro(Z);D.push([be,le]),Ze[He++]=be,Ze[He++]={b:le,cars:Z.a.slice(0,Z.n)}}}const _=!(h&&!f&&X.covered<3&&Math.abs(p-t.low-3.2)<=gt);E.live+=N.length;const J={x:L,y:p,z:C,low:f,far:h,skipUp:j,rule:X.covered,sight:X.sight,firm:_,gs:io(O?.gs),blocks:D,live:N,cars:so(O?.cars)};return Ra(),t.deep=J}let fo=-1e9,rt=0,Qe=0,lt=0,ra=null,la=0;const co=i.far[3],gn=i.mid[3],ho=(t,f,h=!0)=>h&&f===2?z[t]:B[t];function uo(t,f,h){if(!t.fixed&&X.shadeKept&&go){Yt[At++]=t,t.inMap=h,t.away=f;return}h===0&&t.fixed&&f>=i.near[3]&&(h=pt);const L=ho(t.type,h,t.fixed);L.cast[h][L.castN[h]++]=t}function fa(t,f,h,L){h<3&&!ve(t)&&!(t.spec.motorcycle&&t.riderPose[2]<0)&&uo(t,f,h),L&&vo(t,f)}function vn(){At>mo&&(Yt.length=At,Yt.sort((t,f)=>t.away-f.away),At=mo);for(let t=0;t<At;t++){const f=Yt[t],h=B[f.type],L=f.inMap?h.runs:h.run;L.push(f.matrix,f),Xt(L.sorting.at)}}const mo=320,Yt=[];let At=0,go=!1;const pn=ni(n,(t,f)=>{for(let h=0;h<At;h++){const L=Yt[h],p=L.spec;if(f===2&&!L.inMap)continue;const C=(p.tall??p.height)/2,O=(p.front+p.end)/2,j=L.matrix;t(j[12]+j[4]*C+j[8]*O,j[13]+j[5]*C+j[9]*O,j[14]+j[6]*C+j[10]*O,Math.hypot(p.front-p.end,p.width,C*2)/2+.35)}},{wide:!0});function vo(t,f){const h=t.fixed?z[t.type]:B[t.type],L=t.fixed?i:r;if(t.spec.motorcycle){for(const D of ys)f>L[D][0]&&f<L[D][3]&&h[D].push(t.matrix,t,t.riderPose);f<Bt&&!t.airborne&&T.push(Fa(t),t);return}if(f<L.near[3]){if(t.door>.005){const D=ht(t.type),_=D.hinge;D.body.push(t.matrix,t),xt.makeRotationY(-t.door);const J=xt.elements;nt.fromArray(t.matrix).multiply(xt.setPosition(_[0]-J[0]*_[0]-J[8]*_[2],0,_[2]-J[2]*_[0]-J[10]*_[2])),D.door.push(nt.elements,t)}else h.near.push(t.matrix,t);$a(t)}f>L.mid[0]&&f<L.mid[3]&&h.mid.push(t.matrix,t);const p=f>L.low[0]&&f<L.low[3],C=f>L.far[0],O=f>L.low[0]&&t.under&&X.covered<3&&!ce.has(t.garage),j=O&&C&&Qe-t.y<3.2&&t.y-(ne.get(t.garage)?.y0??t.y)>1,N=O&&(p||C&&!j)&&(X.covered===2||X.sight&&oe(t,rt,Qe,lt));p&&!N&&h.low.push(t.matrix,t),C&&!(N||j)&&h.far.push(t.matrix,t),f<Bt&&!t.airborne&&T.push(Fa(t),t)}function bn(t,f){const h=f>i.low[0]&&f<i.low[3],L=f>i.far[0];if(!h&&!L)return 0;const p=t.under&&X.covered<3&&!ce.has(t.garage),C=p&&L&&Qe-t.y<3.2&&t.y-(ne.get(t.garage)?.y0??t.y)>1,O=p&&(h||L&&!C)&&(X.covered===2||X.sight&&oe(t,rt,Qe,lt));return(h&&!O?1:0)|(L&&!(O||C)?2:0)}function xn(t,f){const h=t.live.length;(!t.sig||t.sig.length!==h)&&(t.sig=h?new Uint8Array(h).fill(255):nn,t.liveBlocks=null);let L=!!t.liveBlocks;for(let C=0;C<h;C++){const O=bn(t.live[C],f);O!==t.sig[C]&&(t.sig[C]=O,L=!1)}if(!L){za();for(let O=0;O<h;O++){const j=t.live[O],N=z[j.type];t.sig[O]&1&&Ke(N.low,j),t.sig[O]&2&&Ke(N.far,j)}let C=sn;if(vt){C=[];for(let O=0;O<vt;O++)C.push([kt[O].list,ro(kt[O])])}Ra(),t.liveBlocks=C,E.liveMade++}const p=t.liveBlocks;for(let C=0;C<p.length;C++)p[C][0].keep(p[C][1])}function po(t,f){const h=z[t.type],L=f>i.low[0]&&f<i.low[3],p=f>i.far[0];if(!L&&!p)return;const C=t.under&&X.covered<3&&!ce.has(t.garage),O=C&&p&&Qe-t.y<3.2&&t.y-(ne.get(t.garage)?.y0??t.y)>1,j=C&&(L||p&&!O)&&(X.covered===2||X.sight&&oe(t,rt,Qe,lt));L&&!j&&h.low.push(t.matrix,t),p&&!(j||O)&&h.far.push(t.matrix,t)}const wn=(t,f)=>{rt>t.x0-12&&rt<t.x1+12&&lt>t.z0-12&&lt<t.z1+12&&Qe>t.y0-6&&Qe<t.y1+14&&ce.add(f)};function yn(t){if(t.hidden)return;const f=t.x-rt,h=t.y-Qe,L=t.z-lt,p=Rt(f,h,L);if(p>co)return;const C=!ra||Nt(ra,f,h,L,p,6),O=Zt(t.x,t.y,t.z,_t);if(!t.fixed){(C||O<3)&&Xe(t);const j=t.lights,N=t.lamps;N[0]=Pa(N[0],j.head,6,la),N[1]=Pa(N[1],j.brake,18,la),N[2]=j.turn,N[3]=Pa(N[3],j.reverse,10,la)}fa(t,p,O,C),C&&!t.fixed&&ee.push(t,p,rt,lt)}function Mn(t){const f=rt,h=Qe,L=lt,p=ra,C=co,O=gn,j=t.x-f,N=t.y-h,D=t.z-L,_=Rt(j,N,D);if(_-t.r>C)return;const J=!p||Nt(p,j,N,D,_,t.r),V=Zt(t.x,t.y,t.z,t.r+_t),Z=_+t.r<=C,be=!X.cellCasts&&V===0&&Zt(t.x,t.y,t.z,_t-t.r)!==0,ke=be||V<3&&_-t.r<i.near[3];if(V<3&&Z&&!ke){const ze=Ie(t),he=V||pt;for(const se in ze){const Ae=ho(se,he);Ae.blocks[he][Ae.blockN[he]++]=ze[se]}}if(!J&&(Z&&!ke||V>2))return;const le=_-t.r>O&&_+t.r<C;if(_-t.r>O&&J&&!ke&&(Z||V>2)){const ze=t.draw??=zs(t.list,ne),he=_>i.low[0]&&_<i.low[3],se=_>i.far[0];if(X.keep)for(const xe in ze.by){const $=ze.by[xe];he&&z[xe].low.keep($),se&&z[xe].far.keep($)}else for(const xe in ze.by){const $=ze.by[xe];he&&z[xe].low.fillAll($),se&&z[xe].far.fillAll($)}let Ae=!1;if(ce.size){for(const xe of ze.ids)if(ce.has(xe)){Ae=!0;break}}if(X.keep&&!Ae){const xe=un(ze,he,se,f,h,L);if(xe){const $=xe.blocks;for(let Ce=0;Ce<$.length;Ce++)$[Ce][0].keep($[Ce][1]);if(X.liveKept)xn(xe,_);else for(let Ce=0;Ce<xe.live.length;Ce++)po(xe.live[Ce],_);return}}for(let xe=0;xe<ze.covered.length;xe++)fa(ze.covered[xe],_,3,!0);if(!he&&se&&X.covered<3&&!Ae&&h-ze.low<3.2)return;for(let xe=0;xe<ze.up.length;xe++)fa(ze.up[xe],_,3,!0);return}const Le=!le&&J&&X.keep?cn(t,f,h,L,p):null;if(Le&&!Le.live){const ze=Le.blocks;for(let he=0;he<ze.length;he++)ze[he][0].keep(ze[he][1]);for(let he=0;he<Le.loose.length;he++){const se=Le.loose[he],Ae=Rt(se.x-f,se.y-h,se.z-L);Ae<=C&&(!p||Nt(p,se.x-f,se.y-h,se.z-L,Ae,6))&&vo(se,Ae)}for(let he=0;he<Le.covered.length;he++){const se=Le.covered[he],Ae=Rt(se.x-f,se.y-h,se.z-L);Ae<=C&&(!p||Nt(p,se.x-f,se.y-h,se.z-L,Ae,6))&&po(se,Ae)}if(!(Z&&!ke))for(let he=0;he<t.list.length;he++){const se=t.list[he];if(se.hidden)continue;const Ae=Rt(se.x-f,se.y-h,se.z-L),xe=be?Zt(se.x,se.y,se.z,_t):V;Ae<=C&&xe<3&&!ve(se)&&uo(se,Ae,xe)}return}for(let ze=0;ze<t.list.length;ze++){const he=t.list[ze];if(he.hidden)continue;const se=le?_:Rt(he.x-f,he.y-h,he.z-L);se<=C&&fa(he,se,be?Zt(he.x,he.y,he.z,_t):Z&&!ke?3:V,J&&(le||!p||Nt(p,he.x-f,he.y-h,he.z-L,se,6)))}}function kn(t,f,h=0,L=!1){if(L)fo=performance.now();else if(performance.now()-fo<250)return;if(!Q.size){if(b){for(const N of[...S,W,...P.map(D=>[D.body,D.door]),[T]])for(const D of N)D.begin(),D.end();ee.begin(t,t.view?.fullHeight??t.userData?.height),ee.end()}return}if(!b){if(!y)return;ie()}t.updateMatrixWorld();const p=t.matrixWorld.elements[12],C=t.matrixWorld.elements[13],O=t.matrixWorld.elements[14];l.uViewer.value.set(p,C,O);const j=An(t);l.uTime.value=h%1e3,ji(it.place.lat,it.place.lon),rt=p,Qe=C,lt=O,ra=j,la=f;for(let N=0;N<R.length;N++){const D=R[N],_=S[N];for(let J=0;J<_.length;J++)_[J].begin();D.castN.fill(0),D.blockN.fill(0)}for(let N=0;N<W.length;N++)W[N].begin();for(let N=0;N<P.length;N++)P[N].body.begin(),P[N].door.begin();T.begin(),ee.begin(t,t.view?.fullHeight??t.userData?.height),ce.clear(),re[0]=re[1]=2e4,Kt=0,ne.forEach(wn),At=0,go=ii.on,G.forEach(yn),de.forEach(Mn),vn();for(let N=0;N<R.length;N++){const D=R[N];if(!X.shadeKept){const _=D.shadowOld.sorting,J=D.shadeOld.sorting;for(const V of[0,pt]){for(let Z=0;Z<D.castN[V];Z++){const be=D.cast[V][Z];D.shadowOld.push(be.matrix,be)}for(let Z=0;Z<D.blockN[V];Z++)D.shadowOld.fill(D.blocks[V][Z].m)}_.counts[0]=D.shadowOld.count,_.counts[1]=_.counts[2]=J.counts[0]=0;for(const V of[pt,0,1,2]){for(let Z=0;Z<D.castN[V];Z++){const be=D.cast[V][Z];D.shadeOld.push(be.matrix,be)}for(let Z=0;Z<D.blockN[V];Z++)D.shadeOld.fill(D.blocks[V][Z].m);(V===1||V===2)&&(J.counts[V]=D.shadeOld.count)}Xt(_.at),Xt(J.at);continue}for(let _=0;_<D.castN[0];_++){const J=D.cast[0][_];D.shadow.push(J.matrix,J)}for(let _=0;_<D.blockN[0];_++)D.shadow.keep(D.blocks[0][_]);Xt(D.shadow.sorting.at);for(let _=0;_<=pt;_++){const J=D.shades[_];for(let V=0;V<D.castN[_];V++){const Z=D.cast[_][V];J.push(Z.matrix,Z)}for(let V=0;V<D.blockN[_];V++)J.keep(D.blocks[_][V]);Xt(J.sorting.at)}for(let _=0;_<=pt;_++)for(let J=0;J<D.blockN[_];J++)D.blocks[_][J]=null}for(let N=0;N<S.length;N++)for(let D=0,_=S[N];D<_.length;D++)_[D].end();for(let N=0;N<W.length;N++)W[N].end();for(let N=0;N<P.length;N++)P[N].body.end(),P[N].door.end();T.end(),ee.end(),E.written=$o}const Nt=(t,f,h,L,p,C)=>(t[4]&&(p=at(f,L)),p<C*1.2||Math.acos(Math.max(-1,Math.min(1,(f*t[0]+h*t[1]+L*t[2])/p)))-Math.asin(C/p)<t[3]),qe=[0,0,0,0];function An(t){const f=s();if(!f||!t.fov)return null;const h=t.matrixWorld.elements,L=Math.tan(t.fov*Math.PI/360),p=Math.atan(L*at(1,t.aspect))+.16;if(qe[4]=f==="mirror",qe[4]){const C=at(h[8],h[10]);if(C<.01||t.view?.enabled||t.filmOffset||t.zoom<1)return null;const O=-h[8]/C,j=-h[10]/C;let N=0;for(let D=-1;D<=1;D+=2)for(let _=-1;_<=1;_+=2){const J=-h[8]+L*(D*t.aspect*h[0]+_*h[4]),V=-h[10]+L*(D*t.aspect*h[2]+_*h[6]),Z=J*O+V*j;if(Z<=0)return null;N=Math.max(N,Math.atan2(Math.abs(J*j-V*O),Z))}return qe[0]=O,qe[1]=0,qe[2]=j,qe[3]=Math.ceil(N*40)/40+.01,qe}return p>1.45?null:(qe[0]=-h[8],qe[1]=-h[9],qe[2]=-h[10],qe[3]=p,qe)}function zn(t){const f=[],h=Kn(Xo(it.place.lat,it.place.lon))[2];for(let L=0;L<t.count;L++){const p=L*ei,C=t.data;if(mt.has(yt(C[p],C[p+2])))continue;const O=Math.abs(Math.sin(C[p]*91.7+C[p+2]*47.3))*1e4%1,j=Bn(ha[Math.round(C[p+7])]??"sedan",O,h),N=C[p+4]>1.5,D=C[p+11],_=Gt({type:j,x:C[p],y:C[p+1],z:C[p+2],yaw:C[p+3],pitch:N?0:D,roll:N?D:0,paint:[C[p+8],C[p+9],C[p+10]],fixed:!0});_.parked=!0,_.park=C[p+5]>1.5?Math.round(C[p+5]):1,_.chance=Math.abs(Math.sin(C[p]*12.9898+C[p+2]*78.233))*43758.5453%1,_.hidden=!No(_,Do);const J=O*17.3%1;if(J<.34&&!Se[j].trailer&&(_.steer=(J<.17?-1:1)*(.08+O*131.7%1*.36)),_.lamps[2]=.25,N){_.garage=C[p+4],_.under=C[p+6]>1.5;let V=ne.get(_.garage);V||ne.set(_.garage,V={id:_.garage,x0:_.x,x1:_.x,z0:_.z,z1:_.z,y0:_.y,y1:_.y,n:0,v:0,cars:new Set,grid:null}),V.cars.add(_),V.v++,V.x0=Math.min(V.x0,_.x),V.x1=Math.max(V.x1,_.x),V.z0=Math.min(V.z0,_.z),V.z1=Math.max(V.z1,_.z),V.y0=Math.min(V.y0,_.y),V.y1=Math.max(V.y1,_.y),V.n++}Vt(_),f.push(_)}return f}function Rn(t){Do=t;const f=[];for(const h of de.values()){let L=!1;for(const p of h.list){const C=!No(p,t);C!==p.hidden&&!p.owner&&(p.hidden=C,f.push(p),L=!0)}L&&(h.blocks=h.draw=h.pic=null,Ve++)}return f}function Cn(t,f){return de.get(`${Math.floor(t/Ne)},${Math.floor(f/Ne)}`)?.list.find(L=>(L.x-t)**2+(L.z-f)**2<.8)??null}const bo={group:o,tiers:z,rule:X,stood:null,stats:E,garages:ne,atGarage:ce,add:Gt,remove:jt,update:kn,addPacket:zn,loading:I,prime(){!b&&y&&x&&ie()},hourly:Rn,parkedAt:Cn,parkedNear:ut,get changes(){return Ve},pose:Xe,cars:Q,bands:i,traffic:B,take:en,putBack:tn,taken:(t,f)=>mt.has(yt(t,f)),forget:()=>mt.clear(),removePacket(t){t.forEach(jt)},counts(){return Object.fromEntries(Object.entries(z).map(([t,f])=>[t,[f.near.count,f.mid.count,f.low.count+(f.low===B[t].low?0:B[t].low.count),f.far.count+(f.far===B[t].far?0:B[t].far.count)]]))},dusted(t){t.cell&&(t.cell.draw=t.cell.pic=null)},wreck(t){t.cell&&(t.cell.blocks=t.cell.draw=t.cell.pic=null),t.wear[3]=Zn(t.wear[3],Math.max(t.wear[3]%256,.5)),t.wear[0]=Math.max(t.wear[0],.45),t.wear[1]=Math.max(t.wear[1],.5),t.lights.head=t.lights.brake=t.lights.turn=t.lights.reverse=0,t.lamps.fill(0),t.wrecked=!0},dispose(){for(const t of S)for(const f of t)f.dispose();for(const t of Object.values(k))t.dispose();for(const t of Oe.values())t.body.dispose(),t.door.dispose();M.dispose(),ae.dispose(),H.low.dispose(),H.far.dispose(),T.dispose(),U.map.dispose(),U.dispose(),ee.dispose(),e.remove(o);for(const t of[...Object.values(m),...Object.values(A)])t.dispose();for(const t of Object.values(v))t.dispose();w.dispose(),pn()}};return bo}export{Pi as S,Hs as a,Ni as b,Li as c,ko as d,Ys as e,Qo as f,ya as g,Ks as h,qs as i,Se as j,Qs as k,Vs as l,fi as m,Xs as o,Ot as p,Zs as r,Xo as s};
