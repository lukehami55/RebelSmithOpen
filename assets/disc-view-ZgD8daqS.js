import{S as De,g as vt}from"./main-BoX1h4u-.js";import{m as yt}from"./BufferGeometryUtils-CpcpK3DE.js";import{h as X,b as Ie,aT as Ue,aU as tt,b3 as gt,G as ot,m as Ce,b5 as Mt,g as wt,aM as at,R as xt,r as bt,o as zt,aZ as At,y as nt,br as Ft,V as A,c as rt,F as Ee,bl as St,bk as kt,bN as it,M as Oe,Q as re,I as st,bO as Pt,k as lt,aS as se,z as ct}from"./three.core-BBrhtGRr.js";import"./preload-helper-PPVm8Dsz.js";import"./setup-D-cEIX5I.js";import"./settings-CbWVOwax.js";import"./mvt-tags-CRcQTc6o.js";import"./three.module-DH7d95lX.js";import"./settings-BB7oZA3H.js";import"./projectiles-CFWNn46J.js";import"./charge-CjlJ_5De.js";import"./shapes-CAoFBWxw.js";import"./matter-CkKPYLDu.js";import"./world-Dg4HEM19.js";import"./water-query-DKqYxE7J.js";import"./clip-wide-xS-W2vKu.js";import"./_commonjsHelpers-CqkleIqs.js";import"./environment-D0HRJmcx.js";import"./season-variants-CKoVeaPO.js";import"./scheduler-Dno9bSKr.js";import"./minimap-R7LI19yi.js";import"./math-BQTE1j3f.js";const We=[[0,.18],[.6,.19],[.86,.08],[.9,-.23],[.915,-.62],[.953,-.76],[.987,-.69],[1,-.49],[.985,-.24],[.952,.035],[.9,.2],[.83,.33],[.74,.41],[.62,.46],[.5,.48],[.32,.495],[0,.5]],Qe=Array.from({length:57},(a,e)=>{const r=Math.PI*e/56;return[e===56?0:Math.sin(r)**1.38,-Math.cos(r)]}),Ct=[4,5,3,6,2,7,1,8,0,9];function Te(a,e){const r=new Mt(a.map(([t,s])=>new wt(t,s)),e),i=r.attributes.normal,f=a.length-1;for(let t=0;t<=e;t++)i.setXYZ(t*a.length,0,-1,0),i.setXYZ(t*a.length+f,0,1,0);return r}function ut(a){const e=new Ft(1,a),r=e.attributes.position,i=[],f=[],t=new Map,s=new A;for(let n=0;n<r.count;n+=3){const o=[];for(let l=n;l<n+3;l++){s.fromBufferAttribute(r,l);const v=[s.x,s.y,s.z].map(p=>Math.round(p*1e6)).join(",");t.has(v)||(t.set(v,i.length),i.push(s.clone().normalize())),o.push(t.get(v))}f.push(o)}return e.dispose(),{vertices:i,faces:f}}function ft(a,e){const r=e[0].clone().addScaledVector(a,-e[0].dot(a)).normalize(),i=new A().crossVectors(a,r);return e.sort((f,t)=>Math.atan2(f.dot(i),f.dot(r))-Math.atan2(t.dot(i),t.dot(r)))}function mt(a,e,r){const i=[],f=[],t=[],s=[],n=new A,o=new A,l=new A,v=(y,h,c)=>{r(y,h,c,n,o,l);const u=i.length/3;return i.push(o.x,o.y,o.z),f.push(l.x,l.y,l.z),t.push(y.part,c),u};for(const y of a){const{edge:h}=y,c=h.length,u=v(y,h[0],0);for(let m=0;m<e.length;m++){const x=i.length/3;for(const z of h)v(y,z,e[m]);for(let z=0;z<c;z++){const g=x+z,b=x+(z+1)%c;m===0?s.push(u,g,b):s.push(g-c,g,b,b,b-c,g-c)}}}const p=new rt;return p.setIndex(s),p.setAttribute("position",new Ee(i,3)),p.setAttribute("normal",new Ee(f,3)),p.setAttribute("bodyPart",new Ee(t,2)),p}function Tt(){const{vertices:a,faces:e}=ut(5),r=a.map(t=>({center:t,corners:[],part:0}));for(const t of e){const s=a[t[0]].clone().add(a[t[1]]).add(a[t[2]]).normalize();for(const n of t)r[n].corners.push(s)}for(const t of r){const{center:s,corners:n}=t;ft(s,n),t.edge=n.flatMap((o,l)=>[o,o.clone().add(n[(l+1)%n.length]).normalize()]),t.radius=.94*Math.min(...t.edge.map(o=>s.distanceTo(o)))}const i=.0095,f=new A;return mt(r,[.46,.78,.99,1],(t,s,n,o,l,v)=>{const{center:p,radius:y}=t,h=n===1?1:n*y/p.distanceTo(s);o.copy(p).lerp(s,h).normalize();const c=o.distanceTo(p),u=Math.min(1,c/y),m=i*(.5+.5*Math.cos(Math.PI*u)),x=i*Math.PI*.5*Math.sin(Math.PI*u)/y;f.copy(o).multiplyScalar(p.dot(o)).sub(p).normalize(),l.copy(o).multiplyScalar(1-m),v.copy(o).addScaledVector(f,-x).normalize()})}function Lt(){const{vertices:a,faces:e}=ut(0),r=a.map(()=>new Set),i=[],f=(n,o)=>a[n].clone().lerp(a[o],1/3).normalize();e.forEach(([n,o,l])=>{r[n].add(o).add(l),r[o].add(l).add(n),r[l].add(n).add(o);const v=a[n].clone().add(a[o]).add(a[l]).normalize();i.push({center:v,corners:[f(n,o),f(o,n),f(o,l),f(l,o),f(l,n),f(n,l)],part:0})});const t=[];for(const n of i){if(t.includes(n))continue;const o=i.reduce((l,v)=>n.center.dot(v.center)<n.center.dot(l.center)?v:l);t.push(n,o)}for(let n=0;n<10;n++)t[n*2+n%2].part=2+n;a.forEach((n,o)=>{i.push({center:n,corners:ft(n,Array.from(r[o],l=>f(o,l))),part:1})});for(const n of i){const{corners:o}=n;n.edge=o.flatMap((l,v)=>Array.from({length:5},(p,y)=>l.clone().lerp(o[(v+1)%o.length],y/5).normalize()))}const s=new A;return mt(i,[.24,.48,.7,.86,.94,.976,1],({center:n},o,l,v,p,y)=>{v.copy(n).lerp(o,l).normalize();const h=Math.max(0,(l-.94)/.06);p.copy(v).multiplyScalar(1-.012*h**2),s.copy(v).multiplyScalar(n.dot(v)).sub(n).normalize(),y.copy(v).addScaledVector(s,.4*h).normalize()})}function qe(a,e){const r=new Float32Array(a.attributes.position.count*2);for(let i=0;i<r.length;i+=2)r[i]=e;return a.setAttribute("bodyPart",new Ce(r,2)),a}function It(){const e=[qe(Te(Qe,72).rotateX(Math.PI/2),0)],r=(t,s)=>{const n=new St(t.map(l=>new A(...l))),o=qe(new kt(n,14,s,7),1);o.attributes.uv.array.fill(0),e.push(o)},i=(t,s)=>Math.sqrt((1-s*s)**1.38-t*t);for(const t of[-.036,.036])r([-.4,-.25,0,.25,.4].map(s=>[t,i(t,s)+.009,s]),.014);for(let t=0;t<8;t++){const s=(t-3.5)*.091;r([[-.14,i(-.14,s)-.015,s-.014],[-.09,i(-.09,s)+.015,s-.009],[0,i(0,s)+.03,s],[.09,i(.09,s)+.015,s+.009],[.14,i(.14,s)-.015,s+.014]],.018)}const f=yt(e);for(const t of e)t.dispose();return f}function Ot(){const r=new Uint8Array(262144),i=new Float32Array(324*2);let f=41327;for(let s=0;s<i.length;s++)f=Math.imul(f,1664525)+1013904223>>>0,i[s]=.23+.54*f/2**32;for(let s=0;s<256;s++)for(let n=0;n<256;n++){const o=n*18/256,l=s*18/256,v=Math.floor(o),p=Math.floor(l);let y=4,h=4;for(let m=p-1;m<=p+1;m++)for(let x=v-1;x<=v+1;x++){const z=2*((m+18)%18*18+(x+18)%18),g=(x+i[z]-o)**2+(m+i[z+1]-l)**2;g<y?(h=y,y=g):g<h&&(h=g)}const c=Math.min(1,(Math.sqrt(h)-Math.sqrt(y))*5),u=(s*256+n)*4;r[u]=r[u+1]=r[u+2]=Math.round(52+190*(1-(1-c)**2)),r[u+3]=255}const t=new at(r,256,256);return t.wrapS=t.wrapT=xt,t.repeat.set(5,2.5),t.magFilter=bt,t.minFilter=zt,t.generateMipmaps=!0,t.needsUpdate=!0,t}function Ut(){if(typeof document>"u")return new at(new Uint8Array(4),1,1);const a=document.createElement("canvas");a.width=a.height=512;const e=a.getContext("2d");e.translate(256,256),e.rotate(-.31),e.fillStyle="#fff";for(let r=0;r<2;r++)e.fillRect(-100,-38,143,6),e.fillRect(-91,-50,91,4),e.beginPath(),e.moveTo(45,-38),e.lineTo(102,-58),e.lineTo(76,-38),e.fill(),e.rotate(Math.PI);return e.fillRect(79,9,24,4),e.fillRect(79,17,15,3),e.textAlign="center",e.font="italic 900 32px sans-serif",e.fillText("REBELSMITH",0,5,230),e.font="bold 12px sans-serif",e.fillText("F L I G H T   D I S C",0,23),new At(a)}const Rt={golf:`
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
  `};function Gt(a,e){const r=new nt({color:16777215,roughness:{golf:.39,soccer:.48,football:.74,frisbee:.32}[a],...a==="football"?{bumpMap:e.uLeather.value,bumpScale:.045}:{}});return r.customProgramCacheKey=()=>a,r.onBeforeCompile=i=>{Object.assign(i.uniforms,e),i.vertexShader=`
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
      int footballMark(int i) {return int[10](${Ct.join(",")})[i];}
    `+i.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
`+Rt[a])},r}function Bt(a){const e=a==="golf"?Tt():a==="soccer"?Lt():a==="football"?It():qe(Te(We,112),0),r={uTint:{value:new X},uGrowth:{value:0},uMarks:{value:new Float32Array(10)},uPrint:{value:a==="frisbee"?Ut():null},uLeather:{value:a==="football"?Ot():null}},i=Gt(a,r),f=new Ie(e,i);f.name=a+" body",f.castShadow=f.receiveShadow=!0;const t=new Ue({transparent:!0,depthWrite:!1,blending:tt,toneMapped:!1,uniforms:{uHot:{value:new X},uFlash:{value:0}},vertexShader:`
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
    `}),s=a==="frisbee"?Te(We,80):a==="football"?Te(Qe,40).rotateX(Math.PI/2):new gt(1,40,24),n=new Ie(s,t);n.name=a+" hit glow",n.scale.setScalar(a==="frisbee"?1.024:1.03),n.renderOrder=7;const o=new ot;return o.add(f,n),{group:o,skin:i,uniforms:r,shell:n,profile:a==="football"?Qe:a==="frisbee"?We:null}}const Se=220,V=260,He=8,ke=["#ff6a13","#ff2f4f","#e61fa8","#8a35ff","#2f6bff","#00b8d9","#14c97a","#b6e600","#ffc400","#fff4d6"].map(a=>new X(a)),et={wood:[.55,.36,.18],leaf:[.22,.5,.1],steel:[.55,.58,.62],sheet:[.75,.77,.8],plastic:[.85,.85,.88],glass:[.7,.9,1],concrete:[.62,.6,.57],brick:[.6,.24,.16],stone:[.55,.53,.5],rubber:[.1,.1,.1],net:[.6,.62,.64],cloth:[.8,.6,.5]},ie=new X(.46,1,.012),Vt=[.46,1,.012],Pe=new A(0,1,0),we=new A(0,0,1),_=(a,e,r)=>Math.max(e,Math.min(r,a)),Le=a=>a*a*(3-2*a);function _t(a){const e=new st(new Pt(1),new nt({roughness:.55}),Se),r=Array.from({length:Se},(v,p)=>({x:0,y:0,z:0,vx:0,vy:0,vz:0,size:0,t:0,life:1,angle:p*2.4,spin:6+p%7})),i=new Oe,f=new re,t=new A,s=new A,n=new A,o=new X;e.instanceColor=new lt(new Float32Array(Se*3).fill(1),3),e.instanceMatrix.setUsage(se),Object.assign(e,{frustumCulled:!1,visible:!1,count:0,name:"projectile motes"}),a.add(e);let l=0;return{add(v,p,y,h,c,u,m,x,z){if(l===Se)return;const g=r[l++];g.x=v,g.y=p,g.z=y,g.vx=h,g.vy=c,g.vz=u,g.size=m,g.t=0,g.life=z,g.tone=x},clear(){l=e.count=0,e.visible=!1},update(v,p){let y=0;for(let h=0;h<l;){const c=r[h];c.t+=v;const u=c.t/c.life;if(u>=1){r[h]=r[--l],r[l]=c,y++;continue}c.vy-=5*v,c.x+=c.vx*v,c.y+=c.vy*v,c.z+=c.vz*v;const m=u<.25?0:Le((u-.25)/.75)**1.4;t.set(c.x+(p.x-c.x)*m,c.y+(p.y-c.y)*m,c.z+(p.z-c.z)*m),f.setFromAxisAngle(n.set(Math.sin(c.angle),.6,Math.cos(c.angle)).normalize(),c.t*c.spin),i.compose(t,f,s.setScalar(c.size*(1-.75*m)*Math.min(1,u*9))),e.setMatrixAt(h,i),e.setColorAt(h,o.setRGB(c.tone[0],c.tone[1],c.tone[2])),h++}return e.count=l,e.visible=l>0,l&&(e.instanceMatrix.needsUpdate=e.instanceColor.needsUpdate=!0),y}}}function jt(a,e){const r=new rt,i=V*2,f=[],t=new Float32Array(i*3),s=new Float32Array(i*3),n=new Float32Array(i*3),o=new Float32Array(V*6);for(let u=0;u<V-1;u++)f.push(u*2,u*2+1,u*2+2,u*2+1,u*2+3,u*2+2);r.setAttribute("position",new Ce(t,3).setUsage(se)),r.setAttribute("along",new Ce(s,3).setUsage(se)),r.setAttribute("edge",new Ce(n,3).setUsage(se)),r.setIndex(f);const l={value:ie.clone()},v=new Ue({transparent:!0,depthWrite:!1,side:ct,forceSinglePass:!0,toneMapped:!1,uniforms:{uColour:l,uFlat:{value:e}},vertexShader:`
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
    `}),p=new Ie(r,v);Object.assign(p,{frustumCulled:!1,visible:!1,renderOrder:8,name:"projectile trail"}),a.add(p);let y=0,h=0,c=!1;return{uColour:l,clear(){y=h=0,c=!1,p.visible=!1},add(u,m,x,z,g,b){const T=Math.hypot(z,g);if(e&&T<.3)return;const L=(y+h-1)%V*6;if(h&&Math.hypot(u-o[L],m-o[L+1],x-o[L+2])<Math.max(e?.12:.018,b*.16))return;const S=(y+h)%V*6;o[S]=u,o[S+1]=m,o[S+2]=x,o[S+3]=b,o[S+4]=e?-g/T:0,o[S+5]=e?z/T:0,h===V?y=(y+1)%V:h++,c=!0},draw(){if(c&&(c=!1,p.visible=h>1,!!p.visible)){for(let u=0;u<h;u++){const m=(y+u)%V*6,x=(y+Math.max(0,u-1))%V*6,z=(y+Math.min(h-1,u+1))%V*6;for(let g=0;g<2;g++){const b=(u*2+g)*3;t[b]=o[m],t[b+1]=o[m+1],t[b+2]=o[m+2],s[b]=e?o[m+4]:o[z]-o[x],s[b+1]=e?0:o[z+1]-o[x+1],s[b+2]=e?o[m+5]:o[z+2]-o[x+2],n[b]=o[m+3],n[b+1]=g?1:-1,n[b+2]=.08+.92*u/(h-1)}}r.attributes.position.needsUpdate=r.attributes.along.needsUpdate=r.attributes.edge.needsUpdate=!0,r.setDrawRange(0,(h-1)*6)}}}}function Nt(a){const e=new it(.86,1,80),r=new lt(new Float32Array(He),1).setUsage(se);e.setAttribute("pulseOpacity",r);const i={value:ie.clone()},f=new Ue({transparent:!0,depthWrite:!1,side:ct,forceSinglePass:!0,blending:tt,toneMapped:!1,uniforms:{uColour:i},vertexShader:`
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
    `}),t=new st(e,f,He);t.instanceMatrix.setUsage(se),Object.assign(t,{frustumCulled:!1,visible:!1,count:0,renderOrder:9,name:"projectile growth pulses"}),a.add(t);const s=Array.from({length:He},()=>({t:1,life:.4,from:1,to:2,power:1})),n=new Oe,o=new A,l=new re;let v=0;return{uColour:i,add(p,y,h,c=.42,u=0){const m=s[v];v=(v+1)%s.length,m.t=-u,m.life=c,m.from=p,m.to=p*y,m.power=h},update(p,y,h){l.setFromUnitVectors(we,h);let c=0;for(let u=0;u<s.length;u++){const m=s[u];if(m.t>=m.life)continue;m.t+=p;const x=m.t/m.life;x<0||x>=1||(n.compose(y,l,o.setScalar(m.from+(m.to-m.from)*(1-(1-x)**2.4))),t.setMatrixAt(c,n),r.setX(c++,(1-x)**1.6*m.power))}t.count=c,t.visible=c>0,c&&(t.instanceMatrix.needsUpdate=r.needsUpdate=!0)},clear(){for(const p of s)p.t=p.life;t.count=0,t.visible=!1}}}function uo(a,e){const r=e.id??"frisbee",i=r==="frisbee",f=r==="football",t=new ot,{group:s,skin:n,uniforms:o,shell:l,profile:v}=Bt(r),p=_t(a),y=jt(a,i),h=Nt(a);s.matrixAutoUpdate=!1,t.add(s);const c={value:1},u=new Ie(new it(.86,1,96).rotateX(-Math.PI/2),new Ue({transparent:!0,depthWrite:!1,depthTest:!1,toneMapped:!1,uniforms:{uFill:c,uColour:{value:ie.clone()}},vertexShader:`
      varying vec2 vAt;
      void main() {vAt=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,fragmentShader:`
      uniform float uFill;
      uniform vec3 uColour;
      varying vec2 vAt;
      void main() {
        float turn=fract(atan(vAt.x,-vAt.y)/6.2831853+1.);
        float edge=fwidth(turn)*1.5,done=uFill>=1.?1.:1.-smoothstep(uFill-edge,uFill+edge,turn);
        gl_FragColor=vec4(uColour*mix(.55,1.,done),mix(.1,.95,done));
      }
    `}));u.renderOrder=9,a.add(t,u),t.visible=u.visible=l.visible=!1;const m=i?De/2:e.radius,x=d=>Math.max(0,e.level??Math.log2(vt(d))),z=d=>_(Math.floor(d+.001),0,10),g=new A,b=new A,T=new A,L=new A,S=new A,Re=new A,Ge=new A,D=new re,O=new re,Z=new re,pt=new re,Xe=new Oe,ht=new Oe,le=new X,Be=new X,ce=o.uMarks.value;let H=Math.log2(e.width??m),K=0,Ve=0,G=0,Y=0,xe=0,$=0,ue=null,fe=0,Ze=0,be=0,E=0,j=0;const Ke=(d,M,P)=>{const I=Math.hypot(d,M);if(I<1e-6)return;E+=-M/I*P,j+=d/I*P;const F=Math.hypot(E,j);F>.3&&(E*=.3/F,j*=.3/F)};let ze=NaN,_e=0,me=0,pe=1/0,he=0,J=1;function Ae(d){if(S.copy(d).multiplyScalar(J).addScaledVector(b,d.dot(b)*he),S.applyQuaternion(pt.copy(O).invert()).multiply(Ge),!v)return S.length();const M=f?-S.z:-S.y,P=f?Math.hypot(S.x,S.y):Math.hypot(S.x,S.z);let I=0;for(let F=0;F<v.length;F++)I=Math.max(I,v[F][0]*P+v[F][1]*M);return I}function je(d){const M=Math.min(ke.length-1,Math.floor(d)),P=Math.min(ke.length-1,M+1);le.copy(ke[M]).lerp(ke[P],Le(_((d-M-.4)/.6,0,1))),o.uTint.value.copy(le),o.uGrowth.value=Le(_(d,0,1)),Be.copy(ie).lerp(le,.48),n.emissive.copy(Be).multiplyScalar(Math.min(1.05,Y)*(i?.24:.16)),l.material.uniforms.uHot.value.copy(Be),l.material.uniforms.uFlash.value=Math.min(.8,Y*.78),l.visible=Y>.008,y.uColour.value.copy(ie).lerp(le,.3),h.uColour.value.copy(ie).lerp(le,.29)}return je(x(e.diameter??De)),{body:t,trail:y,get shown(){return 2**H},show(d){t.visible=d,d||(u.visible=!1,y.clear(),p.clear(),h.clear())},set(d){H=Math.log2(e.width??m),K=G=Y=E=j=Ve=$=0,O.identity(),ze=NaN,_e=0,pe=1/0;const M=x(e.diameter??d);xe=z(M),ce.fill(0),ce.fill(1,0,xe),je(M),p.clear(),h.clear()},broke({x:d,y:M,z:P,q:I,gain:F,matter:de,tall:ve,vx:ee,vz:ye}){const C=e.width??m,Fe=Math.round(3+13*I*Math.min(1,F*14)),te=et[de]??et.concrete;if(G=Math.min(1.4,G+.25+I),Ke(ee,ye,.03+.16*Math.min(1,I)),!!F){for(let W=0;W<Fe;W++){const B=Math.random()*Math.PI*2,oe=C*(.5+Math.random()),U=Math.cos(B),N=Math.sin(B);p.add(d+U*C*.3,M+(Math.random()-.3)*Math.min(ve,C*1.5),P+N*C*.3,ee*.55+U*oe*3.4,C*(2+4*Math.random()),ye*.55+N*oe*3.4,C*(.05+.075*Math.random()),W%3?te:Vt,.4+.28*Math.random())}K+=F*9,h.add(C*1.02,1.5+F*7,.35+F*4.5)}},ready(d){ue=d===null?null:Math.max(0,Math.min(1,d))},lift(d){Ze=d},get raised(){return be},launch(){$=be=0},blocked(d,M=0,P=0){Ke(M,P,Math.min(.3,.06+d*.02)),G=Math.max(G,.2)},update(d,M,P,I,F,de=null){const ve=e.width??m,ee=Math.log2(ve),ye=Math.min(d,.05)/4;for(let w=0;w<4;w++)K+=(300*(ee-H)-15*K)*ye,H+=K*ye;H=_(H,ee-1.2,ee+.8);const C=2**H,Fe=C/ve,te=x(e.diameter??De),W=Math.max(.12,2**(-te/2)),B=M.mode==="air",oe=Re.set(M.vx,M.vy,M.vz).length();T.set(de?.nx??M.nx??0,de?.ny??M.ny??1,de?.nz??M.nz??0).normalize(),b.copy(oe>.02?Re:we).normalize(),he=oe>.02?_(K*.043,-.22,.36):0,J=1-he*.34;const U=1+he-J;he=U;const N=b.x,ae=b.y,ne=b.z;Xe.set(J+U*N*N,U*N*ae,U*N*ne,0,U*N*ae,J+U*ae*ae,U*ae*ne,0,U*N*ne,U*ae*ne,J+U*ne*ne,0,0,0,0,1);const Q=e.radius*Fe;Ge.set(i||f?C:Q,Q,f?(e.length??ve*3.294)*Fe/2:i?C:Q),$+=((F?1:0)-$)*Math.min(1,d*(F?4:20));{const w=Math.exp(-3.2*d/(e.pace??1)),k=d*26/(e.pace??1),R=Math.cos(k)*w,q=Math.sin(k)*w,Me=E;E=Me*R-j*q,j=Me*q+j*R}if(i){const w=B&&!M.bounces&&P;L.set(w?P[0]:T.x,w?P[1]:T.y,w?P[2]:T.z).normalize(),D.setFromUnitVectors(Pe,L);const k=Math.hypot(E,j);k>1e-5?Z.setFromAxisAngle(g.set(E/k,0,j/k),k):Z.identity(),t.quaternion.slerp(D.multiply(Z),Math.min(1,d*14)),Ve+=d*(B?30:M.mode==="roll"?9:2.2*$)*W,O.copy(t.quaternion).multiply(D.setFromAxisAngle(Pe,Ve))}else if(f&&B&&!M.bounces&&oe>.02)g.copy(we).applyQuaternion(O),O.premultiply(D.setFromUnitVectors(g,b)).multiply(Z.setFromAxisAngle(we,d*43*W));else if(f&&M.mode==="rest")g.copy(we).applyQuaternion(O),L.copy(g).addScaledVector(T,-g.dot(T)),L.lengthSq()<1e-5&&L.set(1,0,0).applyQuaternion(O),D.setFromUnitVectors(g,L.normalize()),O.premultiply(Z.identity().slerp(D,1-Math.exp(-5*d))).normalize();else if(M.mode!=="rest"){const w=B?Pe:T;g.crossVectors(w,Re);const k=g.length();if(k>.02){if(g.multiplyScalar(1/k),B){const R=k/Q,q=f?Math.max(1.6,Math.min(24,R)*W):(M.spin?-_(M.spin,-45,45):Math.min(42,R))*W;O.premultiply(D.setFromAxisAngle(g,q*d))}else{const R=k*d,q=f?_(Math.ceil(R/Math.max(.001,Q)*3),1,16):1;for(let Me=0;Me<q;Me++){const dt=Ae(w);O.premultiply(D.setFromAxisAngle(g,R/(q*Math.max(.001,dt))))}}O.normalize()}}i||t.quaternion.copy(O),s.matrix.makeRotationFromQuaternion(Z.copy(t.quaternion).invert()).multiply(Xe).multiply(ht.makeRotationFromQuaternion(O)).scale(Ge),s.matrixWorldNeedsUpdate=!0,t.position.set(M.x,M.y,M.z);const ge=M.y-e.radius;if(!B)me=ge,pe=0,t.position.y=me+Ae(T)/Math.max(.25,T.y);else if(M.bounces>_e&&(me=Number.isFinite(ze)?Math.min(ge,ze):ge,pe=0),pe+=d,pe<.11){const w=Ae(Pe),k=1-Le(_((ge-me)/Math.max(.06,e.radius*.48),0,1));t.position.y=Math.max(me+w,M.y+(w-e.radius)*k)}ze=ge,_e=M.bounces;const Ye=I.position.distanceTo(t.position),$e=_(Ye*(.0042+.0028*_((Ye-150)/400,0,1))/Q*(i?Q/C:1),1,30);t.scale.setScalar($e),B||(t.position.y+=($e-1)*Ae(T)),be=i||f?$*(Ze+.05*Math.sin(performance.now()/520)*2**(te/2)):0,t.position.y+=be;const Je=p.update(d,t.position),Ne=z(te);if(Je&&(G=Math.min(1.4,G+Je*.045)),Ne>xe){for(let w=0;w<3;w++)h.add(C*1.02,2.6+w*.8,.95-w*.2,.6,w*.09);G=1.4}xe=Ne,i||(L.copy(b),L.y+=.33,L.normalize()),h.update(d,t.position,L),G*=Math.exp(-4.2*d),Y+=(G-Y)*Math.min(1,d*16),je(te);for(let w=0;w<ce.length;w++)ce[w]+=((w<Ne?1:0)-ce[w])*Math.min(1,d*7);if(u.visible=ue!==null,u.visible){c.value=ue,fe=ue>=1?fe+d:0;const w=fe>0&&fe<.35?Math.sin(fe/.35*Math.PI)*.12:0,k=ue>=1?.1*Math.sin(performance.now()/260):0;u.scale.setScalar(Math.max(C,.1)*(1.5+k+w)),u.position.set(M.x,M.y-e.radius+.03*Math.max(1,C*2),M.z);const R=I.matrixWorld.elements;u.rotation.y=Math.atan2(R[8],R[10])}y.draw()}}}export{uo as createDiscView};
