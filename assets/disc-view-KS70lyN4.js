import{S as Be,f as ut}from"./main-5LZiioQ7.js";import{m as ft}from"./BufferGeometryUtils-CbDfiByd.js";import{l as W,M as Pe,aV as De,aW as Ke,bf as mt,G as Ye,a as Se,bQ as pt,k as ht,aN as Ze,R as dt,w as vt,t as yt,b1 as gt,K as $e,bW as wt,V as A,B as Je,F as Ge,bP as Mt,bO as xt,gb as et,W as bt,c as Te,Q as J,I as tt,gu as zt,q as ot,aU as ee,U as at}from"./settings-C-TFM9BK.js";import"./preload-helper-PPVm8Dsz.js";import"./charge-DbQ8fZ6c.js";import"./world-CD13tQ-1.js";import"./water-query-CFJ_agb6.js";import"./_commonjsHelpers-CqkleIqs.js";import"./settings-CwpK2tmO.js";const Ve=[[0,.18],[.6,.19],[.86,.08],[.9,-.23],[.915,-.62],[.953,-.76],[.987,-.69],[1,-.49],[.985,-.24],[.952,.035],[.9,.2],[.83,.33],[.74,.41],[.62,.46],[.5,.48],[.32,.495],[0,.5]],je=Array.from({length:57},(a,t)=>{const r=Math.PI*t/56;return[t===56?0:Math.sin(r)**1.38,-Math.cos(r)]}),At=[4,5,3,6,2,7,1,8,0,9];function Fe(a,t){const r=new pt(a.map(([e,s])=>new ht(e,s)),t),i=r.attributes.normal,u=a.length-1;for(let e=0;e<=t;e++)i.setXYZ(e*a.length,0,-1,0),i.setXYZ(e*a.length+u,0,1,0);return r}function nt(a){const t=new wt(1,a),r=t.attributes.position,i=[],u=[],e=new Map,s=new A;for(let n=0;n<r.count;n+=3){const o=[];for(let c=n;c<n+3;c++){s.fromBufferAttribute(r,c);const d=[s.x,s.y,s.z].map(p=>Math.round(p*1e6)).join(",");e.has(d)||(e.set(d,i.length),i.push(s.clone().normalize())),o.push(e.get(d))}u.push(o)}return t.dispose(),{vertices:i,faces:u}}function rt(a,t){const r=t[0].clone().addScaledVector(a,-t[0].dot(a)).normalize(),i=new A().crossVectors(a,r);return t.sort((u,e)=>Math.atan2(u.dot(i),u.dot(r))-Math.atan2(e.dot(i),e.dot(r)))}function it(a,t,r){const i=[],u=[],e=[],s=[],n=new A,o=new A,c=new A,d=(v,h,l)=>{r(v,h,l,n,o,c);const f=i.length/3;return i.push(o.x,o.y,o.z),u.push(c.x,c.y,c.z),e.push(v.part,l),f};for(const v of a){const{edge:h}=v,l=h.length,f=d(v,h[0],0);for(let m=0;m<t.length;m++){const b=i.length/3;for(const M of h)d(v,M,t[m]);for(let M=0;M<l;M++){const y=b+M,x=b+(M+1)%l;m===0?s.push(f,y,x):s.push(y-l,y,x,x,x-l,y-l)}}}const p=new Je;return p.setIndex(s),p.setAttribute("position",new Ge(i,3)),p.setAttribute("normal",new Ge(u,3)),p.setAttribute("bodyPart",new Ge(e,2)),p}function St(){const{vertices:a,faces:t}=nt(5),r=a.map(e=>({center:e,corners:[],part:0}));for(const e of t){const s=a[e[0]].clone().add(a[e[1]]).add(a[e[2]]).normalize();for(const n of e)r[n].corners.push(s)}for(const e of r){const{center:s,corners:n}=e;rt(s,n),e.edge=n.flatMap((o,c)=>[o,o.clone().add(n[(c+1)%n.length]).normalize()]),e.radius=.94*Math.min(...e.edge.map(o=>s.distanceTo(o)))}const i=.0095,u=new A;return it(r,[.46,.78,.99,1],(e,s,n,o,c,d)=>{const{center:p,radius:v}=e,h=n===1?1:n*v/p.distanceTo(s);o.copy(p).lerp(s,h).normalize();const l=o.distanceTo(p),f=Math.min(1,l/v),m=i*(.5+.5*Math.cos(Math.PI*f)),b=i*Math.PI*.5*Math.sin(Math.PI*f)/v;u.copy(o).multiplyScalar(p.dot(o)).sub(p).normalize(),c.copy(o).multiplyScalar(1-m),d.copy(o).addScaledVector(u,-b).normalize()})}function Ft(){const{vertices:a,faces:t}=nt(0),r=a.map(()=>new Set),i=[],u=(n,o)=>a[n].clone().lerp(a[o],1/3).normalize();t.forEach(([n,o,c])=>{r[n].add(o).add(c),r[o].add(c).add(n),r[c].add(n).add(o);const d=a[n].clone().add(a[o]).add(a[c]).normalize();i.push({center:d,corners:[u(n,o),u(o,n),u(o,c),u(c,o),u(c,n),u(n,c)],part:0})});const e=[];for(const n of i){if(e.includes(n))continue;const o=i.reduce((c,d)=>n.center.dot(d.center)<n.center.dot(c.center)?d:c);e.push(n,o)}for(let n=0;n<10;n++)e[n*2+n%2].part=2+n;a.forEach((n,o)=>{i.push({center:n,corners:rt(n,Array.from(r[o],c=>u(o,c))),part:1})});for(const n of i){const{corners:o}=n;n.edge=o.flatMap((c,d)=>Array.from({length:5},(p,v)=>c.clone().lerp(o[(d+1)%o.length],v/5).normalize()))}const s=new A;return it(i,[.24,.48,.7,.86,.94,.976,1],({center:n},o,c,d,p,v)=>{d.copy(n).lerp(o,c).normalize();const h=Math.max(0,(c-.94)/.06);p.copy(d).multiplyScalar(1-.012*h**2),s.copy(d).multiplyScalar(n.dot(d)).sub(n).normalize(),v.copy(d).addScaledVector(s,.4*h).normalize()})}function _e(a,t){const r=new Float32Array(a.attributes.position.count*2);for(let i=0;i<r.length;i+=2)r[i]=t;return a.setAttribute("bodyPart",new Se(r,2)),a}function kt(){const t=[_e(Fe(je,72).rotateX(Math.PI/2),0)],r=(e,s)=>{const n=new Mt(e.map(c=>new A(...c))),o=_e(new xt(n,14,s,7),1);o.attributes.uv.array.fill(0),t.push(o)},i=(e,s)=>Math.sqrt((1-s*s)**1.38-e*e);for(const e of[-.036,.036])r([-.4,-.25,0,.25,.4].map(s=>[e,i(e,s)+.009,s]),.014);for(let e=0;e<8;e++){const s=(e-3.5)*.091;r([[-.14,i(-.14,s)-.015,s-.014],[-.09,i(-.09,s)+.015,s-.009],[0,i(0,s)+.03,s],[.09,i(.09,s)+.015,s+.009],[.14,i(.14,s)-.015,s+.014]],.018)}const u=ft(t);for(const e of t)e.dispose();return u}function Pt(){const r=new Uint8Array(262144),i=new Float32Array(324*2);let u=41327;for(let s=0;s<i.length;s++)u=Math.imul(u,1664525)+1013904223>>>0,i[s]=.23+.54*u/2**32;for(let s=0;s<256;s++)for(let n=0;n<256;n++){const o=n*18/256,c=s*18/256,d=Math.floor(o),p=Math.floor(c);let v=4,h=4;for(let m=p-1;m<=p+1;m++)for(let b=d-1;b<=d+1;b++){const M=2*((m+18)%18*18+(b+18)%18),y=(b+i[M]-o)**2+(m+i[M+1]-c)**2;y<v?(h=v,v=y):y<h&&(h=y)}const l=Math.min(1,(Math.sqrt(h)-Math.sqrt(v))*5),f=(s*256+n)*4;r[f]=r[f+1]=r[f+2]=Math.round(52+190*(1-(1-l)**2)),r[f+3]=255}const e=new Ze(r,256,256);return e.wrapS=e.wrapT=dt,e.repeat.set(5,2.5),e.magFilter=vt,e.minFilter=yt,e.generateMipmaps=!0,e.needsUpdate=!0,e}function Tt(){if(typeof document>"u")return new Ze(new Uint8Array(4),1,1);const a=document.createElement("canvas");a.width=a.height=512;const t=a.getContext("2d");t.translate(256,256),t.rotate(-.31),t.fillStyle="#fff";for(let r=0;r<2;r++)t.fillRect(-100,-38,143,6),t.fillRect(-91,-50,91,4),t.beginPath(),t.moveTo(45,-38),t.lineTo(102,-58),t.lineTo(76,-38),t.fill(),t.rotate(Math.PI);return t.fillRect(79,9,24,4),t.fillRect(79,17,15,3),t.textAlign="center",t.font="italic 900 32px sans-serif",t.fillText("REBELSMITH",0,5,230),t.font="bold 12px sans-serif",t.fillText("F L I G H T   D I S C",0,23),new gt(a)}const Ct={golf:`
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
  `};function Lt(a,t){const r=new $e({color:16777215,roughness:{golf:.39,soccer:.48,football:.74,frisbee:.32}[a],...a==="football"?{bumpMap:t.uLeather.value,bumpScale:.045}:{}});return r.customProgramCacheKey=()=>a,r.onBeforeCompile=i=>{Object.assign(i.uniforms,t),i.vertexShader=`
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
      int footballMark(int i) {return int[10](${At.join(",")})[i];}
    `+i.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
`+Ct[a])},r}function It(a){const t=a==="golf"?St():a==="soccer"?Ft():a==="football"?kt():_e(Fe(Ve,112),0),r={uTint:{value:new W},uGrowth:{value:0},uMarks:{value:new Float32Array(10)},uPrint:{value:a==="frisbee"?Tt():null},uLeather:{value:a==="football"?Pt():null}},i=Lt(a,r),u=new Pe(t,i);u.name=a+" body",u.castShadow=u.receiveShadow=!0;const e=new De({transparent:!0,depthWrite:!1,blending:Ke,toneMapped:!1,uniforms:{uHot:{value:new W},uFlash:{value:0}},vertexShader:`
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
    `}),s=a==="frisbee"?Fe(Ve,80):a==="football"?Fe(je,40).rotateX(Math.PI/2):new mt(1,40,24),n=new Pe(s,e);n.name=a+" hit glow",n.scale.setScalar(a==="frisbee"?1.024:1.03),n.renderOrder=7;const o=new Ye;return o.add(u,n),{group:o,skin:i,uniforms:r,shell:n,profile:a==="football"?je:a==="frisbee"?Ve:null}}const be=220,R=260,Ne=8,ze=["#ff6a13","#ff2f4f","#e61fa8","#8a35ff","#2f6bff","#00b8d9","#14c97a","#b6e600","#ffc400","#fff4d6"].map(a=>new W(a)),Xe={wood:[.55,.36,.18],leaf:[.22,.5,.1],steel:[.55,.58,.62],sheet:[.75,.77,.8],plastic:[.85,.85,.88],glass:[.7,.9,1],concrete:[.62,.6,.57],brick:[.6,.24,.16],stone:[.55,.53,.5],rubber:[.1,.1,.1],net:[.6,.62,.64],cloth:[.8,.6,.5]},he=new W(.46,1,.012),Ot=[.46,1,.012],Ae=new A(0,1,0),pe=new A(0,0,1),B=(a,t,r)=>Math.max(t,Math.min(r,a)),ke=a=>a*a*(3-2*a);function Ut(a){const t=new tt(new zt(1),new $e({roughness:.55}),be),r=Array.from({length:be},(d,p)=>({x:0,y:0,z:0,vx:0,vy:0,vz:0,size:0,t:0,life:1,angle:p*2.4,spin:6+p%7})),i=new Te,u=new J,e=new A,s=new A,n=new A,o=new W;t.instanceColor=new ot(new Float32Array(be*3).fill(1),3),t.instanceMatrix.setUsage(ee),Object.assign(t,{frustumCulled:!1,visible:!1,count:0,name:"projectile motes"}),a.add(t);let c=0;return{add(d,p,v,h,l,f,m,b,M){if(c===be)return;const y=r[c++];y.x=d,y.y=p,y.z=v,y.vx=h,y.vy=l,y.vz=f,y.size=m,y.t=0,y.life=M,y.tone=b},clear(){c=t.count=0,t.visible=!1},update(d,p){let v=0;for(let h=0;h<c;){const l=r[h];l.t+=d;const f=l.t/l.life;if(f>=1){r[h]=r[--c],r[c]=l,v++;continue}l.vy-=5*d,l.x+=l.vx*d,l.y+=l.vy*d,l.z+=l.vz*d;const m=f<.25?0:ke((f-.25)/.75)**1.4;e.set(l.x+(p.x-l.x)*m,l.y+(p.y-l.y)*m,l.z+(p.z-l.z)*m),u.setFromAxisAngle(n.set(Math.sin(l.angle),.6,Math.cos(l.angle)).normalize(),l.t*l.spin),i.compose(e,u,s.setScalar(l.size*(1-.75*m)*Math.min(1,f*9))),t.setMatrixAt(h,i),t.setColorAt(h,o.setRGB(l.tone[0],l.tone[1],l.tone[2])),h++}return t.count=c,t.visible=c>0,c&&(t.instanceMatrix.needsUpdate=t.instanceColor.needsUpdate=!0),v}}}function Rt(a,t){const r=new Je,i=R*2,u=[],e=new Float32Array(i*3),s=new Float32Array(i*3),n=new Float32Array(i*3),o=new Float32Array(R*6);for(let f=0;f<R-1;f++)u.push(f*2,f*2+1,f*2+2,f*2+1,f*2+3,f*2+2);r.setAttribute("position",new Se(e,3).setUsage(ee)),r.setAttribute("along",new Se(s,3).setUsage(ee)),r.setAttribute("edge",new Se(n,3).setUsage(ee)),r.setIndex(u);const c={value:he.clone()},d=new De({transparent:!0,depthWrite:!1,side:at,forceSinglePass:!0,toneMapped:!1,uniforms:{uColour:c,uFlat:{value:t}},vertexShader:`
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
    `}),p=new Pe(r,d);Object.assign(p,{frustumCulled:!1,visible:!1,renderOrder:8,name:"projectile trail"}),a.add(p);let v=0,h=0,l=!1;return{uColour:c,clear(){v=h=0,l=!1,p.visible=!1},add(f,m,b,M,y,x){const k=Math.hypot(M,y);if(t&&k<.3)return;const P=(v+h-1)%R*6;if(h&&Math.hypot(f-o[P],m-o[P+1],b-o[P+2])<Math.max(t?.12:.018,x*.16))return;const L=(v+h)%R*6;o[L]=f,o[L+1]=m,o[L+2]=b,o[L+3]=x,o[L+4]=t?-y/k:0,o[L+5]=t?M/k:0,h===R?v=(v+1)%R:h++,l=!0},draw(){if(l&&(l=!1,p.visible=h>1,!!p.visible)){for(let f=0;f<h;f++){const m=(v+f)%R*6,b=(v+Math.max(0,f-1))%R*6,M=(v+Math.min(h-1,f+1))%R*6;for(let y=0;y<2;y++){const x=(f*2+y)*3;e[x]=o[m],e[x+1]=o[m+1],e[x+2]=o[m+2],s[x]=t?o[m+4]:o[M]-o[b],s[x+1]=t?0:o[M+1]-o[b+1],s[x+2]=t?o[m+5]:o[M+2]-o[b+2],n[x]=o[m+3],n[x+1]=y?1:-1,n[x+2]=.08+.92*f/(h-1)}}r.attributes.position.needsUpdate=r.attributes.along.needsUpdate=r.attributes.edge.needsUpdate=!0,r.setDrawRange(0,(h-1)*6)}}}}function Bt(a){const t=new et(.86,1,80),r=new ot(new Float32Array(Ne),1).setUsage(ee);t.setAttribute("pulseOpacity",r);const i={value:he.clone()},u=new De({transparent:!0,depthWrite:!1,side:at,forceSinglePass:!0,blending:Ke,toneMapped:!1,uniforms:{uColour:i},vertexShader:`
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
    `}),e=new tt(t,u,Ne);e.instanceMatrix.setUsage(ee),Object.assign(e,{frustumCulled:!1,visible:!1,count:0,renderOrder:9,name:"projectile growth pulses"}),a.add(e);const s=Array.from({length:Ne},()=>({t:1,life:.4,from:1,to:2,power:1})),n=new Te,o=new A,c=new J;let d=0;return{uColour:i,add(p,v,h,l=.42,f=0){const m=s[d];d=(d+1)%s.length,m.t=-f,m.life=l,m.from=p,m.to=p*v,m.power=h},update(p,v,h){c.setFromUnitVectors(pe,h);let l=0;for(let f=0;f<s.length;f++){const m=s[f];if(m.t>=m.life)continue;m.t+=p;const b=m.t/m.life;b<0||b>=1||(n.compose(v,c,o.setScalar(m.from+(m.to-m.from)*(1-(1-b)**2.4))),e.setMatrixAt(l,n),r.setX(l++,(1-b)**1.6*m.power))}e.count=l,e.visible=l>0,l&&(e.instanceMatrix.needsUpdate=r.needsUpdate=!0)},clear(){for(const p of s)p.t=p.life;e.count=0,e.visible=!1}}}function Ht(a,t){const r=t.id??"frisbee",i=r==="frisbee",u=r==="football",e=new Ye,{group:s,skin:n,uniforms:o,shell:c,profile:d}=It(r),p=Ut(a),v=Rt(a,i),h=Bt(a);s.matrixAutoUpdate=!1,e.add(s);const l=new Pe(new et(.86,1,64).rotateX(-Math.PI/2),new bt({color:"#76ff03",transparent:!0,opacity:.8,toneMapped:!1,depthWrite:!1,depthTest:!1,fog:!1}));l.renderOrder=9,a.add(e,l),e.visible=l.visible=c.visible=!1;const f=i?Be/2:t.radius,m=g=>Math.max(0,t.level??Math.log2(ut(g))),b=g=>B(Math.floor(g+.001),0,10),M=new A,y=new A,x=new A,k=new A,P=new A,L=new A,Ce=new A,j=new J,T=new J,te=new J,st=new J,Ee=new Te,lt=new Te,oe=new W,Le=new W,ae=o.uMarks.value;let _=Math.log2(t.width??f),Q=0,Ie=0,I=0,H=0,D=0,de=0,ve=0,ne=0,ye=NaN,Oe=0,re=0,ie=1/0,se=0,q=1;function ge(g){if(P.copy(g).multiplyScalar(q).addScaledVector(y,g.dot(y)*se),P.applyQuaternion(st.copy(T).invert()).multiply(Ce),!d)return P.length();const w=u?-P.z:-P.y,O=u?Math.hypot(P.x,P.y):Math.hypot(P.x,P.z);let G=0;for(let S=0;S<d.length;S++)G=Math.max(G,d[S][0]*O+d[S][1]*w);return G}function Ue(g){const w=Math.min(ze.length-1,Math.floor(g)),O=Math.min(ze.length-1,w+1);oe.copy(ze[w]).lerp(ze[O],ke(B((g-w-.4)/.6,0,1))),o.uTint.value.copy(oe),o.uGrowth.value=ke(B(g,0,1)),Le.copy(he).lerp(oe,.48),n.emissive.copy(Le).multiplyScalar(Math.min(1.05,H)*(i?.24:.16)),c.material.uniforms.uHot.value.copy(Le),c.material.uniforms.uFlash.value=Math.min(.8,H*.78),c.visible=H>.008,v.uColour.value.copy(he).lerp(oe,.3),h.uColour.value.copy(he).lerp(oe,.29)}return Ue(m(t.diameter??Be)),{body:e,trail:v,get shown(){return 2**_},show(g){e.visible=g,g||(l.visible=!1,v.clear(),p.clear(),h.clear())},set(g){_=Math.log2(t.width??f),Q=I=H=D=de=Ie=ne=0,T.identity(),ye=NaN,Oe=0,ie=1/0;const w=m(t.diameter??g);ve=b(w),ae.fill(0),ae.fill(1,0,ve),Ue(w),p.clear(),h.clear()},broke({x:g,y:w,z:O,q:G,gain:S,matter:le,tall:ce,vx:ue,vz:we}){const F=t.width??f,Me=Math.round(3+13*G*Math.min(1,S*14)),X=Xe[le]??Xe.concrete;if(I=Math.min(1.4,I+.25+G),D=Math.min(.5,D+.12+.25*G),!!S){for(let V=0;V<Me;V++){const U=Math.random()*Math.PI*2,K=F*(.5+Math.random()),C=Math.cos(U),N=Math.sin(U);p.add(g+C*F*.3,w+(Math.random()-.3)*Math.min(ce,F*1.5),O+N*F*.3,ue*.55+C*K*3.4,F*(2+4*Math.random()),we*.55+N*K*3.4,F*(.05+.075*Math.random()),V%3?X:Ot,.4+.28*Math.random())}Q+=S*9,h.add(F*1.02,1.5+S*7,.35+S*4.5)}},blocked(g){D=Math.min(.7,D+.15+g*.03),I=Math.max(I,.2)},update(g,w,O,G,S,le=null){const ce=t.width??f,ue=Math.log2(ce),we=Math.min(g,.05)/4;for(let z=0;z<4;z++)Q+=(300*(ue-_)-15*Q)*we,_+=Q*we;_=B(_,ue-1.2,ue+.8);const F=2**_,Me=F/ce,X=m(t.diameter??Be),V=Math.max(.12,2**(-X/2)),U=w.mode==="air",K=L.set(w.vx,w.vy,w.vz).length();x.set(le?.nx??w.nx??0,le?.ny??w.ny??1,le?.nz??w.nz??0).normalize(),y.copy(K>.02?L:pe).normalize(),se=K>.02?B(Q*.043,-.22,.36):0,q=1-se*.34;const C=1+se-q;se=C;const N=y.x,Y=y.y,Z=y.z;Ee.set(q+C*N*N,C*N*Y,C*N*Z,0,C*N*Y,q+C*Y*Y,C*Y*Z,0,C*N*Z,C*Y*Z,q+C*Z*Z,0,0,0,0,1);const E=t.radius*Me;if(Ce.set(i||u?F:E,E,u?(t.length??ce*3.294)*Me/2:i?F:E),ne+=((S?1:0)-ne)*Math.min(1,g*(S?4:20)),D*=Math.exp(-3.2*g),i){const z=U&&!w.bounces&&O;k.set(z?O[0]:x.x,z?O[1]:x.y,z?O[2]:x.z).normalize(),j.setFromUnitVectors(Ae,k),de+=g*26*Math.max(.3,V),te.setFromAxisAngle(M.set(Math.cos(de),0,Math.sin(de)),D*.5),e.quaternion.slerp(j.multiply(te),Math.min(1,g*14)),Ie+=g*(U?30:w.mode==="roll"?9:2.2*ne)*V,T.copy(e.quaternion).multiply(j.setFromAxisAngle(Ae,Ie))}else if(u&&U&&!w.bounces&&K>.02)M.copy(pe).applyQuaternion(T),T.premultiply(j.setFromUnitVectors(M,y)).multiply(te.setFromAxisAngle(pe,g*43*V));else if(u&&w.mode==="rest")M.copy(pe).applyQuaternion(T),k.copy(M).addScaledVector(x,-M.dot(x)),k.lengthSq()<1e-5&&k.set(1,0,0).applyQuaternion(T),j.setFromUnitVectors(M,k.normalize()),T.premultiply(te.identity().slerp(j,1-Math.exp(-5*g))).normalize();else if(w.mode!=="rest"){const z=U?Ae:x;M.crossVectors(z,L);const $=M.length();if($>.02){if(M.multiplyScalar(1/$),U){const me=$/E,xe=u?Math.max(1.6,Math.min(24,me)*V):(w.spin?-B(w.spin,-45,45):Math.min(42,me))*V;T.premultiply(j.setFromAxisAngle(M,xe*g))}else{const me=$*g,xe=u?B(Math.ceil(me/Math.max(.001,E)*3),1,16):1;for(let qe=0;qe<xe;qe++){const ct=ge(z);T.premultiply(j.setFromAxisAngle(M,me/(xe*Math.max(.001,ct))))}}T.normalize()}}i||e.quaternion.copy(T),s.matrix.makeRotationFromQuaternion(te.copy(e.quaternion).invert()).multiply(Ee).multiply(lt.makeRotationFromQuaternion(T)).scale(Ce),s.matrixWorldNeedsUpdate=!0,e.position.set(w.x,w.y,w.z);const fe=w.y-t.radius;if(!U)re=fe,ie=0,e.position.y=re+ge(x)/Math.max(.25,x.y);else if(w.bounces>Oe&&(re=Number.isFinite(ye)?Math.min(fe,ye):fe,ie=0),ie+=g,ie<.11){const z=ge(Ae),$=1-ke(B((fe-re)/Math.max(.06,t.radius*.48),0,1));e.position.y=Math.max(re+z,w.y+(z-t.radius)*$)}ye=fe,Oe=w.bounces;const We=G.position.distanceTo(e.position),Qe=B(We*(.0042+.0028*B((We-150)/400,0,1))/E*(i?E/F:1),1,30);e.scale.setScalar(Qe),U||(e.position.y+=(Qe-1)*ge(x)),i&&(e.position.y+=ne*(.42+.05*Math.sin(performance.now()/520))*2**(X/2));const He=p.update(g,e.position),Re=b(X);if(He&&(I=Math.min(1.4,I+He*.045)),Re>ve){for(let z=0;z<3;z++)h.add(F*1.02,2.6+z*.8,.95-z*.2,.6,z*.09);I=1.4}ve=Re,i||(k.copy(y),k.y+=.33,k.normalize()),h.update(g,e.position,k),I*=Math.exp(-4.2*g),H+=(I-H)*Math.min(1,g*16),Ue(X);for(let z=0;z<ae.length;z++)ae[z]+=((z<Re?1:0)-ae[z])*Math.min(1,g*7);l.visible=S,S&&(l.scale.setScalar(Math.max(F,.1)*(1.5+.1*Math.sin(performance.now()/260))),l.position.set(w.x,w.y-t.radius+.03*Math.max(1,F*2),w.z)),v.draw()}}}export{Ht as createDiscView};
