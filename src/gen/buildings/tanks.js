// Round things: grain bins, concrete and glazed silos, water standpipes, oil tanks. What stands there is told by how slender it is and by
// the land around it, so the near and the far shell agree. Silos mapped as points or works (../landmarks) are drawn by it too.
import {post,polygon} from './mesh.js';
import {gradeAlong} from './site.js';
import {centroid} from './poly.js';
import {FADE} from './shell.js';
import {FINISH,rgb,scale} from './style.js';
import {tankStairs} from '../landmarks/tank-stairs.js';

const SIDES=28;
/** What a round building is: its trade, its wall height and the rise and shape of its roof. */
export function tankForm(p) {
  const z=p.f.zone ?? {},kind=p.b?.kind ?? '',town=z.industrial || z.residential || z.commercial || z.retail;
  return roundForm({r:Math.sqrt(p.f.area/Math.PI),height:p.f.height,farm:kind==='silo' || !town && !/tank/.test(kind),works:z.industrial,seed:p.seed});
}
/** r: radius; height: known height to the very top, or 0; farm: it stands on a farm or by a grain dealer; works: in industry. */
export function roundForm({r,height,farm,works,seed}) {
  const top=Math.max(2.8,Math.min(60,height || (farm?r<3.6?r*5.2:r*1.75:r<5.35?r*4.2:r*1.3))),slim=top/r;
  const trade=farm && slim>.8 && slim<=3.3 && r>=1.8 && r<17?'bin':slim>2.6?(farm || works?'silo':'standpipe'):'tank';
  // A bin's steel roof lies at about thirty degrees: grain runs down it from the hatch in the middle.
  const rise=trade==='bin'?Math.min(r*.55,top*.45):trade==='silo'?r*.7:trade==='standpipe'?r*.42:r*.18;
  const glazed=trade==='silo' && farm && seed%3===0;
  const colour=rgb({bin:['#b7bab9','#aeb2b1','#c0c2c0'][seed%3],silo:glazed?'#2f4468':'#b9b6ad',standpipe:['#c9d2d3','#b9cbd6','#d3d2c8'][seed%3],tank:'#c3c1b8'}[trade]);
  return {trade,r,top,h:top-rise-(trade==='bin'?.2:0),rise,glazed,colour,cap:trade==='bin'?scale(colour,1.06):trade==='silo'?rgb('#a7a9a6'):scale(colour,.95),
    extra:[trade==='silo' && !glazed?FINISH.concrete:trade==='standpipe'?FINISH.paint:FINISH.metal,0],dome:trade==='silo' || trade==='standpipe'};
}

/** The roof: normals follow its slope, and shared rings carry the highlight over a dome in one piece up to the apex. */
function tankCap(b,x,z,y,q,{n=SIDES,over=0,extra=[FINISH.metal,0]}={}) {
  const {r,rise,dome}=q,rows=dome?(n<20?2:4):1,base=b.count,apex=b.vertex(x,y+rise,z,0,1,0,0,0,q.cap,extra);
  for (let j=0;j<rows;j++) {
    const a=j*Math.PI/(2*rows),w=Math.cos(a)*(r+over)/r,h=Math.sin(a),ny=dome?Math.max(h,.02):1,nr=rise/r*w,len=Math.hypot(ny,nr);
    for (let i=0;i<n;i++) {
      const t=i*2*Math.PI/n,c=Math.cos(t),s=Math.sin(t),tone=scale(q.cap,(.84+.16*h)*(q.trade==='bin' && i%2?.9:1));
      b.vertex(x+r*w*c,y+rise*h-(over?over*.5:0),z+r*w*s,c*nr/len,ny/len,s*nr/len,0,0,tone,extra);
    }
  }
  for (let j=0;j<rows;j++) for (let i=0;i<n;i++) {
    const a=base+1+j*n+i,d=i+1===n?a+1-n:a+1;
    if (j===rows-1) b.tri(a,apex,d);
    else {b.tri(a,a+n,d);b.tri(d,a+n,d+n);}
  }
}

