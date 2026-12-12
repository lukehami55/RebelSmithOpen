const H={bonnet:1,boot:2,leftFront:4,rightFront:8,leftRear:16,rightRear:32,screen:64},B=(e,l=0)=>Math.min(1,Math.max(0,e))+2*l,R=`
float wearBurn(float w) {return w-2.*floor(w*.5);}
vec3 wearCrush(vec3 p,vec2 e,vec4 w) {
  if (dot(w,w)<1e-6) return p;
  float burn=wearBurn(w.w);
  float n1=sin(p.x*6.3+p.y*9.1+p.z*2.2)*.6+sin(p.x*13.7-p.y*5.3+p.z*7.9)*.4;
  float n2=sin(p.x*8.9-p.z*6.1+p.y*3.7)*.6+sin(p.y*15.1+p.x*11.3)*.4;
  // Crumple: folds across the crushed end, deeper where the blow came.
  float fold=sin(p.z*17.+n2*2.)*.5+.5;
  float f=w.x*smoothstep(.42,1.,e.x),r=w.y*smoothstep(.42,1.,-e.x);
  float s=abs(w.z)*smoothstep(.5,1.,e.y*sign(w.z))*(1.-e.x*e.x*.8);
  p.z+=-f*(.36+.17*n1)+r*(.33+.15*n1);
  p.y+=(f+r)*(.075*n2-.045)+(f+r)*fold*.05;
  p.x+=-sign(w.z)*s*(.17+.07*n1+.05*fold)+(f+r)*.05*n2;
  // Burnt: the roof sags, panels warp, the body sits down on its rims.
  p+=burn*vec3(.018*n2,.022*n1-.04*smoothstep(.2,.0,abs(e.x))*smoothstep(1.,1.5,p.y),.02*n1);
  p.y-=.07*smoothstep(.55,.95,burn);
  return p;
}
`,F=`
float wearHash(vec3 p) {p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float wearNoise(vec3 p) {
  vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(wearHash(i),wearHash(i+vec3(1,0,0)),f.x),mix(wearHash(i+vec3(0,1,0)),wearHash(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(wearHash(i+vec3(0,0,1)),wearHash(i+vec3(1,0,1)),f.x),mix(wearHash(i+vec3(0,1,1)),wearHash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
bool wearBit(float bits,float b) {return mod(floor(bits/b),2.)>.5;}
// Bare metal where it is crushed; soot, blistered paint, bare steel tempered and rusting where it burned; dark holes where
// a panel or the glass is gone.
void wearSurface(vec3 p,vec2 e,vec4 w,bool glass,inout vec3 c,inout float rough,inout float metal) {
  float burn=w.w-2.*floor(w.w*.5),bits=floor(w.w*.5);
  float n=wearNoise(p*5.3),fine=wearNoise(p*23.);
  vec3 face=normalize(cross(dFdx(p),dFdy(p)));
  float hurt=clamp(w.x*smoothstep(.3,.95,e.x)+w.y*smoothstep(.3,.95,-e.x)+abs(w.z)*smoothstep(.4,1.,e.y*sign(w.z)),0.,1.);
  float scratch=smoothstep(.95-hurt*.5,1.,n*.6+fine*.4+hurt*.25);
  if (bits>.5) { // a panel that came off: what was behind it
    float up=abs(face.y),side=abs(face.x);
    bool bonnet=wearBit(bits,1.) && e.x>.36 && up>.55 && !glass;
    bool boot=wearBit(bits,2.) && e.x<-.5 && up>.55 && !glass;
    float zone=e.x>.05?(e.y>0.?4.:8.):(e.y>0.?16.:32.);
    bool door=wearBit(bits,zone) && abs(e.x)<.5 && side>.65 && abs(e.y)>.82;
    bool screen=wearBit(bits,64.) && glass;
    if (bonnet || boot || door || screen) {
      float block=smoothstep(.45,.7,wearNoise(p*vec3(3.1,6.,3.1)));
      c=door || screen?mix(vec3(.018,.017,.016),vec3(.09,.08,.07),block*(1.-burn)):mix(vec3(.02,.02,.021),vec3(.1,.1,.105),block)*(1.-.6*burn);
      rough=.85;metal=door?0.:.4*block*(1.-burn);
      return;
    }
  }
  if (!glass) {
    c=mix(c,vec3(.17,.165,.16)*(.6+.6*fine),scratch*.85);
    c*=1.-.35*hurt*smoothstep(.4,.8,n);
    rough=mix(rough,.6,hurt*.6);
  } else if (hurt>.25 || burn>.3) {
    float web=smoothstep(.78,.9,wearNoise(p*vec3(31.,31.,31.))+.25*hurt+.4*burn);
    c=mix(c,vec3(.32,.34,.35),web*.8);rough=mix(rough,.55,web);
  }
  if (burn>.001) {
    // Fire goes from the engine and the cabin outward and from below up: where it has been longest, it is furthest on.
    float heat=burn*(1.15-.25*abs(e.x+.15))+(n-.5)*.45+.15*smoothstep(1.4,.4,p.y);
    float soot=smoothstep(.0,.35,heat),blister=smoothstep(.2,.45,heat)*(1.-smoothstep(.45,.7,heat)),bare=smoothstep(.42,.75,heat),rust=smoothstep(.72,1.05,heat);
    float broad=wearNoise(p*vec3(.9,1.3,.7)+7.),streak=wearNoise(p*vec3(6.,1.2,6.));
    // Paint first darkens and bubbles, then is gone: steel blued and straw at the edge of the bare patch, then dull brown and grey.
    c*=1.-.55*soot*smoothstep(.2,.9,1.-p.y*.5);
    c=mix(c,c*.45+vec3(.03,.025,.02),blister*smoothstep(.55,.75,fine));
    vec3 steel=mix(vec3(.21,.2,.19),vec3(.13,.115,.1),broad)*(.85+.2*streak);
    vec3 temper=mix(vec3(.2,.15,.07),vec3(.07,.08,.12),smoothstep(.45,.65,heat));
    steel=mix(temper,steel,smoothstep(.5,.62,heat));
    vec3 brown=mix(vec3(.082,.046,.03),vec3(.118,.11,.102),smoothstep(.15,.85,broad))*(.82+.2*fine+.16*streak);
    steel=mix(steel,brown,rust);
    steel=mix(steel,vec3(.016,.0155,.015),clamp(.6*smoothstep(1.05,.2,p.y)+.3*(n-.35),0.,.8)*soot);
    c=glass?mix(c,vec3(.004),soot):mix(c,steel,bare);
    rough=mix(rough,.95,max(bare,soot*.6));metal*=1.-max(bare,soot*.8);
  }
}
`,a=e=>({edge:.075,bow:.12,crown:.035,clear:.19,tumble:.7,beltIn:.955,roofIn:.09,cladding:0,roofRails:!1,taper:[.15,.75,.12,.7],sill:.1,plates:!0,seats:2,grille:"bars",livery:null,doors:2,...e,end:e.end??e.cargo?.[0]??e.rear,tall:e.cargo?Math.max(e.cargo[3],e.height):e.height}),M={sedan:a({length:4.86,width:1.84,height:1.45,front:2.37,rear:-2.49,axles:[1.41,-1.41],radius:.335,track:1.59,mass:1520,wheel:"five",top:[[-2.49,.78],[-2.46,.95],[-2.38,1.03],[-2.2,1.065],[-1.96,1.075],[-1,1.37],[-.7,1.425],[-.2,1.45],[.15,1.437],[.4,1.395],[1.26,1],[1.36,.975],[1.75,.93],[2.1,.865],[2.27,.8],[2.34,.72],[2.37,.6]],belt:[[-2.49,.8],[-2,.985],[-1.2,.975],[0,.945],[1.2,.925],[2,.84],[2.37,.6]],screen:[1.22,.42],back:[-1.02,-1.9],panes:[[-1.3,-.16],[-.07,.98]],rearCut:.1,light:[.62,.72],tail:[.8,.93],glass:[1.22,.42,-.95,-1.9]}),hatch:a({length:4.15,width:1.78,height:1.45,front:2.1,rear:-2.05,axles:[1.3,-1.32],radius:.325,track:1.54,mass:1290,wheel:"multi",grille:"mesh",top:[[-2.05,.88],[-2.03,1.02],[-1.95,1.1],[-1.62,1.34],[-1.42,1.41],[-1,1.44],[-.4,1.45],[.1,1.44],[.38,1.4],[1.12,.98],[1.22,.95],[1.55,.91],[1.85,.85],[2,.78],[2.07,.7],[2.1,.58]],belt:[[-2.05,.9],[-1.75,1.04],[-1.2,1.02],[-.6,.97],[.2,.94],[1.15,.92],[1.8,.84],[2.1,.58]],screen:[1.1,.4],back:[-1.58,-1.95],panes:[[-1.46,-1.14],[-1.02,-.1],[-.01,.9]],rearCut:.26,light:[.62,.74],tail:[.82,1.04],glass:[1.1,.4,-1.5,-1.95]}),suv:a({length:4.66,width:1.87,height:1.7,front:2.3,rear:-2.36,axles:[1.36,-1.36],radius:.362,track:1.6,mass:1720,wheel:"five",clear:.23,cladding:.07,roofRails:!0,sill:.16,top:[[-2.36,.95],[-2.34,1.1],[-2.28,1.2],[-1.98,1.56],[-1.82,1.635],[-1.3,1.685],[-.5,1.7],[.2,1.685],[.46,1.64],[1.24,1.12],[1.34,1.09],[1.7,1.05],[2,.99],[2.18,.92],[2.26,.83],[2.3,.7]],belt:[[-2.36,.94],[-2.1,1.13],[-.8,1.09],[.2,1.065],[1.2,1.045],[1.9,.95],[2.3,.7]],screen:[1.2,.49],back:[-1.95,-2.26],panes:[[-1.86,-1.26],[-1.17,-.2],[-.1,.96]],rearCut:.18,light:[.75,.87],tail:[.9,1.09],glass:[1.2,.49,-1.85,-2.26]}),pickup:a({length:5.88,width:2.02,height:1.94,front:2.78,rear:-3.1,axles:[1.83,-1.83],radius:.405,track:1.72,mass:2250,wheel:"six",clear:.33,bed:[-3.02,-1.14],tumble:.79,beltIn:.965,taper:[.1,.6,.02,.25],bow:.1,grille:"chrome",sill:.06,cladding:.035,top:[[-3.1,1.12],[-3.085,1.28],[-3,1.31],[-1.15,1.31],[-1.135,1.315],[-1.02,1.83],[-.9,1.9],[-.5,1.935],[.1,1.94],[.55,1.915],[.78,1.86],[1.46,1.33],[1.56,1.295],[2.1,1.265],[2.5,1.21],[2.68,1.12],[2.75,1.02],[2.78,.85]],belt:[[-3.1,1.12],[-2.9,1.27],[-1.1,1.27],[.5,1.24],[1.5,1.22],[2.3,1.14],[2.78,.85]],screen:[1.42,.82],back:[-1.03,-1.13],panes:[[-.93,-.02],[.08,1.16]],rearCut:.03,light:[.87,1.06],tail:[.92,1.24],glass:[1.42,.82,-.9,-1.13]}),van:a({length:5.55,width:2.02,height:2.12,front:2.62,rear:-2.93,axles:[1.68,-1.62],radius:.35,track:1.73,mass:2150,wheel:"steel",clear:.21,panel:!0,tumble:.87,beltIn:.975,taper:[.16,.7,.02,.3],crown:.045,edge:.11,grille:"mesh",doors:1,top:[[-2.93,1.96],[-2.915,2.05],[-2.85,2.1],[-2.4,2.12],[.3,2.12],[.8,2.1],[1.08,2.03],[2.05,1.21],[2.16,1.16],[2.38,1.06],[2.52,.97],[2.59,.87],[2.62,.72]],belt:[[-2.93,1.18],[-.8,1.19],[.6,1.18],[1.6,1.13],[2.3,1],[2.62,.72]],screen:[2.01,1.12],back:null,panes:[[.42,1.72]],rearCut:0,light:[.78,.95],tail:[.95,1.42],glass:[2.02,1.1,-2.78,-2.88]}),truck:a({length:7.5,width:2.1,height:2.32,front:3.02,rear:-.1,axles:[2.2,-2.3],radius:.41,track:1.78,mass:4600,wheel:"steel",clear:.36,cargo:[-4.45,.5,2.42,3.28],tumble:.88,beltIn:.97,taper:[.12,.6,0,.1],edge:.1,grille:"chrome",doors:1,top:[[-.1,2.2],[-.07,2.27],[.1,2.31],[.8,2.32],[1.2,2.29],[1.42,2.2],[2.2,1.42],[2.3,1.38],[2.62,1.32],[2.86,1.2],[2.97,1.07],[3.02,.9]],belt:[[-.1,1.36],[.8,1.36],[1.7,1.32],[2.4,1.22],[3.02,.9]],screen:[2.16,1.46],back:null,panes:[[.72,1.92]],rearCut:0,light:[.88,1.06],tail:[.6,.8],glass:[2.18,1.5,.2,.1]}),minivan:a({length:5.15,width:1.98,height:1.76,front:2.47,rear:-2.68,axles:[1.53,-1.53],radius:.345,track:1.7,mass:2030,wheel:"multi",clear:.18,tumble:.76,taper:[.17,.85,.08,.5],grille:"mesh",seats:3,top:[[-2.68,.95],[-2.66,1.1],[-2.6,1.22],[-2.36,1.6],[-2.22,1.69],[-1.6,1.745],[-.5,1.76],[.2,1.735],[.5,1.68],[1.5,1.08],[1.62,1.04],[1.95,.96],[2.2,.87],[2.36,.78],[2.44,.7],[2.47,.58]],belt:[[-2.68,.94],[-2.4,1.1],[-.8,1.06],[.6,1.03],[1.4,1],[2.1,.85],[2.47,.58]],screen:[1.45,.54],back:[-2.33,-2.58],panes:[[-2.2,-1.28],[-1.18,-.14],[-.04,1.12]],rearCut:.14,light:[.66,.78],tail:[.9,1.12],glass:[1.45,.54,-2.25,-2.58]}),coupe:a({length:4.74,width:1.9,height:1.37,front:2.3,rear:-2.44,axles:[1.36,-1.36],radius:.345,track:1.62,mass:1640,wheel:"five",clear:.15,tumble:.68,doors:1,grille:"mesh",taper:[.14,.7,.1,.6],top:[[-2.44,.78],[-2.41,.95],[-2.33,1.02],[-2.1,1.04],[-1,1.28],[-.65,1.345],[-.2,1.37],[.1,1.35],[.34,1.3],[1.12,.97],[1.22,.95],[1.7,.915],[2.05,.85],[2.2,.78],[2.27,.7],[2.3,.56]],belt:[[-2.44,.78],[-1.9,.985],[-1,.965],[0,.925],[1.1,.905],[1.9,.83],[2.3,.56]],screen:[1.08,.36],back:[-.96,-2],panes:[[-1.1,-.58],[-.5,.86]],rearCut:.2,light:[.6,.7],tail:[.78,.92],glass:[1.08,.36,-.9,-2]}),police:a({length:5.05,width:2,height:1.78,front:2.47,rear:-2.58,axles:[1.51,-1.51],radius:.37,track:1.7,mass:2150,wheel:"steel",clear:.22,sill:.12,livery:"police",lightbar:!0,top:[[-2.58,1],[-2.56,1.16],[-2.5,1.26],[-2.2,1.6],[-2.04,1.69],[-1.4,1.76],[-.5,1.78],[.2,1.76],[.48,1.71],[1.36,1.16],[1.46,1.13],[1.85,1.09],[2.15,1.03],[2.34,.95],[2.43,.85],[2.47,.7]],belt:[[-2.58,1],[-2.3,1.16],[-.8,1.12],[.2,1.1],[1.3,1.07],[2,.98],[2.47,.7]],screen:[1.32,.5],back:[-2.17,-2.48],panes:[[-2.06,-1.42],[-1.32,-.26],[-.15,1.04]],rearCut:.18,light:[.78,.9],tail:[.95,1.14],glass:[1.32,.5,-2.07,-2.48]}),ambulance:a({length:6.9,width:2.1,height:2.2,front:2.95,rear:-.2,axles:[2.1,-2.1],radius:.39,track:1.76,mass:5200,wheel:"steel",clear:.3,cargo:[-3.95,.5,2.36,2.78],tumble:.87,beltIn:.97,taper:[.12,.6,0,.1],edge:.1,grille:"chrome",doors:1,livery:"ambulance",lightbar:!0,box:"ambulance",fixedPaint:[.8,.8,.79],top:[[-.2,2.08],[-.17,2.15],[0,2.19],[.7,2.2],[1.1,2.17],[1.32,2.09],[2.1,1.35],[2.2,1.31],[2.52,1.25],[2.78,1.13],[2.9,1],[2.95,.84]],belt:[[-.2,1.3],[.8,1.3],[1.7,1.25],[2.3,1.15],[2.95,.84]],screen:[2.06,1.36],back:null,panes:[[.62,1.82]],rearCut:0,light:[.83,1],tail:[.6,.8],glass:[2.08,1.4,.1,0]}),bus:a({length:11.6,width:2.55,height:3.05,front:5.75,rear:-5.85,axles:[2.95,-2.95],radius:.48,track:2.1,mass:12500,wheel:"steel",clear:.34,tumble:.965,beltIn:.995,taper:[.06,.35,.05,.35],bow:.14,edge:.14,crown:.05,grille:"none",doors:0,livery:"bus",fixedPaint:[.72,.73,.74],bus:!0,top:[[-5.85,2.7],[-5.82,2.88],[-5.7,3],[-5.3,3.05],[5.2,3.05],[5.5,3.02],[5.62,2.94],[5.72,1.45],[5.75,.8]],belt:[[-5.85,1.35],[5.7,1.35],[5.75,.8]],screen:[5.72,5.6],back:null,panes:[[-5.3,-4.02],[-3.92,-2.64],[-2.54,-1.26],[-1.16,-.66],[.3,1.5],[1.6,2.88],[4.95,5.5]],rearDoor:[-.56,.2],rearCut:0,light:[.72,.9],tail:[1,1.5],glass:[5.7,5.4,-5.4,-5.6]}),semi:a({length:7,width:2.5,height:3.78,front:3.85,rear:-.15,axles:[2.55,-2.2],radius:.51,track:2.05,mass:8600,wheel:"six",clear:.42,tractor:!0,sleeper:[-.05,.75],tumble:.9,beltIn:.985,taper:[.15,1.9,0,.08],edge:.16,crown:.07,bow:.22,grille:"chrome",doors:1,hitch:-2,top:[[-.15,3.55],[-.12,3.66],[0,3.73],[.45,3.78],[.95,3.62],[1.2,3.3],[1.4,3.1],[1.58,3.04],[1.68,2.98],[2.12,2.16],[2.24,2.1],[2.9,2],[3.4,1.88],[3.66,1.68],[3.8,1.4],[3.85,1.05]],belt:[[-.15,2.02],[1.3,2.02],[2.1,2],[2.9,1.88],[3.5,1.6],[3.85,1.05]],screen:[2.1,1.72],back:null,panes:[[1.34,2.02]],rearCut:0,light:[1.12,1.36],tail:[.7,.9],glass:[2.1,1.72,.2,.1],end:-3.5,cabFoot:[[-.15,1.13],[1.88,1.13],[1.98,.62],[3.85,.62]]}),trailer:a({length:13.6,width:2.58,height:4.1,front:8.1,rear:-5.5,axles:[.65,-.65],radius:.5,track:2.05,mass:11e3,wheel:"steel",clear:1.1,trailer:!0,kingpin:7,fixedPaint:[.78,.79,.8],light:[1,1.1],tail:[.95,1.15],top:[[-5.5,4.1],[8.1,4.1]],belt:[[-5.5,1.2],[8.1,1.2]],screen:[0,0],back:null,panes:[],glass:[0,0,0,0]}),rig:a({length:7.4,width:2.45,height:3.5,front:4.05,rear:-.15,axles:[2.7,-2.2],radius:.51,track:2.05,mass:8900,wheel:"six",clear:.45,tractor:!0,classic:!0,sleeper:[-.05,.6],hood:[1.86,.66],tumble:.975,beltIn:.99,taper:[.02,.3,0,.05],edge:.08,crown:.025,bow:.03,grille:"chrome",doors:1,hitch:-2,top:[[-.15,3.42],[-.12,3.49],[0,3.5],[.62,3.5],[.7,3.42],[.76,3.12],[.84,3.07],[1.5,3.07],[1.58,3.04],[1.7,2.32],[1.8,2.24],[3.86,2.16],[3.98,2.1],[4.03,2],[4.05,1.86]],belt:[[-.15,2.12],[1.6,2.12],[1.8,2.06],[3.9,2.02],[4.05,1.84]],screen:[1.72,1.6],back:null,panes:[[.92,1.62]],rearCut:0,light:[1.2,1.42],tail:[.7,.9],glass:[1.72,1.6,.2,.1],end:-3.5,cabFoot:[[-.15,1.16],[1.82,1.16],[1.9,.66],[4.05,.66]]})},I=Object.keys(M);I.filter(e=>!M[e].trailer);function y(e,l,h=.5){if(l<=e[0][0])return e[0][1];for(let r=1;r<e.length;r++)if(l<=e[r][0]){const[c,o]=e[r-1],[b,i]=e[r],u=(l-c)/(b-c),p=r>1?(i-e[r-2][1])/(b-e[r-2][0])*(b-c):i-o,x=r<e.length-1?(e[r+1][1]-o)/(e[r+1][0]-c)*(b-c):i-o,v=p*h+(i-o)*(1-h),k=x*h+(i-o)*(1-h),g=u*u,t=g*u;return o*(2*t-3*g+1)+v*(t-2*g+u)+i*(-2*t+3*g)+k*(t-g)}return e.at(-1)[1]}function N(e){const l=e.width/2,{front:h,rear:r,clear:c}=e,[o,b,i,u]=e.taper,p=t=>{const m=h-t,f=t-r,n=(s,C,z)=>s<C?z*Math.pow(1-Math.max(0,s)/C,2.5):0,d=s=>s<.07?.05*(1-Math.sqrt(Math.max(0,1-(1-Math.max(0,s)/.07)**2))):0;let w=l*(1-n(m,b,o)-n(f,u,i))-d(m)-d(f);if(e.hood&&t>e.hood[0]){const s=Math.min(1,(t-e.hood[0])/.18);w=Math.min(w,w+(e.hood[1]-w)*s*s*(3-2*s))}return{w,lift:d(m)+d(f)+n(m,.55,.1)+n(f,.5,.09)}},x=t=>y(e.top,t),v=t=>Math.min(y(e.belt,t),x(t)-.055),k=e.height;return{half:l,ends:p,top:x,belt:v,wide:(t,m)=>{const{w:f}=p(t),n=y(e.belt,t),d=Math.max(0,(m-n)/Math.max(.3,k-n));return f*(e.beltIn-(e.beltIn-e.tumble)*Math.pow(d,1.2))},edge:e.edge}}export{H as P,M as S,I as T,R as W,F as a,N as f,y as l,B as p};
