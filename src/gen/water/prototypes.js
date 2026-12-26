// Main-thread water kit. Hulls point along +z with the waterline at y=0.
import {seasonal} from '../../render/season-shade.js';
import {env} from '../../render/environment.js';
import * as THREE from 'three';
import {Model,STONE,MATTE} from '../recreation/model.js';
import {buildMaterial,pieceMaterial} from '../recreation/materials.js';
import {withDissolve} from '../../render/instancer.js';
import {createWaterMaterial} from '../../render/water.js';
import {deepBedMaterial} from './bed-material.js';
import {runabout,pontoon,fishing,cruiser} from './pieces-power.js';
import {jetski,kayak,canoe,paddleboard,rowboat,sailboat} from './pieces-light.js';
import {pile,lift,canopy,raft,buoy,tackle} from './pieces-shore.js';
export {hull} from './pieces-hull.js';

const models={
  runabout,pontoon,fishing,rowboat,jetski,kayak,canoe,paddleboard,sailboat,cruiser,rowed:m=>rowboat(m,false),
  pile,lift,canopy,raft,buoy,tackle,
  stone(m) {
    // Rounded glacial cobble. Broad lobes change its outline, mineral bands follow the stone.
    const g=new THREE.IcosahedronGeometry(1,4),p=g.attributes.position,normals=new Map();
    m.add(g,{c:'#9e9585',s:7,m:STONE});
    const color=g.attributes.color,base=new THREE.Color('#766f63'),mineral=new THREE.Color('#c8bdab');
    const keys=[];
    for (let i=0;i<p.count;i++) {
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      const swell=.94+.09*Math.sin(3*x+2*y-.7*z)+.065*Math.sin(4*z-3*y)+.033*Math.cos(6*x+4*z);
      const crown=Math.min(y*swell,.72+.17*x-.19*z);
      p.setXYZ(i,x*swell*.91+.15*y,crown*.59-.12*x+.035*z,z*swell*.69+.09*x*y);
      const vein=.5+.5*Math.sin(19*y+8*x+2*Math.sin(3*z+2*x));
      const tone=base.clone().lerp(mineral,.16*vein+.28*vein**6);
      color.setXYZ(i,tone.r,tone.g,tone.b);
      const key=[x,y,z].map(v=>Math.round(v*1e5)).join(',');
      keys.push(key);if (!normals.has(key)) normals.set(key,new THREE.Vector3());
    }
    g.computeVertexNormals();
    const n=g.attributes.normal,v=new THREE.Vector3();
    for (let i=0;i<n.count;i++) normals.get(keys[i]).add(v.fromBufferAttribute(n,i));
    for (let i=0;i<n.count;i++) {
      v.fromBufferAttribute(n,i).lerp(normals.get(keys[i]).normalize(),.88).normalize();
      n.setXYZ(i,v.x,v.y,v.z);
    }

  },
  reeds(m) {
    blades(m,34,.62,1.5,.02,'#46561f','#76803a',3);
    for (let k=0;k<7;k++) {
      const a=k*2.4,r=.12+.35*((k*37%10)/10),x=Math.cos(a)*r,z=Math.sin(a)*r;
      const h=1.28+.29*((k*5%7)/6),lean=.08+.15*(k%3),tip=t=>[x*(1+t*lean),h*t,z*(1+t*lean)];
      m.bar(tip(0),tip(1.05),.006,{c:'#7d8446',m:MATTE},3);
      m.bar(tip(.82),tip(1),.019,{c:k%3?'#573b22':'#815435',m:MATTE},5,true);
    }
  },
  cordgrass(m) {blades(m,42,.8,.95,.018,'#566326','#8e8a4a',3);},
  lily(m) {
    for (let k=0;k<9;k++) {
      const a=k*2.39996,r=.16+.2*Math.sqrt(k)*.95,R=.15+.07*((k*53%10)/10),g=new THREE.CircleGeometry(R,10,.3,Math.PI*2-.5);
      // Float the heart on the surface and curl the two edges of the notch.
      const p=g.attributes.position;
      for (let j=1;j<p.count;j++) p.setZ(j,.005+.007*Math.sin(j*2.1+a)+(j===1 || j===p.count-1?.018:0));
      g.computeVertexNormals();
      g.applyMatrix4(new THREE.Matrix4().makeRotationX(-Math.PI/2).premultiply(new THREE.Matrix4().makeRotationY(a*1.7)).premultiply(new THREE.Matrix4().makeTranslation(Math.cos(a)*r,.004*k%.015,Math.sin(a)*r)));
      m.add(g,{c:k%3?'#4d7a35':'#5f8a3e',m:MATTE});
      const c=g.attributes.color;
      c.setXYZ(0,c.getX(0)*.55,c.getY(0)*.67,c.getZ(0)*.55);
    }
    for (let k=0;k<5;k++) {
      const a=k*2*Math.PI/5;
      const petal=new THREE.SphereGeometry(1,4,2).scale(.03,.078,.038).rotateZ(-.82).rotateY(-a);
      m.add(petal.translate(.2+Math.cos(a)*.05,.067,.1+Math.sin(a)*.05),{c:'#efe6ea',m:MATTE});
    }
    m.ball(.2,.08,.1,.035,{c:'#e7bd4c',m:MATTE},5,4);
  },
};
// Upright bent blades scattered in a clump.
function blades(m,n,R,h,w,low,tip,segments) {
  const p=[],c=[],idx=[],a0=new THREE.Color(low),a1=new THREE.Color(tip),straw=new THREE.Color('#b99a56'),col=new THREE.Color();
  for (let k=0;k<n;k++) {
    const a=k*2.39996,r=R*Math.sqrt((k+.5)/n),x=Math.cos(a)*r,z=Math.sin(a)*r,H=h*(.62+.38*((k*71%17)/17)),lean=.18+.3*((k*29%11)/11),t=a+k,o=p.length/3;
    const dry=k%7===2,tipColour=dry?straw:a1;
    for (let i=0;i<=segments;i++) {
      const u=i/segments,b=lean*u*u*H*(dry?1.1:.6),q=w*(1-u*.92),px=x+Math.cos(t)*b,pz=z+Math.sin(t)*b;
      col.lerpColors(a0,tipColour,u);
      p.push(px-Math.sin(t)*q,H*u,pz+Math.cos(t)*q,px+Math.sin(t)*q,H*u,pz-Math.cos(t)*q);
      c.push(col.r,col.g,col.b,col.r,col.g,col.b);
      if (i<segments) {const b0=o+i*2;idx.push(b0,b0+1,b0+2,b0+1,b0+3,b0+2);}
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  // Lit as a tuft, not as slivers.
  g.setAttribute('normal',new THREE.Float32BufferAttribute(p.flatMap((v,i)=>i%3===0?[v*.5,.86,p[i+2]*.5]:[]),3));
  g.setIndex(idx);
  m.add(g,{c:'#ffffff',m:MATTE});
  m.parts.at(-1).setAttribute('color',new THREE.Float32BufferAttribute(c,3));
}

const RANGE={runabout:420,pontoon:460,fishing:420,rowboat:420,jetski:420,kayak:420,canoe:420,paddleboard:420,sailboat:560,cruiser:560,pile:340,lift:300,canopy:460,raft:300,buoy:200,tackle:135,stone:150,reeds:150,cordgrass:150,lily:110};
const BOAT=new Set(['runabout','pontoon','fishing','rowboat','jetski','kayak','canoe','paddleboard','sailboat','cruiser']);

// Only the small water-exclusion outlines are retained, never the merged
// meshes. The same hull supplies its lid without modelling it a second time.
const wells=new Map();
function modelOf(name) {
  const m=new Model();
  models[name](m);
  if (BOAT.has(name) || name==='rowed') wells.set(name,m.lids ?? []);
  return m;
}
/** Geometry of one boat or piece, for modules that move their own. */
export function boatGeometry(name) {return modelOf(name).build();}

/** The lid over a boat's open well (null when it has none): drawn after the scene and before the water, depth only. */
export function boatLid(name) {
  const strips=wells.get(name) ?? modelOf(name).lids ?? [],p=[],ix=[];
  for (const s of strips) {
    if (s.length<2) continue;
    const o=p.length/3;
    for (const [x,y,z] of s) p.push(-x,y,z,x,y,z);
    for (let k=0;k+1<s.length;k++) {const a=o+k*2;ix.push(a,a+2,a+1,a+1,a+2,a+3);}
  }
  if (!ix.length) return null;
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);
  return g;
}
/** Depth, no colour; fades out exactly as the boat does. */
export function lidMaterial(range) {return withDissolve(new THREE.MeshBasicMaterial({colorWrite:false,side:THREE.DoubleSide}),range);}

/** Piece finish whose slot 7 takes the instance colour; floats gently when aVariant.y > 0. */
export function floatMaterial(time) {
  const material=pieceMaterial(),base=material.onBeforeCompile;
  material.side=THREE.DoubleSide;
  material.onBeforeCompile=(p,r)=>{
    base(p,r);
    p.uniforms.uFloat=time;
    p.uniforms.uFloatIce=env.uIce;
    // The cold smoked-glass swatch takes a sharp sky reflection. Keep the
    // glazing in the opaque instanced draw, alongside the frames and fittings.
    p.fragmentShader=p.fragmentShader.replace('diffuseColor.rgb=c;',`
      if (vClass>3.2 && vClass<3.3) {
        // The wet collar stays a few centimetres high on a tall pier.
        float band=1.-smoothstep(.015,.17,vLocal.y+.13*(broad-.5));
        c*=mix(vec3(1.),vec3(.41,.54,.43),band);
        gRough=mix(gRough,.46,band);
      }
      if (vClass>.5 && vClass<1.5 && vTone.b>1.85*vTone.r && vTone.g>1.5*vTone.r) {
        gRough=.115;gMetal=.78;c=mix(c,vec3(.31,.39,.42),.44);
      }
      if (vClass>4.5 && vClass<5.5) {
        vec2 grain=vec2(vLocal.x*.7+vLocal.z,vLocal.y-vLocal.x*.45);
        float mica=rFine(grain*116.,px*85.);
        c*=.77+.45*mica;
        c+=vec3(.075,.072,.065)*smoothstep(.62,.83,mica);
      }
      if (vClass>5.5 && vClass<6.5) {
        float pitch=(vLocal.z+.25*abs(vLocal.x))/.075;
        c*=1.-.4*rLine(pitch,.23,fwidth(pitch))*(1.-smoothstep(.28,.55,vLocal.z));
        gRough=mix(.82,.36,smoothstep(.28,.68,vLocal.z));
      }
      diffuseColor.rgb=c;`);
    p.vertexShader=p.vertexShader.replace('attribute vec2 aVariant;','attribute vec2 aVariant;uniform float uFloat,uFloatIce;')
      .replace('vTone*=instanceColor;','vTone=uv.x>6.5?color*instanceColor:color;')
      .replace('if (uv.x>.5) vTone=','if (uv.x>.5 && uv.x<6.5) vTone=')
      .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
        #ifdef USE_INSTANCING
        if (uv.y==5.) {
          float lean=.23*mod(floor(aVariant.x+.5),3.);
          objectNormal=normalize(vec3(normal.x,normal.y-lean*normal.x,normal.z));
        }
        #endif`)
      .replace('#include <project_vertex>',`
        #ifdef USE_INSTANCING
        // Pile shafts use their free palette index for the signed distance
        // from foot to water. Keep hardware, dry posts and boats unchanged.
        if (aVariant.x<0. && uv.y==3.) {
          vClass=3.25;
          vLocal.y=position.y*instanceMatrix[1].y+aVariant.x;
        }
        if (uv.y==5.) transformed.x+=transformed.y*.23*mod(floor(aVariant.x+.5),3.);
        // Tackle has the hull's origin for ownership but stays on the dock.
        if (aVariant.y<0.) transformed.z-=aVariant.y;
        if (aVariant.y>0.) {
          float seed=instanceMatrix[3].x*.37+instanceMatrix[3].z*.53,k=aVariant.y*(1.-smoothstep(.02,.45,uFloatIce));
          float roll=sin(uFloat*1.13+seed)*.028*k,pitch=sin(uFloat*.83+seed*1.7)*.016*k;
          transformed.y+=sin(uFloat*.95+seed*.6)*.035*k+transformed.x*roll+transformed.z*pitch;
          transformed.x-=transformed.y*roll;
        }
        #endif
        #include <project_vertex>`);
  };
  material.customProgramCacheKey=()=>'water-float';
  return material;
}

/** Prototypes for the instancer: boat.* and water.* */
export function createWaterPrototypes(time) {
  const shared=new Map(),out={};
  for (const name of Object.keys(models)) {
    const range=RANGE[name];
    if (!range) continue; // only for modules that move their own
    if (!shared.has(range)) shared.set(range,withDissolve(floatMaterial(time),range,shared));
    const geometry=boatGeometry(name),castShadow=/runabout|pontoon|fishing|cruiser|sailboat|canopy/.test(name),lid=BOAT.has(name)?boatLid(name):null;
    if (lid && !shared.has('lid'+range)) shared.set('lid'+range,lidMaterial(range));
    out[`${BOAT.has(name)?'boat':'water'}.${name}`]=lid?{parts:[{geometry,material:shared.get(range),castShadow},{geometry:lid,material:shared.get('lid'+range),castShadow:false,renderOrder:.5}],range}:{geometry,material:shared.get(range),range,castShadow};
  }
  return out;
}

/** Mesh materials of the kit, besides the surface itself. */
export function createWaterMaterials(time,{mirror=false}={}) {
  return {waterDock:seasonal(buildMaterial(),'deck'),waterDeep:createWaterMaterial(time,{deep:true,mirror}),bedDeep:deepBedMaterial(),poolShell:new THREE.MeshLambertMaterial({color:'#8fb9c2'})};
}
