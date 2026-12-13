import * as T from 'three';

// A tileable turbulent field with several scales packed into the mip chain.
// Smoke and flame sample the same eddies, at different heights and speeds.
function turbulence() {
  let seed=137;
  const pixels=new Uint8Array(128*128);
  for(let i=0;i<pixels.length;i++) pixels[i]=(seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>24;
  const noise=new T.DataTexture(pixels,128,128,T.RedFormat);
  noise.wrapS=noise.wrapT=T.RepeatWrapping;
  noise.magFilter=T.LinearFilter;noise.minFilter=T.LinearMipMapLinearFilter;
  noise.generateMipmaps=true;noise.needsUpdate=true;
  return noise;
}

const field=/* glsl */`
uniform sampler2D noiseMap;
uniform float clock;
varying vec2 tex;
varying float phase;
varying float salt;
float curl(vec2 p) {
  vec2 st=(floor(p)+.5+smoothstep(0.,1.,fract(p)))/128.;
  return texture2D(noiseMap,st).r;
}
float plume(vec2 p) {
  return .54*curl(p)+.27*curl(p*2.17)+.13*curl(p*4.55)+.06*curl(p*9.1);
}
`;
const billow=/* glsl */`
void main() {
  vec2 p=tex*2.-1.;
  float distance2=dot(p,p);
  if(distance2>1.) discard;
  float spin=salt*31.+phase*1.72;
  vec2 q=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*p;
  float turbulence=plume(q*3.6+vec2(19.*salt,-clock*.36));
  float smoke=1.-smoothstep(.0,.94,distance2+.85*(.55-turbulence));
  float fade=smoothstep(0.,.085,phase)*(1.-smoothstep(.48,1.,phase));
  vec3 soot=mix(vec3(.009,.009,.012),vec3(.108,.097,.093),turbulence*turbulence);
  soot+=vec3(.67,.074,.007)*pow(1.-phase,12.)*(.8+.2*cos(clock*6.7));
  gl_FragColor=vec4(soot,fade*smoke*(.61-.21*phase)*(1.-smoothstep(.73,1.,distance2)));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;
const tongues=/* glsl */`
void main() {
  vec2 p=vec2(tex.x*2.-1.,tex.y);
  float t=clock*(2.8+salt*.79);
  vec2 q=p*vec2(2.2,3.5)+vec2(salt*31.,-t);
  float wind=plume(q*.69)-.5;
  float fuel=plume(q+vec2(wind*2.,0.));
  float x=p.x+wind*.45-p.y*.09;
  float heat=1.-abs(x)-p.y*1.33+.94*(fuel-.45)+.21*sin(t*3.+salt*34.);
  float alpha=smoothstep(0.,.4,heat)*smoothstep(0.,.21,p.y)*(1.-smoothstep(.65,.98,abs(p.x)))*(1.-smoothstep(.65,1.,p.y));
  vec3 color=mix(vec3(2.6,.115,.009),vec3(4.6,1.42,.071),smoothstep(.2,.65,heat));
  color=mix(color,vec3(5.,3.4,.9),smoothstep(.74,1.15,heat));
  gl_FragColor=vec4(color,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export function engineFire(parent) {
  const clock={value:0},noiseMap={value:turbulence()};
  function sheet(smoke,count) {
    const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));
    g.instanceCount=count;
    g.setAttribute('seed',new T.InstancedBufferAttribute(Float32Array.from({length:count},(_,i)=>i/count),1));
    const m=new T.ShaderMaterial({
      uniforms:{clock,noiseMap},transparent:true,depthWrite:false,
      vertexShader:`
        uniform float clock;
        attribute float seed;
        varying vec2 tex;
        varying float phase;
        varying float salt;
        void main() {
          salt=fract(seed*13.71);tex=uv;
          phase=fract(seed+clock*.108);
          float k=phase;
          float a=seed*191.+clock*.63;
          ${smoke?`
            vec3 p=vec3(sin(a)*(.43+.88*k),1.31+13.3*k,2.02+cos(a)*(.35+.68*k));
            vec4 center=modelMatrix*vec4(p,1.);
            center.x+=6.4*k*k;center.z+=1.23*k;
            vec4 v=viewMatrix*center;
            v.xy+=position.xy*(1.69+6.8*k);
          `:`
            vec3 p=vec3((seed-.44)*1.58,.66,2.02+.47*sin(38.*seed));
            vec4 v=modelViewMatrix*vec4(p,1.);
            v.xy+=vec2(position.x*(1.04+.54*salt),uv.y*(1.58+salt*1.33+.16*sin(a*6.)));
          `}
          gl_Position=projectionMatrix*v;
        }`,
      fragmentShader:field+(smoke?billow:tongues),
    });
    const mesh=new T.Mesh(g,m);
    mesh.frustumCulled=false;mesh.renderOrder=smoke?1:2;
    mesh.name=smoke?'Windborne soot':'Engine fire';parent.add(mesh);
  }
  sheet(true,26);sheet(false,7);
  const g=new T.BufferGeometry();
  const points=Float32Array.from({length:3*102},(_,i)=>Math.abs(Math.sin((i+1)*7.941)*128.2)%1);
  g.setAttribute('position',new T.BufferAttribute(points,3));
  const m=new T.ShaderMaterial({
    uniforms:{clock},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      uniform float clock;
      varying float heat;
      void main(){
        float t=fract(position.z+clock*(.26+.31*position.x)),a=position.x*95.+clock*2.;
        vec3 p=vec3(position.y*1.62-.81+.29*sin(a+t*11.),1.1+t*(2.+position.x*5.),2.19+.52*cos(a));
        vec4 center=modelMatrix*vec4(p,1.);center.x+=t*t*2.24;
        vec4 v=viewMatrix*center;
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp(28./max(1.,-v.z),1.,4.);
        heat=(1.-t)*(.62+.38*sin(a*4.));
      }`,
    fragmentShader:`
      varying float heat;
      void main(){
        gl_FragColor=vec4(1.,.44,.12,heat*(1.-smoothstep(.18,.5,length(gl_PointCoord-.5))));
      }`,
  });
  const sparks=new T.Points(g,m);
  sparks.frustumCulled=false;sparks.renderOrder=3;parent.add(sparks);
  return {clock,dispose(){noiseMap.value.dispose();}};
}
