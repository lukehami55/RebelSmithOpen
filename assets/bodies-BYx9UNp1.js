import{m as _}from"./BufferGeometryUtils-svtMUTUV.js";import{i as x,M as S,S as j,aW as E,b2 as O,G as D,q as A,b7 as H,h as N,aP as C,R as X,v as q,s as U,a$ as W,J as F,br as Y,V as w,d as Z,F as P,bl as K,bk as $}from"./three.core-Z6Ewh_Fg.js";const L=[[0,.18],[.6,.19],[.86,.08],[.9,-.23],[.915,-.62],[.953,-.76],[.987,-.69],[1,-.49],[.985,-.24],[.952,.035],[.9,.2],[.83,.33],[.74,.41],[.62,.46],[.5,.48],[.32,.495],[0,.5]],z=Array.from({length:57},(e,t)=>{const s=Math.PI*t/56;return[t===56?0:Math.sin(s)**1.38,-Math.cos(s)]}),J=[4,5,3,6,2,7,1,8,0,9];function k(e,t){const s=new H(e.map(([a,r])=>new N(a,r)),t),l=s.attributes.normal,c=e.length-1;for(let a=0;a<=t;a++)l.setXYZ(a*e.length,0,-1,0),l.setXYZ(a*e.length+c,0,1,0);return s}function G(e){const t=new Y(1,e),s=t.attributes.position,l=[],c=[],a=new Map,r=new w;for(let n=0;n<s.count;n+=3){const u=[];for(let o=n;o<n+3;o++){r.fromBufferAttribute(s,o);const f=[r.x,r.y,r.z].map(i=>Math.round(i*1e6)).join(",");a.has(f)||(a.set(f,l.length),l.push(r.clone().normalize())),u.push(a.get(f))}c.push(u)}return t.dispose(),{vertices:l,faces:c}}function B(e,t){const s=t[0].clone().addScaledVector(e,-t[0].dot(e)).normalize(),l=new w().crossVectors(e,s);return t.sort((c,a)=>Math.atan2(c.dot(l),c.dot(s))-Math.atan2(a.dot(l),a.dot(s)))}function I(e,t,s){const l=[],c=[],a=[],r=[],n=new w,u=new w,o=new w,f=(m,d,p)=>{s(m,d,p,n,u,o);const h=l.length/3;return l.push(u.x,u.y,u.z),c.push(o.x,o.y,o.z),a.push(m.part,p),h};for(const m of e){const{edge:d}=m,p=d.length,h=f(m,d[0],0);for(let v=0;v<t.length;v++){const g=l.length/3;for(const b of d)f(m,b,t[v]);for(let b=0;b<p;b++){const y=g+b,M=g+(b+1)%p;v===0?r.push(h,y,M):r.push(y-p,y,M,M,M-p,y-p)}}}const i=new Z;return i.setIndex(r),i.setAttribute("position",new P(l,3)),i.setAttribute("normal",new P(c,3)),i.setAttribute("bodyPart",new P(a,2)),i}function Q(){const{vertices:e,faces:t}=G(5),s=e.map(a=>({center:a,corners:[],part:0}));for(const a of t){const r=e[a[0]].clone().add(e[a[1]]).add(e[a[2]]).normalize();for(const n of a)s[n].corners.push(r)}for(const a of s){const{center:r,corners:n}=a;B(r,n),a.edge=n.flatMap((u,o)=>[u,u.clone().add(n[(o+1)%n.length]).normalize()]),a.radius=.94*Math.min(...a.edge.map(u=>r.distanceTo(u)))}const l=.0095,c=new w;return I(s,[.46,.78,.99,1],(a,r,n,u,o,f)=>{const{center:i,radius:m}=a,d=n===1?1:n*m/i.distanceTo(r);u.copy(i).lerp(r,d).normalize();const p=u.distanceTo(i),h=Math.min(1,p/m),v=l*(.5+.5*Math.cos(Math.PI*h)),g=l*Math.PI*.5*Math.sin(Math.PI*h)/m;c.copy(u).multiplyScalar(i.dot(u)).sub(i).normalize(),o.copy(u).multiplyScalar(1-v),f.copy(u).addScaledVector(c,-g).normalize()})}function R(e=!1){const{vertices:t,faces:s}=G(0),l=t.map(()=>new Set),c=[],a=(o,f)=>t[o].clone().lerp(t[f],1/3).normalize();s.forEach(([o,f,i])=>{l[o].add(f).add(i),l[f].add(i).add(o),l[i].add(o).add(f);const m=t[o].clone().add(t[f]).add(t[i]).normalize();c.push({center:m,corners:[a(o,f),a(f,o),a(f,i),a(i,f),a(i,o),a(o,i)],part:0})});const r=[];for(const o of c){if(r.includes(o))continue;const f=c.reduce((i,m)=>o.center.dot(m.center)<o.center.dot(i.center)?m:i);r.push(o,f)}for(let o=0;o<10;o++)r[o*2+o%2].part=2+o;t.forEach((o,f)=>{c.push({center:o,corners:B(o,Array.from(l[f],i=>a(f,i))),part:1})});const n=e?2:5;for(const o of c){const{corners:f}=o;o.edge=f.flatMap((i,m)=>Array.from({length:n},(d,p)=>i.clone().lerp(f[(m+1)%f.length],p/n).normalize()))}const u=new w;return I(c,e?[.55,.93,1]:[.24,.48,.7,.86,.94,.976,1],({center:o},f,i,m,d,p)=>{m.copy(o).lerp(f,i).normalize();const h=Math.max(0,(i-.94)/.06);d.copy(m).multiplyScalar(1-.012*h**2),u.copy(m).multiplyScalar(o.dot(m)).sub(o).normalize(),p.copy(m).addScaledVector(u,.4*h).normalize()})}function T(e,t){const s=new Float32Array(e.attributes.position.count*2);for(let l=0;l<s.length;l+=2)s[l]=t;return e.setAttribute("bodyPart",new A(s,2)),e}function V(e=!1){const s=[T(k(e?z.filter((r,n)=>n%2===0):z,e?32:72).rotateX(Math.PI/2),0)],l=(r,n)=>{const u=new K(r.map(f=>new w(...f))),o=T(new $(u,e?5:14,n,e?4:7),1);o.attributes.uv.array.fill(0),s.push(o)},c=(r,n)=>Math.sqrt((1-n*n)**1.38-r*r);for(const r of[-.036,.036])l([-.4,-.25,0,.25,.4].map(n=>[r,c(r,n)+.009,n]),.014);for(let r=0;r<8;r++){const n=(r-3.5)*.091;l([[-.14,c(-.14,n)-.015,n-.014],[-.09,c(-.09,n)+.015,n-.009],[0,c(0,n)+.03,n],[.09,c(.09,n)+.015,n+.009],[.14,c(.14,n)-.015,n+.014]],.018)}const a=_(s);for(const r of s)r.dispose();return a}function ee(){const s=new Uint8Array(262144),l=new Float32Array(324*2);let c=41327;for(let r=0;r<l.length;r++)c=Math.imul(c,1664525)+1013904223>>>0,l[r]=.23+.54*c/2**32;for(let r=0;r<256;r++)for(let n=0;n<256;n++){const u=n*18/256,o=r*18/256,f=Math.floor(u),i=Math.floor(o);let m=4,d=4;for(let v=i-1;v<=i+1;v++)for(let g=f-1;g<=f+1;g++){const b=2*((v+18)%18*18+(g+18)%18),y=(g+l[b]-u)**2+(v+l[b+1]-o)**2;y<m?(d=m,m=y):y<d&&(d=y)}const p=Math.min(1,(Math.sqrt(d)-Math.sqrt(m))*5),h=(r*256+n)*4;s[h]=s[h+1]=s[h+2]=Math.round(52+190*(1-(1-p)**2)),s[h+3]=255}const a=new C(s,256,256);return a.wrapS=a.wrapT=X,a.repeat.set(5,2.5),a.magFilter=q,a.minFilter=U,a.generateMipmaps=!0,a.needsUpdate=!0,a}function te(){if(typeof document>"u")return new C(new Uint8Array(4),1,1);const e=document.createElement("canvas");e.width=e.height=512;const t=e.getContext("2d");t.translate(256,256),t.rotate(-.31),t.fillStyle="#fff";for(let s=0;s<2;s++)t.fillRect(-100,-38,143,6),t.fillRect(-91,-50,91,4),t.beginPath(),t.moveTo(45,-38),t.lineTo(102,-58),t.lineTo(76,-38),t.fill(),t.rotate(Math.PI);return t.fillRect(79,9,24,4),t.fillRect(79,17,15,3),t.textAlign="center",t.font="italic 900 32px sans-serif",t.fillText("REBELSMITH",0,5,230),t.font="bold 12px sans-serif",t.fillText("F L I G H T   D I S C",0,23),new W(e)}const oe={golf:`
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
  `};function ae(e,t){const s=new F({color:16777215,roughness:{golf:.39,soccer:.48,football:.74,frisbee:.32}[e],...e==="football"?{bumpMap:t.uLeather.value,bumpScale:.045}:{}});return s.customProgramCacheKey=()=>e,s.onBeforeCompile=l=>{Object.assign(l.uniforms,t),l.vertexShader=`
      attribute vec2 bodyPart;
      varying vec3 vLocal;
      varying vec2 vPart;
    `+l.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      vLocal=position;
      vPart=bodyPart;
    `),l.fragmentShader=`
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
      int footballMark(int i) {return int[10](${J.join(",")})[i];}
    `+l.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
`+oe[e])},s}function se(e){const t=e.id==="soccer",s=t?R(!0):V(!0),{position:l,bodyPart:c}=s.attributes,a=new Float32Array(l.count*3),r=new x(e.color),n=new x("#f3efe1"),u=new x("#17191c"),o=new x;for(let i=0;i<l.count;i++){const m=c.getX(i);if(t)o.copy(m===1?u:n),c.getY(i)===1&&o.multiplyScalar(.38);else{const d=Math.abs(l.getZ(i));o.copy(m===1||Math.abs(d-.655)<.055?n:r)}o.toArray(a,3*i)}s.deleteAttribute("bodyPart"),s.setAttribute("color",new A(a,3)),s.scale(e.radius,e.radius,t?e.radius:e.length/2);const f=new S(s,new F({vertexColors:!0,roughness:t?.48:.74}));return f.castShadow=f.receiveShadow=!0,f}function le(e){const t=e==="golf"?Q():e==="soccer"?R():e==="football"?V():T(k(L,112),0),s={uTint:{value:new x},uGrowth:{value:0},uMarks:{value:new Float32Array(10)},uPrint:{value:e==="frisbee"?te():null},uLeather:{value:e==="football"?ee():null}},l=ae(e,s),c=new S(t,l);c.name=e+" body",c.castShadow=c.receiveShadow=!0;const a=new j({transparent:!0,depthWrite:!1,blending:E,toneMapped:!1,uniforms:{uHot:{value:new x},uFlash:{value:0}},vertexShader:`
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
    `}),r=e==="frisbee"?k(L,80):e==="football"?k(z,40).rotateX(Math.PI/2):new O(1,40,24),n=new S(r,a);n.name=e+" hit glow",n.scale.setScalar(e==="frisbee"?1.024:1.03),n.renderOrder=7;const u=new D;return u.add(c,n),{group:u,skin:l,uniforms:s,shell:n,profile:e==="football"?z:e==="frisbee"?L:null}}export{le as c,se as m};
