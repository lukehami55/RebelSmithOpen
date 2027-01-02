// What the helicopter and its picture know of a monster: these few measures, and nothing else of it (docs/MONSTER-VIEW.md). A monster of
// another shape brings a figure of its own; everything in stand.js, director.js and fight.js that looks at it asks here. Pure.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

/** What every figure has; one that says nothing about a measure gets the one here. */
export const PLAIN={
  /** Metres from its foot (at.y) to its top and across it: what the picture is made to hold. */
  tall:58,wide:34,
  /** Where along `tall` the middle of the picture is. */
  middle:.5,
  /** What of it must show from a stand: [up, aside, weight], metres from `at`; the weights come to 1. */
  shows:[[9,0,.04],[24,0,.12],[40,0,.22],[54,0,.26],[38,-13,.18],[38,13,.18]],
  /** The few of them that are looked at four times a second as it comes: [up, aside]. Two of them hidden: another place is wanted. */
  watch:[[24,0],[42,0],[38,11],[38,-11]],
  /** Metres between it and the helicopter: never nearer, never further, and best at the start and at the end of its road. */
  near:66,far:172,best:[106,84],
  /** How high over its foot the helicopter may stand before that counts against a place. */
  low:26,
  /** How far under its foot it may: only for what flies, which is not to be looked at against nothing but sky. */
  under:Infinity,
  /** Metres it usually goes above the ground at s metres of its road: 0 for all that walks or swims. Only for choosing places beforehand:
   *  how high it is now is `giant.at.y`. */
  above:s=>0,
  /** Metres it is beside its road at s, to the side of (-dz,dx): where that is planned before it is chosen where to stand. */
  aside:s=>0,
  /** Metres it swings off its road: the stands are chosen for its road with this much more room about it, the picture follows `giant.at`. */
  roam:0,
  /** The room it takes up, which the helicopter flies round or over: a radius, and how far up from its foot. */
  room:{r:40,top:72},
  /** Seconds from the last blow until it is down. */
  fall:3.3,
  /** Where its body comes down: metres of length from its foot, and half the breadth. */
  length:66,half:22,
  /** While it goes down toward yaw: points the picture must hold, [x,y,z,weight]. */
  falls:(at,yaw)=>[],
  /** As it will lie then: [{x,y,z,weight,face}]; face: the part that is to be seen above all (the head). */
  lies:(at,yaw)=>[],
};
export const figureOf=figure=>({...PLAIN,...figure});

/** How far round from the way it falls its head comes to lie: its body turns toward the fall only so far, and its neck keeps to
 *  the way it faced. As the rig lies (creature.test.js): none for a turn under 0.4, 0.43 rad for a half turn; d metres out, d<=43. */
const CURL=[0,0,.03,.14,.23,.31,.37,.41,.43];
function curl(from,yaw) {const g=Math.atan2(Math.sin(yaw-from),Math.cos(yaw-from)),k=Math.abs(g)/Math.PI*8,i=Math.min(7,Math.floor(k));return -Math.sign(g)*(CURL[i]+(CURL[i+1]-CURL[i])*(k-i));}
/** The Titan's: the point d metres out along it as it will lie, h over where it stood. at: where it stands and the way it faces. */
export const laid=({x,y,z,yaw:from},yaw,d,h)=>{const a=yaw+curl(from ?? yaw,yaw)*clamp((d-20)/23,0,1)**2;return [x+Math.sin(a)*d,y+h,z+Math.cos(a)*d];};

/** The walker on two legs, 58 m tall. */
export const TITAN=figureOf({
  /** Its head and its chest at four moments of the fall, the head where it strikes the ground weighing most, and the hips it goes down on. */
  falls({x,y,z},yaw) {
    const s=Math.sin(yaw),c=Math.cos(yaw),out=[[x+s*8,y+8,z+c*8,.5]];
    for (const [a,w] of [[0,.7],[.4,.7],[.75,.9],[1,2.4]]) {const t=a*1.5,u=Math.sin(t),v=Math.cos(t);out.push([x+s*(6+46*u),y+4+46*v,z+c*(6+46*u),w],[x+s*(6+26*u),y+5+24*v,z+c*(6+26*u),w*.5]);}
    return out;
  },
  lies(at,yaw) {
    const s=Math.sin(yaw),c=Math.cos(yaw);
    return [...[[43,4,2],[36,7,1],[29,11,.7]].map(([d,h,weight])=>{const [x,y,z]=laid(at,yaw,d,h);return {x,y,z,weight,face:true};}),
      ...[[26,9,.9],[18,8,.8],[10,6,.6],[3,4,.4]].map(([d,h,weight])=>({x:at.x+s*d,y:at.y+h,z:at.z+c*d,weight,face:false}))];
  },
});
