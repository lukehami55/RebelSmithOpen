import {Color,Vector3} from '../vendor/three.module.js';

const zinc=new Color('#858e8f');
const darkSteel=new Color('#697476');
const concrete=new Color('#969488');
const enamel=new Color('#dfe2d8');
const porcelain=new Color('#a39b7d');
const timber=new Color('#776247');
const up=new Vector3(0,1,0),east=new Vector3(1,0,0);

function member(buffer,start,end,radius,finish,sides=6,endRadius=radius) {
  const axis=new Vector3().fromArray(end).sub(new Vector3().fromArray(start));
  if (axis.lengthSq()<1e-8) return;
  axis.normalize();
  const u=new Vector3().crossVectors(Math.abs(axis.y)>.88?east:up,axis).normalize();
  const v=new Vector3().crossVectors(axis,u);
  const ring=(point,radius)=>Array.from({length:sides},(_,index)=>{
    const angle=index*2*Math.PI/sides, a=Math.cos(angle)*radius,b=Math.sin(angle)*radius;
    return [point[0]+u.x*a+v.x*b,point[1]+u.y*a+v.y*b,point[2]+u.z*a+v.z*b];
  });
  const lower=ring(start,radius),upper=ring(end,endRadius);
  for (let i=0;i<sides;i++) {
    const next=(i+1)%sides;
    buffer.quad(lower[i],lower[next],upper[next],upper[i],finish);
  }
}

function frame([x,z],ground,orientation) {
  const angle=Number.isFinite(orientation)?(orientation-90)*Math.PI/180:0;
  const cos=Math.cos(angle),sin=Math.sin(angle),y=ground(x,z);
  return {
    at:(a,h,b=0)=>[x+a*cos-b*sin,y+h,z+a*sin+b*cos],
    direction:(a,h,b)=>[a*cos-b*sin,h,a*sin+b*cos],
    foot:(a,b=0)=>{
      const u=x+a*cos-b*sin,w=z+a*sin+b*cos;
      return [u,ground(u,w)-.08,w];
    },
  };
}

const armProfiles={
  'one-level':[[.83,.22]], 'two-level':[[.72,.19],[.86,.16]],
  donau:[[.72,.22],[.87,.115]], 'three-level':[[.65,.16],[.77,.17],[.89,.155]],
  barrel:[[.65,.145],[.77,.21],[.89,.145]], triangle:[[.65,.14],[.77,.15],[.89,.13]],
  flag:[[.66,.16],[.77,.16],[.88,.15]],
};

function powerStructure(buffer,feature,position,ground) {
  const pole=feature.kind==='power_pole';
  const tubular=pole || feature.structure==='tubular' || feature.surface==='concrete';
  const height=feature.height ?? (pole?10.5:tubular?24:28);
  const {at,foot}=frame(position,ground,feature.orientation);
  const draw=(start,end,radius,finish=zinc)=>member(buffer,start,end,radius,finish);
  const cap=tubular?.36:Math.max(.34,height*.027);
  if (tubular) {
    const material=feature.surface==='concrete'?concrete:pole && feature.surface!=='steel'?timber:zinc;
    member(buffer,foot(0),at(0,height),pole?.23:height*.023,material,10,pole?.11:height*.012);
  } else {
    const spread=(feature.width ?? height*.23)/2;
    const levels=[[0,spread],[.22,spread*.65],[.44,spread*.37],[.64,cap],[.84,cap*.72],[1,cap*.12]];
    const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
    let lower=corners.map(([a,b])=>foot(a*spread,b*spread));
    for (const footing of lower) {
      draw(footing,[footing[0],footing[1]+.31,footing[2]],.27,concrete);
    }
    for (const [fraction,radius] of levels.slice(1)) {
      const upper=corners.map(([a,b])=>at(a*radius,height*fraction,b*radius));
      for (let i=0;i<4;i++) {
        const next=(i+1)%4;
        draw(lower[i],upper[i],height*.0045);
        draw(upper[i],upper[next],height*.0024,darkSteel);
        draw(lower[i],upper[next],height*.0023,darkSteel);
        if (fraction<.84) draw(lower[next],upper[i],height*.0019,darkSteel);
      }
      lower=upper;
    }
  }

  const arms=pole ? [[.88,.12]] : armProfiles[feature.design] ?? armProfiles['two-level'];
  for (const [index,[fraction,span]] of arms.entries()) {
    const y=height*fraction;
    const sides=feature.design==='flag' ? [1] : feature.design==='triangle' ? [index===1?-1:1] : [-1,1];
    for (const sign of sides) {
      const edge=sign*span*height;
      const tip=at(edge,y);
      draw(at(0,y),tip,pole?.075:.12,darkSteel);
      if (!pole && !tubular) draw(at(sign*cap,y+height*.065),tip,.08);
      draw(tip,at(edge,y-(pole?.19:.63)),pole?.048:.11,porcelain);
    }
  }
  return {appearance:tubular?'Tubular support with representative details':'Lattice support with representative details',
    height,heightBasis:feature.height?'mapped':'representative'};
}

