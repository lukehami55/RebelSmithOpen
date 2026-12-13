// Stations run aft to forward. In transverse section, the skin runs counterclockwise
// looking aft. Each band has a hard break across the chine and smooth normals fore/aft.
import * as THREE from 'three';
import {METAL,PLASTIC,WOOD,CLOTH,LAMP} from '../recreation/model.js';

export const hullPaint={c:'#eeeae0',s:7,m:PLASTIC},gel={c:'#f5f0df',m:PLASTIC},
  rubber={c:'#273138',m:PLASTIC},alloy={c:'#bbc4c2',m:METAL},steel={c:'#e0e3dd',m:METAL},
  teak={c:'#b08458',m:WOOD},sole={c:'#968d79',m:CLOTH},vinyl={c:'#eddec4',m:PLASTIC},
  welt={c:'#a98b65',m:PLASTIC},glass={c:'#5e7d87',m:METAL},blue={c:'#254961',m:PLASTIC},
  canvas={c:'#8b9daa',s:7,m:CLOTH},lamp=c=>({c,m:LAMP});

function face(m,points,indices,paint) {
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(points.flat(),3));
  g.setIndex(indices);
  g.computeVertexNormals();
  m.add(g,paint);
}

// Separate strips share positions at their edges, so a bevel, paint line or chine
// doesn't require floating decals. The caps may be concave at a well or transom.
export function loft(m,rings,paints,ends,soften=0) {
  const firstPart=m.parts.length;
  const n=rings[0].length;
  for (let j=0;j<n;j++) {
    const p=[],idx=[];
    for (const row of rings) {
      const a=p.length;
      p.push(row[j],row[(j+1)%n]);
      if (a) idx.push(a-2,a-1,a,a-1,a+1,a);
    }
    face(m,p,idx,paints[j]);
  }
  // Moulded bevels catch a broad highlight. Topsides and welded plates keep
  // their defined edges. Blend only normals at coincident ring vertices.
  if (soften) {
    const bands=m.parts.slice(firstPart),v=new THREE.Vector3(),w=new THREE.Vector3();
    for (let j=0;j<n;j++) {
      const left=bands[(j+n-1)%n].attributes.normal,right=bands[j].attributes.normal;
      for (let i=0;i<rings.length;i++) {
        v.fromBufferAttribute(left,i*2+1);w.fromBufferAttribute(right,i*2);
        const blend=v.clone().add(w).normalize();
        v.lerp(blend,soften).normalize();w.lerp(blend,soften).normalize();
        left.setXYZ(i*2+1,v.x,v.y,v.z);right.setXYZ(i*2,w.x,w.y,w.z);
      }
    }
  }
  for (const [ring,reverse] of [[rings[0],true],[rings.at(-1),false]]) {
    const tris=THREE.ShapeUtils.triangulateShape(ring.map(([x,y])=>new THREE.Vector2(x,y)),[]);
    face(m,ring,tris.flatMap(tri=>reverse?tri.reverse():tri),ends);
  }
}

/** [z, half beam, sheer, keel depth, chine beam, cockpit width fraction, sole height].
 * Varying the last two values forms a continuous deck, recessed cockpit or splash well.
 */
