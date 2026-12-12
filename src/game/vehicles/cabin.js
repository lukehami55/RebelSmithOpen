import * as THREE from 'three';
import {formOf} from './specs.js';
import {Shell,M} from './shell.js';
import {addGrips} from './grips.js';
import {clamp} from '../core/math.js';

// Anchors in body (ground) coordinates, shared by the visible driver behind
// the glass, the physical seat and the first-person dashboard.
export function cabinOf(body) {
  const form=formOf(body),[foot,head]=body.screen;
  const belt=form.belt(body.panes.at(-1)[0]),high=body.bus?2.42:form.top(head)-.075;
  const low=body.bus?1.28:form.top(foot);
  const y=low+(high-low)*(body.bus?.49:.56);
  const x=body.width*(body.bus?.275:.212),z=Math.min(head-.135,Math.max(foot-1,body.panes.at(-1)[0]+.085));
  return {x,y,z,belt,high,low,foot,head};
}

export function colouredMesh(shell,material) {
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(shell.p,3));
  g.setAttribute('normal',new THREE.Float32BufferAttribute(shell.n,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(shell.c.filter((_,i)=>i%4!==3),3));
  g.setIndex(shell.i);
  const mesh=new THREE.Mesh(g,material);
  mesh.receiveShadow=true;
  return mesh;
}

// One static batch, one steering batch. Move two small pointer triangles
// in the dash buffer instead of allocating a canvas or draws for instruments.
export function dashboard(spec,body,eye) {
  const g=new THREE.Group(),dash=new Shell(),rim=new Shell(),m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.66,metalness:.08});
  // Only gauge ink and pointers use linear values above .5. Backlight
  // those colours at night without another material or instrument draw.
  m.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * .7 * step(.5,max(vColor.r,vColor.b));');
  };
  const {x,y,z}=eye,half=spec.width/2-.095,{foot,head,high,low}=cabinOf(body);
  const back=z+.58,top=y-.25,base=Math.min(top-.005,low-spec.cg-.02),front=foot-spec.cgz;
  const trim=[.075,.087,.098],leather=[.021,.024,.029],tick=[.52,.74,.79],needle=[1,.135,.025];
  const panel=(cx,cy,w,h,d,c)=>dash.face([[cx+w,cy-h,d],[cx-w,cy-h,d],[cx-w,cy+h,d],[cx+w,cy+h,d]],c);
  dash.box(-half,base-.36,back,half,base,Math.max(front+.08,back+.14),leather);
  panel(0,base-.075,half,.008,back-.002,trim);
  panel(0,base-.063,half,.0016,back-.003,[.25,.18,.125]);
  for (let i=0;i<18;i++) {
    const q=-half+(i+.5)*half/9;
    dash.box(q-.026,base,back+.10,q+.026,base+.003,back+.132,M.under);
  }
  for (let i=0;i<4;i++) panel(0,base-.11-i*.016,.15,.004,back-.005,M.black);
  // Follow the windscreen rake, including the flat front of a bus.
  const header=head-spec.cgz,roof=high-spec.cg+.04;
  dash.box(-half,roof,header-.12,half,roof+.08,header+.035,M.black);
  for (const s of [-1,1]) {
    const outer=s*half,inner=s*half*body.tumble;
    const pts=[[outer,base,front],[outer-s*.075,base,front],[inner-s*.06,roof,header],[inner,roof,header]];
    dash.face(s===1?pts:pts.reverse(),leather);
  }
  const d=back-.03,cy=top-.015;
  dash.box(x-.226,Math.min(base-.1,cy-.08),d,x+.226,cy+.084,back+.21,M.black);
  dash.box(x-.235,cy+.075,d-.032,x+.235,cy+.092,back+.21,trim);
  const pointers=[];
  for (const s of [-1,1]) {
    const cx=x+s*.102,at=(r,a,depth=d-.003)=>[cx+r*Math.sin(a),cy+r*Math.cos(a),depth];
    panel(cx,cy,.096,.074,d-.001,M.under);
    for (let i=0;i<=16;i++) {
      const a=-2.2+i*.275,b=a+(i%4?.068:.098);
      dash.face([at(.07,a),at(.07,b),at(i%4?.059:.048,b),at(i%4?.059:.048,a)],i>13?needle:tick);
    }
    pointers.push({index:dash.count,cx});
    dash.face([at(.007,-Math.PI/2,d-.006),at(.054,0,d-.006),at(.007,Math.PI/2,d-.006)],needle);
  }
  // Rim profile and brushed spoke inserts share the same rotating geometry.
  const r=body.bus || body.tractor?.194:.168;
  const rings=Array.from({length:9},(_,j)=>Array.from({length:32},(_,i)=>{
    const a=i*Math.PI/16,b=j*Math.PI/4,rr=r+.016*Math.cos(b);
    return [rr*Math.cos(a),rr*Math.sin(a),.016*Math.sin(b)];
  }));
  rim.grid(rings,leather,{closed:true});rim.smooth();
  rim.box(-.066,-.05,-.024,.066,.05,.02,leather);
  rim.box(-r,-.019,-.01,r,.011,.01,trim);
  rim.box(-.019,-r,-.01,.019,-.045,.01,trim);
  rim.box(-.026,-.005,-.026,.026,.005,-.024,M.alloy);
  const bare=rim.i.length;
  addGrips(rim,r);
  const full=rim.i.length;
  const fixed=colouredMesh(dash,m),wheel=colouredMesh(rim,m),holder=new THREE.Group();
  holder.position.set(x,y-.32,z+.43);holder.rotation.x=.32;holder.add(wheel);g.add(fixed,holder);
  const pos=fixed.geometry.attributes.position;
  return {group:g,wheel,setHands(v) {wheel.geometry.setDrawRange(0,v?full:bare);},read(speed,rpm) {
    for (let i=0;i<2;i++) {
      const {index,cx}=pointers[i],a=-2.2+4.4*clamp(i?rpm/spec.engine.redline:speed/65,0,1);
      const dx=Math.sin(a),dy=Math.cos(a);
      pos.setXYZ(index,cx-.007*dy,cy+.007*dx,d-.006);
      pos.setXYZ(index+1,cx+.054*dx,cy+.054*dy,d-.006);
      pos.setXYZ(index+2,cx+.007*dy,cy-.007*dx,d-.006);
    }
    pos.clearUpdateRanges();pos.addUpdateRange(pointers[0].index*3,(dash.count-pointers[0].index)*3);pos.needsUpdate=true;
  },dispose() {fixed.geometry.dispose();wheel.geometry.dispose();m.dispose();}};
}
