import{S as Ge,g as ft}from"./main-eCrYCVjW.js";import{m as mt}from"./BufferGeometryUtils-CbDfiByd.js";import{l as X,M as Te,aV as Ee,aW as Ye,bf as pt,G as Ze,a as ke,bQ as ht,k as dt,aN as $e,R as vt,w as yt,t as gt,b1 as Mt,K as Je,bW as wt,V as A,B as et,F as Ve,bP as xt,bO as bt,gb as tt,W as zt,c as Ce,Q as ne,I as ot,gu as At,q as at,aU as re,U as nt}from"./settings-C-TFM9BK.js";import"./preload-helper-PPVm8Dsz.js";import"./charge-C83_VDfB.js";import"./world-CD13tQ-1.js";import"./water-query-CFJ_agb6.js";import"./_commonjsHelpers-CqkleIqs.js";import"./settings-CwpK2tmO.js";const Ne=[[0,.18],[.6,.19],[.86,.08],[.9,-.23],[.915,-.62],[.953,-.76],[.987,-.69],[1,-.49],[.985,-.24],[.952,.035],[.9,.2],[.83,.33],[.74,.41],[.62,.46],[.5,.48],[.32,.495],[0,.5]],_e=Array.from({length:57},(a,e)=>{const r=Math.PI*e/56;return[e===56?0:Math.sin(r)**1.38,-Math.cos(r)]}),St=[4,5,3,6,2,7,1,8,0,9];function Fe(a,e){const r=new ht(a.map(([t,s])=>new dt(t,s)),e),i=r.attributes.normal,u=a.length-1;for(let t=0;t<=e;t++)i.setXYZ(t*a.length,0,-1,0),i.setXYZ(t*a.length+u,0,1,0);return r}function rt(a){const e=new wt(1,a),r=e.attributes.position,i=[],u=[],t=new Map,s=new A;for(let n=0;n<r.count;n+=3){const o=[];for(let c=n;c<n+3;c++){s.fromBufferAttribute(r,c);const d=[s.x,s.y,s.z].map(p=>Math.round(p*1e6)).join(",");t.has(d)||(t.set(d,i.length),i.push(s.clone().normalize())),o.push(t.get(d))}u.push(o)}return e.dispose(),{vertices:i,faces:u}}function it(a,e){const r=e[0].clone().addScaledVector(a,-e[0].dot(a)).normalize(),i=new A().crossVectors(a,r);return e.sort((u,t)=>Math.atan2(u.dot(i),u.dot(r))-Math.atan2(t.dot(i),t.dot(r)))}function st(a,e,r){const i=[],u=[],t=[],s=[],n=new A,o=new A,c=new A,d=(v,h,l)=>{r(v,h,l,n,o,c);const f=i.length/3;return i.push(o.x,o.y,o.z),u.push(c.x,c.y,c.z),t.push(v.part,l),f};for(const v of a){const{edge:h}=v,l=h.length,f=d(v,h[0],0);for(let m=0;m<e.length;m++){const z=i.length/3;for(const w of h)d(v,w,e[m]);for(let w=0;w<l;w++){const M=z+w,x=z+(w+1)%l;m===0?s.push(f,M,x):s.push(M-l,M,x,x,x-l,M-l)}}}const p=new et;return p.setIndex(s),p.setAttribute("position",new Ve(i,3)),p.setAttribute("normal",new Ve(u,3)),p.setAttribute("bodyPart",new Ve(t,2)),p}function kt(){const{vertices:a,faces:e}=rt(5),r=a.map(t=>({center:t,corners:[],part:0}));for(const t of e){const s=a[t[0]].clone().add(a[t[1]]).add(a[t[2]]).normalize();for(const n of t)r[n].corners.push(s)}for(const t of r){const{center:s,corners:n}=t;it(s,n),t.edge=n.flatMap((o,c)=>[o,o.clone().add(n[(c+1)%n.length]).normalize()]),t.radius=.94*Math.min(...t.edge.map(o=>s.distanceTo(o)))}const i=.0095,u=new A;return st(r,[.46,.78,.99,1],(t,s,n,o,c,d)=>{const{center:p,radius:v}=t,h=n===1?1:n*v/p.distanceTo(s);o.copy(p).lerp(s,h).normalize();const l=o.distanceTo(p),f=Math.min(1,l/v),m=i*(.5+.5*Math.cos(Math.PI*f)),z=i*Math.PI*.5*Math.sin(Math.PI*f)/v;u.copy(o).multiplyScalar(p.dot(o)).sub(p).normalize(),c.copy(o).multiplyScalar(1-m),d.copy(o).addScaledVector(u,-z).normalize()})}function Ft(){const{vertices:a,faces:e}=rt(0),r=a.map(()=>new Set),i=[],u=(n,o)=>a[n].clone().lerp(a[o],1/3).normalize();e.forEach(([n,o,c])=>{r[n].add(o).add(c),r[o].add(c).add(n),r[c].add(n).add(o);const d=a[n].clone().add(a[o]).add(a[c]).normalize();i.push({center:d,corners:[u(n,o),u(o,n),u(o,c),u(c,o),u(c,n),u(n,c)],part:0})});const t=[];for(const n of i){if(t.includes(n))continue;const o=i.reduce((c,d)=>n.center.dot(d.center)<n.center.dot(c.center)?d:c);t.push(n,o)}for(let n=0;n<10;n++)t[n*2+n%2].part=2+n;a.forEach((n,o)=>{i.push({center:n,corners:it(n,Array.from(r[o],c=>u(o,c))),part:1})});for(const n of i){const{corners:o}=n;n.edge=o.flatMap((c,d)=>Array.from({length:5},(p,v)=>c.clone().lerp(o[(d+1)%o.length],v/5).normalize()))}const s=new A;return st(i,[.24,.48,.7,.86,.94,.976,1],({center:n},o,c,d,p,v)=>{d.copy(n).lerp(o,c).normalize();const h=Math.max(0,(c-.94)/.06);p.copy(d).multiplyScalar(1-.012*h**2),s.copy(d).multiplyScalar(n.dot(d)).sub(n).normalize(),v.copy(d).addScaledVector(s,.4*h).normalize()})}function De(a,e){const r=new Float32Array(a.attributes.position.count*2);for(let i=0;i<r.length;i+=2)r[i]=e;return a.setAttribute("bodyPart",new ke(r,2)),a}function Pt(){const e=[De(Fe(_e,72).rotateX(Math.PI/2),0)],r=(t,s)=>{const n=new xt(t.map(c=>new A(...c))),o=De(new bt(n,14,s,7),1);o.attributes.uv.array.fill(0),e.push(o)},i=(t,s)=>Math.sqrt((1-s*s)**1.38-t*t);for(const t of[-.036,.036])r([-.4,-.25,0,.25,.4].map(s=>[t,i(t,s)+.009,s]),.014);for(let t=0;t<8;t++){const s=(t-3.5)*.091;r([[-.14,i(-.14,s)-.015,s-.014],[-.09,i(-.09,s)+.015,s-.009],[0,i(0,s)+.03,s],[.09,i(.09,s)+.015,s+.009],[.14,i(.14,s)-.015,s+.014]],.018)}const u=mt(e);for(const t of e)t.dispose();return u}function Tt(){const r=new Uint8Array(262144),i=new Float32Array(324*2);let u=41327;for(let s=0;s<i.length;s++)u=Math.imul(u,1664525)+1013904223>>>0,i[s]=.23+.54*u/2**32;for(let s=0;s<256;s++)for(let n=0;n<256;n++){const o=n*18/256,c=s*18/256,d=Math.floor(o),p=Math.floor(c);let v=4,h=4;for(let m=p-1;m<=p+1;m++)for(let z=d-1;z<=d+1;z++){const w=2*((m+18)%18*18+(z+18)%18),M=(z+i[w]-o)**2+(m+i[w+1]-c)**2;M<v?(h=v,v=M):M<h&&(h=M)}const l=Math.min(1,(Math.sqrt(h)-Math.sqrt(v))*5),f=(s*256+n)*4;r[f]=r[f+1]=r[f+2]=Math.round(52+190*(1-(1-l)**2)),r[f+3]=255}const t=new $e(r,256,256);return t.wrapS=t.wrapT=vt,t.repeat.set(5,2.5),t.magFilter=yt,t.minFilter=gt,t.generateMipmaps=!0,t.needsUpdate=!0,t}function Ct(){if(typeof document>"u")return new $e(new Uint8Array(4),1,1);const a=document.createElement("canvas");a.width=a.height=512;const e=a.getContext("2d");e.translate(256,256),e.rotate(-.31),e.fillStyle="#fff";for(let r=0;r<2;r++)e.fillRect(-100,-38,143,6),e.fillRect(-91,-50,91,4),e.beginPath(),e.moveTo(45,-38),e.lineTo(102,-58),e.lineTo(76,-38),e.fill(),e.rotate(Math.PI);return e.fillRect(79,9,24,4),e.fillRect(79,17,15,3),e.textAlign="center",e.font="italic 900 32px sans-serif",e.fillText("REBELSMITH",0,5,230),e.font="bold 12px sans-serif",e.fillText("F L I G H T   D I S C",0,23),new Mt(a)}const Lt={golf:`
    vec3 porcelain=vec3(.94,.963,.94);
    diffuseColor.rgb=mix(porcelain,mix(uTint,porcelain,.24),uGrowth);
    diffuseColor.rgb*=mix(.93,1.,smoothstep(.08,.92,vPart.y));
    float band=0.;
    for (int i=0;i<10;i++) {
      float n=float(i);
      float center=(mod(n,2.)<.5?1.:-1.)*(.065+floor(n/2.)*.146);
      band=max(band,markBand(vLocal.y-center,.0145,uMarks[i]));
    }
    diffuseColor.rgb=mix(diffuseColor.rgb,markInk(uTint),band*.94);
  `,soccer:`
    float panel=floor(vPart.x+.5);
    float seam=1.-smoothstep(.967,.998,vPart.y);
    float pentagon=float(panel==1.);
    float on=panel>=2.?uMarks[int(clamp(panel-2.,0.,9.))]:0.;
    vec3 ivory=mix(vec3(.88,.898,.842),uTint,.13*uGrowth);
    vec3 dark=mix(vec3(.018,.025,.034),uTint,.28*uGrowth);
    float fill=smoothstep(-.024,.024,on*.85-vPart.y)*smoothstep(0.,.16,on);
    vec3 painted=mix(uTint,markInk(uTint),.12);
    diffuseColor.rgb=mix(mix(ivory,painted,fill*.92),dark,pentagon);
    diffuseColor.rgb=mix(vec3(.011,.014,.019),diffuseColor.rgb,.34+.66*seam);
  `,football:`
    vec3 leather=mix(vec3(.265,.074,.029),uTint*.65,.67*uGrowth);
    float pebble=texture2D(uLeather,vBumpMapUv).r;
    float angle=atan(vLocal.x,vLocal.y);
    float longitude=abs(sin(2.*angle));
    float seam=1.-smoothstep(.018,.061,longitude);
    vec3 hide=leather*(.65+.45*pebble)*(1.-seam*.49);
    float stripe=1.-smoothstep(.048,.061,abs(abs(vLocal.z)-.655));
    float band=0.;
    for (int i=0;i<10;i++) {
      band=max(band,markBand(vLocal.z-(-.478+float(i)*.1062),.013,uMarks[footballMark(i)]));
    }
    vec3 cream=vec3(.82,.789,.674);
    hide=mix(hide,mix(cream,uTint,.20*uGrowth),stripe*.97);
    hide=mix(hide,mix(vec3(.85,.80,.67),uTint,.21),band*.86);
    diffuseColor.rgb=mix(hide,cream,step(.5,vPart.x));
  `,frisbee:`
    float r=length(vLocal.xz),top=smoothstep(.06,.19,vLocal.y);
    float ridge=0.;
    for (int i=0;i<3;i++) ridge=max(ridge,markBand(r-(.83+float(i)*.031),.0038,1.));
    vec3 plastic=uTint*(.61+.39*smoothstep(-.70,.26,vLocal.y));
    plastic*=1.-ridge*.25*top;
    float print=texture2D(uPrint,vec2(.5+vLocal.x*.55,.5-vLocal.z*.55)).a*top*(1.-smoothstep(.43,.47,r));
    float angle=atan(vLocal.z,vLocal.x)+.31+(r-.66)*2.2;
    float sector=mod(angle,6.2831853)*1.5915494;
    float segment=1.-smoothstep(.28,.37,abs(fract(sector)-.5));
    float band=markBand(r-.66,.043,uMarks[int(clamp(floor(sector),0.,9.))])*segment;
    float lip=markBand(vLocal.y+.48,.036,1.)*smoothstep(.96,.99,r);
    diffuseColor.rgb=mix(plastic,markInk(uTint),max(lip*.48,max(print,band*top)));
  `};function It(a,e){const r=new Je({color:16777215,roughness:{golf:.39,soccer:.48,football:.74,frisbee:.32}[a],...a==="football"?{bumpMap:e.uLeather.value,bumpScale:.045}:{}});return r.customProgramCacheKey=()=>a,r.onBeforeCompile=i=>{Object.assign(i.uniforms,e),i.vertexShader=`
      attribute vec2 bodyPart;
      varying vec3 vLocal;
      varying vec2 vPart;
    `+i.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      vLocal=position;
      vPart=bodyPart;
    `),i.fragmentShader=`
      uniform vec3 uTint;
      uniform float uGrowth;
      uniform float uMarks[10];
      uniform sampler2D uPrint;
      uniform sampler2D uLeather;
      varying vec3 vLocal;
      varying vec2 vPart;
      float markBand(float distance,float width,float amount) {
        float edge=max(.0008,fwidth(distance)*.55);
        return (1.-smoothstep(-edge,edge,abs(distance)-width*amount))*smoothstep(0.,.13,amount);
      }
      vec3 markInk(vec3 tint) {
        float luma=dot(tint,vec3(.2126,.7152,.0722));
        return mix(vec3(.96,.92,.82),vec3(.047,.035,.048),smoothstep(.32,.61,luma));
      }
      int footballMark(int i) {return int[10](${St.join(",")})[i];}
    `+i.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
`+Lt[a])},r}function Ot(a){const e=a==="golf"?kt():a==="soccer"?Ft():a==="football"?Pt():De(Fe(Ne,112),0),r={uTint:{value:new X},uGrowth:{value:0},uMarks:{value:new Float32Array(10)},uPrint:{value:a==="frisbee"?Ct():null},uLeather:{value:a==="football"?Tt():null}},i=It(a,r),u=new Te(e,i);u.name=a+" body",u.castShadow=u.receiveShadow=!0;const t=new Ee({transparent:!0,depthWrite:!1,blending:Ye,toneMapped:!1,uniforms:{uHot:{value:new X},uFlash:{value:0}},vertexShader:`
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        vec4 view=modelViewMatrix*vec4(position,1.);
        vNormal=normalMatrix*normal;
        vView=-view.xyz;
        gl_Position=projectionMatrix*view;
      }
    `,fragmentShader:`
      uniform vec3 uHot;
      uniform float uFlash;
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        float rim=1.-abs(dot(normalize(vNormal),normalize(vView)));
        gl_FragColor=vec4(uHot,uFlash*smoothstep(.28,1.,rim)*.68);
      }
    `}),s=a==="frisbee"?Fe(Ne,80):a==="football"?Fe(_e,40).rotateX(Math.PI/2):new pt(1,40,24),n=new Te(s,t);n.name=a+" hit glow",n.scale.setScalar(a==="frisbee"?1.024:1.03),n.renderOrder=7;const o=new Ze;return o.add(u,n),{group:o,skin:i,uniforms:r,shell:n,profile:a==="football"?_e:a==="frisbee"?Ne:null}}const ze=220,G=260,je=8,Ae=["#ff6a13","#ff2f4f","#e61fa8","#8a35ff","#2f6bff","#00b8d9","#14c97a","#b6e600","#ffc400","#fff4d6"].map(a=>new X(a)),Ke={wood:[.55,.36,.18],leaf:[.22,.5,.1],steel:[.55,.58,.62],sheet:[.75,.77,.8],plastic:[.85,.85,.88],glass:[.7,.9,1],concrete:[.62,.6,.57],brick:[.6,.24,.16],stone:[.55,.53,.5],rubber:[.1,.1,.1],net:[.6,.62,.64],cloth:[.8,.6,.5]},ge=new X(.46,1,.012),Ut=[.46,1,.012],Se=new A(0,1,0),ye=new A(0,0,1),V=(a,e,r)=>Math.max(e,Math.min(r,a)),Pe=a=>a*a*(3-2*a);function Rt(a){const e=new ot(new At(1),new Je({roughness:.55}),ze),r=Array.from({length:ze},(d,p)=>({x:0,y:0,z:0,vx:0,vy:0,vz:0,size:0,t:0,life:1,angle:p*2.4,spin:6+p%7})),i=new Ce,u=new ne,t=new A,s=new A,n=new A,o=new X;e.instanceColor=new at(new Float32Array(ze*3).fill(1),3),e.instanceMatrix.setUsage(re),Object.assign(e,{frustumCulled:!1,visible:!1,count:0,name:"projectile motes"}),a.add(e);let c=0;return{add(d,p,v,h,l,f,m,z,w){if(c===ze)return;const M=r[c++];M.x=d,M.y=p,M.z=v,M.vx=h,M.vy=l,M.vz=f,M.size=m,M.t=0,M.life=w,M.tone=z},clear(){c=e.count=0,e.visible=!1},update(d,p){let v=0;for(let h=0;h<c;){const l=r[h];l.t+=d;const f=l.t/l.life;if(f>=1){r[h]=r[--c],r[c]=l,v++;continue}l.vy-=5*d,l.x+=l.vx*d,l.y+=l.vy*d,l.z+=l.vz*d;const m=f<.25?0:Pe((f-.25)/.75)**1.4;t.set(l.x+(p.x-l.x)*m,l.y+(p.y-l.y)*m,l.z+(p.z-l.z)*m),u.setFromAxisAngle(n.set(Math.sin(l.angle),.6,Math.cos(l.angle)).normalize(),l.t*l.spin),i.compose(t,u,s.setScalar(l.size*(1-.75*m)*Math.min(1,f*9))),e.setMatrixAt(h,i),e.setColorAt(h,o.setRGB(l.tone[0],l.tone[1],l.tone[2])),h++}return e.count=c,e.visible=c>0,c&&(e.instanceMatrix.needsUpdate=e.instanceColor.needsUpdate=!0),v}}}function Bt(a,e){const r=new et,i=G*2,u=[],t=new Float32Array(i*3),s=new Float32Array(i*3),n=new Float32Array(i*3),o=new Float32Array(G*6);for(let f=0;f<G-1;f++)u.push(f*2,f*2+1,f*2+2,f*2+1,f*2+3,f*2+2);r.setAttribute("position",new ke(t,3).setUsage(re)),r.setAttribute("along",new ke(s,3).setUsage(re)),r.setAttribute("edge",new ke(n,3).setUsage(re)),r.setIndex(u);const c={value:ge.clone()},d=new Ee({transparent:!0,depthWrite:!1,side:nt,forceSinglePass:!0,toneMapped:!1,uniforms:{uColour:c,uFlat:{value:e}},vertexShader:`
      attribute vec3 along;
      attribute vec3 edge;
      uniform bool uFlat;
      varying vec2 vFade;
      void main() {
        vec4 center=viewMatrix*vec4(position,1.);
        vec3 wide;
        if (uFlat) wide=mat3(viewMatrix)*along;
        else {
          vec3 crosswise=cross(mat3(viewMatrix)*along,center.xyz);
          float len=length(crosswise);
          wide=len>.00001?crosswise/len:vec3(1.,0.,0.);
        }
        center.xyz+=wide*edge.x*edge.y;
        vFade=edge.yz;
        gl_Position=projectionMatrix*center;
      }
    `,fragmentShader:`
      varying vec2 vFade;
      uniform vec3 uColour;
      void main() {
        float edge=abs(vFade.x);
        float rim=smoothstep(.62,.96,edge)*(1.-smoothstep(.96,1.,edge));
        float a=(.075+.62*rim)*vFade.y*vFade.y*vFade.y;
        gl_FragColor=vec4(uColour,a);
      }
    `}),p=new Te(r,d);Object.assign(p,{frustumCulled:!1,visible:!1,renderOrder:8,name:"projectile trail"}),a.add(p);let v=0,h=0,l=!1;return{uColour:c,clear(){v=h=0,l=!1,p.visible=!1},add(f,m,z,w,M,x){const P=Math.hypot(w,M);if(e&&P<.3)return;const C=(v+h-1)%G*6;if(h&&Math.hypot(f-o[C],m-o[C+1],z-o[C+2])<Math.max(e?.12:.018,x*.16))return;const U=(v+h)%G*6;o[U]=f,o[U+1]=m,o[U+2]=z,o[U+3]=x,o[U+4]=e?-M/P:0,o[U+5]=e?w/P:0,h===G?v=(v+1)%G:h++,l=!0},draw(){if(l&&(l=!1,p.visible=h>1,!!p.visible)){for(let f=0;f<h;f++){const m=(v+f)%G*6,z=(v+Math.max(0,f-1))%G*6,w=(v+Math.min(h-1,f+1))%G*6;for(let M=0;M<2;M++){const x=(f*2+M)*3;t[x]=o[m],t[x+1]=o[m+1],t[x+2]=o[m+2],s[x]=e?o[m+4]:o[w]-o[z],s[x+1]=e?0:o[w+1]-o[z+1],s[x+2]=e?o[m+5]:o[w+2]-o[z+2],n[x]=o[m+3],n[x+1]=M?1:-1,n[x+2]=.08+.92*f/(h-1)}}r.attributes.position.needsUpdate=r.attributes.along.needsUpdate=r.attributes.edge.needsUpdate=!0,r.setDrawRange(0,(h-1)*6)}}}}function Gt(a){const e=new tt(.86,1,80),r=new at(new Float32Array(je),1).setUsage(re);e.setAttribute("pulseOpacity",r);const i={value:ge.clone()},u=new Ee({transparent:!0,depthWrite:!1,side:nt,forceSinglePass:!0,blending:Ye,toneMapped:!1,uniforms:{uColour:i},vertexShader:`
      attribute float pulseOpacity;
      varying float vOpacity;
      varying vec2 vRing;
      void main() {
        vOpacity=pulseOpacity;vRing=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }
    `,fragmentShader:`
      uniform vec3 uColour;
      varying float vOpacity;
      varying vec2 vRing;
      void main() {
        float r=length(vRing);
        float line=smoothstep(.89,.972,r)*(1.-smoothstep(.979,1.,r));
        gl_FragColor=vec4(uColour,line*vOpacity*.73);
      }
    `}),t=new ot(e,u,je);t.instanceMatrix.setUsage(re),Object.assign(t,{frustumCulled:!1,visible:!1,count:0,renderOrder:9,name:"projectile growth pulses"}),a.add(t);const s=Array.from({length:je},()=>({t:1,life:.4,from:1,to:2,power:1})),n=new Ce,o=new A,c=new ne;let d=0;return{uColour:i,add(p,v,h,l=.42,f=0){const m=s[d];d=(d+1)%s.length,m.t=-f,m.life=l,m.from=p,m.to=p*v,m.power=h},update(p,v,h){c.setFromUnitVectors(ye,h);let l=0;for(let f=0;f<s.length;f++){const m=s[f];if(m.t>=m.life)continue;m.t+=p;const z=m.t/m.life;z<0||z>=1||(n.compose(v,c,o.setScalar(m.from+(m.to-m.from)*(1-(1-z)**2.4))),t.setMatrixAt(l,n),r.setX(l++,(1-z)**1.6*m.power))}t.count=l,t.visible=l>0,l&&(t.instanceMatrix.needsUpdate=r.needsUpdate=!0)},clear(){for(const p of s)p.t=p.life;t.count=0,t.visible=!1}}}function Ht(a,e){const r=e.id??"frisbee",i=r==="frisbee",u=r==="football",t=new Ze,{group:s,skin:n,uniforms:o,shell:c,profile:d}=Ot(r),p=Rt(a),v=Bt(a,i),h=Gt(a);s.matrixAutoUpdate=!1,t.add(s);const l=new Te(new tt(.86,1,64).rotateX(-Math.PI/2),new zt({color:"#76ff03",transparent:!0,opacity:.8,toneMapped:!1,depthWrite:!1,depthTest:!1,fog:!1}));l.renderOrder=9,a.add(t,l),t.visible=l.visible=c.visible=!1;const f=i?Ge/2:e.radius,m=g=>Math.max(0,e.level??Math.log2(ft(g))),z=g=>V(Math.floor(g+.001),0,10),w=new A,M=new A,x=new A,P=new A,C=new A,U=new A,Le=new A,_=new ne,L=new ne,K=new ne,lt=new ne,We=new Ce,ct=new Ce,ie=new X,Ie=new X,se=o.uMarks.value;let Q=Math.log2(e.width??f),Y=0,Oe=0,R=0,Z=0,Me=0,le=0,D=0,N=0;const Qe=(g,y,k)=>{const I=Math.hypot(g,y);if(I<1e-6)return;D+=-y/I*k,N+=g/I*k;const S=Math.hypot(D,N);S>.3&&(D*=.3/S,N*=.3/S)};let we=NaN,Ue=0,ce=0,ue=1/0,fe=0,$=1;function xe(g){if(C.copy(g).multiplyScalar($).addScaledVector(M,g.dot(M)*fe),C.applyQuaternion(lt.copy(L).invert()).multiply(Le),!d)return C.length();const y=u?-C.z:-C.y,k=u?Math.hypot(C.x,C.y):Math.hypot(C.x,C.z);let I=0;for(let S=0;S<d.length;S++)I=Math.max(I,d[S][0]*k+d[S][1]*y);return I}function Re(g){const y=Math.min(Ae.length-1,Math.floor(g)),k=Math.min(Ae.length-1,y+1);ie.copy(Ae[y]).lerp(Ae[k],Pe(V((g-y-.4)/.6,0,1))),o.uTint.value.copy(ie),o.uGrowth.value=Pe(V(g,0,1)),Ie.copy(ge).lerp(ie,.48),n.emissive.copy(Ie).multiplyScalar(Math.min(1.05,Z)*(i?.24:.16)),c.material.uniforms.uHot.value.copy(Ie),c.material.uniforms.uFlash.value=Math.min(.8,Z*.78),c.visible=Z>.008,v.uColour.value.copy(ge).lerp(ie,.3),h.uColour.value.copy(ge).lerp(ie,.29)}return Re(m(e.diameter??Ge)),{body:t,trail:v,get shown(){return 2**Q},show(g){t.visible=g,g||(l.visible=!1,v.clear(),p.clear(),h.clear())},set(g){Q=Math.log2(e.width??f),Y=R=Z=D=N=Oe=le=0,L.identity(),we=NaN,Ue=0,ue=1/0;const y=m(e.diameter??g);Me=z(y),se.fill(0),se.fill(1,0,Me),Re(y),p.clear(),h.clear()},broke({x:g,y,z:k,q:I,gain:S,matter:me,tall:pe,vx:J,vz:he}){const F=e.width??f,be=Math.round(3+13*I*Math.min(1,S*14)),ee=Ke[me]??Ke.concrete;if(R=Math.min(1.4,R+.25+I),Qe(J,he,.03+.16*Math.min(1,I)),!!S){for(let E=0;E<be;E++){const B=Math.random()*Math.PI*2,te=F*(.5+Math.random()),O=Math.cos(B),j=Math.sin(B);p.add(g+O*F*.3,y+(Math.random()-.3)*Math.min(pe,F*1.5),k+j*F*.3,J*.55+O*te*3.4,F*(2+4*Math.random()),he*.55+j*te*3.4,F*(.05+.075*Math.random()),E%3?ee:Ut,.4+.28*Math.random())}Y+=S*9,h.add(F*1.02,1.5+S*7,.35+S*4.5)}},blocked(g,y=0,k=0){Qe(y,k,Math.min(.3,.06+g*.02)),R=Math.max(R,.2)},update(g,y,k,I,S,me=null){const pe=e.width??f,J=Math.log2(pe),he=Math.min(g,.05)/4;for(let b=0;b<4;b++)Y+=(300*(J-Q)-15*Y)*he,Q+=Y*he;Q=V(Q,J-1.2,J+.8);const F=2**Q,be=F/pe,ee=m(e.diameter??Ge),E=Math.max(.12,2**(-ee/2)),B=y.mode==="air",te=U.set(y.vx,y.vy,y.vz).length();x.set(me?.nx??y.nx??0,me?.ny??y.ny??1,me?.nz??y.nz??0).normalize(),M.copy(te>.02?U:ye).normalize(),fe=te>.02?V(Y*.043,-.22,.36):0,$=1-fe*.34;const O=1+fe-$;fe=O;const j=M.x,oe=M.y,ae=M.z;We.set($+O*j*j,O*j*oe,O*j*ae,0,O*j*oe,$+O*oe*oe,O*oe*ae,0,O*j*ae,O*oe*ae,$+O*ae*ae,0,0,0,0,1);const q=e.radius*be;Le.set(i||u?F:q,q,u?(e.length??pe*3.294)*be/2:i?F:q),le+=((S?1:0)-le)*Math.min(1,g*(S?4:20));{const b=Math.exp(-3.2*g/(e.pace??1)),T=g*26/(e.pace??1),W=Math.cos(T)*b,H=Math.sin(T)*b,ve=D;D=ve*W-N*H,N=ve*H+N*W}if(i){const b=B&&!y.bounces&&k;P.set(b?k[0]:x.x,b?k[1]:x.y,b?k[2]:x.z).normalize(),_.setFromUnitVectors(Se,P);const T=Math.hypot(D,N);T>1e-5?K.setFromAxisAngle(w.set(D/T,0,N/T),T):K.identity(),t.quaternion.slerp(_.multiply(K),Math.min(1,g*14)),Oe+=g*(B?30:y.mode==="roll"?9:2.2*le)*E,L.copy(t.quaternion).multiply(_.setFromAxisAngle(Se,Oe))}else if(u&&B&&!y.bounces&&te>.02)w.copy(ye).applyQuaternion(L),L.premultiply(_.setFromUnitVectors(w,M)).multiply(K.setFromAxisAngle(ye,g*43*E));else if(u&&y.mode==="rest")w.copy(ye).applyQuaternion(L),P.copy(w).addScaledVector(x,-w.dot(x)),P.lengthSq()<1e-5&&P.set(1,0,0).applyQuaternion(L),_.setFromUnitVectors(w,P.normalize()),L.premultiply(K.identity().slerp(_,1-Math.exp(-5*g))).normalize();else if(y.mode!=="rest"){const b=B?Se:x;w.crossVectors(b,U);const T=w.length();if(T>.02){if(w.multiplyScalar(1/T),B){const W=T/q,H=u?Math.max(1.6,Math.min(24,W)*E):(y.spin?-V(y.spin,-45,45):Math.min(42,W))*E;L.premultiply(_.setFromAxisAngle(w,H*g))}else{const W=T*g,H=u?V(Math.ceil(W/Math.max(.001,q)*3),1,16):1;for(let ve=0;ve<H;ve++){const ut=xe(b);L.premultiply(_.setFromAxisAngle(w,W/(H*Math.max(.001,ut))))}}L.normalize()}}i||t.quaternion.copy(L),s.matrix.makeRotationFromQuaternion(K.copy(t.quaternion).invert()).multiply(We).multiply(ct.makeRotationFromQuaternion(L)).scale(Le),s.matrixWorldNeedsUpdate=!0,t.position.set(y.x,y.y,y.z);const de=y.y-e.radius;if(!B)ce=de,ue=0,t.position.y=ce+xe(x)/Math.max(.25,x.y);else if(y.bounces>Ue&&(ce=Number.isFinite(we)?Math.min(de,we):de,ue=0),ue+=g,ue<.11){const b=xe(Se),T=1-Pe(V((de-ce)/Math.max(.06,e.radius*.48),0,1));t.position.y=Math.max(ce+b,y.y+(b-e.radius)*T)}we=de,Ue=y.bounces;const qe=I.position.distanceTo(t.position),He=V(qe*(.0042+.0028*V((qe-150)/400,0,1))/q*(i?q/F:1),1,30);t.scale.setScalar(He),B||(t.position.y+=(He-1)*xe(x)),i&&(t.position.y+=le*(.42+.05*Math.sin(performance.now()/520))*2**(ee/2));const Xe=p.update(g,t.position),Be=z(ee);if(Xe&&(R=Math.min(1.4,R+Xe*.045)),Be>Me){for(let b=0;b<3;b++)h.add(F*1.02,2.6+b*.8,.95-b*.2,.6,b*.09);R=1.4}Me=Be,i||(P.copy(M),P.y+=.33,P.normalize()),h.update(g,t.position,P),R*=Math.exp(-4.2*g),Z+=(R-Z)*Math.min(1,g*16),Re(ee);for(let b=0;b<se.length;b++)se[b]+=((b<Be?1:0)-se[b])*Math.min(1,g*7);l.visible=S,S&&(l.scale.setScalar(Math.max(F,.1)*(1.5+.1*Math.sin(performance.now()/260))),l.position.set(y.x,y.y-e.radius+.03*Math.max(1,F*2),y.z)),v.draw()}}}export{Ht as createDiscView};
