// Assemble: masts, chimneys, turbines, silos, tanks, flagpoles, billboards, transmission towers.
import {lathe,strut,dome} from './shapes.js';
import {tankStairs} from './tank-stairs.js';
import {box,polygon,post} from '../buildings/mesh.js';
import {FADE} from '../buildings/shell.js';
import {FINISH,rgb,scale} from '../buildings/style.js';

const PAINT=[FINISH.paint,0],METAL=[FINISH.metal,0],CONCRETE=[FINISH.concrete,0],LAMP=[FINISH.lamp,0],GALV=rgb('#a9adad'),RED=[.75,.02,.015];
const beacon=(sink,x,z,y)=>post(sink.buf('bldgTrim','all',false),x,z,y,y+.4,.2,.16,8,RED,LAMP);

export const BUILD={
  mast(sink,r,x,z,g) {
    const b=sink.buf('bldgTrim'),H=r.height;
    if (r.type==='monopole') {
      lathe(b,x,z,[[Math.max(.28,H*.016),g-.6],[Math.max(.14,H*.007),g+H]],14,GALV,METAL);
      sink.colliders.push({type:'cylinder',x,z,r:Math.max(.3,H*.015),y0:g-.6,y1:g+H,kind:'pole',material:'metal'});
    } else {
      const w=r.type==='guyed'?.55:Math.min(3.2,H*.045),top=r.type==='guyed'?.55:.5,n=3,bays=Math.round(H/(r.type==='guyed'?6:5)),P=(k,y)=>{const t=(y-g)/H,o=w+(top-w)*t,a=k/n*Math.PI*2+r.seed%3;return [x+Math.cos(a)*o,y,z+Math.sin(a)*o];};
      const thin=sink.buf('bldgTrim','all',false),band=H>60;
      for (let j=0;j<bays;j++) {
        const y0=g+H*j/bays-(j?0:.4),y1=g+H*(j+1)/bays,c=band && Math.floor(j*7/bays)%2===0?rgb('#b4452c'):band?rgb('#dcdad4'):GALV;
        for (let k=0;k<n;k++) {
          strut(b,P(k,y0),P(k,y1),.07,c,METAL);
          strut(thin,P(k,y0),P(k+1,y1),.03,c,METAL);
          strut(thin,P(k,y1),P(k+1,y1),.03,c,METAL);
        }
      }
      if (r.type==='guyed') for (let k=0;k<3;k++) {
        const a=k/3*Math.PI*2+r.seed%3,d=H*.5;
        for (const t of [.45,.9]) strut(thin,[x+Math.cos(a)*d,g-.2,z+Math.sin(a)*d],P(k,g+H*t),.02,scale(GALV,.6),METAL);
      }
      sink.colliders.push({type:'cylinder',x,z,r:w,y0:g-.6,y1:g+H,kind:'pole',material:'metal'});
    }
    if (r.antennas) for (const [t,n] of [[.985,12],[.92,9]]) for (let k=0;k<n;k++) {
      // Panel antennas in three sectors on a platform ring.
      const a=Math.floor(k/(n/3))*2.094+((k%(n/3))-(n/3-1)/2)*.28,o=1.55,y=g+H*t,F=(s,h,q)=>[x+Math.cos(a)*(o+q)-Math.sin(a)*s,y+h,z+Math.sin(a)*(o+q)+Math.cos(a)*s];
      box(b,F,-.15,.15,-.95,.95,0,.14,rgb('#d9d8d2'),PAINT,'');
      strut(b,[x,y-.4,z],F(0,-.4,0),.05,GALV,METAL);
    }
    if (H>45) beacon(sink,x,z,g+H);
  },
  chimney(sink,r,x,z,g) {
    const b=sink.buf('bldgTrim'),c=rgb(['#9a8f84','#8a5c4c','#b3ada2'][r.seed%3]),R=r.radius;
    const top=g+r.height;
    lathe(b,x,z,[[R*1.25,g-.6],[R,g+r.height-.9]],18,c,CONCRETE);
    lathe(b,x,z,[[R,top-.9],[R*1.08,top-.8],[R*1.08,top],[R*.85,top]],18,scale(c,.72),CONCRETE);
    lathe(b,x,z,[[R*.85,top],[0,top-.35]],18,[.018,.017,.016],CONCRETE);
    sink.colliders.push({type:'cylinder',x,z,r:R*1.2,y0:g-.6,y1:g+r.height,kind:'building',material:'brick'});
    if (r.height>45) beacon(sink,x+R,z,g+r.height);
  },
  cooling_tower(sink,r,x,z,g) {
    const b=sink.buf('bldgTrim'),R=r.radius,H=r.height,c=rgb('#b3ada2');
    // Fold the lip inwards. Looking down into a thin shell used to
    // reveal the ground and any objects inside the tower.
    if (R>20) {
      const p=[];
      for (let k=0;k<=8;k++) {const t=k/8,u=(t-.72)/.72;p.push([R*(.58+.42*u*u*(t<.72?1:.35)),g+H*t]);}
      lathe(b,x,z,p,40,c,CONCRETE);
      const [r,y]=p.at(-1);
      lathe(b,x,z,[[r,y],[r-.36,y]],40,scale(c,.77),CONCRETE);
      lathe(b,x,z,[[r-.36,y],[0,y-H*.25]],40,[.043,.045,.048],CONCRETE);
    } else {
      lathe(b,x,z,[[R,g-.4],[R,g+H*.72],[R*.55,g+H*.76],[R*.62,g+H]],20,rgb('#8f949a'),METAL);
      lathe(b,x,z,[[R*.62,g+H],[R*.57,g+H]],20,GALV,METAL);
      lathe(b,x,z,[[R*.57,g+H],[0,g+H*.92]],20,[.038,.04,.043],METAL);
    }
    sink.colliders.push({type:'cylinder',x,z,r:R,y0:g-.6,y1:g+H,kind:'building',material:'concrete'});
  },
  silo(sink,r,x,z,g) {
    const b=sink.buf('bldgTrim'),R=r.radius,H=r.height,metal=r.seed%2===0,c=metal?rgb('#b9b6ad'):rgb('#bdb8ac'),cap=R*.55;
    lathe(b,x,z,[[R,g-.5],[R,g+H-cap],...dome(R,g+H-cap,cap,5).slice(1)],26,c,metal?METAL:CONCRETE);
    const n=sink.near('bldgTrim',FADE.fine);
    for (let y=1;y<H-cap;y+=.9) post(n,x,z,g+y,g+y+.05,R+.02,R+.02,26,scale(c,.65),[FINISH.metal,FADE.fine],false);
    sink.colliders.push({type:'cylinder',x,z,r:R,y0:g-.6,y1:g+H,kind:'building',material:metal?'metal':'concrete'});
  },
  storage_tank(sink,r,x,z,g) {
    const b=sink.buf('bldgTrim'),R=r.radius,H=r.height,c=rgb(['#d9d8d2','#e6e4de','#c3c1b8','#cfc6b3'][r.seed%4]);
    lathe(b,x,z,[[R,g-.4],[R,g+H],[R*.98,g+H+.05],[.05,g+H+R*.12]],32,c,METAL);
    const n=sink.near('bldgTrim',FADE.trim),band=scale(c,.8),finish=[FINISH.metal,FADE.trim];
    for (let y=2.4;y<H;y+=2.4) post(n,x,z,g+y,g+y+.05,R+.02,R+.02,32,band,finish,false);
    tankStairs(sink,x,z,g,R,H,r.seed,scale(c,.6));
    sink.colliders.push({type:'cylinder',x,z,r:R,y0:g-.6,y1:g+H,kind:'building',material:'metal'});
  },
  wind_turbine(sink,r,x,z,g) {
    const b=sink.buf('bldgTrim'),H=r.height,c=rgb('#e6e6e2'),a=r.seed%628/100,dx=Math.cos(a),dz=Math.sin(a),w=Math.max(.5,H*.026);
    lathe(b,x,z,[[w,g-.6],[w*.62,g+H]],20,c,PAINT);
    const F=(s,y,o)=>[x+dx*o-dz*s,g+H+y,z+dz*o+dx*s],k=H/80;
    box(b,F,-1.6*k,1.6*k,-.3*k,3*k,-5*k,4.2*k,c,PAINT,'');
    const hub=F(0,1.4*k,5.4*k);
    lathe(b,hub[0],hub[2],dome(1.5*k,hub[1]-1.5*k,3*k,5),12,c,PAINT);
    for (let i=0;i<3;i++) {
      const t=i*2.0944+r.seed%5,L=r.blade,P=(q,v,o)=>{const u=Math.cos(t)*q-Math.sin(t)*v,y=Math.sin(t)*q+Math.cos(t)*v;return F(u,1.4*k+y,5.4*k+o);};
      const secs=[[1,.9,.5],[L*.16,1.7,.32],[L*.55,1,.16],[L,.15,.03]].map(([q,v,o])=>[q,v*k,o*k]);
      for (let j=0;j<3;j++) {
        const [q0,v0,o0]=secs[j],[q1,v1,o1]=secs[j+1];
        polygon(b,[P(q0,-v0*.4,o0),P(q1,-v1*.4,o1),P(q1,v1,0),P(q0,v0,0)],c,null,PAINT);
        polygon(b,[P(q0,v0,0),P(q1,v1,0),P(q1,-v1*.4,o1),P(q0,-v0*.4,o0)],c,null,PAINT);
      }
    }
    sink.colliders.push({type:'cylinder',x,z,r:w*1.1,y0:g-.6,y1:g+H,kind:'pole',material:'metal'});
    beacon(sink,x,z,g+H+3*k);
  },
  flagpole(sink,r,x,z,g) {
    const b=sink.buf('bldgTrim'),H=r.height;
    post(b,x,z,g-.3,g+H,.09,.05,10,rgb('#c9cbc9'),METAL);
    post(b,x,z,g+H,g+H+.16,.1,.02,8,rgb('#c9a23a'),METAL);
    // Thirteen stripes and a canton, hanging a little.
    const L=H*.3,hh=L*.53,a=r.seed%628/100,dx=Math.cos(a),dz=Math.sin(a),P=(s,y)=>{const w=Math.sin(s*2.4+r.seed)*.12*s/L;return [x+dx*s-dz*w,g+H-.3-y-s*.12,z+dz*s+dx*w];},n=4;
    for (let i=0;i<13;i++) for (let j=0;j<n;j++) {
      const canton=i<7 && j<2,c=canton?rgb('#24345e'):i%2?rgb('#e6e3dc'):rgb('#a32a32'),q=[P(L*j/n+.08,hh*(i+1)/13),P(L*(j+1)/n+.08,hh*(i+1)/13),P(L*(j+1)/n+.08,hh*i/13),P(L*j/n+.08,hh*i/13)];
      polygon(sink.buf('bldgTrim','all',false),q,c,null,PAINT);polygon(sink.buf('bldgTrim','all',false),q.slice().reverse(),c,null,PAINT);
    }
    sink.colliders.push({type:'cylinder',x,z,r:.14,y0:g-.3,y1:g+H,kind:'pole',material:'metal'});
  },
  billboard(sink,r,x,z,g,o) {
    const b=sink.buf('bldgTrim'),H=r.height,a=o.yaw ?? r.seed%628/100,dx=Math.cos(a),dz=Math.sin(a),F=(s,y,q)=>[x+dx*s-dz*q,y,z+dz*s+dx*q];
    post(b,x,z,g-.5,g+H-4,.5,.45,16,rgb('#5a5d5f'),METAL);
    box(b,F,-7.2,7.2,g+H-4.4,g+H,-.5,.5,rgb('#4a4d4f'),METAL,'');
    for (const k of [-1,1]) box(sink.buf('bldgTrim','all',false),F,-7,7,g+H-4.2,g+H-.2,k>0?.5:-.54,k>0?.54:-.5,rgb('#c9cbc6'),[FINISH.sign,0],k>0?'b':'f');
    sink.colliders.push({type:'cylinder',x,z,r:.6,y0:g-.5,y1:g+H-4,kind:'pole',material:'metal'});
  },
};

