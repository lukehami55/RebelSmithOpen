// A standing vehicle seen from the other end of a lot. Ten pixels across at
// street height buys a roof line and a wheelbase, not a second set of rims.
import * as THREE from 'three';

// One linear atlas. RGB is light independent of paint, A multiplies the
// instance paint. Averaging the two separately keeps a dark rim on a white
// car when one texel covers a wheel, a sill and part of a door.
export function parkingAtlas() {
  const size=64,data=new Uint8Array(4*size*2*size*4);
  for(let i=0;i<8;i++)for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)/size,v=(y+.5)/size,d=Math.abs(2*u-1),q=(v-.5)*2;
    let r=0,g=0,b=0,a=255;
    if(i===1||i===2){ // side glass with pillars, back glass and windscreen
      if(d<.925&&v>.06&&v<.92){
        a=0;
        if(i===2||Math.abs(u-.53)>.023&&Math.abs(u-.21)>.015){
          r=6+v*8;g=10+v*10;b=14+v*13;
        }else r=g=b=3;
      }
    }else if(i===3||i===4){ // grille, plate and lamp pairs
      if(v<.12)a=58;
      if(i===3&&d<.49&&v>.22&&v<.75){r=g=b=v>.67?58:5;a=0;}
      if(d>.56&&d<.96&&v>.56&&v<.86){r=i===3?147:113;g=i===3?153:3;b=i===3?153:2;a=0;}
      if(d<.18&&v>.28&&v<.48){r=g=b=129;a=0;}
    }else if(i===5){
      const rr=d*d+q*q;
      a=0;r=g=b=rr<.36?(rr<.21?43:83):4;
    }else if(i===6){ // recessed pickup bed
      if(d<.85&&v>.06&&v<.94){r=g=b=6;a=16;}
    }else if(i===7&&u>.60&&u<.94&&v>.1&&v<.9){r=11;g=15;b=23;a=0;}
    const k=4*((i>>2)*4*size*size+y*4*size+(i%4)*size+x);
    data[k]=r;data[k+1]=g;data[k+2]=b;data[k+3]=a;
  }
  const t=new THREE.DataTexture(data,4*size,2*size);
  t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;
  t.generateMipmaps=true;t.needsUpdate=true;
  return t;
}

// Two shoulders, sloping screens, painted ends and two wheels on each flank.
// The same closed hull makes the small distant shadow. Profile coordinates
// come from the full body's spec, in metres about the axle midpoint.
export function parkedShell(type,s) {
  const p=[],uv=[],ix=[],surf=[],color=[];
  function face(tile,axis,sign,a,b,c,d) {
    const k=p.length/3,glass=tile===1||tile===2;
    const i=(axis+1)%3,j=(axis+2)%3;
    const normal=(b[i]-a[i])*(c[j]-a[j])-(b[j]-a[j])*(c[i]-a[i]);
    if(Math.abs(normal)<1e-6)return;
    for(const [v,u,w] of [[a,0,0],[b,1,0],[c,1,1],[d,0,1]]){
      p.push(...v);
      uv.push(((tile%4)+.035+.93*u)/4,((tile>>2)+.035+.93*w)/2);
      color.push(0,0,0,0);surf.push(glass?19:95,glass?80:20,0);
    }
    if(normal*sign>0)ix.push(k,k+1,k+2,k,k+2,k+3);
    else ix.push(k,k+2,k+1,k,k+3,k+2);
  }
  const x=(s.cargo?.[2]??s.width)/2,h=s.tall,tail=s.end,nose=s.front;
  const pickup=type.startsWith('pickup'),box=!s.back;
  const a=Math.max(tail+.025,s.back?.[1]??tail+.04),b=s.screen[0];
  const c=s.back?.[0]??a,d=s.screen[1],w=x*(box?.97:.82);
  const belt=Math.min(h*.81,Math.max(h*.5,s.belt?.find(v=>v[0]>=0)?.[1]??h*.65));
  const base=Math.min(.23,s.radius*.55),y=belt*.88;
  const z=[tail,a,b,nose],top=[belt*.95,belt,belt,y];
  for(const side of [-1,1]){
    const l=x*side,r=w*side;
    for(let i=0;i<3;i++)face(0,0,side,[l,base,z[i]],[l,base,z[i+1]],[l,top[i+1],z[i+1]],[l,top[i],z[i]]);
    face(box?7:1,0,side,[l,belt,a],[l,belt,b],[r,h,d],[r,h,c]);
    for(const axle of s.axles.slice(0,2)){
      const R=s.radius,X=l*1.009;
      face(5,0,side,[X,0,axle-R],[X,0,axle+R],[X,2*R,axle+R],[X,2*R,axle-R]);
    }
  }
  const bridge=(tile,axis,sign,X,Y,Z,U,V,W)=>face(tile,axis,sign,[-X,Y,Z],[X,Y,Z],[U,V,W],[-U,V,W]);
  bridge(4,2,-1,x,base,tail,x,top[0],tail);
  bridge(3,2,1,x,base,nose,x,y,nose);
  bridge(0,1,-1,x,base,tail,x,base,nose);
  bridge(pickup?6:0,1,1,x,top[0],tail,x,belt,a);
  bridge(0,1,1,x,belt,b,x,y,nose);
  bridge(box?0:2,2,-1,x,belt,a,w,h,c);
  bridge(2,2,1,x,belt,b,w,h,d);
  bridge(0,1,1,w,h,c,w,h,d);
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setAttribute('aColor',new THREE.Uint8BufferAttribute(color,4,true));
  g.setAttribute('aSurf',new THREE.Uint8BufferAttribute(surf,3));
  g.setAttribute('aEdge',new THREE.Int8BufferAttribute(new Int8Array(uv.length),2,true));
  g.setIndex(ix);g.computeVertexNormals();
  return g;
}
