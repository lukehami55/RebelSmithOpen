export const shadeForms=['triangle','sail','hip','gable','umbrella','pavilion','gazebo','pergola','bandshell'];
export const shadeFeet=form=>form==='triangle'?[[-2.9,-2.9],[2.9,-2.9],[0,2.9]]:form==='umbrella'?[[-2.75,0]]:
  form==='gazebo'?Array.from({length:8},(_,i)=>[2.85*Math.cos(i*Math.PI/4),2.85*Math.sin(i*Math.PI/4)]):
  form==='bandshell'?[[-2.9,-2.6],[2.9,-2.6]]:[[-2.9,-2.9],[2.9,-2.9],[2.9,2.9],[-2.9,2.9]];
export const footHeight=(form,i)=>form==='triangle' || form==='sail'?3+(i%2?-.36:.36):form==='umbrella'?3.55:3;

export function shadePieces({x,z,width,depth,height,form,variant=2,ux=1,uz=0,posts='steel'},level,heightAt) {
  const yaw=Math.atan2(-uz,ux),sx=width/6,sz=depth/6,sy=height/3;
  const rim=form==='umbrella'?shadeFeet('gazebo'):form==='bandshell'?shadeFeet('hip'):shadeFeet(form);
  const colliderRing=rim.map(([a,b])=>[x+ux*a*sx-uz*b*sz,z+uz*a*sx+ux*b*sz]);
  const pieces=[{kind:'shade.'+form,x,z,y:level,yaw,sx,sz,sy,variant,r:0,colliderRing,clearBelow:height*.89,h:height*1.29}];
  shadeFeet(form).forEach(([a,b],i)=>{
    const px=x+ux*a*sx-uz*b*sz,pz=z+uz*a*sx+ux*b*sz,base=heightAt(px,pz)-.2,h=level+footHeight(form,i)*sy-base;
    if (h>.1) pieces.push({kind:posts==='timber'?'shade.timberPost':'shade.post',x:px,z:pz,y:base,sy:h,yaw,r:.105,h});
  });
  return pieces;
}
export function standPieces(o) {
  const {x,z,width,depth,ux=1,uz=0,variant=11,rows=5,pressBox=false}=o,n=Math.max(1,Math.round(width/6)),yaw=Math.atan2(-uz,ux),pieces=[];
  const rampWidth=o.ramp && width>8?Math.min(2,width*.12):0,bankWidth=width-rampWidth;
  for (let i=0;i<n;i++) {
    const u=((i+.5)/n-.5)*bankWidth+rampWidth/2;
    pieces.push({kind:'grandstand.rows'+rows,x:x+ux*u,z:z+uz*u,yaw,sx:bankWidth/(6*n),sz:depth/(rows*.76),variant,box:[bankWidth/n/2,depth/2],h:rows*.285+.6});
  }
  if (rampWidth) {
    const u=-width/2+rampWidth/2;
    pieces.push({kind:'grandstand.access',x:x+ux*u,z:z+uz*u,yaw,sx:rampWidth/2,sz:depth/5,sy:rows/5,variant,box:[rampWidth/2,depth/2],h:rows*.285});
  }
  if (pressBox) pieces.push({kind:'grandstand.pressBox',x:x+uz*(depth/2-.7),z:z-ux*(depth/2-.7),yaw,dy:rows*.285+.7,box:[2.5,1],h:2.2,variant});
  return pieces;
}