export function hull(m,stations,paint,{deck=gel,inner=null,floor=.12,rail=rubber,stripe=blue,liner=gel,boot=paint}={}) {
  const first=stations[0][0],last=stations.at(-1)[0];
  const rings=stations.map(([z,b,r,k,c,opening=inner ? .85 : .35,well=inner?floor:r])=>{
    const u=(z-first)/(last-first),keel=-k,depth=r-keel;
    const rake=THREE.MathUtils.smoothstep(u,.55,1)*Math.min((last-first)*.081,depth*.52);
    const point=(x,y)=>[x,y,z-rake*Math.pow(Math.max(0,(r-y)/depth),1.55)];
    const lip=Math.min(.032,depth*.073);
    // The loaded boot stripe ends at datum amidships, sweeping up only at the stem.
    const water=Math.max(-lip,keel+depth*.12);
    const chine=keel+(water-keel)*.55;
    const floorY=Math.max(well,keel+depth*.26);
    // The liner has to stay inside the skin at sole height, especially on a flared canoe.
    const height=THREE.MathUtils.clamp((floorY-chine)/(r-chine),0,1);
    const innerBeam=Math.min(b*opening*.90,(c*.98+(b*.98-c*.98)*height)*.93);
    const atStripe=c+(b-c)*.16;
    const side=[point(c*.97,chine),point(atStripe,water),
      point(atStripe+(b-atStripe)*lip/(r-water),water+lip),point(b*.986,r-lip*1.8),
      point(b,r-lip*.65),point(b*.988,r),point(b*opening,r+lip*.24),point(innerBeam,floorY)];
    return [point(0,keel),...side,...side.slice().reverse().map(([x,y,z])=>[-x,y,z])];
  });
  const side=[boot,boot,stripe,paint,rail,rail,deck,liner];
  loft(m,rings,[...side,inner ?? deck,...side.slice().reverse()],paint);
  // Over the open well, a lid at the deck's inner edge: never seen, it keeps the water out of sight inside the hull.
  (m.lids ??=[]).push(rings.map(r=>{const n=(r.length-1)/2,p=r[7];return [Math.abs(p[0]),p[1]-.012,p[2]];}).filter(p=>p[0]>.02));
  return rings;
}

// Sample the painted topside at a station; hardware follows the same flare and rake.
export function topside(ring,s,t,offset=.006) {
  const [x,y,z]=ring[3].map((v,i)=>v+(ring[4][i]-v)*t);
  return [s*(x+offset),y,z];
}

// A chamfered moulding through sections [z, half width, base, crown]. Useful for
// injection-moulded seats, engine covers and the cambered roof of a deckhouse.
export function mould(m,sections,paint,{x=0,side=paint,bevel=.17,soften=.64}={}) {
  const rings=sections.map(([z,w,b,t,offset=0])=>{
    const h=t-b;
    return [[-.78*w,b],[.78*w,b],[w,b+h*bevel],[w*.96,t-h*bevel],
      [w*(1-bevel),t],[-w*(1-bevel),t],[-w*.96,t-h*bevel],[-w,b+h*bevel]].map(([a,y])=>[x+offset+a,y,z]);
  });
  loft(m,rings,[side,side,side,paint,paint,paint,side,side],paint,soften);
}

