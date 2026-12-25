import{d as g,c as G,s as c}from"./math-Bz02kmtk.js";import{M as A,C as F,S as z,V as B,D as b,G as U,P as D}from"./three.module-MkPMV_0n.js";const L=3400,P=460,W=60,R=14,V=`
uniform vec3 uBase;uniform float uWide,uTall;varying vec2 vAt;
void main(){
  vec2 to=normalize(cameraPosition.xz-uBase.xz+1e-4);
  vec3 p=uBase+vec3(-to.y,0.,to.x)*position.x*uWide+vec3(0.,(position.y*(uTall+${W}.)-${W}.),0.);
  vAt=vec2(position.x*2.,(p.y-uBase.y)/uTall);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`,j=`
uniform float uShow,uTime,uThrough;varying vec2 vAt;
void main(){
  float u=abs(vAt.x),core=1.-smoothstep(.14,.46,u),edge=1.-smoothstep(.2,1.,u),up=max(vAt.y,0.);
  // A dark sleeve keeps the light readable against a bright sky; the light itself carries it at night.
  vec3 c=mix(vec3(.004,.016,.002),vec3(.3,1.,.02),smoothstep(0.,.55,core));
  float a=max(core*.95,edge*edge*.5)*smoothstep(-.012,.004,vAt.y)*(1.-smoothstep(.3,1.,up))*(.93+.07*sin(up*34.-uTime*1.6));
  gl_FragColor=vec4(c,a*uShow*uThrough);
  #include <colorspace_fragment>
}`;function O(x,C){const p=new B,l={uBase:{value:p},uWide:{value:4},uTall:{value:P},uShow:{value:0},uTime:{value:0}},w=(a,m,i)=>{const u=new A(new D(1,1).translate(0,.5,0),new z({transparent:!0,depthWrite:!1,depthTest:i,fog:!1,toneMapped:!1,side:b,uniforms:{...l,uThrough:{value:a}},vertexShader:V,fragmentShader:j}));return u.frustumCulled=!1,u.renderOrder=m,u},s=new A(new F(5,5,1,40,1,!0).translate(0,.5,0),new z({transparent:!0,depthWrite:!1,fog:!1,toneMapped:!1,side:b,uniforms:{uShow:{value:0},uBase:{value:new B}},vertexShader:"uniform vec3 uBase;varying float vUp;void main(){vUp=position.y;vec3 p=uBase+vec3(position.x,position.y*4.4-1.8,position.z);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}",fragmentShader:`uniform float uShow;varying float vUp;void main(){float a=pow(max(0.,1.-vUp),1.7);gl_FragColor=vec4(vec3(.3,1.,.02),a*.6*uShow);
#include <colorspace_fragment>
}`}));s.frustumCulled=!1,s.renderOrder=8;const t=new U;t.name="Waypoint",t.visible=!1,t.add(w(.2,7,!1),w(1,8,!0),s),x.add(t);let v=0,e=null,M=0;return{group:t,update(a,m,i,u,E){const f=i&&!i.hidden;if(i&&(e=i),v=g(v,f?1:0,f?3.2:4.5,a),!e||!f&&v<.012){t.visible=!1,i||(e=null);return}if((M-=a)<=0||e.y===null){M=.4;const y=C.groundAt(e.x,e.z);y?(e.want=y.y,e.sure||(e.y=y.y,e.trust===void 0&&(e.trust=1)),e.sure=!0):e.y===null&&(e.y=u.y-1,e.sure=!1,e.trust=0)}const h=e.sure;h&&(e.y=g(e.y,e.want,2,a));const d=e.y,o=m.position,S=e.x-o.x,T=e.z-o.z,r=Math.hypot(S,T)||1,n=Math.min(1,L/r);p.set(o.x+S*n,o.y+(d-o.y)*n,o.z+T*n),e.trust=g(e.trust??0,h?1:0,1.5,a),e.trust<.999&&(p.y+=(o.y-Math.max(2,o.y-u.y+1.5)*n-p.y)*(1-e.trust));const _=2*Math.tan(m.fov*Math.PI/360)/innerHeight*r*n;l.uWide.value=Math.max(3.2,_*R*2),l.uTall.value=Math.max(P*(.45+.55*c(60,900,r)),r*n*.34),l.uTime.value=E,l.uShow.value=v*G(0+c(9,62,Math.hypot(r,Math.max(0,o.y-d-40))),0,1),s.material.uniforms.uBase.value.set(e.x,d,e.z),s.material.uniforms.uShow.value=h?v*(1-c(120,260,r))*(.25+.75*c(4,13,r)):0,s.visible=s.material.uniforms.uShow.value>.01,t.visible=!0},dispose(){x.remove(t),t.traverse(a=>{a.geometry?.dispose(),a.material?.dispose()})}}}export{O as createBeacon};
