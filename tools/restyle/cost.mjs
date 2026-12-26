// cost.mjs : what the learned look would cost in WebGL2 at 1920 x 1080: the same passes with made-up numbers, timed by drawing many frames.
import {turn,browser} from './common.mjs';import os from 'node:os';try{os.setPriority(10)}catch{}
await turn();const b=await browser(),c=await b.newContext({viewport:{width:640,height:360}}),p=await c.newPage();p.on('console',m=>console.log(m.text()));await p.goto('about:blank');
console.log(JSON.stringify(await p.evaluate(async()=>{
  const cv=document.createElement('canvas'),gl=cv.getContext('webgl2',{antialias:false});gl.getExtension('EXT_color_buffer_float');gl.getExtension('OES_texture_float_linear');
  const info=gl.getExtension('WEBGL_debug_renderer_info'),out={gpu:info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):'?'};
  const V='#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(p,0,1);}';
  const prog=f=>{const P=gl.createProgram();for (const [t,s] of [[gl.VERTEX_SHADER,V],[gl.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;precision highp sampler3D;\n'+f]]){const S=gl.createShader(t);gl.shaderSource(S,s);gl.compileShader(S);if(!gl.getShaderParameter(S,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(S);gl.attachShader(P,S);}gl.linkProgram(P);return P;};
  const target=(w,h,n)=>{const T=[],F=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,F);for(let i=0;i<n;i++){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA16F,w,h);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,t,0);T.push(t);}gl.drawBuffers(T.map((_,i)=>gl.COLOR_ATTACHMENT0+i));return {w,h,T,F};};
  let seed=1;const R=()=>{seed=(seed*16807)%2147483647;return ((seed/2147483647-.5)*.3).toFixed(4);},M=()=>`mat4(${Array.from({length:16},R)})`;
  // One convolution: a groups of four in, b groups of four out, 3 x 3.
  const conv=(a,b,step,first)=>prog(`uniform sampler2D s[${a}];${Array.from({length:b},(_,i)=>`layout(location=${i}) out vec4 o${i};`).join('')}
    void main(){ivec2 p=ivec2(gl_FragCoord.xy)*${step};${Array.from({length:b},(_,i)=>`vec4 v${i}=vec4(${R()});`).join('')}vec4 t;
    ${Array.from({length:a},(_,k)=>Array.from({length:9},(_,n)=>`t=texelFetch(s[${k}],p+ivec2(${n%3-1},${(n/3|0)-1}),0);${Array.from({length:b},(_,i)=>`v${i}+=${M()}*t;`).join('')}`).join('\n')).join('\n')}
    ${Array.from({length:b},(_,i)=>`o${i}=max(v${i},v${i}*.1)${!first&&a===b&&step===1?`+texelFetch(s[${i}],p,0)`:''};`).join('')}}`);
  const pass=(P,src,dst)=>()=>{gl.useProgram(P);src.T.slice(0,8).forEach((t,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);});const l=gl.getUniformLocation(P,'s[0]');if(l)gl.uniform1iv(l,src.T.map((_,i)=>i));gl.bindFramebuffer(gl.FRAMEBUFFER,dst.F);gl.viewport(0,0,dst.w,dst.h);gl.drawArrays(gl.TRIANGLES,0,3);};
  const W=1920,H=1080,frame=target(W,H,1),end=target(W,H,1),low=target(256,144,3),d1=target(128,72,3),d2=target(64,36,6),d3=target(32,18,6),d4=target(16,9,8);
  const small=[pass(conv(3,3,2,1),low,d1),pass(conv(3,6,2,1),d1,d2),pass(conv(6,6,2,1),d2,d3),pass(conv(6,8,2,1),d3,d4),pass(conv(8,8,1,1),d4,target(16,9,8))];
  const T3=[0,1,2].map(()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_3D,t);gl.texStorage3D(gl.TEXTURE_3D,1,gl.RGBA16F,16,9,8);gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);return t;});
  const SP=prog(`uniform sampler2D f;uniform sampler3D a,b,c;out vec4 o;void main(){vec4 x=vec4(texelFetch(f,ivec2(gl_FragCoord.xy),0).rgb,1);vec3 u=vec3(gl_FragCoord.xy/vec2(${W},${H}),dot(x.rgb,vec3(.3,.5,.2)));o=vec4(dot(texture(a,u),x),dot(texture(b,u),x),dot(texture(c,u),x),1);}`);
  const slice=()=>{gl.useProgram(SP);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,frame.T[0]);['f','a','b','c'].forEach((n,i)=>gl.uniform1i(gl.getUniformLocation(SP,n),i));T3.forEach((t,i)=>{gl.activeTexture(gl.TEXTURE1+i);gl.bindTexture(gl.TEXTURE_3D,t);});gl.bindFramebuffer(gl.FRAMEBUFFER,end.F);gl.viewport(0,0,W,H);gl.drawArrays(gl.TRIANGLES,0,3);T3.forEach((t,i)=>{gl.activeTexture(gl.TEXTURE1+i);gl.bindTexture(gl.TEXTURE_3D,null);});};
  const h=[0,1].map(()=>target(W/2,H/2,4)),layer=conv(4,4,1,0),first=conv(4,4,1,1),last=conv(4,3,1,1),o3=target(W/2,H/2,3);
  const fine=[pass(first,h[1],h[0]),pass(layer,h[0],h[1]),pass(layer,h[1],h[0]),pass(layer,h[0],h[1]),pass(last,h[1],o3)];
  const px=new Float32Array(4),sync=()=>{gl.bindFramebuffer(gl.FRAMEBUFFER,end.F);gl.readPixels(0,0,1,1,gl.RGBA,gl.FLOAT,px);};
  const time=(name,L,n)=>{const r=[];for(let k=0;k<7;k++){sync();const t=performance.now();for(let i=0;i<n;i++){for(const f of L)f();slice();}sync();r.push((performance.now()-t)/n);}r.sort((a,b)=>a-b);out[name]=+r[3].toFixed(3);};
  time('look-up alone',[],300);time('smooth look (network + look-up)',small,200);time('smooth look + fine detail',[...small,...fine],60);out.error=gl.getError();return out;
}),null,1));await b.close();process.exit(0);
