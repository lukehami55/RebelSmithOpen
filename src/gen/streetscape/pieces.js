import {Model,METAL,WOOD,CLOTH,STONE,PLASTIC} from '../recreation/model.js';
import {shadeForms,shadeFeet,footHeight} from './forms.js';
import {BufferGeometry,Float32BufferAttribute} from 'three';

const STEEL={c:'#a6b0b2',m:METAL},DARK={c:'#41484d',m:METAL},WOODEN={c:'#95754f',m:WOOD},FABRIC={s:4,m:CLOTH},SEAT={s:3,m:METAL},SLIDE={s:3,m:PLASTIC},CONCRETE={c:'#b5b1a7',m:STONE};
function roof(m,form) {
  const face=(a,b,c)=>m.sheet([[a,b],[c,c]],.045,FABRIC);
  if (form==='pergola') {
    const slats={s:4,m:WOOD};
    for (const z of [-2.9,2.9]) m.box(6.3,.2,.15,0,3.03,z,slats);
    for (let k=-5;k<=5;k++) m.box(.13,.23,6.4,k*.58,3.22,0,slats);
    return;
  }
  if (form==='bandshell') {
    const rows=[];
    for (let i=0;i<=9;i++) {
      const a=i*Math.PI/9;
      rows.push([[-3*Math.cos(a),.08+3.95*Math.sin(a),3],[-2.95*Math.cos(a),.08+3.75*Math.sin(a),-.5],[-2.7*Math.cos(a),.08+3*Math.sin(a),-3]]);
    }
    m.sheet(rows,.09,FABRIC);
    for (let i=1;i<9;i++) face(rows[i][2],rows[i+1][2],[0,0,-3]);
    return;
  }
  if (form==='sail' || form==='triangle') {
    const feet=shadeFeet(form),corners=feet.map(([x,z],i)=>[x,footHeight(form,i),z]),centre=[0,2.88,form==='triangle'?-1:0];
    for (let i=0;i<feet.length;i++) {
      const a=corners[i],b=corners[(i+1)%feet.length],mid=a.map((v,k)=>(v+b[k])*.5);
      mid[0]*=.89;mid[2]*=.89;mid[1]-=.13;
      face(a,mid,centre);face(mid,b,centre);
    }
    return;
  }
  if (form==='umbrella' || form==='gazebo') {
    for (let i=0;i<8;i++) {
      const pt=k=>[3*Math.cos(k*Math.PI/4),3,3*Math.sin(k*Math.PI/4)];
      face(pt(i),pt(i+1),[0,3.95,0]);m.bar(pt(i),[0,3.91,0],.033,DARK,4);
    }
    if (form==='umbrella') m.beam([-2.75,3.52,0],[0,3.9,0],.09,.11,DARK);
    return;
  }
  const ridge=form==='hip'?1.35:3.14;
  for (const s of [-1,1]) m.sheet([[[-3.14,3,3.14*s],[3.14,3,3.14*s]],[[-ridge,4,0],[ridge,4,0]]],.07,form==='pavilion'?{s:4,m:METAL}:FABRIC);
  for (const s of [-1,1]) {
    if (form==='hip') face([s*3.14,3,-3.14],[s*3.14,3,3.14],[s*ridge,4,0]);
    m.beam([s*2.9,2.95,-3],[s*2.9,2.95,3],.12,.14,DARK);
    for (const c of [-1,1]) m.beam([s*2.9,3,c*2.9],[s*ridge,3.94,0],.09,.12,DARK);
  }
}
function bank(m,n) {
  for (let k=0;k<n;k++) {
    const z=(n/2-k-.5)*.76,y=.45+k*.285;
    m.box(5.96,.085,.29,0,y,z,SEAT);m.box(5.96,.065,.39,0,y-.27,z+.23,STEEL);
  }
  for (const x of [-2.6,0,2.6]) {
    m.beam([x,.08,n*.38],[x,n*.285+.08,-n*.38],.095,.13,DARK);
    m.box(.11,n*.285,.11,x,n*.1425,-n*.38+.2,DARK);
    m.box(.08,1.05,.08,x,n*.285+.63,-n*.38,STEEL);
  }
  for (const dy of [.72,1.14]) m.box(6,.055,.055,0,n*.285+dy,-n*.38,STEEL);
}
function flume(m,closed) {
  const rows=[],n=closed?10:7;
  for (let i=0;i<=14;i++) {
    const t=i/14,y=.38+4.1*(1-t*t*(3-2*t)),x=1.35*Math.sin(t*Math.PI*2),z=10*t;
    const dx=1.35*Math.PI*2*Math.cos(t*Math.PI*2),l=Math.hypot(dx,10);
    rows.push(Array.from({length:n+1},(_,k)=>{
      const a=closed?k/n*Math.PI*2:(k/n-.5)*Math.PI*1.05,r=.66*Math.sin(a);
      return [x+r*10/l,y+.66*(1-Math.cos(a)),z-r*dx/l];
    }));
    if ([0,4,8,12].includes(i)) m.post(x,-.16,z,y+.14,.095,STEEL,6);
  }
  m.sheet(rows,.055,SLIDE);
}
// Low overlapping sprays with a dark skirt. Keep individual shoots on
// the exposed rim, where they break up the silhouette against the apron.
function shrub(m) {
  for (const [x,z,r,h,turn,tint] of [[-.11,-.08,.39,.61,0,'#647b3f'],[.22,-.04,.31,.45,2,'#70884c'],[.02,.23,.29,.36,4,'#859551']]) {
    const points=[],indices=[],light=[];
    const add=(x,y,z,v)=>{points.push(x,y,z);light.push(v);};
    for (let i=0;i<6;i++) {
      const a=i*Math.PI/3+turn,c=Math.cos(a),s=Math.sin(a),q=r*(.88+.12*Math.cos(5*a+turn)),y=h*(.62+.17*Math.sin(a*2+turn));
      add(x+c*q,-.035,z+s*q,.32);
      add(x+c*q*.85,y,z+s*q*.85,.77+.14*c);
      const j=i*2,k=(j+2)%12;
      indices.push(j,j+1,k,k,j+1,k+1,j+1,12,k+1);
    }
    add(x+.045,h,z-.035,1.15);
    for (let i=0;i<4;i++) {
      const a=i*Math.PI/2+turn,c=Math.cos(a),s=Math.sin(a),q=r*.51,y=h*(.34+.08*s),j=light.length;
      add(x+c*q+.066*s,y,z+s*q-.066*c,.73);
      add(x+c*q-.066*s,y,z+s*q+.066*c,.84);
      add(x+c*r,h*(.89+.14*c),z+s*r,1.38);
      indices.push(j,j+2,j+1);
    }
    const geom=new BufferGeometry();
    geom.setAttribute('position',new Float32BufferAttribute(points,3));
    geom.setIndex(indices);
    m.add(geom,tint);
    const colour=geom.attributes.color.array;
    for (let i=0;i<colour.length;i++) colour[i]*=light[Math.floor(i/3)];
  }
}
export function createStreetscapePrototypes({make}) {
  const out={},put=(name,fn,range=340)=>{const m=new Model();fn(m);out[name]=make(m.build(),range,true);};
  for (const form of shadeForms) put('shade.'+form,m=>roof(m,form),460);
  put('shade.post',m=>m.post(0,0,0,1,.095,DARK,8));put('shade.timberPost',m=>m.box(.18,1,.18,0,.5,0,WOODEN));
  for (const n of [3,5,10,15]) put('grandstand.rows'+n,m=>bank(m,n),530);
  put('grandstand.access',m=>{
    // A sloping entry up to the first landing, with handrails and an aisle rising behind.
    m.sheet([[[-1,.05,2.5],[1,.05,2.5]],[[-1,.38,-.8],[1,.38,-.8]]],.09,STEEL);
    for (let k=0;k<5;k++) m.box(2,.18,.35,0,.43+k*.19,-1.02-k*.34,STEEL);
    for (const s of [-1,1]) {
      for (const [y,z] of [[.02,2.45],[.35,-.8],[1.24,-2.46]]) m.post(.88*s,y,z,.84,.033,STEEL,5);
      m.bar([.88*s,.86,2.45],[.88*s,1.19,-.8],.036,STEEL,6);
      m.bar([.88*s,1.19,-.8],[.88*s,2.08,-2.46],.036,STEEL,6);
    }
  });
  put('street.noticeboard',m=>{
    for (const s of [-1,1]) m.box(.13,2.15,.13,s*.85,.89,0,WOODEN);
    m.box(1.8,1.12,.13,0,1.32,0,WOODEN);m.box(1.58,.9,.025,0,1.32,.078,'#64573e');
    for (const [x,y,w,h] of [[-.48,1.34,.36,.56],[-.04,1.43,.41,.4],[.46,1.28,.32,.56]]) m.box(w,h,.014,x,y,.102,'#d8cfb2');
    m.box(2.04,.12,.44,0,1.94,0,DARK);
  });
  put('grandstand.pressBox',m=>{m.box(5.1,2.15,2.1,0,1.08,0,CONCRETE);m.box(4.75,.85,.04,0,1.28,1.065,DARK);m.box(5.45,.14,2.5,0,2.22,0,STEEL);});
  put('street.flexPost',m=>{m.post(0,-.03,0,.1,.13,DARK);m.post(0,.06,0,.79,.05,{s:1,m:PLASTIC});m.post(0,.63,0,.12,.052,'#b9bfbc');},150);
  put('street.separator',m=>m.plate([[-1,0],[1,0],[.87,.13],[-.87,.13]],.3,0,-.015,0,CONCRETE),180);
  put('street.chevron',m=>{m.post(0,-.2,0,1.65,.044,STEEL,6);m.box(.67,.75,.04,0,1.45,0,'#e3b325');m.plate([[-.21,-.31],[-.03,-.31],[.24,0],[-.03,.31],[-.21,.31],[.04,0]],.012,0,1.45,.024,'#28292b');},250);
  // A tree pit in a paved walk (vegetation kit): soil under a cast iron grate, +z toward the kerb.
  put('street.treegrate',m=>{
    const IRON={c:'#2f2d2a',m:METAL};
    m.box(1.34,.012,1.34,0,.006,0,'#3a3029');
    for (const s of [-1,1]) {m.box(1.42,.03,.06,0,.015,s*.68,IRON);m.box(.06,.03,1.42,s*.68,.015,0,IRON);}
    for (let k=-4;k<=4;k++) if (Math.abs(k)>1) {m.box(1.3,.022,.035,0,.011,k*.14,IRON);}
    for (const s of [-1,1]) {m.box(.42,.022,.035,s*.44,.011,-.14,IRON);m.box(.42,.022,.035,s*.44,.011,.14,IRON);m.box(.42,.022,.035,s*.44,.011,0,IRON);}
    m.torus(0,.012,0,.24,.025,IRON,{n:4,m:16});
  },140);
  // Open earth in the walk before homes, inside a flush stone edge, heaped a little to the trunk.
  put('street.treepit',m=>{
    for (const s of [-1,1]) {m.box(1.3,.03,.09,0,.008,s*.8,CONCRETE);m.box(.09,.03,1.51,s*.605,.008,0,CONCRETE);}
    const EARTH={c:'#4a3b2d'},rim=[[-.56,-.755],[.56,-.755],[.56,.755],[-.56,.755]],top=[[-.2,-.22],[.2,-.22],[.2,.22],[-.2,.22]];
    for (let k=0;k<4;k++) {const n=(k+1)%4,[a,b]=[rim[k],rim[n]],[c,d]=[top[k],top[n]];m.sheet([[[a[0],.008,a[1]],[b[0],.008,b[1]]],[[c[0],.05,c[1]],[d[0],.05,d[1]]]],.004,EARTH);}
    m.box(.4,.02,.44,0,.042,0,EARTH);
  },140);
  put('street.shrub',shrub,200);
  put('aquatic.block',m=>{m.box(.44,.48,.43,0,.24,0,STEEL);m.box(.67,.08,.72,0,.53,0,{s:3,m:PLASTIC},{rx:.1});m.bar([-.2,.38,.28],[.2,.38,.28],.024,DARK);});
  for (const closed of [true,false]) put(closed?'aquatic.tube':'aquatic.flume',m=>flume(m,closed));
  put('aquatic.tower',m=>{for (const x of [-.85,.85]) for (const z of [-.85,.85]) m.post(x,-.22,z,4.72,.075,STEEL,6);
    m.box(1.95,.14,1.95,0,4.45,0,DARK);
    for (const x of [-.92,.92]) {m.box(.04,1.0,.04,x,5,-.9,STEEL);m.box(.04,1,.04,x,5,.9,STEEL);m.box(.06,.06,1.9,x,5.5,0,STEEL);}
    for (let i=0;i<14;i++) m.box(.8,.05,.25,0,.28+i*.3,-3.5+i*.19,STEEL);
  });
  return out;
}