export function rod(m,a,b,r,paint=steel,n=5) {m.bar(a,b,r,paint,n,true);}
export function path(m,points,r,paint=steel,n=5) {
  const line=points.map(p=>new THREE.Vector3(...p)),vertices=[],idx=[];
  let axis=new THREE.Vector3(0,1,0);
  const first=line[1].clone().sub(line[0]).normalize();
  if (Math.abs(axis.dot(first))>.9) axis.set(1,0,0);
  for (let i=0;i<line.length;i++) {
    const t=line[Math.min(line.length-1,i+1)].clone().sub(line[Math.max(i-1,0)]).normalize();
    axis.addScaledVector(t,-axis.dot(t)).normalize();
    const across=new THREE.Vector3().crossVectors(t,axis);
    for (let j=0;j<n;j++) {
      const a=j*2*Math.PI/n,base=i*n,k=(j+1)%n;
      vertices.push(line[i].clone().addScaledVector(axis,r*Math.cos(a)).addScaledVector(across,r*Math.sin(a)).toArray());
      if (i) idx.push(base-n+j,base-n+k,base+j,base-n+k,base+k,base+j);
    }
  }
  const end=(line.length-1)*n;
  for (let j=1;j<n-1;j++) idx.push(0,j+1,j,end,end+j,end+j+1);
  face(m,vertices,idx,paint);
}
export function cleat(m,x,y,z,k=1) {
  m.box(.079*k,.036*k,.21*k,x,y+.018*k,z,steel);
  m.box(.054*k,.057*k,.085*k,x,y+.055*k,z,steel);
  m.beam([x,y+.09*k,z-.14*k],[x,y+.09*k,z+.14*k],.048*k,.038*k,steel);
}
export function helm(m,x,y,z,r=.15) {
  m.torus(x,y,z,r,.016,rubber,{n:4,m:12,flat:false});
  for (const a of [.35,2.79,4.71]) rod(m,[x,y,z+.024],[x+r*Math.cos(a),y+r*Math.sin(a),z],.012,alloy,4);
}
export function seat(m,x,y,z,w=.5) {
  // Horizontal rings round the front corners. A separate rolled back leaves a seam.
  function cushion(rows,paint) {
    const rings=rows.map(([dy,width,front,rear,corner])=>{
      const h=width/2,f=z+front,r=z+rear,c=corner;
      return [[-h+c,r],[-h,r+c],[-h,f-c],[-h+c,f],[h-c,f],[h,f-c],[h,r+c],[h-c,r]]
        .map(([dx,dz])=>[x+dx,y+dy,dz]);
    });
    // Loft caps project onto XY. Turn the rings for triangulation, then restore Y.
    const first=m.parts.length;
    // Contrasting upholstered bolsters wrap onto the back. The lower
    // folds tuck into shadow where the two cushions meet.
    loft(m,rings.map(row=>row.map(([x,y,z])=>[x,-z,y])),
      [welt,welt,paint,paint,paint,welt,welt,paint],paint,.9);
    for (let j=first;j<m.parts.length;j++) {
      const g=m.parts[j],c=g.attributes.color;
      if (j<first+8) for (let i=0;i<4;i++) {
        const f=i<2?.57:.9;
        c.setXYZ(i,c.getX(i)*f,c.getY(i)*f,c.getZ(i)*f);
      }
      g.rotateX(-Math.PI/2);
    }
  }
  cushion([[-.14,w*.87,.18,-.20,.065],[-.09,w,.24,-.23,.09],[-.036,w,.24,-.23,.09],
    [0,w*.90,.21,-.21,.08]],vinyl);
  cushion([[-.035,w*.89,-.135,-.255,.045],[.12,w,-.15,-.29,.045],
    [.32,w*.97,-.19,-.32,.045],[.37,w*.79,-.22,-.30,.033]],vinyl);

}

export function outboard(m,x,z,y,k=1) {
  const section=(rows,paint,side=paint)=>mould(m,rows.map(([s,w,b,t])=>[z+s*k,w*k,y+b*k,y+t*k]),paint,{x,side});
  section([[-.3,.12,.28,.61],[-.22,.21,.23,.72],[.04,.22,.24,.76],[.19,.15,.28,.63]],rubber);
  for (const s of [-1,1]) face(m,[[-.21,.206,.39],[.04,.215,.41],[.04,.215,.445],[-.21,.206,.425]]
    .map(([dz,dx,dy])=>[x+s*dx*k,y+dy*k,z+dz*k]),[0,1,2,0,2,3],alloy);
  section([[-.17,.065,-.37,.24],[.08,.093,-.46,.35],[.15,.07,-.24,.3]],rubber);
  section([[-.26,.05,-.51,-.38],[-.06,.084,-.54,-.35],[.19,.027,-.47,-.4]],rubber);
  m.box(.34*k,.032*k,.47*k,x,y-.31*k,z-.055*k,rubber);
  section([[-.17,.015,-.72,-.49],[.025,.018,-.59,-.48]],rubber);
  for (let i=0;i<3;i++) {
    const a=i*2.094;
    m.box(.09*k,.14*k,.04*k,x+.08*k*Math.sin(a),y-.45*k+.08*k*Math.cos(a),z-.27*k,alloy,{rz:-a,ry:.4});
  }
  m.box(.18*k,.25*k,.21*k,x,y+.22*k,z+.2*k,alloy);
}

// The tinted spray deflector follows the rake of its frame. The upper
// portion stays open for the driver's sight line.
export function pane(m,a,b,c,d) {
  const rise=(low,high)=>low.map((v,i)=>v+(high[i]-v)*.32);
  face(m,[a,b,rise(b,c),rise(a,d)],[0,1,2,0,2,3],glass);
  const tone=m.parts.at(-1).attributes.color;
  for (let j=0;j<2;j++) tone.setXYZ(j,tone.getX(j)*.47,tone.getY(j)*.55,tone.getZ(j)*.59);
  path(m,[a,d,c,b],.021,alloy,5);
  m.beam(a,b,.028,.027,rubber);
}