function waterTower(buffer,feature,position,ground,tankBuffer) {
  const {box,outer}=feature;
  const radius=feature.width ? Math.min(21,feature.width*.5) : outer ?
    Math.max(1.3,Math.min(14,Math.min(box[2]-box[0],box[3]-box[1])*.48)) : 5.2;
  const height=feature.height ?? Math.max(29,Math.min(53,20+radius*2.05));
  const {at,foot,direction}=frame(position,ground,feature.orientation);
  const tank=Array.from({length:33},(_,index)=>{
    const angle=index*Math.PI/32;
    return [.689+.271*(1-Math.cos(angle))*.5,Math.sin(angle)**.83];
  });
  const sides=72;
  const profile=(fraction,spread,index)=>{
    const angle=index*2*Math.PI/sides;
    return at(Math.cos(angle)*radius*spread,height*fraction,Math.sin(angle)*radius*spread);
  };
  const normal=(row,side)=>{
    const before=tank[Math.max(0,row-1)],after=tank[Math.min(tank.length-1,row+1)];
    const rise=(after[0]-before[0])*height,run=(after[1]-before[1])*radius;
    const angle=side*2*Math.PI/sides,length=Math.hypot(rise,run);
    return direction(Math.cos(angle)*rise/length,-run/length,Math.sin(angle)*rise/length);
  };
  for (let row=1;row<tank.length;row++) for (let side=0;side<sides;side++) {
    tankBuffer.quad(profile(...tank[row-1],side),profile(...tank[row],side),profile(...tank[row],side+1),
      profile(...tank[row-1],side+1),enamel,null,
      [normal(row-1,side),normal(row,side),normal(row,side+1),normal(row-1,side+1)]);
  }
  const contacts=[];
  function solid(a,b,r) {
    contacts.push({x:(a[0]+b[0])*.5,z:(a[2]+b[2])*.5,bottom:a[1],top:b[1],
      r:r+Math.hypot(a[0]-b[0],a[2]-b[2])*.5,kind:'water tower'});
  }
  for (let i=1;i<tank.length;i++) {
    const [lo,a]=tank[i-1],[hi,b]=tank[i];
    solid(at(0,lo*height),at(0,hi*height),radius*Math.max(a,b));
  }
  function support(a,b,r) {
    const steps=Math.max(1,Math.ceil((b[1]-a[1])/1.2));
    const atStep=i=>a.map((value,axis)=>value+(b[axis]-value)*i/steps);
    for(let i=1;i<=steps;i++) solid(atStep(i-1),atStep(i),r);
  }

  const shaft=feature.structure==='tubular' || feature.surface==='concrete';
  if (shaft) {
    member(buffer,foot(0),at(0,height*.731),radius*.33,concrete,24,radius*.27);
    support(foot(0),at(0,height*.731),radius*.32);
  }
  else {
    const legs=Array.from({length:6},(_,i)=>{
      const angle=i*Math.PI/3;
      return [Math.cos(angle)*radius,Math.sin(angle)*radius];
    });
    for (const [i,[x,z]] of legs.entries()) {
      const base=foot(x*.84,z*.84),end=at(x*.71,height*.753,z*.71);
      member(buffer,base,[base[0],base[1]+.24,base[2]],radius*.078,concrete,10);
      member(buffer,base,end,Math.max(.14,radius*.033),enamel,12,Math.max(.12,radius*.027));
      support(base,end,Math.max(.14,radius*.033));
      const [nx,nz]=legs[(i+1)%legs.length];
      const brace=(a,b,t)=>at(a*(.84-.173*t),height*t,b*(.84-.173*t));
      const r=Math.max(.032,radius*.0036);
      for (const y of [.19,.41,.635]) member(buffer,brace(x,z,y),brace(nx,nz,y),r*1.32,enamel);
      for (const [low,high] of [[.19,.41],[.41,.635]]) {
        member(buffer,brace(x,z,low),brace(nx,nz,high),r,zinc);
        member(buffer,brace(x,z,high),brace(nx,nz,low),r,zinc);
      }
    }
    const pipeRadius=Math.max(.18,radius*.057);
    member(buffer,foot(0),at(0,height*.71),pipeRadius,enamel,16);
    support(foot(0),at(0,height*.71),pipeRadius);
  }
  member(buffer,at(0,height*.955),at(0,height*.979),Math.max(.12,radius*.033),enamel,20);
  return {appearance:'Representative elevated tank and grounded braced supports',height,heightBasis:feature.height?'mapped':'representative',
    contacts,tankDiameter:radius*2,diameterBasis:feature.widthBasis ?? (feature.width || outer?'mapped width or outline':'representative')};
}

export function utilityFixture(buffer,feature,position,ground,tankBuffer=buffer) {
  return feature.kind==='water_tower' ? waterTower(buffer,feature,position,ground,tankBuffer) :
    powerStructure(buffer,feature,position,ground);
}
