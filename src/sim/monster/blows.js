// What a hit looks like from the back of the room: a torn white flash, fire that bursts back at the player, sparks, and broken plates that
// fly off trailing smoke. One that strikes an open spot is three times the size of one that does not. The wounds go on smoking.
import {BURST} from '../../game/fx/particles.js';
const R=Math.random,r=(a,b)=>a+R()*(b-a);
/** What flies off it is the stone it wears, no two alike: grey, some of it mossy or scorched. Black pieces read as holes in the sky. */
export const STONE=()=>{const k=r(.62,1.15),moss=R()<.3?1:0;return [(.29-.02*moss)*k,.28*k,(.255-.045*moss)*k];};

export function createBlows({effects,creature,quality=1}) {
  const {particles:p,glow,debris}=effects;
  let clock=0,drip=0;
  /** n: the way back out of the wound. k 0 an ordinary hit … 1 an open spot … 1.5 the last one. `off` is how far the eye is: near by
   *  the light of it is held down, so that the giant is seen being struck and not a white picture. */
  function burst({x,y,z,dx,dy,dz},k,off=150) {
    const s=9+13*k,near=Math.min(1,Math.max(.3,off/150)),nx=-dx,ny=-dy*.3,nz=-dz,q=.55+.45*quality,ox=x+nx*2,oy=y+ny*2,oz=z+nz*2;
    // The flash: a frame or two, torn like that of any blast (game/fx/blast.js), and its star.
    for (let i=0;i<5;i++) {const a=r(-1,1),b=r(-1,1),c=r(-1,1);p.lump(BURST,{x:ox+a*s*.14*near,y:oy+b*s*.14*near,z:oz+c*s*.14*near,vx:(a+nx)*s*2,vy:b*s*2,vz:(c+nz)*s*2,size:s*r(.2,.4)*near,sizeEnd:s*r(.55,.95)*near,r:.08,g:.072,b:.064,alpha:1,heat:2.6,cool:.06+.03*k,life:.36,fadeIn:.001,drag:5,ease:5,wide:r(.7,1.4),rot:r(0,6.3)});}
    for (let i=0;i<(k>.5?9:5);i++) {const a=R()*6.283,v=s*r(5,9);p.fire({x:ox,y:oy,z:oz,vx:(nx*.5+Math.cos(a)*nz)*v,vy:Math.sin(a)*v,vz:(nz*.5-Math.cos(a)*nx)*v,size:s*.16,sizeEnd:s*.03,r:4.6,g:2.9,b:1.1,life:r(.08,.16),fadeIn:.001,stretch:.12,core:1});}
    glow.flash(ox,oy,oz,s*1.5*near,.07,[1,.68,.34],1.5*near);glow.blast(ox,oy,oz,s*.7*near,.22+.12*k); // the light is on its own smoke and the town, not a disc before the giant
    const out=(v,spread)=>{const a=R()*6.283,u=R()*spread;return {vx:(nx+Math.cos(a)*u*nz)*v,vy:(ny+Math.sin(a)*u)*v,vz:(nz-Math.cos(a)*u*nx)*v};};
    // Fire that rolls out of it and goes to smoke.
    for (let i=0,n=Math.round((14+26*k)*q);i<n;i++) {
      const v=out(s*r(.5,2.3),1.25);
      p.ball({x:ox+r(-1,1)*s*.15,y:oy+r(-1,1)*s*.15,z:oz+r(-1,1)*s*.15,vx:v.vx,vy:v.vy+s*.18,vz:v.vz,size:s*r(.16,.32),sizeEnd:s*r(.55,.95),r:.06,g:.052,b:.047,r2:.15,g2:.14,b2:.13,heat:r(.95,1.4),alpha:.95,life:r(.6,1.15)+.5*k,drag:2.9,lift:1.4,fadeIn:.015,spin:r(-1.5,1.5),ease:3});
    }
    // Dark smoke that hangs there and drifts off, so that the place of the hit can still be seen a few seconds on.
    for (let i=0,n=Math.round((7+12*k)*q);i<n;i++) {const v=out(s*r(.15,.7),1.2);p.smoke({x:ox,y:oy,z:oz,vx:v.vx,vy:v.vy+r(1,4),vz:v.vz,size:s*r(.2,.36),sizeEnd:s*r(.8,1.35),r:.09,g:.084,b:.078,r2:.3,g2:.29,b2:.28,alpha:.46,life:r(2.2,3.8)+k,delay:r(.08,.35),drag:1.2,lift:.7,spin:r(-.4,.4),fadeIn:.1,wind:.5,heat:.5});}
    for (let i=0,n=Math.round((45+110*k)*q);i<n;i++) {const v=out(r(14,52)*(.8+.5*k),1.7);p.fire({x:ox,y:oy,z:oz,vx:v.vx,vy:v.vy+r(0,14),vz:v.vz,size:r(.14,.3),sizeEnd:.05,r:4,g:2.1,b:.6,r2:2.4,g2:.5,b2:.06,life:r(.6,1.9),lift:-9.8,drag:.55,fadeIn:.005,stretch:.16});}
    // Its plates: large enough to follow down into the street.
    for (let i=0,n=Math.round((9+20*k)*q);i<n;i++) {
      const v=out(r(7,24)*(.8+.35*k),1.5),big=r(.5,1.3)*(1+.9*k);
      debris.piece('chunk',{x:ox,y:oy,z:oz,vx:v.vx,vy:v.vy+r(3,14),vz:v.vz,size:[big,big*r(.5,.8),big*r(.65,1)],color:STONE(),life:26,spin:r(2,7),trail:i%3===0?r(1.2,2.6):0},R);
    }
  }
  /** The last wounds smoke, and now and then a drop of fire falls from one. */
  function update(dt,eye) {
    if (!(dt>0)) return;
    clock+=dt;drip+=dt;
    if (clock<.09 || p.load>.55) return;
    clock=0;
    const list=creature.wounds(4);
    list.forEach((w,i)=>{
      if (R()<.75-.15*i) p.smoke({x:w.x+r(-.6,.6),y:w.y+.5,z:w.z+r(-.6,.6),vx:r(-.8,.8),vy:r(3,5.5),vz:r(-.8,.8),size:.8+.3*w.size,sizeEnd:r(4,6.5),r:.07,g:.066,b:.062,r2:.3,g2:.29,b2:.285,alpha:.34-.05*i,life:r(1.8,3),drag:.5,lift:.6,spin:r(-.5,.5),fadeIn:.1,wind:.8,heat:.7});
      if (i<2 && drip>.3) for (let n=0;n<2;n++) p.fire({x:w.x+r(-.8,.8),y:w.y,z:w.z+r(-.8,.8),vx:r(-2,2),vy:r(-1,3),vz:r(-2,2),size:.3,sizeEnd:.06,r:3.6,g:1.5,b:.3,r2:1.8,g2:.3,b2:.03,life:r(1,2),lift:-9.8,drag:.3,fadeIn:.02,stretch:.08});
    });
    if (drip>.3) drip=0;
  }
  return {burst,update,reset() {clock=drip=0;}};
}