/** A curved plate on the wall, from angle a0 to a1. */
function plate(b,x,z,r,a0,a1,y0,y1,colour,extra) {
  const at=(a,y)=>[x+r*Math.cos(a),y,z+r*Math.sin(a)];
  polygon(b,[at(a1,y0),at(a0,y0),at(a0,y1),at(a1,y1)],colour,null,extra);
}
/** Rungs between two rails, up the wall at angle a, with the hoops of its cage above head height. */
function ladder(sink,x,z,r,a,y0,y1,colour) {
  const b=sink.near('bldgTrim',FADE.fine),extra=[FINISH.metal,FADE.fine],w=.24/r,R=r+.16;
  const strip=(a0,a1,ya,yb)=>{plate(b,x,z,R,a0,a1,ya,yb,colour,extra);};
  strip(a-w-.05/r,a-w,y0+.3,y1+.9);strip(a+w,a+w+.05/r,y0+.3,y1+.9);
  for (let y=y0+.5;y<y1;y+=.4) strip(a-w,a+w,y,y+.05);
  for (let y=y0+2.6;y<y1+.8;y+=1.3) {
    const c=Math.cos(a),s=Math.sin(a),ring=[-90,-45,0,45,90].map(d=>{const t=d*Math.PI/180;return [R+.7*Math.cos(t),.36*Math.sin(t)];}).map(([u,v])=>[x+u*c-v*s,z+u*s+v*c]);
    for (let i=0;i<ring.length-1;i++) {const [p,q]=[ring[i],ring[i+1]];polygon(b,[[q[0],y,q[1]],[p[0],y,p[1]],[p[0],y+.06,p[1]],[q[0],y+.06,q[1]]],colour,null,extra);}
  }
}

export function buildTank(sink,p,tile) {
  drawRound(sink,...centroid(p.reg.ring),gradeAlong(tile,p.reg.ring).lo,tankForm(p),p.seed);
}
/** g: the ground at its foot. */
export function drawRound(sink,x,z,g,q,seed) {
  const {r,h,colour:c,extra}=q,b=sink.buf('bldgTrim'),fine=[extra[0],FADE.fine],n=sink.near('bldgTrim',FADE.fine),facing=(seed%628)/100;
  if (q.trade==='bin') {
    // Rings of corrugated steel sheet, each lapped over the one below; every sheet has weathered a little differently.
    const rows=Math.max(2,Math.min(12,Math.round(h/1.12))),step=h/rows;
    post(b,x,z,g-.4,g+.14,r+.12,r+.12,SIDES,rgb('#a5a29a'),[FINISH.concrete,0]);
    for (let j=0;j<rows;j++) post(b,x,z,g+.14+(h-.14)*j/rows,g+.14+(h-.14)*(j+1)/rows,r,r,SIDES,scale(c,[1,.93,.98,.9][(j+seed)%4]),extra,false);
    for (let y=step/4;y<h-.05;y+=step/4) post(n,x,z,g+.14+y,g+.17+y,r+.018,r+.018,SIDES,scale(c,.74),fine,false);
    tankCap(b,x,z,g+h,q,{over:.14});
    post(b,x,z,g+q.top-.2-.42*q.rise/r,g+q.top,.42,.36,8,scale(c,.86),extra);
    // The door a man walks in by, two sheets up from the ground, and the way up to the hatch.
    const w=.42/r;plate(n,x,z,r+.05,facing-w,facing+w,g+.55,g+Math.min(2.4,h-.3),scale(c,.62),fine);
    ladder(sink,x,z,r,facing+1.1,g,g+h,scale(c,.7));
  } else {
    post(b,x,z,g-.4,g+h,r,r,SIDES,c,extra,false);
    tankCap(b,x,z,g+h,q);
    if (q.trade==='silo') {
      for (let y=1;y<h;y+=.9) post(n,x,z,g+y,g+y+.05,r+.02,r+.02,SIDES,scale(c,.6),fine,false);
      // The chute that covers the row of doors down the side of a stave silo.
      if (!q.glazed && r<6) {const a=facing;post(b,x+Math.cos(a)*(r+.3),z+Math.sin(a)*(r+.3),g+1.8,g+h,.45,.45,8,scale(c,.82),extra);}
      else ladder(sink,x,z,r,facing,g,g+h,scale(c,.8));
    } else if (q.trade==='standpipe') {
      for (let y=2.4;y<h;y+=2.4) post(n,x,z,g+y,g+y+.03,r+.01,r+.01,SIDES,scale(c,.86),fine,false);
      ladder(sink,x,z,r,facing,g,g+h,scale(c,.8));
    } else tankStairs(sink,x,z,g,r,h,seed,scale(c,.6));
  }
  sink.colliders.push({type:'cylinder',x,z,r,y0:g-1,y1:g+h,kind:'building',material:q.trade==='silo' && !q.glazed?'concrete':'metal'});
}

/** The same outline and colours, sixteen sides round and nothing on them. */
export function farTank(sink,p,tile) {
  const g=gradeAlong(tile,p.reg.ring),[x,z]=centroid(p.reg.ring),q=tankForm(p),b=sink.buf('bldgFar','far',false),plain=[0,0,0,0];
  post(b,x,z,g.lo-.4,g.lo+q.h,q.r,q.r,16,q.trade==='bin'?scale(q.colour,.95):q.colour,plain,false);
  tankCap(b,x,z,g.lo+q.h,q,{n:16,extra:plain});
}
