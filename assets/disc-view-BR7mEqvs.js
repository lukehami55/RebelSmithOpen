import{S as Re,e as lt}from"./main-C1E5KQh4.js";import{m as ct}from"./BufferGeometryUtils-DkHEaGmR.js";import{k as H,M as ke,aT as _e,aU as qe,b3 as ut,G as Xe,a as Ae,bp as ft,j as mt,aM as Ke,R as pt,v as dt,s as ht,aZ as vt,J as Ye,bv as yt,V as A,B as Ze,F as Be,bo as gt,bn as wt,bO as Je,U as Mt,c as Pe,Q as J,I as $e,bP as xt,p as et,aS as $,K as tt}from"./three.core-DV_dNKx3.js";import"./preload-helper-PPVm8Dsz.js";import"./setup-BL6P6e3c.js";import"./settings-BuiRehVb.js";import"./settings-CwpK2tmO.js";import"./three.module-BTJGbDwE.js";const Ge=[[0,.18],[.6,.19],[.86,.08],[.9,-.23],[.915,-.62],[.953,-.76],[.987,-.69],[1,-.49],[.985,-.24],[.952,.035],[.9,.2],[.83,.33],[.74,.41],[.62,.46],[.5,.48],[.32,.495],[0,.5]],je=Array.from({length:57},(a,t)=>{const r=Math.PI*t/56;return[t===56?0:Math.sin(r)**1.38,-Math.cos(r)]}),bt=[4,5,3,6,2,7,1,8,0,9];function Se(a,t){const r=new ft(a.map(([e,i])=>new mt(e,i)),t),s=r.attributes.normal,u=a.length-1;for(let e=0;e<=t;e++)s.setXYZ(e*a.length,0,-1,0),s.setXYZ(e*a.length+u,0,1,0);return r}function ot(a){const t=new yt(1,a),r=t.attributes.position,s=[],u=[],e=new Map,i=new A;for(let n=0;n<r.count;n+=3){const o=[];for(let c=n;c<n+3;c++){i.fromBufferAttribute(r,c);const h=[i.x,i.y,i.z].map(p=>Math.round(p*1e6)).join(",");e.has(h)||(e.set(h,s.length),s.push(i.clone().normalize())),o.push(e.get(h))}u.push(o)}return t.dispose(),{vertices:s,faces:u}}function at(a,t){const r=t[0].clone().addScaledVector(a,-t[0].dot(a)).normalize(),s=new A().crossVectors(a,r);return t.sort((u,e)=>Math.atan2(u.dot(s),u.dot(r))-Math.atan2(e.dot(s),e.dot(r)))}function nt(a,t,r){const s=[],u=[],e=[],i=[],n=new A,o=new A,c=new A,h=(v,d,l)=>{r(v,d,l,n,o,c);const f=s.length/3;return s.push(o.x,o.y,o.z),u.push(c.x,c.y,c.z),e.push(v.part,l),f};for(const v of a){const{edge:d}=v,l=d.length,f=h(v,d[0],0);for(let m=0;m<t.length;m++){const b=s.length/3;for(const M of d)h(v,M,t[m]);for(let M=0;M<l;M++){const y=b+M,x=b+(M+1)%l;m===0?i.push(f,y,x):i.push(y-l,y,x,x,x-l,y-l)}}}const p=new Ze;return p.setIndex(i),p.setAttribute("position",new Be(s,3)),p.setAttribute("normal",new Be(u,3)),p.setAttribute("bodyPart",new Be(e,2)),p}function zt(){const{vertices:a,faces:t}=ot(5),r=a.map(e=>({center:e,corners:[],part:0}));for(const e of t){const i=a[e[0]].clone().add(a[e[1]]).add(a[e[2]]).normalize();for(const n of e)r[n].corners.push(i)}for(const e of r){const{center:i,corners:n}=e;at(i,n),e.edge=n.flatMap((o,c)=>[o,o.clone().add(n[(c+1)%n.length]).normalize()]),e.radius=.94*Math.min(...e.edge.map(o=>i.distanceTo(o)))}const s=.0095,u=new A;return nt(r,[.46,.78,.99,1],(e,i,n,o,c,h)=>{const{center:p,radius:v}=e,d=n===1?1:n*v/p.distanceTo(i);o.copy(p).lerp(i,d).normalize();const l=o.distanceTo(p),f=Math.min(1,l/v),m=s*(.5+.5*Math.cos(Math.PI*f)),b=s*Math.PI*.5*Math.sin(Math.PI*f)/v;u.copy(o).multiplyScalar(p.dot(o)).sub(p).normalize(),c.copy(o).multiplyScalar(1-m),h.copy(o).addScaledVector(u,-b).normalize()})}function At(){const{vertices:a,faces:t}=ot(0),r=a.map(()=>new Set),s=[],u=(n,o)=>a[n].clone().lerp(a[o],1/3).normalize();t.forEach(([n,o,c])=>{r[n].add(o).add(c),r[o].add(c).add(n),r[c].add(n).add(o);const h=a[n].clone().add(a[o]).add(a[c]).normalize();s.push({center:h,corners:[u(n,o),u(o,n),u(o,c),u(c,o),u(c,n),u(n,c)],part:0})});const e=[];for(const n of s){if(e.includes(n))continue;const o=s.reduce((c,h)=>n.center.dot(h.center)<n.center.dot(c.center)?h:c);e.push(n,o)}for(let n=0;n<10;n++)e[n*2+n%2].part=2+n;a.forEach((n,o)=>{s.push({center:n,corners:at(n,Array.from(r[o],c=>u(o,c))),part:1})});for(const n of s){const{corners:o}=n;n.edge=o.flatMap((c,h)=>Array.from({length:5},(p,v)=>c.clone().lerp(o[(h+1)%o.length],v/5).normalize()))}const i=new A;return nt(s,[.24,.48,.7,.86,.94,.976,1],({center:n},o,c,h,p,v)=>{h.copy(n).lerp(o,c).normalize();const d=Math.max(0,(c-.94)/.06);p.copy(h).multiplyScalar(1-.012*d**2),i.copy(h).multiplyScalar(n.dot(h)).sub(n).normalize(),v.copy(h).addScaledVector(i,.4*d).normalize()})}function Ne(a,t){const r=new Float32Array(a.attributes.position.count*2);for(let s=0;s<r.length;s+=2)r[s]=t;return a.setAttribute("bodyPart",new Ae(r,2)),a}function St(){const t=[Ne(Se(je,72).rotateX(Math.PI/2),0)],r=(e,i)=>{const n=new gt(e.map(c=>new A(...c))),o=Ne(new wt(n,14,i,7),1);o.attributes.uv.array.fill(0),t.push(o)},s=(e,i)=>Math.sqrt((1-i*i)**1.38-e*e);for(const e of[-.036,.036])r([-.4,-.25,0,.25,.4].map(i=>[e,s(e,i)+.009,i]),.014);for(let e=0;e<8;e++){const i=(e-3.5)*.091;r([[-.14,s(-.14,i)-.015,i-.014],[-.09,s(-.09,i)+.015,i-.009],[0,s(0,i)+.03,i],[.09,s(.09,i)+.015,i+.009],[.14,s(.14,i)-.015,i+.014]],.018)}const u=ct(t);for(const e of t)e.dispose();return u}function Ft(){const r=new Uint8Array(262144),s=new Float32Array(324*2);let u=41327;for(let i=0;i<s.length;i++)u=Math.imul(u,1664525)+1013904223>>>0,s[i]=.23+.54*u/2**32;for(let i=0;i<256;i++)for(let n=0;n<256;n++){const o=n*18/256,c=i*18/256,h=Math.floor(o),p=Math.floor(c);let v=4,d=4;for(let m=p-1;m<=p+1;m++)for(let b=h-1;b<=h+1;b++){const M=2*((m+18)%18*18+(b+18)%18),y=(b+s[M]-o)**2+(m+s[M+1]-c)**2;y<v?(d=v,v=y):y<d&&(d=y)}const l=Math.min(1,(Math.sqrt(d)-Math.sqrt(v))*5),f=(i*256+n)*4;r[f]=r[f+1]=r[f+2]=Math.round(52+190*(1-(1-l)**2)),r[f+3]=255}const e=new Ke(r,256,256);return e.wrapS=e.wrapT=pt,e.repeat.set(5,2.5),e.magFilter=dt,e.minFilter=ht,e.generateMipmaps=!0,e.needsUpdate=!0,e}function kt(){if(typeof document>"u")return new Ke(new Uint8Array(4),1,1);const a=document.createElement("canvas");a.width=a.height=512;const t=a.getContext("2d");t.translate(256,256),t.rotate(-.31),t.fillStyle="#fff";for(let r=0;r<2;r++)t.fillRect(-100,-38,143,6),t.fillRect(-91,-50,91,4),t.beginPath(),t.moveTo(45,-38),t.lineTo(102,-58),t.lineTo(76,-38),t.fill(),t.rotate(Math.PI);return t.fillRect(79,9,24,4),t.fillRect(79,17,15,3),t.textAlign="center",t.font="italic 900 32px sans-serif",t.fillText("REBELSMITH",0,5,230),t.font="bold 12px sans-serif",t.fillText("F L I G H T   D I S C",0,23),new vt(a)}const Pt={golf:`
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
    float print=texture2D(uPrint,vec2(.5)+vLocal.xz*.55).a*top*(1.-smoothstep(.43,.47,r));
    float angle=atan(vLocal.z,vLocal.x)+.31+(r-.66)*2.2;
    float sector=mod(angle,6.2831853)*1.5915494;
    float segment=1.-smoothstep(.28,.37,abs(fract(sector)-.5));
    float band=markBand(r-.66,.043,uMarks[int(clamp(floor(sector),0.,9.))])*segment;
    float lip=markBand(vLocal.y+.48,.036,1.)*smoothstep(.96,.99,r);
    diffuseColor.rgb=mix(plastic,markInk(uTint),max(lip*.48,max(print,band*top)));
  `};function Tt(a,t){const r=new Ye({color:16777215,roughness:{golf:.39,soccer:.48,football:.74,frisbee:.32}[a],...a==="football"?{bumpMap:t.uLeather.value,bumpScale:.045}:{}});return r.customProgramCacheKey=()=>a,r.onBeforeCompile=s=>{Object.assign(s.uniforms,t),s.vertexShader=`
      attribute vec2 bodyPart;
      varying vec3 vLocal;
      varying vec2 vPart;
    `+s.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      vLocal=position;
      vPart=bodyPart;
    `),s.fragmentShader=`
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
      int footballMark(int i) {return int[10](${bt.join(",")})[i];}
    `+s.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
`+Pt[a])},r}function Ct(a){const t=a==="golf"?zt():a==="soccer"?At():a==="football"?St():Ne(Se(Ge,112),0),r={uTint:{value:new H},uGrowth:{value:0},uMarks:{value:new Float32Array(10)},uPrint:{value:a==="frisbee"?kt():null},uLeather:{value:a==="football"?Ft():null}},s=Tt(a,r),u=new ke(t,s);u.name=a+" body",u.castShadow=u.receiveShadow=!0;const e=new _e({transparent:!0,depthWrite:!1,blending:qe,toneMapped:!1,uniforms:{uHot:{value:new H},uFlash:{value:0}},vertexShader:`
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
    `}),i=a==="frisbee"?Se(Ge,80):a==="football"?Se(je,40).rotateX(Math.PI/2):new ut(1,40,24),n=new ke(i,e);n.name=a+" hit glow",n.scale.setScalar(a==="frisbee"?1.024:1.03),n.renderOrder=7;const o=new Xe;return o.add(u,n),{group:o,skin:s,uniforms:r,shell:n,profile:a==="football"?je:a==="frisbee"?Ge:null}}const xe=220,R=260,Ve=8,be=["#ff6a13","#ff2f4f","#e61fa8","#8a35ff","#2f6bff","#00b8d9","#14c97a","#b6e600","#ffc400","#fff4d6"].map(a=>new H(a)),We={wood:[.55,.36,.18],leaf:[.22,.5,.1],steel:[.55,.58,.62],sheet:[.75,.77,.8],plastic:[.85,.85,.88],glass:[.7,.9,1],concrete:[.62,.6,.57],brick:[.6,.24,.16],stone:[.55,.53,.5],rubber:[.1,.1,.1],net:[.6,.62,.64],cloth:[.8,.6,.5]},pe=new H(.46,1,.012),Lt=[.46,1,.012],ze=new A(0,1,0),me=new A(0,0,1),j=(a,t,r)=>Math.max(t,Math.min(r,a)),Fe=a=>a*a*(3-2*a);function It(a){const t=new $e(new xt(1),new Ye({roughness:.55}),xe),r=Array.from({length:xe},(h,p)=>({x:0,y:0,z:0,vx:0,vy:0,vz:0,size:0,t:0,life:1,angle:p*2.4,spin:6+p%7})),s=new Pe,u=new J,e=new A,i=new A,n=new A,o=new H;t.instanceColor=new et(new Float32Array(xe*3).fill(1),3),t.instanceMatrix.setUsage($),Object.assign(t,{frustumCulled:!1,visible:!1,count:0,name:"projectile motes"}),a.add(t);let c=0;return{add(h,p,v,d,l,f,m,b,M){if(c===xe)return;const y=r[c++];y.x=h,y.y=p,y.z=v,y.vx=d,y.vy=l,y.vz=f,y.size=m,y.t=0,y.life=M,y.tone=b},clear(){c=t.count=0,t.visible=!1},update(h,p){let v=0;for(let d=0;d<c;){const l=r[d];l.t+=h;const f=l.t/l.life;if(f>=1){r[d]=r[--c],r[c]=l,v++;continue}l.vy-=5*h,l.x+=l.vx*h,l.y+=l.vy*h,l.z+=l.vz*h;const m=f<.25?0:Fe((f-.25)/.75)**1.4;e.set(l.x+(p.x-l.x)*m,l.y+(p.y-l.y)*m,l.z+(p.z-l.z)*m),u.setFromAxisAngle(n.set(Math.sin(l.angle),.6,Math.cos(l.angle)).normalize(),l.t*l.spin),s.compose(e,u,i.setScalar(l.size*(1-.75*m)*Math.min(1,f*9))),t.setMatrixAt(d,s),t.setColorAt(d,o.setRGB(l.tone[0],l.tone[1],l.tone[2])),d++}return t.count=c,t.visible=c>0,c&&(t.instanceMatrix.needsUpdate=t.instanceColor.needsUpdate=!0),v}}}function Ot(a,t){const r=new Ze,s=R*2,u=[],e=new Float32Array(s*3),i=new Float32Array(s*3),n=new Float32Array(s*3),o=new Float32Array(R*6);for(let f=0;f<R-1;f++)u.push(f*2,f*2+1,f*2+2,f*2+1,f*2+3,f*2+2);r.setAttribute("position",new Ae(e,3).setUsage($)),r.setAttribute("along",new Ae(i,3).setUsage($)),r.setAttribute("edge",new Ae(n,3).setUsage($)),r.setIndex(u);const c={value:pe.clone()},h=new _e({transparent:!0,depthWrite:!1,side:tt,forceSinglePass:!0,toneMapped:!1,uniforms:{uColour:c,uFlat:{value:t}},vertexShader:`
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
    `}),p=new ke(r,h);Object.assign(p,{frustumCulled:!1,visible:!1,renderOrder:8,name:"projectile trail"}),a.add(p);let v=0,d=0,l=!1;return{uColour:c,clear(){v=d=0,l=!1,p.visible=!1},add(f,m,b,M,y,x){const k=Math.hypot(M,y);if(t&&k<.3)return;const P=(v+d-1)%R*6;if(d&&Math.hypot(f-o[P],m-o[P+1],b-o[P+2])<Math.max(t?.12:.018,x*.16))return;const I=(v+d)%R*6;o[I]=f,o[I+1]=m,o[I+2]=b,o[I+3]=x,o[I+4]=t?-y/k:0,o[I+5]=t?M/k:0,d===R?v=(v+1)%R:d++,l=!0},draw(){if(l&&(l=!1,p.visible=d>1,!!p.visible)){for(let f=0;f<d;f++){const m=(v+f)%R*6,b=(v+Math.max(0,f-1))%R*6,M=(v+Math.min(d-1,f+1))%R*6;for(let y=0;y<2;y++){const x=(f*2+y)*3;e[x]=o[m],e[x+1]=o[m+1],e[x+2]=o[m+2],i[x]=t?o[m+4]:o[M]-o[b],i[x+1]=t?0:o[M+1]-o[b+1],i[x+2]=t?o[m+5]:o[M+2]-o[b+2],n[x]=o[m+3],n[x+1]=y?1:-1,n[x+2]=.08+.92*f/(d-1)}}r.attributes.position.needsUpdate=r.attributes.along.needsUpdate=r.attributes.edge.needsUpdate=!0,r.setDrawRange(0,(d-1)*6)}}}}function Ut(a){const t=new Je(.86,1,80),r=new et(new Float32Array(Ve),1).setUsage($);t.setAttribute("pulseOpacity",r);const s={value:pe.clone()},u=new _e({transparent:!0,depthWrite:!1,side:tt,forceSinglePass:!0,blending:qe,toneMapped:!1,uniforms:{uColour:s},vertexShader:`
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
    `}),e=new $e(t,u,Ve);e.instanceMatrix.setUsage($),Object.assign(e,{frustumCulled:!1,visible:!1,count:0,renderOrder:9,name:"projectile growth pulses"}),a.add(e);const i=Array.from({length:Ve},()=>({t:1,life:.4,from:1,to:2,power:1})),n=new Pe,o=new A,c=new J;let h=0;return{uColour:s,add(p,v,d,l=.42,f=0){const m=i[h];h=(h+1)%i.length,m.t=-f,m.life=l,m.from=p,m.to=p*v,m.power=d},update(p,v,d){c.setFromUnitVectors(me,d);let l=0;for(let f=0;f<i.length;f++){const m=i[f];if(m.t>=m.life)continue;m.t+=p;const b=m.t/m.life;b<0||b>=1||(n.compose(v,c,o.setScalar(m.from+(m.to-m.from)*(1-(1-b)**2.4))),e.setMatrixAt(l,n),r.setX(l++,(1-b)**1.6*m.power))}e.count=l,e.visible=l>0,l&&(e.instanceMatrix.needsUpdate=r.needsUpdate=!0)},clear(){for(const p of i)p.t=p.life;e.count=0,e.visible=!1}}}function Et(a,t){const r=t.id??"frisbee",s=r==="frisbee",u=r==="football",e=new Xe,{group:i,skin:n,uniforms:o,shell:c,profile:h}=Ct(r),p=It(a),v=Ot(a,s),d=Ut(a);i.matrixAutoUpdate=!1,e.add(i);const l=new ke(new Je(.86,1,64).rotateX(-Math.PI/2),new Mt({color:"#76ff03",transparent:!0,opacity:.8,toneMapped:!1,depthWrite:!1,depthTest:!1,fog:!1}));l.renderOrder=9,a.add(e,l),e.visible=l.visible=c.visible=!1;const f=s?Re/2:t.radius,m=g=>Math.max(0,t.level??Math.log2(lt(g))),b=g=>j(Math.floor(g+.001),0,10),M=new A,y=new A,x=new A,k=new A,P=new A,I=new A,Te=new A,N=new J,T=new J,ee=new J,rt=new J,De=new Pe,st=new Pe,te=new H,Ce=new H,oe=o.uMarks.value;let _=Math.log2(t.width??f),Q=0,Le=0,L=0,D=0,de=0,he=0,ae=0,ve=NaN,Ie=0,ne=0,re=1/0,se=0,W=1;function ye(g){if(P.copy(g).multiplyScalar(W).addScaledVector(y,g.dot(y)*se),P.applyQuaternion(rt.copy(T).invert()).multiply(Te),!h)return P.length();const w=u?-P.z:-P.y,O=u?Math.hypot(P.x,P.y):Math.hypot(P.x,P.z);let B=0;for(let S=0;S<h.length;S++)B=Math.max(B,h[S][0]*O+h[S][1]*w);return B}function Oe(g){const w=Math.min(be.length-1,Math.floor(g)),O=Math.min(be.length-1,w+1);te.copy(be[w]).lerp(be[O],Fe(j((g-w-.4)/.6,0,1))),o.uTint.value.copy(te),o.uGrowth.value=Fe(j(g,0,1)),Ce.copy(pe).lerp(te,.48),n.emissive.copy(Ce).multiplyScalar(Math.min(1.05,L)*(s?.24:.16)),c.material.uniforms.uHot.value.copy(Ce),c.material.uniforms.uFlash.value=Math.min(.8,L*.78),c.visible=L>.008,v.uColour.value.copy(pe).lerp(te,.3),d.uColour.value.copy(pe).lerp(te,.29)}return Oe(m(t.diameter??Re)),{body:e,trail:v,get shown(){return 2**_},show(g){e.visible=g,g||(l.visible=!1,v.clear(),p.clear(),d.clear())},set(g){_=Math.log2(t.width??f),Q=L=D=de=Le=ae=0,T.identity(),ve=NaN,Ie=0,re=1/0;const w=m(t.diameter??g);he=b(w),oe.fill(0),oe.fill(1,0,he),Oe(w),p.clear(),d.clear()},broke({x:g,y:w,z:O,q:B,gain:S,matter:ie,tall:le,vx:ce,vz:ge}){const F=t.width??f,we=Math.round(3+13*B*Math.min(1,S*14)),q=We[ie]??We.concrete;if(L=Math.min(1.4,L+.25+B),D=Math.min(.5,D+.12+.25*B),!!S){for(let G=0;G<we;G++){const U=Math.random()*Math.PI*2,X=F*(.5+Math.random()),C=Math.cos(U),V=Math.sin(U);p.add(g+C*F*.3,w+(Math.random()-.3)*Math.min(le,F*1.5),O+V*F*.3,ce*.55+C*X*3.4,F*(2+4*Math.random()),ge*.55+V*X*3.4,F*(.05+.075*Math.random()),G%3?q:Lt,.4+.28*Math.random())}Q+=S*9,d.add(F*1.02,1.5+S*7,.35+S*4.5)}},blocked(g){D=Math.min(.7,D+.15+g*.03),L=Math.max(L,.2)},update(g,w,O,B,S,ie=null){const le=t.width??f,ce=Math.log2(le),ge=Math.min(g,.05)/4;for(let z=0;z<4;z++)Q+=(300*(ce-_)-15*Q)*ge,_+=Q*ge;_=j(_,ce-1.2,ce+.8);const F=2**_,we=F/le,q=m(t.diameter??Re),G=Math.max(.12,2**(-q/2)),U=w.mode==="air",X=I.set(w.vx,w.vy,w.vz).length();x.set(ie?.nx??w.nx??0,ie?.ny??w.ny??1,ie?.nz??w.nz??0).normalize(),y.copy(X>.02?I:me).normalize(),se=X>.02?j(Q*.043,-.22,.36):0,W=1-se*.34;const C=1+se-W;se=C;const V=y.x,K=y.y,Y=y.z;De.set(W+C*V*V,C*V*K,C*V*Y,0,C*V*K,W+C*K*K,C*K*Y,0,C*V*Y,C*K*Y,W+C*Y*Y,0,0,0,0,1);const E=t.radius*we;if(Te.set(s||u?F:E,E,u?(t.length??le*3.294)*we/2:s?F:E),ae+=((S?1:0)-ae)*Math.min(1,g*(S?4:20)),D*=Math.exp(-3.2*g),s){const z=U&&!w.bounces&&O;k.set(z?O[0]:x.x,z?O[1]:x.y,z?O[2]:x.z).normalize(),N.setFromUnitVectors(ze,k),de+=g*26*Math.max(.3,G),ee.setFromAxisAngle(M.set(Math.cos(de),0,Math.sin(de)),D*.5),e.quaternion.slerp(N.multiply(ee),Math.min(1,g*14)),Le+=g*(U?30:w.mode==="roll"?9:2.2*ae)*G,T.copy(e.quaternion).multiply(N.setFromAxisAngle(ze,Le))}else if(u&&U&&!w.bounces&&X>.02)M.copy(me).applyQuaternion(T),T.premultiply(N.setFromUnitVectors(M,y)).multiply(ee.setFromAxisAngle(me,g*43*G));else if(u&&w.mode==="rest")M.copy(me).applyQuaternion(T),k.copy(M).addScaledVector(x,-M.dot(x)),k.lengthSq()<1e-5&&k.set(1,0,0).applyQuaternion(T),N.setFromUnitVectors(M,k.normalize()),T.premultiply(ee.identity().slerp(N,1-Math.exp(-5*g))).normalize();else if(w.mode!=="rest"){const z=U?ze:x;M.crossVectors(z,I);const Z=M.length();if(Z>.02){if(M.multiplyScalar(1/Z),U){const fe=Z/E,Me=u?Math.max(1.6,Math.min(24,fe)*G):(w.spin?-j(w.spin,-45,45):Math.min(42,fe))*G;T.premultiply(N.setFromAxisAngle(M,Me*g))}else{const fe=Z*g,Me=u?j(Math.ceil(fe/Math.max(.001,E)*3),1,16):1;for(let Qe=0;Qe<Me;Qe++){const it=ye(z);T.premultiply(N.setFromAxisAngle(M,fe/(Me*Math.max(.001,it))))}}T.normalize()}}s||e.quaternion.copy(T),i.matrix.makeRotationFromQuaternion(ee.copy(e.quaternion).invert()).multiply(De).multiply(st.makeRotationFromQuaternion(T)).scale(Te),i.matrixWorldNeedsUpdate=!0,e.position.set(w.x,w.y,w.z);const ue=w.y-t.radius;if(!U)ne=ue,re=0,e.position.y=ne+ye(x)/Math.max(.25,x.y);else if(w.bounces>Ie&&(ne=Number.isFinite(ve)?Math.min(ue,ve):ue,re=0),re+=g,re<.11){const z=ye(ze),Z=1-Fe(j((ue-ne)/Math.max(.06,t.radius*.48),0,1));e.position.y=Math.max(ne+z,w.y+(z-t.radius)*Z)}ve=ue,Ie=w.bounces;const Ee=j(B.position.distanceTo(e.position)*.0042/E*(s?E/F:1),1,30);e.scale.setScalar(Ee),U||(e.position.y+=(Ee-1)*ye(x)),s&&(e.position.y+=ae*(.42+.05*Math.sin(performance.now()/520))*2**(q/2));const He=p.update(g,e.position),Ue=b(q);if(He&&(L=Math.min(1.4,L+He*.045)),Ue>he){for(let z=0;z<3;z++)d.add(F*1.02,2.6+z*.8,.95-z*.2,.6,z*.09);L=1.4}he=Ue,s||(k.copy(y),k.y+=.33,k.normalize()),d.update(g,e.position,k),L*=Math.exp(-4.2*g),Oe(q);for(let z=0;z<oe.length;z++)oe[z]+=((z<Ue?1:0)-oe[z])*Math.min(1,g*7);l.visible=S,S&&(l.scale.setScalar(Math.max(F,.1)*(1.5+.1*Math.sin(performance.now()/260))),l.position.set(w.x,w.y-t.radius+.03*Math.max(1,F*2),w.z)),v.draw()}}}export{Et as createDiscView};
