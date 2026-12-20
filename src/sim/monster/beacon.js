// The heat that shows where the armour stands open: light that spills out of the gap and beats, so that it is the first thing seen
// from across the town. The plates and the glow on the hide are the creature's own.
import * as THREE from 'three';

function picture() {
  const size=128,canvas=document.createElement('canvas'),c=canvas.getContext('2d');
  canvas.width=canvas.height=size;
  const g=c.createRadialGradient(64,64,0,64,64,64);
  for (const [at,a] of [[0,1],[.12,.82],[.28,.4],[.5,.14],[.75,.035],[1,0]]) g.addColorStop(at,`rgba(255,255,255,${a})`);
  c.fillStyle=g;c.fillRect(0,0,size,size);
  return new THREE.CanvasTexture(canvas);
}

export function createBeacon(scene,glow) {
  const material=new THREE.SpriteMaterial({map:picture(),color:new THREE.Color(3,1.05,.22),blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,opacity:0,fog:false}),sprite=new THREE.Sprite(material);
  Object.assign(sprite,{visible:false,renderOrder:7,name:'open spot'});
  scene.add(sprite);
  let clock=0,k=0;
  return {
    /** w: the open spot {x,y,z,r,nx,ny,nz}, or null. share: of its time that is left. */
    update(dt,w,share,eye) {
      clock+=dt;
      k+=((w?1:0)-k)*Math.min(1,dt*(w?5:9));
      if (w) {
        // Just clear of the hide on the side that is looked at, so that the body still hides it when it turns away.
        const dx=eye.x-w.x,dy=eye.y-w.y,dz=eye.z-w.z,d=Math.hypot(dx,dy,dz),behind=w.id==='rock',out=w.r*(behind?-1.6:1.9); // behind what flies, so that it is seen against its own light
        sprite.position.set(w.x+dx/d*out+w.nx*w.r*.4,w.y+dy/d*out+w.ny*w.r*.4,w.z+dz/d*out+w.nz*w.r*.4);
        // It beats, and faster as the time runs out. Far off it is given a little more than its size.
        const beat=.5+.5*Math.sin(clock*(5+9*(1-share))),size=w.r*(behind?4.6+.8*beat:3.1+.8*beat)*Math.max(1,Math.min(1.7,d/150));
        sprite.scale.set(size,size,1);
        material.opacity=k*(.62+.38*beat);
        glow.flash(w.x+w.nx*w.r*1.5,w.y+w.ny*w.r*1.5,w.z+w.nz*w.r*1.5,24,.06,[1,.42,.1],.9*k*(.7+.3*beat));
      } else material.opacity=k;
      sprite.visible=k>.02;
    },
    clear() {k=0;sprite.visible=false;},
    rehearse(on) {sprite.visible=on;},
  };
}
