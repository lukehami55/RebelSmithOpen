import {at,clamp,owns,put,recipe,rect,touches,unit} from './layout.js';
import {boundsOf,insideShape} from '../recreation/geometry.js';

const glyph={
  0:['abcedf'],1:['bc'],2:['abged'],3:['abgcd'],4:['fgbc'],5:['afgcd'],6:['afgcde'],7:['abc'],8:['abcdefg'],9:['abfgcd'],L:['fed'],C:['afed'],R:['afgeb','r'],
};
const strokes={a:[-.5,1,.5,1],b:[.5,1,.5,0],c:[.5,0,.5,-1],d:[-.5,-1,.5,-1],e:[-.5,-1,-.5,0],f:[-.5,0,-.5,1],g:[-.5,0,.5,0],r:[0,0,.5,-1]};
function designation(ref,heading) {
  const num=Math.round(((heading%360+360)%360)/10) || 36,refs=String(ref).toUpperCase().match(/\d{1,2}[LRC]?/g);
  const label=refs?.sort((a,b)=>angle(parseInt(a),num)-angle(parseInt(b),num))[0] ?? String(num);
  return label.replace(/^\d+/,digits=>digits.padStart(2,'0'));
}
const angle=(n,m)=>Math.min(Math.abs(n-m),36-Math.abs(n-m));
// Clip long strokes before tessellation. End caps outside the tile are still cut by Paint.
function clipLine(a,b,box) {
  let lo=0,hi=1;
  for (const k of [0,1]) {
    const d=b[k]-a[k];
    if (Math.abs(d)<1e-8) {if (a[k]<box[k] || a[k]>box[k+2]) return null;continue;}
    const p=(box[k]-a[k])/d,q=(box[k+2]-a[k])/d;lo=Math.max(lo,Math.min(p,q));hi=Math.min(hi,Math.max(p,q));
  }
  return lo<hi?[lo,hi].map(t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]):null;
}
export function planAir(o,tile,others=[]) {
  const r=recipe(o.kind,o.id),{x,z,yaw,width:w,length:l}=o,local=(u,v)=>at(x,z,yaw,u,v),box=tile.bounds.map((v,k)=>v+(k<2?-3:3));
  if (o.kind==='windsock') {put(r,'windsock',x,z,unit(x,z)*6.28,{r:.15,h:6});return r;}
  const line=(a,b,width,color='white')=>{const points=clipLine(a,b,box);if (points) r.paint.push({points,width,color,fine:true});};
  const stroke=(u,v,q,t,width,color)=>line(local(u,v),local(q,t),width,color);
  const obj=(name,u,v,extra={})=>{const [a,b]=local(u,v);if (owns(tile.bounds,a,b)) put(r,name,a,b,yaw,extra);};
  const mark=(text,u,v,sign)=>{
    const size=clamp(w*.15,1.6,4.5),digits=text.match(/^\d+/)?.[0] ?? '',suffix=text.slice(digits.length);
    function letters(chars,base,scale) {
      [...chars].forEach((ch,i)=>{for (const k of (glyph[ch] ?? []).join('')) {
        const [a,b,c,d]=strokes[k],offset=(i-(chars.length-1)/2)*scale*1.5;
        stroke(u-sign*(offset+a*scale),base+sign*b*scale*2,u-sign*(offset+c*scale),base+sign*d*scale*2,scale*.24);
      }});
    }
    letters(digits,v,size);if (suffix) letters(suffix,v-sign*size*4.5,size*.70);
  };
  if (o.kind==='helipad') {
    const h=Math.min(w,l)*.25;
    stroke(-h*.55,-h,-h*.55,h,h*.24);stroke(h*.55,-h,h*.55,h,h*.24);stroke(-h*.55,0,h*.55,0,h*.24);
    for (let i=0;i<4;i++) {const a=rect(x,z,yaw,w*.85,l*.85);line(a[i],a[(i+1)%4],.22,'yellow');}
  }
  if (o.kind==='taxiway' || o.kind==='taxilane') {
    const runways=others.filter(q=>q.kind==='runway'),onRun=p=>runways.some(q=>q.shapes.some(s=>insideShape(...p,s)));
    for (let i=1;i<o.points.length;i++) {
      const a=o.points[i-1],b=o.points[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
      if (!l || !touches(boundsOf([a,b]),box,16)) continue;
      const n=Math.ceil(l/8),turn=Math.atan2(dx,dz);
      const clipped=clipLine(a,b,box.map((v,k)=>v+(k<2?-18:18)));
      if (!clipped) continue;
      const from=Math.max(0,Math.floor(Math.hypot(clipped[0][0]-a[0],clipped[0][1]-a[1])*n/l)-1);
      const to=Math.min(n,Math.ceil(Math.hypot(clipped[1][0]-a[0],clipped[1][1]-a[1])*n/l)+1);
      for (let j=from;j<to;j++) {
        const p=[a[0]+dx*j/n,a[1]+dz*j/n],q=[p[0]+dx/n,p[1]+dz/n],mid=[(p[0]+q[0])/2,(p[1]+q[1])/2];
        if (!onRun(mid)) line(p,q,.18,'yellow');
        if (onRun(q)!==onRun(p)) {
          const sign=onRun(q)?-1:1,bx=mid[0]+sign*dx/l*12,bz=mid[1]+sign*dz/l*12;
          for (let k=0;k<4;k++) for (let t=-w*.46;t<w*.46;t+=k<2?w:1.4) line(at(bx,bz,turn,t,k*.48),at(bx,bz,turn,Math.min(w*.46,t+(k<2?w:.8)),k*.48),.23,'yellow');
          put(r,'airSign',...at(bx,bz,turn,w*.65,0),turn,{box:[.85,.16],h:.65,traits:{face:'holding'}});
        }
        if (o.lights && j%6===2 && !onRun(mid)) for (const side of [-1,1]) put(r,'edgeBlue',...at(...mid,turn,side*(w*.5+.8),0),turn,{r:.09,h:.34});
      }
    }
  }
  if (o.kind==='runway') {
    for (const sign of [-1,1]) {
      const side=sign*(w*.5-.65),end=-sign*l/2,after=s=>end+sign*s;
      if (o.marking!=='none') {
        stroke(side,-l/2,side,l/2,clamp(w*.026,.45,.92));
        const heading=Math.atan2(sign*Math.sin(yaw),-sign*Math.cos(yaw))*180/Math.PI;
        const inset=clamp(o.threshold ?? 0,0,l*.28);
        mark(designation(o.ref,heading),0,after(inset+Math.min(56,l*.10)),sign);
        if (inset>12) for (let v=9;v<inset-2;v+=22) {
          stroke(0,after(v-7),0,after(v),.48);
          for (const s of [-1,1]) stroke(s*w*.11,after(v-3),0,after(v),.58);
        }
        for (let v=8;v<(o.stopway ?? 0);v+=16) for (const s of [-1,1]) stroke(s*w*.42,after(-v-7),0,after(-v),.8,'yellow');
        if (o.marking!=='visual') {
          const bars=w>=43?12:w>=28?8:6;
          for (let i=0;i<bars;i++) {const u=(i+.5-bars/2)*w*.8/bars;stroke(u,after(inset+6),u,after(inset+30),w*.48/bars);}
          for (const s of [-1,1]) {
            const aiming=Math.min(l*.17,305);stroke(s*w*.25,after(aiming),s*w*.25,after(aiming+29),w*.11);
            if (o.marking==='precision') for (let j=1;j<=3;j++) for (let k=0;k<4-j;k++) stroke(s*(w*.19+k*2.3),after(j*150),s*(w*.19+k*2.3),after(j*150+21),1.4);
          }
        }
      }
      if (o.lights) {
        for (let i=0;i<8;i++) obj('thresholdLight',(i-3.5)*w/8,end,{r:.09,h:.28});
        for (let t=15;t<l;t+=60) obj(o.lightColor==='blue'?'edgeBlue':o.lightColor==='amber'?'edgeAmber':'edgeLight',sign*(w/2+1),-l/2+t,{r:.09,h:.35});
        if (o.marking==='precision' || o.marking==='non-precision') for (let i=0;i<4;i++) obj('papi',sign*(w/2+12+i*4),after(Math.min(l*.17,300)),{box:[.45,.35],h:.65,variant:i<2?5:14,yaw:sign>0?yaw+Math.PI:yaw});
      }
    }
    if (o.marking!=='none') for (let v=-l/2+83;v<l/2-70;v+=55) stroke(0,v,0,Math.min(v+27,l/2-70),.55);
  }
  for (const p of o.planes ?? []) {
    const type=p.type ?? (p.span>=26?'airliner':p.span>14?unit(p.x,p.z,83)<.45?'twin':'businessJet':unit(p.x,p.z,81)<.55?'highWing':'lowWing');
    const scale=p.span/({airliner:35,businessJet:15,twin:13,highWing:10,lowWing:10}[type]);
    put(r,type,p.x,p.z,p.yaw,{sx:scale,sy:scale,sz:scale,variant:p.variant ?? Math.floor(unit(p.x,p.z,5)*7),box:[.85*scale,p.span*.38],h:p.span*.24,aircraft:true});
    if (p.span<14) for (const s of [-1,1]) put(r,'tieDown',...at(p.x,p.z,p.yaw,s*p.span*.5,1),p.yaw,{open:true});
  }
  return r;
}