/** Attachment points of conductors, metres across the line and above the ground. */
export function arms(r) {
  const H=r.height,a=r.arm;
  if (r.type==='hframe') return [[-a,H*.9],[0,H*.9],[a,H*.9],[-a*.55,H],[a*.55,H]];
  if (r.type==='tubular') return r.flag?[[a*.7,H*.95],[a*.7,H*.84],[a*.7,H*.73],[0,H]]:[[-a*.8,H*.92],[a*.8,H*.92],[-a,H*.82],[a,H*.82],[-a*.8,H*.72],[a*.8,H*.72],[0,H]];
  return [[-a*.75,H*.93],[a*.75,H*.93],[-a,H*.82],[a,H*.82],[-a*.85,H*.71],[a*.85,H*.71],[0,H]];
}
export function buildTransmission(sink,r,x,z,ground) {
  const b=sink.buf('bldgTrim'),thin=sink.buf('bldgTrim','all',false),H=r.height,c=Math.cos(r.yaw),s=Math.sin(r.yaw),P=(u,y,v=0)=>[x+c*u-s*v,ground+y,z+s*u+c*v],col=r.type==='hframe'?rgb('#6b5641'):GALV,x2=r.type==='hframe'?[FINISH.wood,0]:METAL;
  if (r.type==='tubular') {
    lathe(b,x,z,[[Math.max(.35,H*.017),ground-.6],[.16,ground+H]],14,r.seed%3?GALV:rgb('#6f5b4c'),METAL);
    for (const [u,y] of arms(r)) if (u) strut(b,P(0,y+.5),P(u,y+.25),.1,col,METAL);
    sink.colliders.push({type:'cylinder',x,z,r:.6,y0:ground-.6,y1:ground+H,kind:'pole',material:'metal'});
  } else if (r.type==='hframe') {
    for (const k of [-.55,.55]) {
      const p=P(r.arm*k,0);
      post(b,p[0],p[2],ground-.6,ground+H,.28,.18,10,col,x2);
      sink.colliders.push({type:'cylinder',x:p[0],z:p[2],r:.32,y0:ground-.6,y1:ground+H,kind:'pole',material:'wood'});
    }
    strut(b,P(-r.arm*1.1,H*.94),P(r.arm*1.1,H*.94),.16,col,x2);
    strut(thin,P(-r.arm*.55,H*.62),P(r.arm*.55,H*.88),.09,col,x2);strut(thin,P(r.arm*.55,H*.62),P(-r.arm*.55,H*.88),.09,col,x2);
  } else {
    // Square lattice body, waisted, with three pairs of arms.
    const foot=H*.11,waist=H*.033,at=y=>y<H*.62?foot+(waist-foot)*y/(H*.62):waist+(waist*.35-waist)*(y-H*.62)/(H*.38),corner=(k,y)=>{const w=at(y);return P([-w,w,w,-w][k%4],y,[-w,-w,w,w][k%4]);};
    const levels=[0,.2,.37,.5,.62,.71,.82,.93,1].map(t=>t*H);
    for (let j=0;j<levels.length-1;j++) for (let k=0;k<4;k++) {
      strut(b,corner(k,levels[j]-(j?0:.5)),corner(k,levels[j+1]),j<4?.12:.08,GALV,METAL);
      strut(thin,corner(k,levels[j]),corner(k+1,levels[j+1]),.045,GALV,METAL);strut(thin,corner(k+1,levels[j]),corner(k,levels[j+1]),.045,GALV,METAL);
      if (j) strut(thin,corner(k,levels[j]),corner(k+1,levels[j]),.045,GALV,METAL);
    }
    for (const [u,y] of arms(r)) if (u) for (const v of [-1,1]) {
      const w=at(y)*Math.sign(u);
      strut(b,P(w,y+H*.045,v*Math.abs(w)),P(u,y),.06,GALV,METAL);strut(thin,P(w,y,v*Math.abs(w)),P(u,y),.06,GALV,METAL);
    }
    for (let k=0;k<4;k++) {const q=corner(k,0);sink.colliders.push({type:'cylinder',x:q[0],z:q[2],r:.3,y0:ground-.6,y1:ground+H*.3,kind:'post',material:'metal'});}
    sink.colliders.push({type:'cylinder',x,z,r:waist*1.4,y0:ground+H*.4,y1:ground+H,kind:'pole',material:'metal'});
  }
  // Insulator strings under each arm.
  for (const [u,y] of arms(r)) if (u) strut(thin,P(u,y),P(u,y-Math.min(2.2,H*.05)),.06,[.22,.16,.13],[FINISH.glass,0]);
}
export {lathe,strut};
